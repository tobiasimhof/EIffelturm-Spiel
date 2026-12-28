// Förderbänder und Greifarme: verlegen, aufheben und alles, was darauf fährt
//
// Ein Band ist eine Reihe von Bandstücken im Raster. ware[0] ist am weitesten vorn,
// „ort“ zählt in Bandstücken ab dem Anfang. In eine Station führt es nur an einem ihrer Eingänge (rein in baustelle.js),
// sonst am Ende auf das nächste Band.
// Zweigt etwas ab, verteilen sich die Waren so, dass jede Station gleich viel bekommt. Wer wohin führt, steht in netz.js.
// Ein Greifarm nimmt nur etwas, wenn es auch irgendwo ankommt und dort gebraucht wird. So staut sich nichts.
// Auch eine Gießrinne ist so ein Band (rinne: true). Sie beginnt am Ofen oder an einer anderen Rinne, darauf fließt nur Eisen (rinne.js).

import { L } from '../daten/sprache.js';
import { BAND, BRUECKE, GREIFARM, RINNE } from '../daten/werte.js';
import { tempoAn } from './arbeiter.js';
import { darfBand, darfRinne, koennen } from './ausbau.js';
import { GIBT, alleStationen, anOfen, ohneRinne, quellenBei, rette, zelleFrei, zellenPruefer } from './bauen.js';
import { bodenHier, quelleAn, quellenOben, zieleOben } from './oben.js';
import { abstandZu } from './bewegung.js';
import { lagen, nebenBruecke, ohneHalbe, teil, uebergaenge } from './bruecke.js';
import { NIMMT, ZUM, bandZiele, eingangBei, herkunft, netz, setztAn, wegeVonArm } from './netz.js';
import { RICHTUNGEN, aufZelle, bodenVon, gleich, neben, nr, weit } from './raster.js';
import { ausgussBei, fliesse, formenAn } from './rinne.js';
import { legeEinen, mitGuete, nimmEinen } from './sorten.js';
import { fertig } from './turmbau.js';
import { inhaltVon } from './werke.js';

export { NIMMT, anschlussVon, armZuviel, bandHinweise, laeuftAllein, rinneVon, wegeVonArm, zumZiel } from './netz.js';

const HINEIN = 0.8; // so viele Bandstücke fahren die Waren am Eingang einer Station noch weiter
const TISCH_VOLL = 8; // Blöcke, die an einem Walzwerk warten dürfen
const Z = BAND.zelle;
const SCHLEIFE = 8; // so viele Halbschritte weiter darf ein Weg sein, damit er gerade in eine Station führt (wie BRUECKE.umweg)

// ---------- Fahren und umladen ----------

// Legt etwas auf ein Band, wenn dort gerade Platz ist. her: Von diesem Bandstück kommt es herüber
const platzAuf = (band, i) => !band.ware.some((w) => Math.abs(w.ort - i) < BAND.abstand);
function legeAuf(band, i, art, her = null, guete = 0) {
  if (!platzAuf(band, i)) return false;
  const stelle = band.ware.findIndex((w) => w.ort < i);
  band.ware.splice(stelle < 0 ? band.ware.length : stelle, 0, { art, ort: i, ...(her ? { her, ab: i } : {}), ...mitGuete(guete) });
  return true;
}

function gibAb(s, st, art, guete = 0) {
  if (art === 'traeger') { const lager = inhaltVon(s, st); if (platzIn(s, lager) < 1) return false; legeEinen(lager, guete); }
  else inhaltVon(s, st)[art === 'block' ? 'bloecke' : art] += 1;
  s.ereignisse.push({ typ: 'angekommen', art, station: st });
  return true;
}

// So viele Träger passen noch in diese Sammelstation oder in den Trog am Wasserrad
export const platzIn = (s, baute) => Math.max(0, koennen(s).platz - (baute.traeger ?? 0));
const fuerTraeger = (st) => st.art === 'sammel' || st.art === 'radunten';
const nimmtNoch = (s, st) => !fuerTraeger(st) || platzIn(s, inhaltVon(s, st)) >= 1;
// So viel fehlt einem Ofen oder Walzwerk noch, bis der Vorrat reicht. Hinein passt immer mehr
const fehltNoch = (s, k, st, art) => Math.max(0, art === 'block' ? TISCH_VOLL - inhaltVon(s, st).bloecke : Math.max(k.lager, k.ofen * 2) - inhaltVon(s, st)[art]);

