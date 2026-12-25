// Förderbänder und Greifarme: verlegen, aufheben und alles, was darauf fährt
//
// Ein Band ist eine Reihe von Bandstücken im Raster. ware[0] ist am weitesten vorn,
// „ort“ zählt in Bandstücken ab dem Anfang. In eine Station führt es nur an einem ihrer Eingänge (rein in baustelle.js),
// sonst am Ende auf das nächste Band.
// Ein Greifarm nimmt nur etwas, wenn es auch irgendwo ankommt und dort gebraucht wird. So staut sich nichts.
// Auch eine Gießrinne ist so ein Band (rinne: true). Sie beginnt am Ofen oder an einer anderen Rinne, darauf fließt nur Eisen (rinne.js).

import { BAND, GREIFARM, RINNE } from '../daten/werte.js';
import { anlage } from './anlagen.js';
import { tempoAn } from './arbeiter.js';
import { darfBand, darfRinne, koennen } from './ausbau.js';
import { GIBT, alleStationen, anOfen, ohneRinne, quellenBei, rette, zelleFrei } from './bauen.js';
import { abstandZu } from './bewegung.js';
import { ausgussBei, fliesse, formenAn, verbinde } from './rinne.js';
import { fertig } from './turmbau.js';

export const NIMMT = { ofen: ['erz', 'kohle'], walzwerk: ['block'], sammel: ['traeger'] };
const ZUM = { ofen: 'zum Ofen', walzwerk: 'zum Walzwerk', sammel: 'zur Sammelstation' };
export const zumZiel = (art) => ZUM[Object.keys(NIMMT).find((st) => NIMMT[st].includes(art))];
const HINEIN = 0.8; // so viele Bandstücke fahren die Waren am Eingang einer Station noch weiter
const TISCH_VOLL = 8; // Blöcke, die am Walzwerk warten dürfen
const Z = BAND.zelle;
const weit = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const gleich = (a, b) => weit(a, b) < 1e-6;

// Der Eingang einer Station, vor dem dieses Bandstück liegt
function eingangBei(stationen, c, arten = null) {
  for (const st of stationen) {
    if (!NIMMT[st.art] || (arten && !NIMMT[st.art].some((art) => arten.includes(art)))) continue;
    const rein = st.rein.find((e) => gleich(e.zelle, c));
    if (rein) return { st, ...rein };
  }
  return null;
}

// ---------- Wer ist mit wem verbunden? ----------

