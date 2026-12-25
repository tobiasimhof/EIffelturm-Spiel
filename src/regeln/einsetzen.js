// Welcher Träger kommt wohin? Man schaut auf die weiße Struktur, und er rastet an der nächsten passenden Stelle ein.

import { TURMTEILE, pfeilerVon } from '../daten/turm.js';
import { pfeilerBei } from '../daten/baustelle.js';
import { EBENEN, GERUEST, darueber, ersteEbene } from '../daten/geruest.js';
import { REICHT } from '../daten/werte.js';
import { ebeneVon, stehtEbene } from './klettern.js';
import { naechsteTeile, offeneTeile, pfeilerFuer, pfeilerHier } from './turmbau.js';

const UNGEFAEHR = 0.6; // so weit (etwa 34 Grad) darf man daran vorbeischauen
const SPIEL = 0.35; // so viel näher als nötig führt der Pfeil heran

// Waagerechter Abstand von (x, z) zum Teil. Bei „griff“ reicht eines der beiden Enden
function abstand(t, x, z) {
  if (t.griff) return Math.min(...t.griff.map((g) => Math.hypot(g[0] - x, g[2] - z)));
  const [ax, , az] = t.von, dx = t.bis[0] - ax, dz = t.bis[2] - az, w = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
  return Math.hypot(ax + dx * w - x, az + dz * w - z);
}
const oben = (t) => Math.max(t.von[1], t.bis[1]);
const hochGenug = (t, y, spiel = 0) => oben(t) - y <= REICHT.hoch - spiel && y - oben(t) <= REICHT.tief - spiel;
export const erreicht = (f, nr) => hochGenug(TURMTEILE[nr], f.y ?? 0) && abstand(TURMTEILE[nr], f.x, f.z) <= REICHT.weit;

// Um welchen Winkel schaut man an diesem Teil vorbei?
function winkel(b, { von, bis }) {
  let gut = -1;
  for (let i = 0; i <= 4; i++) {
    const x = von[0] + ((bis[0] - von[0]) * i) / 4 - b.x, y = von[1] + ((bis[1] - von[1]) * i) / 4 - b.y, z = von[2] + ((bis[2] - von[2]) * i) / 4 - b.z;
    gut = Math.max(gut, (x * b.rx + y * b.ry + z * b.rz) / (Math.hypot(x, y, z) || 1e-6));
  }
  return Math.acos(Math.min(1, gut));
}
const mitte = (t) => t.von.map((w, i) => (w + t.bis[i]) / 2);

// Die Stelle am Turm, auf die man schaut, in der Form einer Station. teil: Nummer des Teils, das dort hinkommt.
// Kommt man nicht heran, steht in „grund“, warum. Ohne Blick gilt die nächste erreichbare
export function turmstelle(s, strahl = null) {
  if (s.hand?.art !== 'traeger') return null;
  const dran = naechsteTeile(s), f = s.figur, je = new Map();
  for (const nr of offeneTeile(s)) {
    const t = TURMTEILE[nr], d = abstand(t, f.x, f.z);
    if (d > 8) continue;
    const w = strahl ? winkel(strahl, t) : 0;
    if (w > UNGEFAEHR) continue;
    const wert = w + d * (strahl ? 0.03 : 1), alt = je.get(t.strang);
    if (!alt || wert < alt.wert) je.set(t.strang, { wert, nr: dran.get(t.strang), w });
  }
  const reihe = [...je.values()].sort((a, b) => a.wert - b.wert), nah = reihe.find((e) => erreicht(f, e.nr)), wahl = nah ?? reihe[0];
  if (!wahl || (!nah && (!strahl || wahl.w > 0.25))) return null;
  const t = TURMTEILE[wahl.nr], [x, y, z] = mitte(t);
  return { schluessel: 'turm', art: 'turm', x, z, h: y, b: 0.2, t: 0.2, teil: nah ? wahl.nr : null, grund: nah ? null : hochGenug(t, f.y ?? 0) ? 'weit' : oben(t) > (f.y ?? 0) ? 'hoch' : 'tief' };
}

// ---------- Der Weg dorthin, für Pfeil und Hinweis ----------

// Ein Umlauf auf dem Steg: Ort nach Weglänge und umgekehrt. Fängt vorn links an und läuft gegen den Uhrzeiger
const umfang = (b) => 2 * (b.x2 - b.x1 + b.z2 - b.z1);
export function punktAuf(b, u) {
  const w = b.x2 - b.x1, t = b.z2 - b.z1, U = umfang(b);
  u = ((u % U) + U) % U;
  if (u < w) return { x: b.x1 + u, z: b.z2 };
  if (u < w + t) return { x: b.x2, z: b.z2 - (u - w) };
  if (u < 2 * w + t) return { x: b.x2 - (u - w - t), z: b.z1 };
  return { x: b.x1, z: b.z1 + (u - 2 * w - t) };
}
export function stelleAuf(b, x, z) {
  const k = (v, a, e) => Math.min(e, Math.max(a, v)), w = b.x2 - b.x1, t = b.z2 - b.z1, px = k(x, b.x1, b.x2), pz = k(z, b.z1, b.z2);
  return [[Math.hypot(px - x, b.z2 - z), px - b.x1], [Math.hypot(b.x2 - x, pz - z), w + b.z2 - pz], [Math.hypot(px - x, b.z1 - z), w + t + b.x2 - px], [Math.hypot(b.x1 - x, pz - z), 2 * w + t + pz - b.z1]]
    .reduce((a, e) => (e[0] < a[0] ? e : a))[1];
}
// Der kürzere Weg von u nach v: positiv heißt weiter im Umlauf
export function wegAuf(b, u, v) { const U = umfang(b), d = (((v - u) % U) + U) % U; return d > U / 2 ? d - U : d; }

