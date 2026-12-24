// Förderbänder und Greifarme: verlegen, aufheben und alles, was darauf fährt
//
// Ein Band ist eine Reihe von Bandstücken im Raster. ware[0] ist am weitesten vorn,
// „ort“ zählt in Bandstücken ab dem Anfang. Am Ende fällt alles in die Station daneben oder auf das nächste Band.
// Ein Greifarm nimmt nur etwas, wenn es auch irgendwo ankommt und dort gebraucht wird. So staut sich nichts.

import { BAND } from '../daten/werte.js';
import { TURMTEILE } from '../daten/turm.js';
import { darfBand, koennen } from './ausbau.js';
import { GIBT, NUR_KELLE, alleStationen, amOfen, quellenBei, rette, zelleFrei } from './bauen.js';
import { abstandZu } from './bewegung.js';
import { platziere } from './turmbau.js';

export const NIMMT = { ofen: ['erz', 'kohle'], walzwerk: ['block'], seilzug: ['traeger'] };
const ZUM = { ofen: 'zum Ofen', walzwerk: 'zum Walzwerk', seilzug: 'zum Seilzug' };
export const zumZiel = (art) => ZUM[Object.keys(NIMMT).find((st) => NIMMT[st].includes(art))];
const ENDE_NAH = 0.8, ARM_WEIT = 1; // so weit reichen das Bandende und der Greifarm
const TISCH_VOLL = 8; // Blöcke, die am Walzwerk warten dürfen
const Z = BAND.zelle;
const weit = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);

// ---------- Wer ist mit wem verbunden? ----------