const gemerkt = new WeakMap(); // ändert sich nur beim Umbauen
function netz(s) {
  const alt = gemerkt.get(s);
  if (alt && alt.bauten === s.bauten && alt.n === s.bauten.length && alt.baender === s.baender && alt.m === s.baender.length && alt.umbau === s.umbau) return alt;
  const stationen = alleStationen(s);
  const ziele = (x, z) => stationen.filter((st) => NIMMT[st.art]).flatMap((st) => st.rein.map((e) => ({ st, ort: e.ort, d: weit(e.ort, [x, z]) }))).filter((e) => e.d <= GREIFARM.weit).sort((a, b) => a.d - b.d);
  const enden = new Map(), rinnen = verbinde(s);
  for (const b of s.baender) {
    if (b.rinne) { enden.set(b, { dort: [], rein: null, weiter: null }); continue; }
    const ende = b.zellen.at(-1), rein = eingangBei(stationen, ende), dort = rein ? [rein.st] : [];
    // Kein Eingang: Führt ein anderes Band weiter?
    let weiter = null;
    if (!rein) for (const o of s.baender) if (o !== b && !o.rinne) o.zellen.forEach((c, i) => { const d = weit(c, ende); if (d < Z * 1.1 && (!weiter || i < weiter.i)) weiter = { band: o, i }; });
    enden.set(b, { dort, rein, weiter });
  }
  const n = { bauten: s.bauten, n: s.bauten.length, baender: s.baender, m: s.baender.length, umbau: s.umbau, enden, rinnen, arme: [], vor: new Map() };
  // Setzt ein Band genau am Anfang eines anderen an, fahren die Waren dort ohne Sprung weiter
  for (const [b, { dort, weiter }] of enden) if (!dort.length && weiter?.i === 0 && !n.vor.has(weiter.band)) n.vor.set(weiter.band, b);
  // Die Station, bei der diese Ware auf dem Band am Ende ankommt
  const fuehrt = (b, art, tiefe = 0) => { const e = enden.get(b); return e.dort.find((st) => NIMMT[st.art].includes(art)) ?? (e.weiter && tiefe < 12 ? fuehrt(e.weiter.band, art, tiefe + 1) : null); };
  for (const b of s.bauten) {
    if (b.art !== 'greifarm') continue;
    const wege = [];
    for (const von of quellenBei(s, b.x, b.z)) {
      const art = GIBT[von.art];
      // Nie im Kreis: nicht dorthin zurück, wo es herkommt, und zwischen zwei Sammelstationen nur in eine Richtung
      const ziel = ziele(b.x, b.z).find(({ st }) => st.schluessel !== von.schluessel && NIMMT[st.art].includes(art) && !wege.some((w) => w.von.schluessel === st.schluessel && w.station?.schluessel === von.schluessel));
      if (ziel) { wege.push({ von, art, station: ziel.st, nach: ziel.ort }); continue; }
      const stellen = s.baender.filter((o) => (fuehrt(o, art)?.schluessel ?? von.schluessel) !== von.schluessel).flatMap((band) => band.zellen.map((c, i) => ({ band, i, nach: c, d: weit(c, [b.x, b.z]) }))).filter((c) => c.d <= GREIFARM.weit).sort((x, y) => x.d - y.d);
      if (stellen.length) wege.push({ von, art, ...stellen[0] });
    }
    n.arme.push({ baute: b, wege });
  }
  // Was der Spieler nicht mehr selbst machen muss
  n.allein = { formen: new Set(), giessen: new Set(rinnen.filter((r) => r.am).flatMap((r) => r.wege.map((f) => f.baute))) };
  for (const w of n.arme.flatMap((a) => a.wege)) if (w.art === 'block') n.allein.formen.add(w.von.baute); else if (w.von.art !== 'sammel') n.allein[w.art] = true;
  n.hinweise = hinweiseFuer(s, n);
  gemerkt.set(s, n);
  return n;
}
// Bänder, auf die nichts gelegt wird: Was fehlt noch?
function hinweiseFuer(s, n) {
  const aus = [], gespeist = new Set([...n.enden.values()].map((e) => e.weiter?.band));
  for (const w of n.arme.flatMap((a) => a.wege)) gespeist.add(w.band);
  for (const { band, am, vor, wege } of n.rinnen) {
    const verbunden = am || vor, [x, z] = band.zellen[verbunden ? band.zellen.length - 1 : 0];
    if (!verbunden) aus.push({ x, z, text: 'Diese Gießrinne ist nicht mit dem Ofen verbunden' });
    else if (!wege.length) aus.push({ x, z, text: 'Neben der Rinne steht noch keine Form' });
  }
  for (const b of s.baender) {
    if (gespeist.has(b) || b.rinne) continue;
    const arm = n.arme.find((a) => !a.wege.length && b.zellen.some((c) => weit(c, [a.baute.x, a.baute.z]) <= GREIFARM.weit));
    const art = arm && GIBT[quellenBei(s, arm.baute.x, arm.baute.z)[0]?.art];
    if (!art) { aus.push({ x: b.zellen[0][0], z: b.zellen[0][1], text: 'Hier fehlt ein Greifarm' }); continue; }
    let ende = b;
    for (let i = 0; i < 12 && n.enden.get(ende).weiter; i++) ende = n.enden.get(ende).weiter.band;
    const [x, z] = ende.zellen.at(-1);
    aus.push({ x, z, text: `Das Band muss bis ${zumZiel(art)} führen` });
  }
  return aus;
}
export const bandHinweise = (s) => netz(s).hinweise;
// Die Nachbarn eines Bandes: das Bandstück davor und das danach, wenn dort ein anderes Band anschließt.
// rein: An seinem Ende geht es in eine Station, { st, zelle, n (nach außen) }
export function anschlussVon(s, band) {
  const n = netz(s), { dort, rein, weiter } = n.enden.get(band);
  return { vor: n.vor.get(band)?.zellen.at(-1) ?? null, nach: !dort.length && weiter ? weiter.band.zellen[weiter.i] : null, seitlich: !dort.length && weiter?.i > 0 ? weiter : null, rein };
}
export const laeuftAllein = (s) => netz(s).allein;
export const rinneVon = (s, band) => netz(s).rinnen.find((r) => r.band === band);
export const wegeVonArm = (s, baute) => netz(s).arme.find((a) => a.baute === baute)?.wege ?? [];

