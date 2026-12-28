// Welcher Träger kommt wohin? Man schaut auf die weiße Struktur, und er rastet an der nächsten passenden Stelle ein.

import { L } from '../daten/sprache.js';
import { SCHAFT, SCHAFT_TEILE, SCHRITTE, TURMTEILE, pfeilerVon } from '../daten/turm.js';
import { STOCK } from '../daten/spitze.js';
import { RUNDGANG, TUER, UM_DEN_TURM } from '../daten/aufzug.js';
import { TURM_MITTE, amPfeiler, istHinten, istRechts, pfeilerBei } from '../daten/baustelle.js';
import { EBENEN, ETAGEN, GERUEST, OBERSTE, STEGE_JE, UEBER, ebeneNr, ersteEbene } from '../daten/geruest.js';
import { REICHT } from '../daten/werte.js';
import { buehneRuht, haltHoehe, haltestellen, hatAufzug, inKabine, istOffen, kabineSteht, leiterAuf, leiternAuf } from './aufzug.js';
import { umgehe } from './bewegung.js';
import { spitzeWeg, stockHier } from './spitze.js';
import { ebeneVon, stehtEbene } from './klettern.js';
import { platzNeben, quer as querUeber, querLang } from './oben.js';
import { schaftDran, jePfeiler, naechsteTeile, offeneTeile, pfeilerFuer, pfeilerHier } from './turmbau.js';

const UNGEFAEHR = 0.6; // so weit (etwa 34 Grad) darf man daran vorbeischauen
const SPIEL = 0.35; // so viel näher als nötig führt der Pfeil heran

// Von wo bis wo reicht es? Im Schaft zählt das ganze Stück aus fünf Trägern
const enden = (t) => t.achse ?? [t.von, t.bis];
// Waagerechter Abstand von (x, z) zum Teil. Bei „griff“ reicht eines der beiden Enden
function abstand(t, x, z) {
  if (t.griff) return Math.min(...t.griff.map((g) => Math.hypot(g[0] - x, g[2] - z)));
  const [von, bis] = enden(t), [ax, , az] = von, dx = bis[0] - ax, dz = bis[2] - az, w = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
  return Math.hypot(ax + dx * w - x, az + dz * w - z);
}
const oben = (t) => Math.max(...enden(t).map((e) => e[1]));
const hochGenug = (t, y, spiel = 0) => oben(t) - y <= REICHT.hoch - spiel && y - oben(t) <= (t.tief ?? REICHT.tief) - spiel;
export const erreicht = (f, nr) => hochGenug(TURMTEILE[nr], f.y ?? 0) && abstand(TURMTEILE[nr], f.x, f.z) <= REICHT.weit;

// Um welchen Winkel schaut man an diesem Teil vorbei?
function winkel(b, t) {
  const [von, bis] = enden(t);
  let gut = -1;
  for (let i = 0; i <= 4; i++) {
    const x = von[0] + ((bis[0] - von[0]) * i) / 4 - b.x, y = von[1] + ((bis[1] - von[1]) * i) / 4 - b.y, z = von[2] + ((bis[2] - von[2]) * i) / 4 - b.z;
    gut = Math.max(gut, (x * b.rx + y * b.ry + z * b.rz) / (Math.hypot(x, y, z) || 1e-6));
  }
  return Math.acos(Math.min(1, gut));
}
const mitte = (t) => { const [von, bis] = enden(t); return von.map((w, i) => (w + bis[i]) / 2); };
const weitVon = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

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

// An einer Etage steht man am Ende des Bodens, der schon liegt
const ETAGENTEILE = [SCHRITTE[1], SCHRITTE[3]];
function aufDemArm(nr, t) {
  const etage = ETAGEN.find((_, i) => nr >= ETAGENTEILE[i].ab && nr < ETAGENTEILE[i].ab + ETAGENTEILE[i].je * 4);
  if (!etage) return [];
  const { ab, je, abschnitte } = ETAGENTEILE[etage.nr], pfeiler = pfeilerVon(nr), i = (nr - ab) % je, feld = abschnitte.findIndex((a) => i < a.bis);
  const [x, , z] = mitte(t), k = (v, von, bis) => Math.min(bis - 0.35, Math.max(von + 0.35, v));
  const arme = etage.arme.filter((e) => e.pfeiler === pfeiler && e.felder[feld - 1]); // an die ersten Felder reicht man vom Steg
  if (!arme.length) return [];
  const arm = arme.map((e) => ({ ...e, r: e.felder[feld - 1] })).map((e) => {
    const { r } = e, ende = (von, bis) => (e.hin > 0 ? bis - 0.35 : von + 0.35), p = e.laengs ? { x: k(x, r.x1, r.x2), z: ende(r.z1, r.z2) } : { x: ende(r.x1, r.x2), z: k(z, r.z1, r.z2) };
    return { ebene: ebeneNr(pfeiler, etage.stufe), ...p, d: abstand(t, p.x, p.z) };
  }).sort((p, q) => p.d - q.d)[0];
  return arm.d <= REICHT.weit - SPIEL ? [arm] : [];
}