// Wohin als Nächstes? Reihum, und zwar so, dass jede Station gleich viel bekommt: Ein Weg zu drei Stationen ist dreimal so oft dran
// wie einer zu einer. Jede Ware zählt für sich, sonst bekäme auf einem Band mit Erz und Kohle der eine Ofen nur Erz und der andere nur Kohle.
// Zuerst kommen Öfen dran, denen die Ware bald ausgeht (eilig), volle Stationen erst, wenn alle voll sind.
// frei: Ist dort gerade Platz? ausser: Von hier kommt es
function reihum(s, k, wege, art, frei, ausser = null) {
  const braucht = (st) => (fuerTraeger(st) ? nimmtNoch(s, st) : fehltNoch(s, k, st, art) > 0), eilt = (st) => st.art === 'ofen' && inhaltVon(s, st)[art] < k.ofen * 2;
  const alle = wege.map((w) => { const zu = w.zu.filter((st) => NIMMT[st.art].includes(art) && st.schluessel !== ausser); return { w, ganz: zu.length, offen: zu.filter(braucht).length, eilig: zu.filter(eilt).length }; }).filter((d) => d.ganz && frei(d.w));
  const zahl = ['eilig', 'offen'].find((z) => alle.some((d) => d[z])) ?? 'ganz', dran = alle.filter((d) => d[zahl]);
  if (!dran.length) return null;
  for (const { w, [zahl]: n } of dran) w.stand[art] = (w.stand[art] ?? 0) + n;
  const { w } = dran.reduce((a, b) => (b.w.stand[art] > a.w.stand[art] + 1e-9 ? b : a));
  w.stand[art] -= dran.reduce((n, d) => n + d[zahl], 0);
  return w;
}

export function unterwegs(s) {
  const u = { erz: 0, kohle: 0, block: 0, traeger: 0, eisen: 0 };
  for (const b of s.baender) for (const w of b.ware) u[w.art]++;
  for (const b of s.bauten) if (b.hand) u[b.hand] += b.menge ?? 1;
  return u;
}

// Dasselbe je Kreis (netz.js): Was ist gerade unterwegs, und zu welchen Öfen oder Walzwerken? Map: Kreis → Zahl
function unterwegsJe(n) {
  const u = new Map(), zaehle = (art, zu, menge) => { const kreis = art !== 'traeger' && n.kreisVon(art, zu); if (kreis) u.set(kreis, (u.get(kreis) ?? 0) + menge); };
  for (const [band, zu] of n.zuBand) for (const w of band.ware) zaehle(w.art, zu, 1);
  for (const { baute: b, wege } of n.arme) if (b.hand) zaehle(b.hand, (wege[b.weg]?.art === b.hand ? wege[b.weg] : wege.find((w) => w.art === b.hand))?.zu ?? [], b.menge ?? 1);
  return u;
}

// Nimmt etwas von der Station, wenn dort etwas liegt und es am Ziel gebraucht wird
function kannNehmen(s, k, u, n, { von, art, zu }) {
  // Träger nimmt er immer. Ist die Sammelstation voll, wartet er damit, und das Band hält an
  if (art === 'traeger') return inhaltVon(s, von).traeger > 0 && !fertig(s);
  if (art === 'block' && von.baute.zustand !== 'fertig') return false;
  const kreis = n.kreisVon(art, zu);
  return zu.some((st) => fehltNoch(s, k, st, art) > 0) && kreis.stationen.reduce((summe, st) => summe + fehltNoch(s, k, st, art), 0) > (u?.get(kreis) ?? 0);
}
// Reihum: Die Quelle nach der letzten kommt zuerst dran, so wird jede Form geleert
function naechsterWeg(s, k, u, n, b, wege) {
  const ab = (b.weg ?? -1) + 1;
  return wege.map((_, i) => wege[(ab + i) % wege.length]).find((w) => kannNehmen(s, k, u, n, w)) ?? null;
}
// Für das Bild: Woher kommt, was er gerade trägt, oder wohin schwenkt er, um etwas zu holen?
export function schwenktZu(s, b) {
  const wege = wegeVonArm(s, b), jetzt = wege[b.weg] ?? wege[0] ?? null;
  return { von: (b.hand ? null : naechsterWeg(s, koennen(s), null, netz(s), b, wege)) ?? jetzt, nach: jetzt && (jetzt.ziele[b.zu] ?? jetzt.ziele[0]) };
}

// Passt hinter diese Weiche noch etwas, ohne dass es sich bis auf sie zurückstaut? Dort soll nie etwas stehen bleiben, sonst bekämen
// auch die anderen Äste nichts mehr. Es zählt der Abschnitt bis zur nächsten Weiche. i: -1 am Anfang eines Astes
function passtDahinter(s, n, band, i) {
  const { rein } = n.enden.get(band), naechste = n.weichen.get(band)?.find((w) => w.i > i), ende = naechste?.i ?? band.zellen.length - 1 + (rein ? HINEIN : 0);
  const drauf = band.ware.filter((w) => (i < 0 || w.ort > i + 1e-6) && w.ort < ende + 1e-6).length;
  return (drauf + 1) * BAND.abstand <= ende - i + 1e-6 || (!drauf && !naechste && !!rein && nimmtNoch(s, rein.st));
}