// ---------- Fahren und umladen ----------

// Legt etwas auf ein Band, wenn dort gerade Platz ist. her: Von diesem Bandstück kommt es herüber
function legeAuf(band, i, art, her = null) {
  if (band.ware.some((w) => Math.abs(w.ort - i) < BAND.abstand)) return false;
  const stelle = band.ware.findIndex((w) => w.ort < i);
  band.ware.splice(stelle < 0 ? band.ware.length : stelle, 0, { art, ort: i, ...(her ? { her, ab: i } : {}) });
  return true;
}

function gibAb(s, st, art) {
  if (st.art === 'sammel') { if (platzIn(s, st.baute) < 1) return false; st.baute.traeger = (st.baute.traeger ?? 0) + 1; }
  else if (st.art === 'ofen') s.ofen[art] += 1;
  else s.walzwerk.bloecke += 1;
  s.ereignisse.push({ typ: 'angekommen', art, station: st });
  return true;
}

// So viele Träger passen noch in diese Sammelstation
export const platzIn = (s, baute) => Math.max(0, koennen(s).platz - (baute.traeger ?? 0));

export function unterwegs(s) {
  const u = { erz: 0, kohle: 0, block: 0, traeger: 0, eisen: 0 };
  for (const b of s.baender) for (const w of b.ware) u[w.art]++;
  for (const b of s.bauten) if (b.hand) u[b.hand] += b.menge ?? 1;
  return u;
}

// Nimmt etwas von der Station, wenn dort etwas liegt und es am Ziel gebraucht wird
const traegerlager = (s, von) => (von.art === 'sammel' ? von.baute : s.walzwerk);
function kannNehmen(s, k, u, { von, art }) {
  if (art === 'erz' || art === 'kohle') return s.ofen[art] + u[art] < Math.max(k.lager, k.ofen * 2);
  if (art === 'block') return von.baute.zustand === 'fertig' && s.walzwerk.bloecke + u.block < TISCH_VOLL;
  // Träger nimmt er immer. Ist die Sammelstation voll, wartet er damit, und das Band hält an
  return traegerlager(s, von).traeger > 0 && !fertig(s);
}
// Reihum: Die Quelle nach der letzten kommt zuerst dran, so wird jede Form geleert
function naechsterWeg(s, k, u, b, wege) {
  const ab = (b.weg ?? -1) + 1;
  return wege.map((_, i) => wege[(ab + i) % wege.length]).find((w) => kannNehmen(s, k, u, w)) ?? null;
}
// Für das Bild: Woher kommt, was er gerade trägt, oder wohin schwenkt er, um etwas zu holen?
export function schwenktZu(s, b) {
  const wege = wegeVonArm(s, b), jetzt = wege[b.weg] ?? wege[0] ?? null;
  return { von: (b.hand ? null : naechsterWeg(s, koennen(s), { erz: 0, kohle: 0, block: 0 }, b, wege)) ?? jetzt, nach: jetzt };
}