// Im Schaft steht man auf dem Rundgang darunter, an der Wand, zu der das Stück gehört. Auf der zweiten Etage innen, da liegt überall Boden
// An der Spitze (stock): auf dem Stockwerk, das zu diesem Abschnitt gehört. Nur die dritte Etage selbst baut man noch vom letzten Rundgang aus
function amRundgang(nr, t) {
  const p = pfeilerVon(nr), x = SCHRITTE.findLast((y) => nr >= y.ab), nummer = x.ebenen.findIndex((bis) => (nr - x.ab) % x.je < bis), stock = x === SCHRITTE[4] ? null : x === SCHRITTE[5] ? nummer - 1 : 3;
  const k = stock === null ? nummer : SCHAFT.ebenen - 1, oben = stock >= 0 && stock !== null, r = oben ? STOCK[stock].r : k ? RUNDGANG[k].innen + 0.5 : SCHAFT.halb(0) - 0.95;
  // Von der Ecke vorn links aus gerechnet: a nach links, b nach vorn
  const [px, , pz] = t.griff ? t.griff[0] : mitte(t), a = Math.min(r, Math.abs(px - TURM_MITTE.x)), b = Math.min(r, Math.abs(pz - TURM_MITTE.z));
  return [[a, r], [r, b]].map(([l, v]) => { const [ox, oz] = amPfeiler(p, TURM_MITTE.x - l, TURM_MITTE.z + v); return { ebene: ebeneNr(p, oben ? OBERSTE : STEGE_JE + k), x: ox, z: oz, ...(oben ? { stock } : {}), d: abstand(t, ox, oz) }; }).filter((o) => o.d <= REICHT.weit - SPIEL);
}