export function laufeTransport(s, dt) {
  const n = netz(s);
  if (!s.baender.length && !n.arme.length) return;
  const k = koennen(s);
  fliesse(s, dt, k, n.rinnen);
  for (const b of s.baender) {
    if (b.rinne) continue;
    const { dort, rein, weiter } = n.enden.get(b), weichen = n.weichen.get(b) ?? [], letztes = b.zellen.length - 1, ende = letztes + (rein ? HINEIN : 0);
    // Aufs nächste Band: Setzt es genau hier an, geht es ohne Sprung weiter, sonst kommt es von der Seite dazu
    const an = weiter && setztAn(n, b), hinueber = (w) => !!weiter && legeAuf(weiter.band, an ? -1 : weiter.i, w.art, an ? null : b.zellen[letztes], w.guete);
    let vor = ende + BAND.abstand;
    for (const w of [...b.ware]) {
      const bis = vor - BAND.abstand;
      let ort = Math.max(w.ort, Math.min(w.ort + k.band * dt, bis));
      const weiche = weichen.find((x) => x.i >= w.ort - 1e-6 && x.i <= ort + 1e-6);
      if (weiche) {
        const { i, wege } = weiche, amEnde = i === letztes && !rein;
        const weg = reihum(s, k, wege, w.art, ({ ast }) => (ast ? platzAuf(ast, -1) && passtDahinter(s, n, ast, -1) : amEnde ? platzAuf(weiter.band, an ? -1 : weiter.i) : bis > i + 0.002 && passtDahinter(s, n, b, i)));
        if (weg?.ast || (weg && amEnde)) {
          if (weg.ast) legeAuf(weg.ast, -1, w.art, null, w.guete); else hinueber(w);
          b.ware.splice(b.ware.indexOf(w), 1);
          continue;
        }
        // Geradeaus: knapp hinter die Weiche, damit sie nicht noch einmal zählt. Ist nirgends Platz, wartet es davor
        ort = weg ? Math.min(Math.max(ort, i + 0.001), weichen.find((x) => x.i > i)?.i ?? Infinity) : Math.max(w.ort, i);
      }
      w.ort = vor = ort;
    }
    const kopf = b.ware[0];
    if (!kopf || kopf.ort < ende - 1e-6 || (!rein && weichen.at(-1)?.i === letztes)) continue;
    const st = dort.find((x) => NIMMT[x.art].includes(kopf.art));
    if (st ? gibAb(s, st, kopf.art, kopf.guete) : hinueber(kopf)) b.ware.shift();
  }
  // Oben fängt ein Band direkt an einer Sammelstation oder am Wasserrad an. Ist am Ende alles voll, füllt sich das Band und wartet
  for (const { st, wege } of n.quellen) {
    const von = inhaltVon(s, st), weg = von.traeger > 0 && !fertig(s) ? reihum(s, k, wege, 'traeger', ({ band }) => platzAuf(band, 0)) : null;
    if (weg) legeAuf(weg.band, 0, 'traeger', weg.her, nimmEinen(von));
  }
  if (!n.arme.length) return;
  const u = unterwegsJe(n), frei = (z) => (z.station ? nimmtNoch(s, z.station) : platzAuf(z.band, z.i));
  for (const { baute: b, wege } of n.arme) {
    b.rest = Math.max(0, (b.rest ?? 0) - dt * tempoAn(s, `baute-${b.id}`));
    if (b.rest > 0) continue;
    if (b.hand) {
      const w = wege[b.weg]?.art === b.hand ? wege[b.weg] : wege.find((x) => x.art === b.hand);
      while (w && b.hand) {
        // Ist dort inzwischen kein Platz mehr, nimmt er ein anderes seiner Bänder
        const vorher = w.ziele[b.zu] ?? w.ziele[0], ziel = frei(vorher) ? vorher : w.ziele.find(frei);
        if (!ziel) break;
        b.zu = w.ziele.indexOf(ziel);
        b.menge ??= 1;
        const guete = nimmEinen(b, 'menge');
        if (ziel.station) gibAb(s, ziel.station, b.hand, guete); else legeAuf(ziel.band, ziel.i, b.hand, null, guete);
        if (b.menge <= 0) b.hand = null;
      }
      if (b.hand) continue; // der Rest folgt, sobald auf dem Band wieder Platz ist
    } else {
      const w = naechsterWeg(s, k, u, n, b, wege);
      if (!w) continue;
      let guete = 0;
      if (w.art === 'block') Object.assign(w.von.baute, { zustand: 'leer', rest: 0 });
      else if (w.art === 'traeger') guete = nimmEinen(inhaltVon(s, w.von));
      Object.assign(b, { hand: w.art, menge: 0, weg: wege.indexOf(w), zu: Math.max(0, w.ziele.indexOf(reihum(s, k, w.ziele, w.art, frei, w.von.schluessel))) });
      legeEinen(b, guete, 'menge');
      const kreis = w.art !== 'traeger' && n.kreisVon(w.art, w.zu);
      if (kreis) u.set(kreis, (u.get(kreis) ?? 0) + 1);
    }
    b.rest = b.dauer = k.arm / 2;
  }
}

// ---------- Verlegen und aufheben ----------