const gemerkt = new WeakMap(); // ändert sich nur beim Umbauen
function netz(s) {
  const alt = gemerkt.get(s);
  if (alt && alt.bauten === s.bauten && alt.n === s.bauten.length && alt.baender === s.baender && alt.m === s.baender.length && alt.umbau === s.umbau) return alt;
  const stationen = alleStationen(s);
  const ziele = (x, z, max) => stationen.filter((st) => NIMMT[st.art]).map((st) => ({ st, d: abstandZu(st, x, z).d })).filter((e) => e.d <= max).sort((a, b) => a.d - b.d).map((e) => e.st);
  const enden = new Map();
  for (const b of s.baender) {
    const ende = b.zellen.at(-1), dort = ziele(...ende, ENDE_NAH);
    // Kein Ziel in der Nähe: Führt ein anderes Band weiter?
    let weiter = null;
    for (const o of s.baender) if (o !== b) o.zellen.forEach((c, i) => { const d = weit(c, ende); if (d < Z * 1.1 && (!weiter || i < weiter.i)) weiter = { band: o, i }; });
    enden.set(b, { dort, weiter });
  }
  const n = { bauten: s.bauten, n: s.bauten.length, baender: s.baender, m: s.baender.length, umbau: s.umbau, enden, arme: [], vor: new Map() };
  // Setzt ein Band genau am Anfang eines anderen an, fahren die Waren dort ohne Sprung weiter
  for (const [b, { dort, weiter }] of enden) if (!dort.length && weiter?.i === 0 && !n.vor.has(weiter.band)) n.vor.set(weiter.band, b);
  const fuehrt = (b, art, tiefe = 0) => { const e = enden.get(b); return e.dort.some((st) => NIMMT[st.art].includes(art)) || (!!e.weiter && tiefe < 12 && fuehrt(e.weiter.band, art, tiefe + 1)); };
  for (const b of s.bauten) {
    if (b.art !== 'greifarm') continue;
    const wege = [];
    for (const von of quellenBei(s, b.x, b.z)) {
      const art = GIBT[von.art];
      const station = ziele(b.x, b.z, ARM_WEIT).find((st) => st.schluessel !== von.schluessel && NIMMT[st.art].includes(art));
      if (station) { wege.push({ von, art, station, nach: [station.x, station.z] }); continue; }
      const stellen = s.baender.filter((o) => fuehrt(o, art)).flatMap((band) => band.zellen.map((c, i) => ({ band, i, nach: c, d: weit(c, [b.x, b.z]) }))).filter((c) => c.d <= ARM_WEIT).sort((x, y) => x.d - y.d);
      if (stellen.length) wege.push({ von, art, ...stellen[0] });
    }
    n.arme.push({ baute: b, wege });
  }
  // Was der Spieler nicht mehr selbst machen muss
  n.allein = { formen: new Set() };
  for (const w of n.arme.flatMap((a) => a.wege)) if (w.art === 'block') n.allein.formen.add(w.von.baute); else n.allein[w.art] = true;
  n.hinweise = hinweiseFuer(s, n);
  gemerkt.set(s, n);
  return n;
}
// Bänder, auf die nichts gelegt wird: Was fehlt noch?
function hinweiseFuer(s, n) {
  const aus = [], gespeist = new Set([...n.enden.values()].map((e) => e.weiter?.band));
  for (const w of n.arme.flatMap((a) => a.wege)) gespeist.add(w.band);
  for (const b of s.baender) {
    if (gespeist.has(b)) continue;
    const arm = n.arme.find((a) => !a.wege.length && b.zellen.some((c) => weit(c, [a.baute.x, a.baute.z]) <= ARM_WEIT));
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
// Die Nachbarn eines Bandes: das Bandstück davor und das danach, wenn dort ein anderes Band anschließt
export function anschlussVon(s, band) {
  const n = netz(s), { dort, weiter } = n.enden.get(band);
  return { vor: n.vor.get(band)?.zellen.at(-1) ?? null, nach: !dort.length && weiter ? weiter.band.zellen[weiter.i] : null, seitlich: !dort.length && weiter?.i > 0 ? weiter : null };
}
export const laeuftAllein = (s) => netz(s).allein;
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
  if (st.art === 'seilzug') { if (s.platziert >= TURMTEILE.length) return false; platziere(s, 1); }
  else if (st.art === 'ofen') s.ofen[art] += 1;
  else s.walzwerk.bloecke += 1;
  s.ereignisse.push({ typ: 'angekommen', art, station: st });
  return true;
}

export function unterwegs(s) {
  const u = { erz: 0, kohle: 0, block: 0, traeger: 0 };
  for (const b of s.baender) for (const w of b.ware) u[w.art]++;
  for (const b of s.bauten) if (b.hand) u[b.hand]++;
  return u;
}

// Nimmt etwas von der Station, wenn dort etwas liegt und es am Ziel gebraucht wird
function nimmVon(s, k, u, { von, art }) {
  if (art === 'erz' || art === 'kohle') return s.ofen[art] + u[art] < k.ofen * 2 + 2;
  if (art === 'block') {
    if (von.baute.zustand !== 'fertig' || s.walzwerk.bloecke + u.block >= TISCH_VOLL) return false;
    Object.assign(von.baute, { zustand: 'leer', rest: 0 });
    return true;
  }
  if (!s.walzwerk.traeger || s.platziert + u.traeger >= TURMTEILE.length) return false;
  s.walzwerk.traeger -= 1;
  return true;
}

export function laufeTransport(s, dt) {
  const n = netz(s);
  if (!s.baender.length && !n.arme.length) return;
  for (const b of s.baender) {
    let vor = b.zellen.length - 1 + BAND.abstand;
    for (const w of b.ware) {
      w.ort = Math.max(w.ort, Math.min(w.ort + BAND.tempo * dt, vor - BAND.abstand));
      vor = w.ort;
    }
    const kopf = b.ware[0];
    if (!kopf || kopf.ort < b.zellen.length - 1 - 1e-6) continue;
    const { dort, weiter } = n.enden.get(b), st = dort.find((x) => NIMMT[x.art].includes(kopf.art));
    if (st ? gibAb(s, st, kopf.art) : weiter && (n.vor.get(weiter.band) === b ? legeAuf(weiter.band, -1, kopf.art) : legeAuf(weiter.band, weiter.i, kopf.art, b.zellen.at(-1)))) b.ware.shift();
  }
  if (!n.arme.length) return;
  const k = koennen(s), u = unterwegs(s);
  for (const { baute: b, wege } of n.arme) {
    b.rest = Math.max(0, (b.rest ?? 0) - dt);
    if (b.rest > 0) continue;
    if (b.hand) {
      const w = wege.find((x) => x.art === b.hand);
      if (!w || !(w.station ? gibAb(s, w.station, w.art) : legeAuf(w.band, w.i, w.art))) continue;
      b.hand = null;
    } else {
      const w = wege.find((x) => nimmVon(s, k, u, x));
      if (!w) continue;
      b.hand = w.art; b.weg = wege.indexOf(w);
      u[w.art]++;
    }
    b.rest = b.dauer = k.arm / 2;
  }
}

// ---------- Verlegen und aufheben ----------

const raster = (w) => Math.round(w / Z) * Z;

// Hier hört ein Band im Freien auf, man kann es also verlängern
const loseEnden = (s) => { const { enden } = netz(s); return s.baender.filter((b) => !enden.get(b).dort.length && !enden.get(b).weiter).map((b) => b.zellen.at(-1)); };
const nebeneinander = (a, b) => Math.abs(weit(a, b) - Z) < 1e-6;

// Das nächste freie Bandstück zu dem Punkt, auf den man zeigt. Es rastet neben Greifarmen und losen Enden (Anfang)
// und neben Stationen (Ende) gern ein. null, wenn dort nirgends Platz ist.
export function bandZelle(s, x, z, ende = false) {
  let beste = null, wert = Infinity;
  const arme = s.bauten.filter((b) => b.art === 'greifarm'), ziele = alleStationen(s).filter((st) => NIMMT[st.art]), lose = ende ? s.baender.map((b) => b.zellen[0]) : loseEnden(s);
  for (let i = -4; i <= 4; i++) for (let j = -4; j <= 4; j++) {
    const c = [raster(x) + i * Z, raster(z) + j * Z], d = weit(c, [x, z]);
    if (d > 1.9 || d - 0.5 >= wert) continue;
    const gern = ende ? ziele.some((st) => abstandZu(st, ...c).d <= ENDE_NAH) : arme.some((a) => weit(c, [a.x, a.z]) <= ARM_WEIT);
    const passend = gern || lose.some((e) => nebeneinander(e, c));
    const w = d - (passend ? 0.5 : 0);
    if (w < wert && zelleFrei(s, ...c)) { beste = c; wert = w; }
  }
  return beste;
}

// Sucht den Weg für ein Band: kurz und mit wenigen Ecken, um alles herum.
// geht: Es kann verlegt werden. preis: was es kostet. grund: warum es nicht geht (weg, geld, kurz)
const RICHTUNGEN = [[1, 0], [0, 1], [-1, 0], [0, -1]];
export function bandWeg(s, von, bis) {
  if (!von || !bis) return { zellen: von ? [von] : [], geht: false, grund: 'weg' };
  if (von[0] === bis[0] && von[1] === bis[1]) return { zellen: [von], geht: false, grund: 'kurz' };
  const nr = (c) => `${Math.round(c[0] / Z)},${Math.round(c[1] / Z)}`, frei = new Map();
  const istFrei = (c) => { const k = nr(c); if (!frei.has(k)) frei.set(k, zelleFrei(s, ...c)); return frei.get(k); };
  const faecher = [[{ c: von, r: -1, vor: null }]], fertig = new Set(), ziel = nr(bis);
  for (let kosten = 0; kosten < faecher.length && kosten < 400; kosten++) {
    for (const k of faecher[kosten] ?? []) {
      const id = `${nr(k.c)},${k.r}`;
      if (fertig.has(id)) continue;
      fertig.add(id);
      if (nr(k.c) === ziel) {
        const zellen = [];
        for (let p = k; p; p = p.vor) zellen.unshift(p.c);
        const preis = zellen.length * BAND.preis, geht = preis <= s.geld;
        return { zellen, preis, geht, grund: geht ? null : 'geld' };
      }
      RICHTUNGEN.forEach(([dx, dz], r) => {
        const c = [k.c[0] + dx * Z, k.c[1] + dz * Z];
        if (!istFrei(c)) return;
        (faecher[kosten + 2 + (k.r >= 0 && k.r !== r ? 3 : 0)] ??= []).push({ c, r, vor: k });
      });
    }
  }
  return { zellen: [von, bis], geht: false, grund: 'weg' };
}

export function beginneBand(s) {
  if (s.bau || s.bandbau || !darfBand(s)) return false;
  s.bandbau = { von: null };
  s.arbeit = null;
  return true;
}

export function legeBand(s, von, bis) {
  const weg = bandWeg(s, von, bis);
  if (!weg.geht) return false;
  s.geld -= weg.preis;
  s.baender.push({ id: s.naechsteId++, zellen: weg.zellen, ware: [] });
  s.bandbau = null;
  s.umbau++;
  s.ereignisse.push({ typ: 'hingestellt', geld: -weg.preis });
  return true;
}

// Das Geld für jedes Bandstück kommt zurück, und was darauf lag, geht nicht verloren
export function hebeBandAuf(s, band) {
  const i = s.baender.indexOf(band);
  if (i < 0 || s.bau || s.bandbau) return false;
  s.baender.splice(i, 1);
  const preis = band.zellen.length * BAND.preis;
  s.geld += preis;
  for (const w of band.ware) rette(s, w.art);
  s.umbau++;
  s.ereignisse.push({ typ: 'aufgehoben', geld: preis });
  return true;
}

// Das nächste Band an dieser Stelle. Ohne Angabe da, wo die Figur steht
export function bandHier(s, stelle = [s.figur.x, s.figur.z], reichweite = 0.8) {
  let nah = null, d = reichweite;
  for (const band of s.baender) for (const c of band.zellen) { const w = weit(c, stelle) - Z / 2; if (w < d) { d = w; nah = band; } }
  return nah && { band: nah, d };
}

// Wohin führt das Ende eines Bandes?
const stationAmEnde = (s, c) => alleStationen(s).filter((st) => NIMMT[st.art] && abstandZu(st, ...c).d <= ENDE_NAH)[0] ?? null;
export const armBei = (s, c) => s.bauten.find((b) => b.art === 'greifarm' && weit(c, [b.x, b.z]) <= ARM_WEIT) ?? null;

// Was beim Ziehen unten im Bild steht. von: der Anfang, wenn er schon feststeht. weg: aus bandWeg
export function bandText(s, von, zelle, weg) {
  if (!von) {
    if (!zelle) return 'Hier ist kein Platz';
    if (armBei(s, zelle)) return 'Hier am Greifarm anfangen';
    if (loseEnden(s).some((e) => nebeneinander(e, zelle))) return 'Hier das Band verlängern';
    return amOfen(...zelle, 0.8) ? NUR_KELLE : 'Hier anfangen (noch ohne Greifarm)';
  }
  if (weg.grund === 'kurz') return 'Bis zum Ziel ziehen';
  if (weg.grund === 'weg') return 'Hier ist kein Weg frei';
  if (weg.grund === 'geld') return `Kostet ${weg.preis}. Dir fehlen noch ${weg.preis - s.geld}`;
  const anBand = s.baender.some((b) => b.zellen.some((c) => nebeneinander(c, zelle)));
  return `Bis ${ZUM[stationAmEnde(s, zelle)?.art] ?? (anBand ? 'zum anderen Band' : 'hier')}: kostet ${weg.preis}`;
}