export function laufeTransport(s, dt) {
  const n = netz(s);
  if (!s.baender.length && !n.arme.length) return;
  const k = koennen(s);
  fliesse(s, dt, k, n.rinnen);
  for (const b of s.baender) {
    if (b.rinne) continue;
    const { dort, rein, weiter } = n.enden.get(b), ende = b.zellen.length - 1 + (rein ? HINEIN : 0);
    let vor = ende + BAND.abstand;
    for (const w of b.ware) {
      w.ort = Math.max(w.ort, Math.min(w.ort + k.band * dt, vor - BAND.abstand));
      vor = w.ort;
    }
    const kopf = b.ware[0];
    if (!kopf || kopf.ort < ende - 1e-6) continue;
    const st = dort.find((x) => NIMMT[x.art].includes(kopf.art));
    if (st ? gibAb(s, st, kopf.art) : weiter && (n.vor.get(weiter.band) === b ? legeAuf(weiter.band, -1, kopf.art) : legeAuf(weiter.band, weiter.i, kopf.art, b.zellen.at(-1)))) b.ware.shift();
  }
  if (!n.arme.length) return;
  const u = unterwegs(s);
  for (const { baute: b, wege } of n.arme) {
    b.rest = Math.max(0, (b.rest ?? 0) - dt * tempoAn(s, `baute-${b.id}`));
    if (b.rest > 0) continue;
    if (b.hand) {
      const w = wege[b.weg]?.art === b.hand ? wege[b.weg] : wege.find((x) => x.art === b.hand);
      const einsWeg = () => (w.station ? gibAb(s, w.station, w.art) : legeAuf(w.band, w.i, w.art));
      while (w && b.hand && einsWeg()) { b.menge = (b.menge ?? 1) - 1; if (b.menge <= 0) b.hand = null; }
      if (b.hand) continue; // der Rest folgt, sobald auf dem Band wieder Platz ist
    } else {
      const w = naechsterWeg(s, k, u, b, wege);
      if (!w) continue;
      if (w.art === 'block') Object.assign(w.von.baute, { zustand: 'leer', rest: 0 });
      else if (w.art === 'traeger') traegerlager(s, w.von).traeger -= 1;
      Object.assign(b, { hand: w.art, menge: 1, weg: wege.indexOf(w) });
      u[w.art]++;
    }
    b.rest = b.dauer = k.arm / 2;
  }
}

// ---------- Verlegen und aufheben ----------

const raster = (w) => Math.round(w / Z) * Z + 0; // + 0: aus -0 wird 0

// Hier hört ein Band im Freien auf, man kann es also verlängern
const loseBaender = (s) => { const { enden } = netz(s); return s.baender.filter((b) => !enden.get(b).dort.length && !enden.get(b).weiter); };
export const stueckPreis = (rinne) => (rinne ? RINNE.preis : BAND.preis);
const nebeneinander = (a, b) => Math.abs(weit(a, b) - Z) < 1e-6;
export const armBei = (s, c) => s.bauten.find((b) => b.art === 'greifarm' && weit(c, [b.x, b.z]) <= GREIFARM.weit) ?? null;

// Was fährt auf einem Band, das hier anfängt? null, wenn es noch niemand weiß
function artenAb(s, c) {
  const arten = s.bauten.filter((b) => b.art === 'greifarm' && weit(c, [b.x, b.z]) <= GREIFARM.weit).flatMap((b) => quellenBei(s, b.x, b.z).map((st) => GIBT[st.art]));
  return arten.length ? arten : null;
}
export const artenBeimZiehen = (s) => (s.bandbau?.von ? artenAb(s, s.bandbau.band?.zellen[0] ?? s.bandbau.von) : null);