// Hier hört ein Band im Freien auf, man kann es also verlängern
const loseBaender = (s) => { const { enden } = netz(s); return s.baender.filter((b) => !enden.get(b).dort.length && !enden.get(b).weiter); };
export const stueckPreis = (rinne) => (rinne ? RINNE.preis : BAND.preis);
const nebeneinander = (a, b) => Math.abs(weit(a, b) - Z) < 1e-6;
// Das Bandstück genau an dieser Stelle: { band, i } oder null. Führt dort eine Brücke hinüber, ist es das darunter
const stueckAuf = (s, c, rinne = false) => { for (const band of s.baender) if (!!band.rinne === rinne) { const i = band.zellen.findIndex((d, k) => gleich(c, d) && teil(band, k) !== 'oben'); if (i >= 0) return { band, i }; } return null; };
export const armBei = (s, c) => s.bauten.find((b) => b.art === 'greifarm' && weit(c, [b.x, b.z]) <= GREIFARM.weit) ?? null;

// Gehört dieses Band zu dem, das man gerade legt? Das eigene, alle davor und das, von dem man abzweigt
export function eigenes(s, band) {
  const { von, band: mein } = s.bandbau ?? {}, erstes = von && (mein ?? stueckAuf(s, von)?.band);
  return !!erstes && !erstes.rinne && herkunft(s, erstes).includes(band);
}
// Was fährt auf einem Band, das hier anfängt oder abzweigt? null, wenn es noch niemand weiß
function artenAb(s, c) {
  if (c[2]) return ['traeger']; // oben fährt nichts anderes
  const arten = s.bauten.filter((b) => b.art === 'greifarm' && weit(c, [b.x, b.z]) <= GREIFARM.weit).flatMap((b) => quellenBei(s, b.x, b.z).map((st) => GIBT[st.art]));
  return arten.length ? arten : null;
}
export function artenBeimZiehen(s) {
  const { von, band } = s.bandbau ?? {};
  if (!von) return null;
  const bisher = band ?? stueckAuf(s, von)?.band;
  return artenAb(s, bisher ? herkunft(s, bisher).at(-1).zellen[0] : von);
}