// Von welchen Ebenen aus kommt man an dieses Teil, und wo steht man dafür?
const PLAETZE = new Map();
export function standplaetze(nr) {
  if (PLAETZE.has(nr)) return PLAETZE.get(nr);
  const t = TURMTEILE[nr], aus = [], [x, , z] = mitte(t);
  if (hochGenug(t, 0, 0.05)) aus.push({ ebene: 0, x, z });
  for (const e of GERUEST) {
    if (!e.nr || !hochGenug(t, e.y, 0.05)) continue;
    let gut = null;
    for (const [px, , pz] of t.griff ?? [t.von, mitte(t), t.bis]) {
      // Lieber mitten auf dem Steg, sonst dicht an der Innenkante
      for (const bahn of [e.bahn, e.amTurm]) {
        const p = punktAuf(bahn, stelleAuf(bahn, px, pz)), d = abstand(t, p.x, p.z);
        if (!gut || (d < gut.d && gut.d > REICHT.weit - SPIEL)) gut = { ebene: e.nr, ...p, d };
      }
    }
    if (gut.d <= REICHT.weit - SPIEL) aus.push(gut);
  }
  PLAETZE.set(nr, aus);
  return aus;
}

// Wie weit man läuft: über Stege und Treppen von da, wo man steht, bis zu diesem Platz
const ABSATZ = 0.8; // von der Treppe bis auf die Mitte des Stegs
const TREPPEN = GERUEST.map((e) => {
  if (!e.nr) return null;
  const { fuss, kopf } = e.treppe, unten = GERUEST[e.unter].bahn;
  return { fuss, kopf, lang: Math.hypot(kopf[0] - fuss[0], kopf[1] - fuss[1]), kopfU: stelleAuf(e.bahn, ...kopf), fussU: unten ? stelleAuf(unten, ...fuss) : 0 };
});
export function wegBis(f, hier, p) {
  const { treppe } = hier, an = hier.nr || treppe ? GERUEST[hier.nr || hier.ueber].pfeiler : null, dort = p.ebene ? GERUEST[p.ebene].pfeiler : an ?? 0;
  if (an !== null && an !== dort) { // am anderen Pfeiler: erst ganz hinunter, dann hinüber
    const [x, z] = TREPPEN[ersteEbene(an)].fuss;
    return wegBis(f, hier, { ebene: 0, x, z }) + wegBis({ x, z }, { nr: 0, treppe: false }, p);
  }
  // Ab hier zählen die Ebenen nur an diesem Pfeiler: 0 ist der Boden, dann 1 bis 8
  const T = TREPPEN.slice(dort * EBENEN), bahn = (k) => GERUEST[dort * EBENEN + k].bahn, rundum = (k, a, b) => Math.abs(wegAuf(bahn(k), a, b));
  const nr = GERUEST[hier.nr].stufe, ziel = GERUEST[p.ebene].stufe, zu = ([x, z]) => Math.hypot(x - f.x, z - f.z), u = nr ? stelleAuf(bahn(nr), f.x, f.z) : 0;
  const start = nr ? punktAuf(bahn(nr), u) : f, neben = zu([start.x, start.z]); // so weit steht man neben der Mitte des Stegs
  const zuTreppe = (ort, v) => (!nr || zu(ort) < 1.2 ? zu(ort) : neben + rundum(nr, u, v) + ABSATZ);
  // vom Ende einer Treppe bis zum Platz, oder bis zur nächsten Treppe
  const letztes = (ebene, von, ort) => (ebene ? rundum(ebene, von, stelleAuf(bahn(ebene), p.x, p.z)) : Math.hypot(p.x - ort[0], p.z - ort[1]));
  let d = 0;
  if (ziel > nr) {
    d = treppe ? zu(T[nr + 1].kopf) : zuTreppe(T[nr + 1].fuss, T[nr + 1].fussU) + T[nr + 1].lang;
    for (let k = nr + 1; k < ziel; k++) d += rundum(k, T[k].kopfU, T[k + 1].fussU) + T[k + 1].lang + 2 * ABSATZ;
    return d + ABSATZ + letztes(ziel, T[ziel].kopfU);
  }
  if (ziel === nr) return treppe ? zu(T[nr + 1].fuss) + ABSATZ + letztes(nr, T[nr + 1].fussU, T[nr + 1].fuss) : neben + letztes(nr, u, [f.x, f.z]);
  d = treppe ? zu(T[nr + 1].fuss) + rundum(nr, T[nr + 1].fussU, T[nr].kopfU) + 2 * ABSATZ : zuTreppe(T[nr].kopf, T[nr].kopfU);
  for (let k = nr; k > ziel + 1; k--) d += T[k].lang + rundum(k - 1, T[k].fussU, T[k - 1].kopfU) + 2 * ABSATZ;
  return d + T[ziel + 1].lang + ABSATZ + letztes(ziel, T[ziel + 1].fussU, T[ziel + 1].fuss);
}