// Das nächste freie Bandstück zu dem Punkt, auf den man zeigt. Neben Greifarmen rastet es gern ein.
// ende: Zeigt man auf eine Station, ist es das vor ihrem nächsten freien Eingang. null, wenn dort nirgends Platz ist
export function bandZelle(s, x, z, ende = false) {
  if (ende && !s.bandbau?.rinne) {
    const arten = artenBeimZiehen(s);
    const eingaenge = alleStationen(s).filter((st) => NIMMT[st.art] && (!arten || NIMMT[st.art].some((art) => arten.includes(art)))).flatMap((st) => {
      const anStation = abstandZu(st, x, z).d;
      return st.rein.map((e) => ({ c: e.zelle, d: weit(e.zelle, [x, z]), gemeint: anStation < 0.5 || weit(e.zelle, [x, z]) < 0.7 }));
    }).filter((e) => e.gemeint && (zelleFrei(s, ...e.c) || (s.bandbau?.von && gleich(e.c, s.bandbau.von)))).sort((a, b) => a.d - b.d);
    if (eingaenge.length) return eingaenge[0].c;
  }
  let beste = null, wert = Infinity;
  const arme = ende ? [] : s.bauten.filter((b) => b.art === 'greifarm');
  for (let i = -4; i <= 4; i++) for (let j = -4; j <= 4; j++) {
    const c = [raster(x) + i * Z, raster(z) + j * Z], d = weit(c, [x, z]);
    if (d > 1.9 || d - 0.5 >= wert) continue;
    const w = d - (arme.some((a) => weit(c, [a.x, a.z]) <= GREIFARM.weit) ? 0.5 : 0);
    // Zeigt man auf das Ende des eigenen Bandes oder dorthin, wo man abzweigt, bleibt es dabei
    if (w < wert && (zelleFrei(s, ...c) || (ende && s.bandbau?.von && gleich(c, s.bandbau.von)))) { beste = c; wert = w; }
  }
  return beste;
}
// Liegt auf diesem Stück eine Gießrinne? Dann kann dort ein Ast anfangen
const aufRinne = (s, c) => s.baender.some((b) => b.rinne && b.zellen.some((d) => gleich(c, d)));
// Wo ein Band anfängt: Zeigt man auf ein loses Ende, geht es dort weiter. Eine Gießrinne beginnt vorn am Ofen oder zweigt von einer anderen ab.
// { zelle, band (nur am losen Ende), rinne } oder null
export function bandAnfang(s, x, z) {
  const rinne = !!s.bandbau?.rinne, lose = loseBaender(s).filter((b) => !!b.rinne === rinne);
  if (rinne) {
    // Das nächste Stück zählt: Am Ende geht es weiter, an jedem anderen zweigt man ab
    const nah = s.baender.filter((b) => b.rinne).flatMap((band) => band.zellen.map((c, i) => ({ c, band: i === band.zellen.length - 1 && lose.includes(band) ? band : null, d: weit(c, [x, z]) }))).filter((e) => e.d < (e.band ? 0.45 : 0.4)).sort((a, b) => a.d - b.d)[0];
    const zelle = nah?.c ?? ausgussBei(s, x, z);
    return zelle && { zelle, band: nah?.band ?? null, rinne };
  }
  const nah = lose.map((band) => ({ band, zelle: band.zellen.at(-1), d: weit(band.zellen.at(-1), [x, z]) })).filter((e) => e.d < 0.75).sort((a, b) => a.d - b.d)[0];
  if (nah) return { zelle: nah.zelle, band: nah.band, rinne };
  const zelle = bandZelle(s, x, z);
  return zelle && { zelle, band: null };
}
// Man legt gerade eine Rinne und zeigt auf eine andere Stelle, an der eine anfangen kann: ein Klick, und es geht dort weiter
export function neuerAnfang(s, x, z) {
  if (!s.bandbau?.rinne || !s.bandbau.von) return null;
  const hier = bandHier(s, [x, z], 0)?.band.rinne, amOfen = abstandZu(anlage(s, 'ofen'), x, z).d < 0.05, neu = hier || amOfen ? bandAnfang(s, x, z) : null;
  return neu && !gleich(neu.zelle, s.bandbau.von) ? neu : null;
}