// Das nächste freie Bandstück zu dem Punkt, auf den man zeigt. Neben Greifarmen rastet es gern ein.
// ende: Zeigt man auf eine Station, ist es das vor ihrem nächsten freien Eingang. boden: oben im Turm (oben.js). null, wenn dort nirgends Platz ist
export function bandZelle(s, x, z, ende = false, boden = undefined) {
  const da = [x, z, boden], an = aufZelle(x, z, boden), frei = (c) => zelleFrei(s, ...c);
  if (boden && !ende) {
    // Oben fängt man direkt an einer Station an: auf sie zeigen reicht
    const nah = quellenOben(s).flatMap(({ st, anfaenge }) => anfaenge.filter((e) => e.zelle[2] === boden).map((e) => ({ c: e.zelle, d: weit(e.zelle, da), gemeint: abstandZu(st, x, z).d < 0.4 || weit(e.zelle, da) < 0.6 }))).filter((e) => e.gemeint && frei(e.c)).sort((a, b) => a.d - b.d)[0];
    if (nah) return nah.c;
  }
  if (ende && !s.bandbau?.rinne) {
    const arten = artenBeimZiehen(s);
    const eingaenge = (boden ? zieleOben(s) : alleStationen(s)).filter((st) => NIMMT[st.art] && st.boden === boden && (!arten || NIMMT[st.art].some((art) => arten.includes(art)))).flatMap((st) => {
      const anStation = abstandZu(st, x, z).d;
      return st.rein.map((e) => ({ c: e.zelle, d: weit(e.zelle, da), gemeint: anStation < 0.5 || weit(e.zelle, da) < 0.7 }));
    }).filter((e) => e.gemeint && (frei(e.c) || (s.bandbau?.von && gleich(e.c, s.bandbau.von)))).sort((a, b) => a.d - b.d);
    if (eingaenge.length) return eingaenge[0].c;
  }
  // Zeigt man auf ein anderes Band, endet das eigene auf der Seite, von der es kommt
  const fremd = ende && s.bandbau?.von && !s.bandbau.rinne ? stueckAuf(s, an) : null;
  if (fremd && !eigenes(s, fremd.band) && !teil(fremd.band, fremd.i)) {
    const { von } = s.bandbau, c = fremd.band.zellen[fremd.i], daneben = RICHTUNGEN.map((r) => neben(c, ...r)).filter((o) => gleich(o, von) || frei(o)).sort((a, b) => weit(a, von) - weit(b, von));
    if (daneben.length) return daneben[0];
  }
  let beste = null, wert = Infinity;
  const arme = ende ? [] : s.bauten.filter((b) => b.art === 'greifarm');
  for (let i = -4; i <= 4; i++) for (let j = -4; j <= 4; j++) {
    const c = aufZelle(an[0] + i * Z, an[1] + j * Z, boden), d = weit(c, da);
    if (d > 1.9 || d - 0.5 >= wert) continue;
    const w = d - (arme.some((a) => weit(c, [a.x, a.z]) <= GREIFARM.weit) ? 0.5 : 0);
    // Zeigt man auf das Ende des eigenen Bandes oder dorthin, wo man abzweigt, bleibt es dabei
    if (w < wert && (frei(c) || (ende && s.bandbau?.von && gleich(c, s.bandbau.von)))) { beste = c; wert = w; }
  }
  return beste;
}
// Von welchem Stück zweigt man ab, wenn man hierhin zeigt? Auf einer Brücke und auf der Rampe vor Ofen und Walzwerk geht es nicht, dann ist es das Stück davor
function abzweigBei(s, x, z, boden) {
  const dort = lagen(s).get(nr(aufZelle(x, z, boden))), { band, i: genau } = [dort?.oben, dort?.unten].find((o) => o && !o.band.rinne) ?? {};
  if (!band) return null;
  const i = nebenBruecke(band, genau), rampe = i === band.zellen.length - 1 && netz(s).enden.get(band).rein?.st.rampe;
  return band.zellen[rampe ? i - 1 : i] ?? null;
}
// Wo ein Band anfängt: Zeigt man auf ein loses Ende, geht es dort weiter, auf jedem anderen Stück zweigt man ab. Eine Gießrinne beginnt vorn am Ofen.
// { zelle, band (nur am losen Ende), rinne } oder null
export function bandAnfang(s, x, z, boden = undefined) {
  const rinne = !!s.bandbau?.rinne, lose = loseBaender(s).filter((b) => !!b.rinne === rinne);
  if (rinne) {
    // Das nächste Stück zählt: Am Ende geht es weiter, an jedem anderen zweigt man ab
    const nah = s.baender.filter((b) => b.rinne).flatMap((band) => band.zellen.map((c, i) => ({ c, band: i === band.zellen.length - 1 && lose.includes(band) ? band : null, d: weit(c, [x, z]) }))).filter((e) => e.d < (e.band ? 0.45 : 0.4)).sort((a, b) => a.d - b.d)[0];
    const zelle = nah?.c ?? ausgussBei(s, x, z);
    return zelle && { zelle, band: nah?.band ?? null, rinne };
  }
  const nah = lose.map((band) => ({ band, zelle: band.zellen.at(-1), d: weit(band.zellen.at(-1), [x, z, boden]) })).filter((e) => e.d < 0.75).sort((a, b) => a.d - b.d)[0];
  const ast = abzweigBei(s, x, z, boden);
  if (nah && (!ast || nah.d < 0.45)) return { zelle: nah.zelle, band: nah.band, rinne };
  const zelle = ast ?? bandZelle(s, x, z, false, boden);
  return zelle && { zelle, band: null };
}
// Man legt gerade eine Rinne und zeigt auf eine andere Stelle, an der eine anfangen kann: ein Klick, und es geht dort weiter.
// Beim Förderband geht das auf dem eigenen Band und allen davor. Zeigt man auf ein fremdes, soll das eigene dort enden
export function neuerAnfang(s, x, z, boden = undefined) {
  if (!s.bandbau?.von) return null;
  if (!s.bandbau.rinne) {
    const hier = stueckAuf(s, aufZelle(x, z, boden))?.band, neu = hier && eigenes(s, hier) ? bandAnfang(s, x, z, boden) : null;
    return neu && !gleich(neu.zelle, s.bandbau.von) ? neu : null;
  }
  const hier = bandHier(s, [x, z], 0)?.band.rinne, neu = hier || anOfen(s, x, z, 0.05) ? bandAnfang(s, x, z) : null;
  return neu && !gleich(neu.zelle, s.bandbau.von) ? neu : null;
}