// Von welchen Ebenen aus kommt man an dieses Teil, und wo steht man dafür?
const PLAETZE = new Map();
export function standplaetze(nr) {
  if (PLAETZE.has(nr)) return PLAETZE.get(nr);
  if (nr >= SCHAFT_TEILE) { PLAETZE.set(nr, amRundgang(nr, TURMTEILE[nr])); return PLAETZE.get(nr); }
  const t = TURMTEILE[nr], aus = [], [x, , z] = mitte(t);
  if (hochGenug(t, 0, 0.05)) aus.push({ ebene: 0, x, z });
  for (const e of GERUEST) {
    if (!e.nr || e.imSchaft || !hochGenug(t, e.y, 0.05)) continue;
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
  aus.push(...aufDemArm(nr, t));
  PLAETZE.set(nr, aus);
  return aus;
}

// ---------- Im Schaft: auf der Hebebühne, über die Leitern und auf dem Rundgang ----------

// Oben sieht es anders aus als an den Pfeilern: Bühne und Rundgang gehen um alle vier Ecken, und acht Leitern verbinden sie.
// Gehört dieser Weg dazu? Dann rechnet schaftWeg ihn aus. von, nach: Nummern der Ebenen. Auf der zweiten Etage gilt es, solange man von dort am ersten Stück baut
function imSchaft(s, von, nach) {
  const ruht = buehneRuht(s), a = GERUEST[von].stufe, b = GERUEST[nach].stufe;
  if (a >= UEBER || b >= UEBER) return ruht !== UEBER || schaftDran(s);
  return ruht === UEBER && a === STEGE_JE && b === STEGE_JE && schaftDran(s);
}
const strecke = (p, orte) => { let l = 0, a = p; for (const b of orte) { l += Math.hypot(b[0] - a[0], b[1] - a[1]); a = b; } return l; };
// Geradeaus von p nach q, nur um das herum, was dort im Weg ist: { orte, l }. ruht: Ebene der Bühne, oben: auf ihr oder auf dem Rundgang darunter.
// Das wird jedes Bild für viele Stellen gebraucht. Wege zwischen festen Orten bleiben deshalb gemerkt, die von der Figur aus nur, solange sie dort steht
const feste = new Map(), vonHier = new Map();
let wasHier = '';
function geh(ruht, oben, p, q, fest) {
  const start = `${ruht}|${oben}|${p[0]}|${p[1]}`, merke = fest ? feste : vonHier, id = `${start}|${q[0]}|${q[1]}`;
  if (fest ? feste.size > 20000 : wasHier !== start) { merke.clear(); if (!fest) wasHier = start; }
  let w = merke.get(id);
  if (!w) { const orte = oben ? querUeber(ruht, p, q) : umgehe(p, q, UM_DEN_TURM[ruht - UEBER]); merke.set(id, w = { orte, l: strecke(p, orte) }); }
  return w;
}
// Der kürzeste Weg: { d, punkte: [[x, y, z], …] ohne den Anfang, leiter: die Leiter, wenn es über eine geht }. null: So kommt man nicht hin.
// von, nach: { ebene, x, z }. auf: Auf dieser Leiter steht man schon
export function schaftWeg(s, von, nach, auf = null) {
  const ruht = buehneRuht(s), a = GERUEST[von.ebene], b = GERUEST[nach.ebene];
  if (s.aufzug.abgebaut) return a.stufe < UEBER || b.stufe < UEBER ? null : { d: spitzeWeg(s, von, nach).d, punkte: [], leiter: null };
  if (!ruht || [a, b].some((e) => e.stufe !== ruht && e.stufe !== ruht - 1)) return null;
  const hier = [von.x, von.z], dort = [nach.x, nach.z], mitHoehe = (e, orte) => orte.map(([x, z]) => [x, e.y, z]);
  if (a.stufe === b.stufe && !auf) { const w = geh(ruht, a.stufe === ruht, hier, dort, false); return { d: w.l, punkte: mitHoehe(a, w.orte), leiter: null }; }
  const hinauf = b.stufe === ruht;
  if (auf) { const ende = hinauf ? auf.kopf : auf.fuss, orte = [ende, ...geh(ruht, hinauf, ende, dort, true).orte]; return { d: strecke(hier, orte), punkte: mitHoehe(b, orte), leiter: auf }; }
  let gut = null;
  for (const t of [0, 1, 2, 3].flatMap((p) => leiternAuf(s, GERUEST[ebeneNr(p, ruht)], ruht))) {
    const { fuss, kopf, lauf, y1, y2 } = t, [unten, ende] = hinauf ? [fuss, kopf] : [kopf, fuss], ueber = Math.hypot(kopf[0] - fuss[0], kopf[1] - fuss[1]) - lauf + Math.hypot(lauf, y2 - y1);
    if (gut && lang(hier, unten) + ueber + lang(ende, dort) >= gut.d) continue; // selbst geradeaus wäre es weiter
    const zu = geh(ruht, !hinauf, hier, unten, false), weiter = geh(ruht, hinauf, ende, dort, true), d = zu.l + ueber + weiter.l;
    if (!gut || d < gut.d) gut = { d, leiter: t, zu, weiter };
  }
  if (!gut) return null;
  const { fuss, kopf, start: [sx, sz], richtung: [rx, rz], lauf, y1, y2 } = gut.leiter, sprossen = [[fuss[0], y1, fuss[1]], [sx, y1, sz], [sx + rx * lauf, y2, sz + rz * lauf], [kopf[0], y2, kopf[1]]];
  return { d: gut.d, leiter: gut.leiter, punkte: [...mitHoehe(a, gut.zu.orte), ...(hinauf ? sprossen : sprossen.toReversed()), ...mitHoehe(b, gut.weiter.orte)] };
}
// Dasselbe von einer Figur aus (hier: siehe ebeneVon). Steht sie auf einer Leiter, geht es dort weiter
const abHier = (s, f, hier, p) => schaftWeg(s, { ebene: hier.nr, x: f.x, z: f.z, y: f.y }, p, hier.treppe?.leiter ? hier.treppe : null);

// Wie weit man läuft: über Stege, Treppen und Leitern von da, wo man steht, bis zu diesem Platz
const ABSATZ = 0.8; // von der Treppe bis auf die Mitte des Stegs
const lang = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
// Was auf diesen Steg hinaufführt: { t, lang, kopfU, fussU (dort verlässt man den Steg oben und unten), obenAb, untenAb (von da bis zur Treppe) }
const HINAUF = GERUEST.map((e) => (!e.nr ? [] : [e.treppe, e.leiter].filter(Boolean).map((t) => {
  const { fuss, kopf, neben = [fuss], leiter, lauf, y1, y2 } = t, unten = GERUEST[e.unter].bahn, eben = lang(kopf, fuss);
  const kopfU = stelleAuf(e.bahn, ...kopf), fussU = unten ? stelleAuf(unten, ...neben[0]) : 0, herum = [...neben, fuss].reduce((l, p, i, alle) => (i ? l + lang(p, alle[i - 1]) : 0), 0);
  // Über der Etage stehen die Treppen weiter außen als die Linie, auf der man läuft
  const bis = (bahn, u, ort) => { if (e.stufe <= EBENEN) return ABSATZ; const q = punktAuf(bahn, u); return lang([q.x, q.z], ort); };
  return { t, lang: leiter ? eben - lauf + Math.hypot(lauf, y2 - y1) : eben, kopfU, fussU, obenAb: bis(e.bahn, kopfU, kopf), untenAb: bis(unten, fussU, neben[0]) + herum };
})));
// Der kürzeste Weg am selben Pfeiler: { d, stiegen: [{ t: Treppe oder Leiter, nr: auf dieser Ebene ist man danach }] }.
// frei: Die Stelle ist auf der Hebebühne, dort geht es geradeaus. Beim Ziel (p) genauso. s: Ohne Spielstand zählen nur die Treppen
export function wegAmPfeiler(f, hier, p, s = null) {
  const ruht = s ? buehneRuht(s) : 0;
  const { nr, treppe, frei } = hier, pfeiler = GERUEST[p.ebene || nr || hier.ueber].pfeiler, von = GERUEST[nr].stufe, ziel = GERUEST[p.ebene].stufe, hier2 = [f.x, f.z], dort = [p.x, p.z];
  // Ab hier zählen die Ebenen nur an diesem Pfeiler: 0 ist der Boden, dann 1 bis 16
  const ebene = (k) => ebeneNr(pfeiler, k), bahn = (k) => GERUEST[ebene(k)].bahn, rundum = (k, a, b) => Math.abs(wegAuf(bahn(k), a, b)), zu = (ort) => lang(ort, hier2);
  if (ziel === von && !treppe && amSelbenArm(p.ebene, f, p)) return { d: zu(dort), stiegen: [] };
  if (ziel === von && frei) return { d: querLang(von, hier2, dort), stiegen: [] };
  const u = von ? stelleAuf(bahn(von), f.x, f.z) : 0, start = von ? punktAuf(bahn(von), u) : f, neben = zu([start.x, start.z]); // so weit steht man neben der Mitte des Stegs
  const bisDahin = (ort, v, ab) => (frei ? querLang(von, hier2, ort) : !von || zu(ort) < 1.2 ? zu(ort) : neben + rundum(von, u, v) + ab);
  // Von (ort, bei v auf dem Steg) bis zum Platz
  const letztes = (v, ort) => {
    if (!ziel) return lang(dort, ort);
    if (p.frei) return querLang(ziel, ort, dort);
    const w = stelleAuf(bahn(ziel), p.x, p.z), q = punktAuf(bahn(ziel), w);
    return rundum(ziel, v, w) + (armBei(p.ebene, p.x, p.z) ? Math.hypot(p.x - q.x, p.z - q.z) : 0); // auf dem Boden der Etage noch hinaus
  };
  const beste = (liste) => liste.reduce((a, b) => (b.d < a.d ? b : a));
  let orte = null; // wo man gerade sein könnte: { d, v, ort, stiegen }
  if (treppe) { const c = HINAUF[ebene(von + 1)].find((x) => x.t === treppe), auf = ziel > von; orte = [{ d: zu(auf ? c.t.kopf : c.t.fuss) + (auf ? c.obenAb : c.untenAb), v: auf ? c.kopfU : c.fussU, ort: auf ? c.t.kopf : c.t.fuss, stiegen: auf ? [{ t: c.t, nr: ebene(von + 1) }] : [], drauf: true }]; }
  else if (ziel === von) return { d: neben + letztes(u, hier2), stiegen: [] };
  for (let k = treppe && ziel > von ? von + 1 : von; k !== ziel; k += Math.sign(ziel - von)) {
    const auf = ziel > von, weiter = ebene(auf ? k + 1 : k), alt = orte;
    orte = HINAUF[weiter].filter((c) => !c.t.leiter || leiterAuf(GERUEST[weiter], ruht)).map((c) => {
      const [ort, v, ab, nach, w, danach] = auf ? [c.t.fuss, c.fussU, c.untenAb, c.t.kopf, c.kopfU, c.obenAb] : [c.t.kopf, c.kopfU, c.obenAb, c.t.fuss, c.fussU, c.untenAb];
      const o = alt ? beste(alt.map((x) => ({ d: x.d + rundum(k, x.v, v) + ab, stiegen: x.stiegen }))) : { d: bisDahin(ort, v, ab), stiegen: [] };
      return { d: o.d + c.lang + danach, v: w, ort: nach, stiegen: [...o.stiegen, { t: c.t, nr: auf ? weiter : ebene(k - 1) }] };
    });
  }
  return beste(orte.map((x) => ({ d: x.d + letztes(x.v, x.ort), stiegen: x.stiegen })));
}
export function wegBis(f, hier, p, s = null) {
  if (s && imSchaft(s, hier.nr, p.ebene)) return abHier(s, f, hier, p)?.d ?? Infinity;
  // Die Hebebühne liegt an allen vier Pfeilern an
  if (hier.frei && p.ebene) hier = { ...hier, nr: ebeneNr(GERUEST[p.ebene].pfeiler, GERUEST[hier.nr].stufe) };
  const an = hier.nr || hier.treppe ? GERUEST[hier.nr || hier.ueber].pfeiler : null, dort = p.ebene ? GERUEST[p.ebene].pfeiler : an ?? 0;
  if (an !== null && an !== dort) { // am anderen Pfeiler: erst ganz hinunter, dann hinüber. Oder über die Etage
    const [x, z] = GERUEST[ersteEbene(an)].treppe.fuss, unten = wegBis(f, hier, { ebene: 0, x, z }, s) + wegBis({ x, z }, { nr: 0, treppe: false }, p, s);
    return Math.min(unten, s ? obenHerum(s, f, hier, p)?.d ?? Infinity : Infinity);
  }
  return p.ebene || an !== null ? wegAmPfeiler(f, hier, p, s).d : lang([f.x, f.z], [p.x, p.z]);
}

// Ist diese Stelle draußen auf einem Arm einer Etage? Dann der Arm, sonst undefined
export const armBei = (ebene, x, z) => (ebene ? ETAGEN.find((e) => e.stufe === GERUEST[ebene].stufe)?.arme.find(({ pfeiler: p, kasten: k }) => p === GERUEST[ebene].pfeiler && x >= k.x1 && x <= k.x2 && z >= k.z1 && z <= k.z2) : undefined);
export const amSelbenArm = (ebene, a, b) => { const arm = armBei(ebene, a.x, a.z); return !!arm && arm === armBei(ebene, b.x, b.z); };
// Wo man vom Steg auf den Arm zum Nachbarn geht, genau in der Mitte
const zumNachbarn = (etage, p, nach) => { const { bahn: b, aussen: a } = GERUEST[ebeneNr(p, etage.stufe)], { laengs, hin } = etage.arme.find((e) => e.pfeiler === p && e.nach === nach); return laengs ? { x: (a.x1 + a.x2) / 2, z: hin > 0 ? b.z2 : b.z1 } : { x: hin > 0 ? b.x2 : b.x1, z: (a.z1 + a.z2) / 2 }; };
// Oben über eine der Etagen zu einem anderen Pfeiler: { d: Weglänge, etappen, stufe: auf diesem Steg } oder null, wenn sie noch nicht verbunden sind.
// Eine Etappe geht an einem Pfeiler entlang ({ hier, von, nach }) oder geradeaus hinüber ({ gerade: true, von, nach })
const REIHUM = [0, 1, 3, 2]; // so liegen die Pfeiler im Kreis
export const obenHerum = (s, f, hier, p) => ETAGEN.map((etage) => ueberEtage(etage, s, f, hier, p)).reduce((a, b) => (b && (!a || b.d < a.d) ? b : a), null);
function ueberEtage(etage, s, f, hier, p) {
  const je = jePfeiler(s), an = GERUEST[hier.nr || hier.ueber].pfeiler, dort = GERUEST[p.ebene].pfeiler, lang = weitVon, STEG = (q) => ebeneNr(q, etage.stufe);
  const steht = (q) => je[q] >= etage.ab, verbunden = (a, b) => steht(a) || steht(b); // einer reicht: Von ihm führt ein Bohlensteg hinüber
  let gut = null;
  for (const herum of [1, 3]) {
    const etappen = [];
    let q = an, wo = { hier, von: f }, d = 0;
    while (q !== dort) {
      const n = REIHUM[(REIHUM.indexOf(q) + herum) % 4];
      if (!verbunden(q, n)) break;
      const { laengs } = etage.arme.find((a) => a.pfeiler === q && a.nach === n), hinten = zumNachbarn(etage, q, n);
      // Auf dem Bohlensteg geht es nur in der Mitte entlang
      const gerade = (...orte) => { for (let i = 1; i < orte.length; i++) if (lang(orte[i - 1], orte[i]) > 0.01) { etappen.push({ gerade: true, von: orte[i - 1], nach: orte[i] }); d += lang(orte[i - 1], orte[i]); } };
      const mittig = (o, r) => (steht(r) ? [] : [laengs ? { ...o, x: hinten.x } : { ...o, z: hinten.z }]);
      let von = wo.von, draussen = true;
      if (wo.hier.treppe || armBei(wo.hier.nr, von.x, von.z)?.nach !== n) {
        const nach = { ebene: STEG(q), ...hinten };
        draussen = false;
        etappen.push({ ...wo, nach }); d += wegBis(von, wo.hier, nach, s);
        von = nach;
      }
      const amZiel = n === dort && armBei(p.ebene, p.x, p.z)?.nach === q, nach = amZiel ? p : zumNachbarn(etage, n, q);
      gerade(von, ...(draussen ? mittig(von, q) : []), ...(amZiel ? mittig(p, n) : []), nach);
      wo = amZiel ? null : { hier: { nr: STEG(n), treppe: false }, von: nach };
      q = n;
    }
    if (q !== dort) continue;
    if (wo) { etappen.push({ ...wo, nach: p }); d += wegBis(wo.von, wo.hier, p, s); }
    if (!gut || d < gut.d) gut = { d, etappen, stufe: etage.stufe };
  }
  return gut;
}

// ---------- Durch die Mitte: mit dem Aufzug, über die Etage und die Hebebühne ----------

const FAHRT = 5; // so viel Laufweg darf man sich mit einer Fahrt sparen, damit sie sich lohnt
// Die Ecke des Stegs zur Mitte hin. Dort geht man hinüber
const zurMitte = (p, stufe) => { const nr = ebeneNr(p, stufe), { bahn: b } = GERUEST[nr]; return { ebene: nr, x: istRechts(p) ? b.x1 : b.x2, z: istHinten(p) ? b.z2 : b.z1 }; };
const STUFE = { boden: () => 0, etage: () => EBENEN, zwei: () => STEGE_JE, buehne: (s) => buehneRuht(s), drei: (s) => buehneRuht(s) };
// Gibt eine Suche zurück: zu einem Platz p der kürzeste Weg durch die Mitte, { d, von, nach (Haltestellen), hin (bis dahin läuft man noch auf den Stegen), hinaus, stufe }.
// Steht man an der Bühne und will auf derselben Höhe zu einem anderen Pfeiler, sind von und nach gleich. null: Es gibt keinen
function durchDieMitte(s, f, hier) {
  if (!hatAufzug(s)) return () => null;
  const halte = haltestellen(s).map(({ id }) => ({ id, stufe: haltHoehe(s, id) === null ? 0 : STUFE[id](s) })).filter((h) => h.stufe || h.id === 'boden'), stufen = halte.map((h) => h.stufe), drin = inKabine(s), an = hier.nr || hier.treppe ? GERUEST[hier.nr || hier.ueber].pfeiler : null, dort = pfeilerBei(f.x, f.z);
  // Steht man schon in der Mitte dieser Haltestelle?
  const mittig = (stufe) => {
    if (hier.treppe || GERUEST[hier.nr].stufe !== stufe) return false;
    if (!stufe) return true;
    const { aussen: a, y } = GERUEST[ebeneNr(dort, stufe)];
    return Math.abs(f.y - y) < 0.3 && !(f.x > a.x1 && f.x < a.x2 && f.z > a.z1 && f.z < a.z2);
  };
  const hin = stufen.map((stufe) => {
    if (drin) return { d: 0, stufe };
    if (mittig(stufe)) return { d: weitVon(f, TUER), stufe, ab: f };
    if (!stufe || an === null) return null;
    const e = zurMitte(an, stufe), d = wegBis(f, hier, e, s);
    return { d: d + weitVon(e, TUER), stufe, ab: e, bis: d, hin: e };
  });
  return (p) => {
    const ziel = p.ebene ? GERUEST[p.ebene].pfeiler : null;
    let gut = null;
    stufen.forEach((stufe, j) => {
      if (!stufe !== !p.ebene) return; // unten steigt man nur aus, wenn es unten weitergeht
      const e = stufe ? zurMitte(ziel, stufe) : null, weg = e ? wegBis(e, { nr: e.ebene, treppe: false }, p, s) : 0;
      hin.forEach((h, i) => {
        if (!h || (i === j && (drin || !stufe || (stufe >= UEBER && schaftDran(s)) || (ziel === an && !mittig(stufe))))) return;
        const d = i === j ? (h.bis ?? 0) + weitVon(h.ab, e) + weg : h.d + FAHRT + (e ? weitVon(TUER, e) + weg : weitVon(TUER, p));
        if (!gut || d < gut.d) gut = { d, von: halte[i].id, nach: halte[j].id, ab: h.stufe, hin: h.hin ?? null, hinaus: e, pfeiler: ziel, stufe };
      });
    });
    return gut;
  };
}
export const ZUM = [L('ersten'), L('zweiten'), L('dritten'), L('vierten')];
// Der Pfeil dafür, und was im Hinweis steht. zeige: der Pfeil auf den Stegen
function zeigeMitte(s, hier, m, zeige) {
  const quer = m.von === m.nach, y = GERUEST[ebeneNr(0, m.ab)].y, rest = { hinauf: 0, drueben: true, etage: false };
  if (inKabine(s)) {
    const halte = haltestellen(s), i = halte.findIndex((h) => h.id === m.nach);
    return { ...rest, kabine: true, punkt: { x: TURM_MITTE.x, y: s.aufzug.y + 1.35, z: TURM_MITTE.z + 0.25 }, text: istOffen(s, m.nach) ? L('Du bist da: Steig aus') : !kabineSteht(s) && s.aufzug.nach === m.nach ? L('Gleich bist du da') : L`Fahr ${halte[i].nach}: Taste ${i + 1}` };
  }
  const text = !quer ? L('Geh zum Aufzug in der Mitte') : m.stufe === UEBER && !m.hin ? L`Steig die Leiter hinunter zum ${ZUM[m.pfeiler]} Pfeiler` : L`Geh über die ${{ etage: L('Etage'), zwei: L('zweite Etage'), buehne: L('Hebebühne'), drei: L('dritte Etage') }[m.von]} hinüber zum ${ZUM[m.pfeiler]} Pfeiler`;
  if (m.hin) return { ...zeige(m.hin, { x: m.hin.x, y: GERUEST[m.hin.ebene].y + 1.2, z: m.hin.z }), text };
  const o = quer ? m.hinaus : TUER;
  return { ...rest, punkt: { x: o.x, y: y + 1.3, z: o.z }, text };
}

// Die nächste freie Stelle an dem Pfeiler, bei dem man gerade ist. ebene, x, z: dort stellt man sich hin. punkt: Darüber steht der Pfeil, bei anderen Ebenen erst an der Treppe
const zuletzt = new WeakMap(); // Spiel → Nummer des Teils: So springt der Pfeil nicht hin und her
export function zielAmTurm(s) {
  // oben: im Schaft. Wer schon auf der Bühne oder dem Rundgang steht, fährt nicht erst mit dem Aufzug
  const f = s.figur, hier = ebeneVon(s), durch = durchDieMitte(s, f, hier), oben = GERUEST[hier.nr].stufe >= UEBER && schaftDran(s);
  let ziel = null;
  for (const teil of naechsteTeile(s, pfeilerHier(s)).values()) for (const p of standplaetze(teil)) {
    if (p.ebene && !stehtEbene(s, p.ebene)) continue;
    if (ziel && weitVon(f, p) - 1 >= ziel.wert) continue; // selbst geradeaus wäre es weiter
    const gleich = wegBis(f, hier, p, s), wert = (oben && gleich < Infinity ? gleich : Math.min(gleich, durch(p)?.d ?? Infinity)) - (zuletzt.get(s) === teil ? 1 : 0);
    if (!ziel || wert < ziel.wert) ziel = { ...p, teil, wert };
  }
  if (!ziel) return null;
  zuletzt.set(s, ziel.teil);
  const [x, y, z] = mitte(TURMTEILE[ziel.teil]);
  return { ...ziel, pfeiler: pfeilerVon(ziel.teil), ...zeigeWeg(s, hier, ziel, { x, y: y + 0.35, z }) };
}
// Ist das Ziel auf einer anderen Ebene, zeigt der Pfeil erst auf die Treppe dorthin. drueben: Es ist an einem anderen Pfeiler.
// etage: Dorthin geht es oben über die Etage
function zeigeWeg(s, hier, ziel, punkt, durch = durchDieMitte(s, s.figur, hier)) {
  const m = durch?.(ziel), { ebene } = ziel, f = s.figur;
  if (m && (inKabine(s) || m.d < wegBis(f, hier, ziel, s) - 0.01)) return zeigeMitte(s, hier, m, (e, p) => zeigeWeg(s, hier, e, p, null));
  // Im Schaft zeigt der Pfeil auf die Stelle oder auf die Leiter dorthin
  if (s.aufzug.abgebaut && GERUEST[hier.nr].stufe >= UEBER && GERUEST[ebene].stufe >= UEBER) {
    // An der Spitze der Reihe nach über die Treppe ohne Zaun
    const { punkte, hinauf } = spitzeWeg(s, f, ziel), p = punkte.find((q) => Math.hypot(q.x - f.x, q.z - f.z) > 0.3) ?? punkte.at(-1);
    return { punkt: hinauf ? { x: p.x, y: p.y + 1, z: p.z } : punkt, hinauf, drueben: false, etage: false, leiter: Math.max(stockHier(s), ziel.stock ?? 0) === 3 };
  }
  if (imSchaft(s, hier.nr, ebene)) {
    const t = abHier(s, f, hier, ziel)?.leiter, hinauf = !t ? 0 : GERUEST[ebene].stufe === buehneRuht(s) ? 1 : -1;
    // Erst zu ihrem Anfang. Steht man schon darauf, zu ihrem Ende
    if (t) { const [px, pz, py] = (hinauf > 0) === !!hier.treppe ? [...t.kopf, t.y2] : [...t.fuss, t.y1]; punkt = { x: px, y: py + 1, z: pz }; }
    return { punkt, hinauf, drueben: false, etage: false, leiter: !!t };
  }
  const drueben = !!hier.nr && (ebene ? GERUEST[ebene].pfeiler : pfeilerBei(punkt.x, punkt.z)) !== GERUEST[hier.nr].pfeiler;
  const herum = drueben && ebene ? obenHerum(s, f, hier, ziel) : null, etage = !!herum && herum.d < wegBis(f, hier, ziel, s) + 1e-6;
  const hinauf = Math.sign((etage ? herum.stufe : drueben ? 0 : GERUEST[ebene].stufe) - GERUEST[hier.nr].stufe);
  if (etage && !hinauf) { const { nach } = herum.etappen.find((e) => e.gerade); return { punkt: { x: nach.x, y: GERUEST[hier.nr].y + 1.2, z: nach.z }, hinauf, drueben, etage }; }
  // Welche Treppe oder Leiter als nächste kommt
  const bis = etage ? { ebene: ebeneNr(GERUEST[hier.nr].pfeiler, herum.stufe), ...herum.etappen[0].nach } : drueben ? { ebene: 0, x: f.x, z: f.z } : ziel, t = hinauf ? wegAmPfeiler(f, hier, bis, s).stiegen[0]?.t ?? hier.treppe : null;
  if (t) { const [px, pz, py] = hinauf < 0 || (hier.treppe && hier.treppe === t) ? [...t.kopf, t.y2] : [...t.fuss, t.y1]; punkt = { x: px, y: py + 1, z: pz }; }
  return { punkt, hinauf, drueben, etage, leiter: !!t?.leiter };
}

// ---------- Welche Sammelstation liegt am günstigsten? ----------

// Hier steht man, um sie zu bedienen. Oben auf dem Steg dicht am Seil, auf der Hebebühne daneben
export function platzVor({ x, z, dreh, ebene = 0, boden }) {
  if (boden) return platzNeben({ x, z, dreh, ebene });
  if (!ebene) return { ebene, x, z };
  const a = GERUEST[ebene].aussen;
  return dreh === 3 ? { ebene, x: a.x1 + 0.3, z } : dreh === 1 ? { ebene, x: a.x2 - 0.3, z } : { ebene, x, z: dreh === 2 ? a.z1 + 0.3 : a.z2 - 0.3 };
}
// Steht man schon auf der Höhe der Bühne, geht es geradeaus über sie hinweg
const gleichDa = (s, b) => !!b.boden && !inKabine(s) && Math.abs(s.figur.y - b.y) < 0.3;
// Der Weg zu einer Station oben am Turm, in derselben Form wie zielAmTurm
export function wegZu(s, baute) {
  const p = platzVor(baute);
  if (gleichDa(s, baute)) return { ...p, teil: null, punkt: { x: baute.x, y: baute.y + 1.6, z: baute.z }, hinauf: 0, drueben: false, etage: false };
  return { ...p, teil: null, ...zeigeWeg(s, ebeneVon(s), p, { x: baute.x, y: GERUEST[p.ebene].y + 1.6, z: baute.z }) };
}
// An der Spitze zum oberen Trog des Wasserrads: links neben dem Aufzug. nachOben: Man ist noch gar nicht dort
export function wegZumTrog(s) {
  const p = { ebene: ebeneNr(0, OBERSTE), x: TURM_MITTE.x - 1.6, z: TURM_MITTE.z - 0.5, stock: 0 }, hier = ebeneVon(s);
  return { ...p, teil: null, nachOben: GERUEST[hier.nr].stufe < UEBER, ...zeigeWeg(s, hier, p, { x: TURM_MITTE.x, y: GERUEST[p.ebene].y + 1.6, z: TURM_MITTE.z - 0.5 }) };
}
// Von dort bis zur nächsten freien Stelle, an ihrem eigenen Pfeiler, solange dort gebaut wird. Ändert sich nur, wenn etwas eingesetzt oder umgestellt wird
const vonDort = new WeakMap();
// p: Der Pfeiler, an dem gebaut wird. Ein Monteur hat seinen eigenen
export function bisZurBaustelle(s, baute, p = pfeilerFuer(s, baute)) {
  const id = `${s.platziert}|${s.gesetzt.length}|${s.umbau}|${s.aufzug.buehne}`;
  let alt = vonDort.get(s);
  if (alt?.id !== id) vonDort.set(s, alt = { id, wege: new Map() });
  const was = `${baute.id}|${p}`;
  if (!alt.wege.has(was)) {
    const start = platzVor(baute), hier = { nr: start.ebene, treppe: false, frei: start.frei };
    let kurz = Infinity;
    for (const teil of naechsteTeile(s, p).values()) for (const q of standplaetze(teil)) if (!q.ebene || stehtEbene(s, q.ebene)) kurz = Math.min(kurz, wegBis(start, hier, q, s));
    alt.wege.set(was, kurz);
  }
  return alt.wege.get(was);
}
// Es zählt der ganze Weg: hin und von dort weiter zur Baustelle
export function bestesLager(s, liste) {
  if (liste.length < 2) return liste[0] ?? null;
  const hier = ebeneVon(s), durch = durchDieMitte(s, s.figur, hier), wert = new Map(liste.map((b) => { const p = platzVor(b); return [b, gleichDa(s, b) ? weitVon(s.figur, p) + bisZurBaustelle(s, b) : Math.min(wegBis(s.figur, hier, p, s), durch(p)?.d ?? Infinity) + bisZurBaustelle(s, b)]; }));
  return liste.reduce((a, b) => (wert.get(b) < wert.get(a) ? b : a));
}