// Sucht den Weg für ein Band: kurz und mit wenigen Ecken, um alles herum. In einen Eingang führt es möglichst gerade hinein.
// band: das Band, das dabei länger wird. Dann ist „von“ sein letztes Stück und schon bezahlt.
// geht: Es kann verlegt werden. preis: was es kostet. grund: warum es nicht geht (weg, geld, kurz).
// rein: Es endet an einem Eingang, das ist dort die Richtung nach außen
const RICHTUNGEN = [[1, 0], [0, 1], [-1, 0], [0, -1]];
const nr = (c) => `${Math.round(c[0] / Z)},${Math.round(c[1] / Z)}`;
export function bandWeg(s, von, bis, band = null, rinne = !!band?.rinne) {
  if (!von || !bis) return { zellen: von ? [von] : [], geht: false, grund: 'weg' };
  const liegt = !!band || (rinne && aufRinne(s, von)); // das erste Stück gibt es schon
  if (gleich(von, bis) && liegt) return { zellen: [von], geht: false, grund: 'kurz' };
  const rein = rinne ? null : eingangBei(alleStationen(s), bis), hinein = rein ? RICHTUNGEN.findIndex(([dx, dz]) => dx === -rein.n[0] && dz === -rein.n[1]) : -1;
  const z = band?.zellen ?? [], start = z.length > 1 ? RICHTUNGEN.findIndex(([dx, dz]) => gleich([z.at(-2)[0] + dx * Z, z.at(-2)[1] + dz * Z], von)) : -1;
  const zellen = gleich(von, bis) ? [von] : (hinein >= 0 && sucheWeg(s, von, bis, start, hinein)) || sucheWeg(s, von, bis, start);
  if (!zellen) return { zellen: [von, bis], geht: false, grund: 'weg' };
  const preis = (zellen.length - (liegt ? 1 : 0)) * stueckPreis(rinne), geht = preis <= s.geld;
  return { zellen, preis, geht, grund: geht ? null : 'geld', rein: rein?.n ?? null };
}
// start: Richtung, in der das Band schon läuft. hinein: In dieser Richtung muss es ankommen (sonst -1)
function sucheWeg(s, von, bis, start = -1, hinein = -1) {
  const frei = new Map(), ziel = nr(bis);
  const istFrei = (c) => { const k = nr(c); if (!frei.has(k)) frei.set(k, zelleFrei(s, ...c)); return frei.get(k); };
  const faecher = [[{ c: von, r: start, vor: null }]], fertig = new Set();
  for (let kosten = 0; kosten < faecher.length && kosten < 400; kosten++) {
    for (const k of faecher[kosten] ?? []) {
      const id = `${nr(k.c)},${k.r}`;
      if (fertig.has(id)) continue;
      fertig.add(id);
      if (nr(k.c) === ziel) {
        if (hinein >= 0 && k.r !== hinein) continue;
        const zellen = [];
        for (let p = k; p; p = p.vor) zellen.unshift(p.c);
        return zellen;
      }
      RICHTUNGEN.forEach(([dx, dz], r) => {
        const c = [k.c[0] + dx * Z, k.c[1] + dz * Z];
        if (!istFrei(c)) return;
        (faecher[kosten + 2 + (k.r >= 0 && k.r !== r ? 3 : 0)] ??= []).push({ c, r, vor: k });
      });
    }
  }
  return null;
}

// Beim Ziehen: { von: Stelle, an der es weitergeht (null: noch nicht angefangen), band: das Band, das dort endet, rinne: Es ist eine Gießrinne }
export function beginneBand(s, rinne = false) {
  if (s.bau || s.bandbau || !darfBand(s)) return false;
  s.bandbau = { von: null, band: null, rinne: rinne && darfRinne(s) };
  s.arbeit = null;
  return true;
}
// Band oder Rinne: wechseln, ohne aufzuhören
export function wechsleBand(s, rinne = !s.bandbau?.rinne) {
  if (!s.bandbau || !darfRinne(s) || s.bandbau.rinne === rinne) return false;
  s.bandbau = { von: null, band: null, rinne };
  return true;
}
export function setzeAnfang(s, anfang) { if (s.bandbau && anfang) Object.assign(s.bandbau, { von: anfang.zelle, band: anfang.band, rinne: !!anfang.rinne }); }

// Verlegt das Stück bis dorthin. Danach geht es am Ende gleich weiter, außer das Band ist schon am Ziel.
// anBand: Man zeigt auf ein anderes Band, dort soll dieses enden
export function legeBand(s, von, bis, anBand = false) {
  let band = s.bandbau?.band ?? null;
  const rinne = !!s.bandbau?.rinne, weg = bandWeg(s, von, bis, band, rinne);
  if (!weg.geht) return false;
  s.geld -= weg.preis;
  if (band) band.zellen.push(...weg.zellen.slice(1));
  else s.baender.push(band = { id: s.naechsteId++, zellen: rinne && aufRinne(s, von) ? weg.zellen.slice(1) : weg.zellen, ware: [], ...(rinne ? { rinne } : {}) });
  s.umbau++;
  const { dort, weiter } = netz(s).enden.get(band);
  s.bandbau = dort.length || (anBand && weiter) ? null : { von: band.zellen.at(-1), band, rinne };
  s.ereignisse.push({ typ: 'hingestellt', geld: -weg.preis });
  return true;
}