// Sucht den Weg für ein Band: kurz und mit wenigen Ecken, um alles herum. In einen Eingang führt es möglichst gerade hinein.
// band: das Band, das dabei länger wird. Dann ist „von“ sein letztes Stück und schon bezahlt.
// geht: Es kann verlegt werden. preis: was es kostet. grund: warum es nicht geht (weg, geld, kurz).
// rein: Es endet an einem Eingang, das ist dort die Richtung nach außen. hoch: So viele Stücke nach „von“ liegen auf einer Brücke, eine Liste.
// heben: Bänder, die dafür über eine Gießrinne hinauf müssen, [{ band, i }]. darum: warum es keine Brücke gibt, wenn man sie erwarten würde
export function bandWeg(s, von, bis, band = null, rinne = !!band?.rinne) {
  if (!von || !bis) return { zellen: von ? [von] : [], geht: false, grund: 'weg' };
  const liegt = !!band || !!stueckAuf(s, von, rinne); // das erste Stück gibt es schon
  if (gleich(von, bis) && liegt) return { zellen: [von], geht: false, grund: 'kurz' };
  const rein = rinne ? null : eingangBei(bandZiele(s), bis), hinein = rein ? RICHTUNGEN.findIndex(([dx, dz]) => dx === -rein.n[0] && dz === -rein.n[1]) : -1;
  const z = band?.zellen ?? [], start = z.length > 1 ? RICHTUNGEN.findIndex((r) => gleich(neben(z.at(-2), ...r), von)) : -1;
  const mehr = { rinne, band, ankunft: hinein, rampe: !!rein?.st.rampe };
  // Gerade hinein ist schöner, aber keine große Schleife wert
  const hin = hinein >= 0 && !gleich(von, bis) ? sucheWeg(s, von, bis, start, hinein, mehr) : null, kurz = hin && !hin.hoch.length ? null : gleich(von, bis) ? { zellen: [von], hoch: [], heben: [] } : sucheWeg(s, von, bis, start, -1, mehr);
  const weg = hin && (!kurz || hin.kosten <= kurz.kosten + SCHLEIFE) ? hin : kurz;
  // Geht es nicht oder nur weit außen herum, soll man wissen, warum dort keine Brücke entsteht
  const direkt = Math.round((Math.abs(von[0] - bis[0]) + Math.abs(von[1] - bis[1])) / Z) + 1, umweg = !weg || (!weg.hoch.length && weg.zellen.length > direkt + BRUECKE.umweg);
  const darum = umweg && !rinne ? uebergaenge(s, netz(s), rinne).warumNicht(von, bis, zellenPruefer(s)) : null;
  if (!weg) return { zellen: [von, bis], geht: false, grund: 'weg', darum };
  const { zellen, hoch, heben } = weg;
  const preis = (zellen.length - (liegt ? 1 : 0)) * stueckPreis(rinne), geht = preis <= s.geld;
  return { zellen, preis, geht, grund: geht ? null : 'geld', rein: rein?.n ?? null, hoch, heben, darum };
}
// start: Richtung, in der das Band schon läuft. hinein: In dieser Richtung muss es ankommen (sonst -1).
// Liegt etwas im Weg, das quer läuft, geht es mit einer Brücke darüber oder unter einer durch (bruecke.js).
// ankunft: die Richtung am Eingang, an dem es endet, rampe: Dort geht es hinauf. Beides verträgt sich nicht mit dem Ende einer Brücke
function sucheWeg(s, von, bis, start, hinein, { rinne, band, ankunft, rampe }) {
  const frei = new Map(), ziel = nr(bis), pruefe = zellenPruefer(s), ueber = uebergaenge(s, netz(s), rinne);
  const weiter = (c, r, n) => neben(c, ...RICHTUNGEN[r], n);
  const istFrei = (c) => { const k = nr(c); if (!frei.has(k)) frei.set(k, pruefe(c)); return frei.get(k); };
  // fest: Hier endet eine Brücke, es geht also nur geradeaus weiter. steil: Hier darf keine anfangen
  const amEnde = band && teil(band, band.zellen.length - 1) === 'hinunter';
  const faecher = [[{ c: von, r: start, vor: null, fest: amEnde, steil: band ? !ueber.auffahrt(band) : !istFrei(von) }]], fertig = new Set();
  // Hinüber: Danach kommt sofort wieder freier Boden. Dazwischen darf auch einmal eine Lücke sein
  const hinueber = (k, r) => {
    for (let n = 1, zuletzt = false; n <= ueber.lang + 1; n++) {
      const c = weiter(k.c, r, n), da = ueber.drueber(c, RICHTUNGEN[r]);
      if (!da && !istFrei(c)) return;
      if (!da && zuletzt) lege(k, c, r, n, { fest: true, steil: true, oben: true }, BRUECKE.umweg);
      zuletzt = da;
    }
  };
  // Darunter durch: So weit die Brücke reicht
  const darunter = (k, r) => {
    const heben = [];
    for (let n = 1; n < 40; n++) {
      const c = weiter(k.c, r, n), hier = ueber.drunter(c, RICHTUNGEN[r]);
      if (!hier) { if (n > 1 && istFrei(c)) lege(k, c, r, n, { heben }, heben.length * BRUECKE.umweg); return; }
      if (hier.heben) heben.push(hier.heben);
    }
  };
  let kosten = 0;
  const lege = (k, c, r, weit, mehr = null, umweg = 0) => (faecher[kosten + 2 * weit + umweg + (k.r >= 0 && k.r !== r ? 3 : 0)] ??= []).push({ c, r, vor: k, weit, ...mehr });
  for (; kosten < faecher.length && kosten < 400; kosten++) {
    for (const k of faecher[kosten] ?? []) {
      const id = `${nr(k.c)},${k.r},${!!k.fest}`;
      if (fertig.has(id)) continue;
      fertig.add(id);
      if (nr(k.c) === ziel) {
        if ((hinein >= 0 && k.r !== hinein) || (k.fest && k.vor && (rampe || (ankunft >= 0 && k.r !== ankunft)))) continue;
        const zellen = [], hoch = [], heben = [];
        for (let p = k; p; p = p.vor) {
          for (let n = 0; n < (p.weit ?? 1); n++) { zellen.unshift(weiter(p.c, p.r < 0 ? 0 : p.r, -n)); if (n && p.oben) hoch.push(zellen.length); }
          heben.push(...(p.heben ?? []));
        }
        // Gezählt wird ab „von“, bis hier stand es vom Ende her
        return new Set(zellen.map(nr)).size < zellen.length ? null : { zellen, hoch: hoch.map((n) => zellen.length - n).sort((a, b) => a - b), heben, kosten };
      }
      RICHTUNGEN.forEach((_, r) => {
        if (k.fest && k.r !== r) return;
        const c = weiter(k.c, r, 1);
        if (istFrei(c)) { lege(k, c, r, 1); return; }
        if (!ueber.liegt(c)) return;
        if ((k.r === r || k.r < 0) && !k.steil) hinueber(k, r); // auch gleich vom ersten Stück aus
        darunter(k, r);
      });
    }
  }
  return null;
}