// Die nächste freie Stelle an dem Pfeiler, bei dem man gerade ist. ebene, x, z: dort stellt man sich hin. punkt: Darüber steht der Pfeil, bei anderen Ebenen erst an der Treppe
const zuletzt = new WeakMap(); // Spiel → Nummer des Teils: So springt der Pfeil nicht hin und her
export function zielAmTurm(s) {
  const f = s.figur, hier = ebeneVon(s);
  let ziel = null;
  for (const teil of naechsteTeile(s, pfeilerHier(s)).values()) for (const p of standplaetze(teil)) {
    if (p.ebene && !stehtEbene(s, p.ebene)) continue;
    const wert = wegBis(f, hier, p) - (zuletzt.get(s) === teil ? 1 : 0);
    if (!ziel || wert < ziel.wert) ziel = { ...p, teil, wert };
  }
  if (!ziel) return null;
  zuletzt.set(s, ziel.teil);
  const [x, y, z] = mitte(TURMTEILE[ziel.teil]);
  return { ...ziel, pfeiler: pfeilerVon(ziel.teil), ...zeigeWeg(hier, ziel.ebene, { x, y: y + 0.35, z }) };
}
// Ist das Ziel auf einer anderen Ebene, zeigt der Pfeil erst auf die Treppe dorthin. drueben: Es ist an einem anderen Pfeiler
function zeigeWeg(hier, ebene, punkt) {
  const drueben = !!hier.nr && pfeilerBei(punkt.x, punkt.z) !== GERUEST[hier.nr].pfeiler, hinauf = drueben ? -1 : Math.sign(GERUEST[ebene].stufe - GERUEST[hier.nr].stufe);
  if (hinauf > 0) { const nr = hier.nr ? hier.ueber : darueber(0, punkt.x, punkt.z), { treppe: t } = GERUEST[nr], drauf = hier.treppe && nr === hier.ueber, [px, pz] = drauf ? t.kopf : t.fuss; punkt = { x: px, y: (drauf ? t.y2 : t.y1) + 1, z: pz }; }
  if (hinauf < 0) { const { treppe: t } = GERUEST[hier.nr], [px, pz] = t.kopf; punkt = { x: px, y: t.y2 + 1, z: pz }; }
  return { punkt, hinauf, drueben };
}

// ---------- Welche Sammelstation liegt am günstigsten? ----------

// Hier steht man, um sie zu bedienen. Oben auf dem Steg dicht am Seil
export function platzVor({ x, z, dreh, ebene = 0 }) {
  if (!ebene) return { ebene, x, z };
  const a = GERUEST[ebene].aussen;
  return dreh === 3 ? { ebene, x: a.x1 + 0.3, z } : dreh === 1 ? { ebene, x: a.x2 - 0.3, z } : { ebene, x, z: dreh === 2 ? a.z1 + 0.3 : a.z2 - 0.3 };
}
// Der Weg zu einer Station oben am Turm, in derselben Form wie zielAmTurm
export function wegZu(s, baute) {
  const p = platzVor(baute);
  return { ...p, teil: null, ...zeigeWeg(ebeneVon(s), p.ebene, { x: baute.x, y: GERUEST[p.ebene].y + 1.6, z: baute.z }) };
}
// Von dort bis zur nächsten freien Stelle, an ihrem eigenen Pfeiler, solange dort gebaut wird. Ändert sich nur, wenn etwas eingesetzt oder umgestellt wird
const vonDort = new WeakMap();
export function bisZurBaustelle(s, baute) {
  const id = `${s.platziert}|${s.gesetzt.length}|${s.umbau}`;
  let alt = vonDort.get(s);
  if (alt?.id !== id) vonDort.set(s, alt = { id, wege: new Map() });
  if (!alt.wege.has(baute)) {
    const p = platzVor(baute), hier = { nr: p.ebene, treppe: false };
    let kurz = Infinity;
    for (const teil of naechsteTeile(s, pfeilerFuer(s, baute)).values()) for (const q of standplaetze(teil)) if (!q.ebene || stehtEbene(s, q.ebene)) kurz = Math.min(kurz, wegBis(p, hier, q));
    alt.wege.set(baute, kurz);
  }
  return alt.wege.get(baute);
}
// Es zählt der ganze Weg: hin und von dort weiter zur Baustelle
export function bestesLager(s, liste) {
  if (liste.length < 2) return liste[0] ?? null;
  const hier = ebeneVon(s), wert = new Map(liste.map((b) => [b, wegBis(s.figur, hier, platzVor(b)) + bisZurBaustelle(s, b)]));
  return liste.reduce((a, b) => (wert.get(b) < wert.get(a) ? b : a));
}