// Nimmt beim Verlegen das letzte Stück wieder weg
export function nimmZurueck(s) {
  const { band, von, rinne } = s.bandbau ?? {};
  if (!band) { s.bandbau = von ? { von: null, band: null, rinne } : null; return; }
  s.bandbau = null;
  hebeBandAuf(s, band, band.zellen.length - 1);
  s.bandbau = s.baender.includes(band) ? { von: band.zellen.at(-1), band, rinne } : { von: null, band: null, rinne };
}

// Nimmt ein Band auf, ganz oder ab einem Stück bis zum Ende. Das Geld kommt zurück, und was darauf lag, geht nicht verloren
export function hebeBandAuf(s, band, ab = 0) {
  const i = s.baender.indexOf(band);
  if (i < 0 || s.bau || s.bandbau) return false;
  const preis = (band.zellen.length - ab) * stueckPreis(band.rinne), weg = (w) => w.ort > ab - 1 + 1e-6;
  for (const w of band.ware) if (weg(w)) rette(s, w.art);
  if (ab > 0) { band.ware = band.ware.filter((w) => !weg(w)); band.zellen.length = ab; } else s.baender.splice(i, 1);
  s.geld += preis;
  s.umbau++;
  s.ereignisse.push({ typ: 'aufgehoben', geld: preis });
  return true;
}

// Das nächste Bandstück an dieser Stelle: { band, nr (das wievielte), d }. Ohne Angabe da, wo die Figur steht
export function bandHier(s, stelle = [s.figur.x, s.figur.z], reichweite = 0.8) {
  let nah = null, d = reichweite;
  for (const band of s.baender) band.zellen.forEach((c, i) => { const w = weit(c, stelle) - Z / 2; if (w < d) { d = w; nah = { band, nr: i }; } });
  return nah && { ...nah, d };
}

// Was beim Ziehen unten im Bild steht. zelle: worauf man zeigt. weg: aus bandWeg, sobald der Anfang feststeht
export function bandText(s, zelle, weg) {
  const { von, band, rinne } = s.bandbau;
  if (!von) {
    if (!zelle) return rinne ? 'Fang vorn am Ofen an oder an einer Rinne' : 'Hier ist kein Platz';
    const lose = loseBaender(s).find((b) => !!b.rinne === rinne && gleich(b.zellen.at(-1), zelle));
    if (lose) return rinne ? 'Hier die Gießrinne verlängern' : 'Hier das Band verlängern';
    if (rinne) return aufRinne(s, zelle) ? 'Hier abzweigen' : 'Hier die Gießrinne anfangen';
    if (armBei(s, zelle)) return 'Hier am Greifarm anfangen';
    return anOfen(s, ...zelle, 0.8) ? ohneRinne(s) : 'Hier anfangen (noch ohne Greifarm)';
  }
  if (weg.neu) return aufRinne(s, zelle) ? 'Hier abzweigen' : 'Hier noch eine Gießrinne anfangen';
  if (weg.grund === 'kurz') return 'Klick aufs nächste Stück';
  if (weg.grund === 'weg') return 'Hier ist kein Weg frei';
  if (weg.grund === 'geld') return `Kostet ${weg.preis}. Dir fehlen noch ${weg.preis - s.geld}`;
  if (rinne) {
    const n = formenAn(s, [...(band?.zellen.slice(0, -1) ?? []), ...weg.zellen]).length;
    return `Rinne bis hier: kostet ${weg.preis}, ${n ? `füllt ${n === 1 ? 'eine Form' : `${n} Formen`}` : 'noch keine Form daneben'}`;
  }
  const rein = eingangBei(alleStationen(s), zelle), anBand = s.baender.some((b) => b !== band && !b.rinne && b.zellen.some((c) => nebeneinander(c, zelle)));
  return `Bis ${ZUM[rein?.st.art] ?? (anBand ? 'zum anderen Band' : 'hier')}: kostet ${weg.preis}`;
}