// Beim Ziehen: { von: Stelle, an der es weitergeht (null: noch nicht angefangen), band: das Band, das dort endet, rinne: Es ist eine Gießrinne }
export function beginneBand(s, rinne = false) {
  if (s.bau || s.bandbau || !darfBand(s)) return false;
  s.bandbau = { von: null, band: null, rinne: rinne && darfRinne(s) && !bodenHier(s) }; // Gießrinnen gibt es nur unten
  s.arbeit = null;
  return true;
}
// Band oder Rinne: wechseln, ohne aufzuhören
export function wechsleBand(s, rinne = !s.bandbau?.rinne) {
  if (!s.bandbau || !darfRinne(s) || bodenHier(s) || s.bandbau.rinne === rinne) return false;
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
  const ast = !band && !!stueckAuf(s, von, rinne), schon = band ? band.zellen.length - 1 : ast ? -1 : 0; // so viele Stücke kommen davor
  s.geld -= weg.preis;
  if (band) band.zellen.push(...weg.zellen.slice(1));
  else s.baender.push(band = { id: s.naechsteId++, zellen: ast ? weg.zellen.slice(1) : weg.zellen, ware: [], ...(rinne ? { rinne } : ast ? { ab: weg.zellen[0] } : {}) });
  if (weg.hoch.length) band.hoch = [...(band.hoch ?? []), ...weg.hoch.map((i) => i + schon)];
  for (const { band: b, i } of weg.heben) b.hoch = [...(b.hoch ?? []), i].sort((x, y) => x - y);
  s.umbau++;
  haengeAn(s);
  const { dort, weiter } = netz(s).enden.get(band);
  s.bandbau = dort.length || (anBand && weiter) ? null : { von: band.zellen.at(-1), band, rinne };
  s.ereignisse.push({ typ: 'hingestellt', geld: -weg.preis });
  return true;
}

// Fängt ein Band ohne Greifarm genau neben einem anderen an, ist es ein Abzweig davon. Aber nur, wenn es das, was dort fährt, auch ans Ziel bringt
export function haengeAn(s) {
  for (const b of s.baender) {
    const n = netz(s), [a, c] = b.zellen;
    if (b.rinne || n.vor.has(b) || n.faehrt.has(b) || armBei(s, a) || quelleAn(s, a)) continue;
    // Am liebsten geradeaus. Fängt es mit der Auffahrt an, geht es nur so
    const zu = n.wegAb(b, 0), rundum = [...(c ? [aufZelle(2 * a[0] - c[0], 2 * a[1] - c[1], a[2])] : []), ...(teil(b, 0) ? [] : RICHTUNGEN.map((r) => neben(a, ...r)))];
    const an = rundum.map((o) => stueckAuf(s, o)).find((o) => o && o.band !== b && !teil(o.band, o.i) && n.faehrt.has(o.band) && zu.some((st) => NIMMT[st.art].includes(n.faehrt.get(o.band))) && !(o.i === o.band.zellen.length - 1 && n.enden.get(o.band).rein?.st.rampe));
    if (!an) continue;
    b.ab = [...an.band.zellen[an.i]];
    s.umbau++;
  }
}

// Nimmt beim Verlegen das letzte Stück wieder weg
export function nimmZurueck(s) {
  const { band, von, rinne } = s.bandbau ?? {};
  if (!band) { s.bandbau = von ? { von: null, band: null, rinne } : null; return; }
  s.bandbau = null;
  hebeBandAuf(s, band, band.zellen.length - 1);
  s.bandbau = s.baender.includes(band) ? { von: band.zellen.at(-1), band, rinne } : { von: null, band: null, rinne };
}

// Nimmt ein Band auf, ganz oder ab einem Stück bis zum Ende. Eine Brücke kommt dabei immer ganz weg. Das Geld kommt zurück, und was darauf lag, geht nicht verloren
export function hebeBandAuf(s, band, abhier = 0) {
  const i = s.baender.indexOf(band), ab = ohneHalbe(band, abhier);
  if (i < 0 || s.bau || s.bandbau) return false;
  const preis = (band.zellen.length - ab) * stueckPreis(band.rinne), weg = (w) => w.ort > ab - 1 + 1e-6;
  // Eisen fließt zurück in den Ofen, aus dem es kam
  const ofen = band.rinne && netz(s).rinnen.find((r) => r.band === band)?.ofen;
  for (const w of band.ware) if (weg(w)) { if (ofen) inhaltVon(s, ofen).fluessig++; else rette(s, w.art, bodenVon(band), w.guete); }
  if (ab > 0) { band.ware = band.ware.filter((w) => !weg(w)); band.zellen.length = ab; if (band.hoch) band.hoch = band.hoch.filter((k) => k < ab); } else s.baender.splice(i, 1);
  s.geld += preis;
  s.umbau++;
  s.ereignisse.push({ typ: 'aufgehoben', geld: preis });
  return true;
}

// Das nächste Bandstück an dieser Stelle: { band, nr (ab dem wievielten nimmt man es auf), d }. Ohne Angabe da, wo die Figur steht.
// Führt dort eine Brücke hinüber, ist es die Brücke. nur: nur diese Teile zählen (bruecke.js), zum Beispiel ['oben']
export function bandHier(s, stelle = [s.figur.x, s.figur.z, bodenHier(s)], reichweite = 0.8, nur = null) {
  let nah = null, d = reichweite;
  for (const band of s.baender) band.zellen.forEach((c, i) => {
    const w = weit(c, stelle) - Z / 2, t = teil(band, i);
    if ((nur && !nur.includes(t)) || (w >= d && !(t === 'oben' && w < d + 1e-6))) return;
    d = w; nah = { band, nr: i };
  });
  return nah && { band: nah.band, nr: ohneHalbe(nah.band, nah.nr), d };
}

// Was beim Ziehen unten im Bild steht. zelle: worauf man zeigt. weg: aus bandWeg, sobald der Anfang feststeht
export function bandText(s, zelle, weg) {
  const { von, band, rinne } = s.bandbau;
  if (!von) {
    if (!zelle) return rinne ? L('Fang vorn am Ofen an oder an einer Rinne') : L('Hier ist kein Platz');
    const lose = loseBaender(s).find((b) => !!b.rinne === rinne && gleich(b.zellen.at(-1), zelle));
    if (lose) return rinne ? L('Hier die Gießrinne verlängern') : L('Hier das Band verlängern');
    if (stueckAuf(s, zelle, rinne)) return L('Hier abzweigen');
    if (rinne) return L('Hier die Gießrinne anfangen');
    if (zelle[2]) { const q = quelleAn(s, zelle); return q ? L`Hier ${q.st.art === 'radoben' ? L('am Wasserrad') : L('an der Sammelstation')} anfangen` : L`Hier anfangen (noch ohne ${zelle[2] === 'buehne' ? L('Wasserrad') : L('Sammelstation')})`; }
    if (armBei(s, zelle)) return L('Hier am Greifarm anfangen');
    if (anOfen(s, ...zelle, 0.8)) return ohneRinne(s);
    // Knapp daneben: Wer hier klickt, wollte vielleicht abzweigen
    return s.baender.some((b) => !b.rinne && b.zellen.some((c) => weit(c, zelle) < 1.1)) ? L('Hier neu anfangen (Abzweigen: aufs Band klicken)') : L('Hier anfangen (noch ohne Greifarm)');
  }
  if (weg.neu) return !stueckAuf(s, zelle, rinne) ? L('Hier noch eine Gießrinne anfangen') : loseBaender(s).some((b) => gleich(b.zellen.at(-1), zelle)) && !rinne ? L('Hier das Band verlängern') : L('Hier abzweigen');
  if (weg.grund === 'kurz') return L('Klick aufs nächste Stück');
  if (weg.grund === 'weg') return L`Hier ist kein Weg frei${weg.darum ? `: ${weg.darum[0].toUpperCase()}${weg.darum.slice(1)}` : ''}`;
  if (weg.grund === 'geld') return L`Kostet ${weg.preis}. Dir fehlen noch ${weg.preis - s.geld}`;
  if (rinne) {
    const n = formenAn(s, [...(band?.zellen.slice(0, -1) ?? []), ...weg.zellen]).length;
    return L`Rinne bis hier: kostet ${weg.preis}, ${n ? L`füllt ${n === 1 ? L('eine Form') : L`${n} Formen`}` : L('noch keine Form daneben')}`;
  }
  const rein = eingangBei(bandZiele(s), zelle), anderes = !rein && s.baender.find((b) => b !== band && !b.rinne && b.zellen.some((c, i) => nebeneinander(c, zelle) && !teil(b, i)));
  // Erz darf auf das Band mit der Kohle und umgekehrt. Das errät man nicht
  const dort = anderes && netz(s).faehrt.get(anderes), hier = artenBeimZiehen(s), gemischt = NIMMT.ofen.includes(dort) && hier?.some((art) => art !== dort && NIMMT.ofen.includes(art));
  return L`Bis ${ZUM[rein?.st.art] ?? (anderes ? L('zum anderen Band') : L('hier'))}: kostet ${weg.preis}${gemischt ? L('. Erz und Kohle dürfen auf dasselbe Band') : ''}${weg.hoch?.length ? L(', mit Brücke') : weg.darum ? L`. Außen herum: ${weg.darum[0].toUpperCase()}${weg.darum.slice(1)}` : anderes && !gemischt ? L('. Zeig dahinter, dann gibt es eine Brücke') : ''}`;
}
