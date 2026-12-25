// Das Holzgerüst um jeden Pfeiler: Stege rundherum, Treppen dazwischen und Bretter als Abkürzung. Nur Maße, kein 3D.
// Gebaut wird es hier für den ersten, an den anderen steht das Spiegelbild (unten).
//
// Der Pfeiler neigt sich nach rechts hinten. Vorn und links liegt jeder Steg deshalb weiter innen als der darunter,
// rechts und hinten weiter außen. Die Treppen laufen im Kreis: vorn, rechts, hinten, links und wieder vorn.

import { PFEILERZAHL, amPfeiler, istHinten, istRechts, pfeilerBei } from './baustelle.js';
import { JE_PFEILER, STUECK_AB, schnitt, stueckOben } from './turm.js';

export const EBENEN = 8; // so viele Stege hat jeder Pfeiler
const BREIT = 1; // Breite der Stege
const TREPPE = 0.62, TREPPE_AUSSEN = 0.9; // Breite der Treppen über einem Steg und außen daneben
const STEIL = 0.745; // Höhe je Länge einer Treppe
const PODEST = 0.95;
export const DICK = 0.07; // so dick sind die Bohlen

// Die vier Seiten: n zeigt nach außen, d läuft im Kreis daran entlang
const SEITEN = [{ n: [0, 1], d: [1, 0] }, { n: [1, 0], d: [0, -1] }, { n: [0, -1], d: [-1, 0] }, { n: [-1, 0], d: [0, 1] }];
const vorneOderLinks = (i) => i === 0 || i === 3; // hier weicht der Turm zurück
// Aus Abstand nach außen und Weg entlang wird ein Ort, aus zwei Bereichen ein Rechteck
const ort = (i, n, d) => { const { n: N, d: D } = SEITEN[i]; return [N[0] * n + D[0] * d, N[1] * n + D[1] * d]; };
function flaeche(i, [n1, n2], [d1, d2], y, mehr = {}) {
  const [xa, za] = ort(i, n1, d1), [xb, zb] = ort(i, n2, d2);
  return { x1: Math.min(xa, xb), x2: Math.max(xa, xb), z1: Math.min(za, zb), z2: Math.max(za, zb), y, ...mehr };
}
const aussenBei = (r, i) => [r.z2, r.x2, -r.z1, -r.x1][i];
const laengs = (r, i) => [[r.x1, r.x2], [-r.z2, -r.z1], [-r.x2, -r.x1], [r.z1, r.z2]][i];

// Der Rand eines Stegs
function rahmen(nr) {
  const y = stueckOben(2 * nr), u = schnitt(y), o = schnitt(y + 1), r = (s) => s.halb + s.stiel + 0.15;
  const innen = { x1: u.x - r(u), x2: o.x + r(o), z1: o.z - r(o), z2: u.z + r(u) };
  const aussen = { x1: innen.x1 - BREIT, x2: innen.x2 + BREIT, z1: innen.z1 - BREIT, z2: innen.z2 + BREIT };
  // Vorn und links ragen Treppen und Bretter der nächsten Ebene über den Steg. Dort ist er breiter, damit man daran vorbeikommt
  if (nr < EBENEN) { aussen.z2 += 0.45; aussen.x1 -= 0.45; }
  return { nr, y, innen, aussen };
}

function baue() {
  const ebenen = [{ nr: 0, y: 0, ab: 0, flaechen: [], seile: [], bretter: [], haengt: [], treppe: null }];
  for (let nr = 1; nr <= EBENEN; nr++) ebenen.push({ ...rahmen(nr), ab: STUECK_AB[2 * nr], flaechen: [], seile: [], bretter: [], haengt: [], treppe: null });
  const luecken = ebenen.map(() => [[], [], [], []]); // wo das Seil offen ist

  for (let nr = 1; nr <= EBENEN; nr++) {
    const e = ebenen[nr], unten = ebenen[nr - 1], { innen: a, aussen: b, y } = e;
    e.flaechen.push({ x1: b.x1, x2: b.x2, z1: a.z2, z2: b.z2, y }, { x1: b.x1, x2: b.x2, z1: b.z1, z2: a.z1, y }, { x1: b.x1, x2: a.x1, z1: a.z1, z2: a.z2, y }, { x1: a.x2, x2: b.x2, z1: a.z1, z2: a.z2, y });

    // Die Treppe von der Ebene darunter
    const i = (nr - 1) % 4, n = aussenBei(b, i), ende = laengs(b, i)[1], oben = ende - PODEST, start = oben - (y - unten.y) / STEIL;
    const breite = vorneOderLinks(i) ? TREPPE : TREPPE_AUSSEN;
    e.treppe = { seite: i, ...flaeche(i, [n, n + breite], [start, oben], unten.y), y1: unten.y, y2: y, start: ort(i, 0, start), richtung: SEITEN[i].d, fuss: ort(i, n + breite / 2, start - 0.4), kopf: ort(i, n + breite / 2, oben + 0.4) };
    e.flaechen.push(flaeche(i, [n, n + breite], [oben, ende], y, { podest: true }));
    luecken[nr][i].push([oben - 0.42, ende]);
    e.seile.push({ i, n: [n + breite, n + breite], d: [oben, ende], y }, { i, n: [n, n + breite], d: [ende, ende], y });
    if (nr > 1) {
      const stufen = 6, hoch = (y - unten.y) / stufen, lang = (oben - start) / stufen;
      // Das Seil an der Treppe steigt in Stufen mit
      for (let k = 0; k < stufen; k++) {
        const d = [start + k * lang, start + (k + 1) * lang], h = unten.y + (k + 0.5) * hoch;
        if (k < stufen - 1) e.seile.push({ i, n: [n, n], d, y: h, schraeg: hoch });
        if (!vorneOderLinks(i)) e.seile.push({ i, n: [n + breite, n + breite], d, y: h, schraeg: hoch });
      }
      // Rechts und hinten liegt die Treppe außerhalb des unteren Stegs: ein Podest führt hinüber
      if (!vorneOderLinks(i)) {
        const rand = aussenBei(unten.aussen, i), d = [start - PODEST, start];
        e.flaechen.push(flaeche(i, [rand, n + breite], d, unten.y, { podest: true }));
        luecken[nr - 1][i].push(d);
        e.seile.push({ i, n: [n + breite, n + breite], d, y: unten.y }, { i, n: [rand, n + breite], d: [d[0], d[0]], y: unten.y }, { i, n: [rand, n], d: [start, start], y: unten.y });
      }
    }

    // Abkürzung vorn links: Bretter, über die man hinaufspringt. Von Ebene zu Ebene abwechselnd nach rechts und links
    const vorn = aussenBei(b, 0), [links] = laengs(b, 0), hoch = y - unten.y, anzahl = Math.ceil(hoch / 0.62) - 1, hin = nr % 2 ? 1 : -1;
    const erstes = links + (hin > 0 ? 0.45 : 0.45 + 0.62 * anzahl);
    for (let k = 1; k <= anzahl; k++) {
      if (nr === 1 && k === 1) continue; // hier springt man vom Steinsockel ab
      const d = erstes + hin * 0.62 * (k - 1);
      e.bretter.push(flaeche(0, [vorn, vorn + 0.44], [d - 0.27, d + 0.27], unten.y + (hoch / (anzahl + 1)) * k * 1.02));
    }
    const letztes = erstes + hin * 0.62 * (anzahl - 1);
    luecken[nr][0].push([letztes - 0.5 + Math.min(0, hin * 0.4), letztes + 0.5 + Math.max(0, hin * 0.4)]);
    // Links eine schwierige: nur ein Brett, dafür so hoch, dass man mehr Sprungkraft braucht
    if (nr % 2 && nr > 1 && nr - 1 !== 3 && nr - 1 !== 7) {
      const l = aussenBei(b, 3), d = laengs(b, 3)[1] - 2;
      e.bretter.push(flaeche(3, [l, l + 0.46], [d - 0.35, d + 0.35], unten.y + hoch / 2, { schwer: true }));
      luecken[nr][3].push([d - 0.5, d + 0.5]);
    }
  }

  // Die Seile außen an den Stegen, unterbrochen an Treppen und Abkürzungen
  for (let nr = 1; nr <= EBENEN; nr++) for (let i = 0; i < 4; i++) {
    const e = ebenen[nr], n = aussenBei(e.aussen, i);
    let [d, bis] = laengs(e.aussen, i);
    for (const [v, b] of [...luecken[nr][i].sort((p, q) => p[0] - q[0]), [bis, bis]]) {
      if (v - d > 0.1) e.seile.push({ i, n: [n, n], d: [d, v], y: e.y });
      d = Math.max(d, b);
    }
  }
  // Freie Strecken, an denen eine Sammelstation oder ein Kran außen am Steg hängen kann. Nur vorn und links:
  // Rechts und hinten ragt der nächste Steg darüber hinaus, dort käme kein Kranseil vorbei
  for (let nr = 1; nr <= EBENEN; nr++) for (const [i, dreh] of [[0, 0], [3, 3]]) {
    const e = ebenen[nr], belegt = [...luecken[nr][i], ...e.bretter.filter((b) => !!b.schwer === (i === 3)).map((b) => [laengs(b, i)[0] - 0.3, laengs(b, i)[1] + 0.3])];
    let [d, bis] = laengs(e.aussen, i);
    if (e.treppe.seite === i) belegt.push([laengs(e.treppe, i)[0] - 0.3, bis]);
    for (const [v, b] of [...belegt.sort((p, q) => p[0] - q[0]), [bis, bis]]) {
      if (v - d > 0.9) e.haengt.push({ i, dreh, von: d, bis: v, n: aussenBei(e.aussen, i) });
      d = Math.max(d, b);
    }
  }
  for (const e of ebenen) e.seile = e.seile.map(({ i, n, d, y, schraeg = 0 }) => { const f = flaeche(i, n, d, y); return { ...f, von: ort(i, n[0], d[0]), bis: ort(i, n[1], d[1]), schraeg }; });

  // Die Linie, auf der man rundherum läuft: an den Treppen außen vorbei
  for (let nr = 1; nr <= EBENEN; nr++) {
    const e = ebenen[nr], mitte = [0, 1, 2, 3].map((i) => aussenBei(e.aussen, i) - BREIT / 2);
    if (nr < EBENEN) for (const i of [0, 3]) mitte[i] = (aussenBei(e.aussen, i) + aussenBei(ebenen[nr + 1].aussen, i) + TREPPE) / 2;
    e.bahn = { x1: -mitte[3], x2: mitte[1], z1: -mitte[2], z2: mitte[0] };
    e.amTurm = { x1: e.innen.x1 - 0.3, x2: e.innen.x2 + 0.3, z1: e.innen.z1 - 0.3, z2: e.innen.z2 + 0.3 }; // dicht an der Innenkante, zum Einsetzen
  }
  return ebenen;
}

// Dieselbe Ebene an Pfeiler p, gespiegelt
function gespiegelt(e, p) {
  const punkt = ([x, z]) => amPfeiler(p, x, z), alle = (liste) => liste.map(rechteck), { treppe: t } = e;
  function rechteck(r) { const [xa, za] = punkt([r.x1, r.z1]), [xb, zb] = punkt([r.x2, r.z2]); return { ...r, x1: Math.min(xa, xb), x2: Math.max(xa, xb), z1: Math.min(za, zb), z2: Math.max(za, zb) }; }
  return {
    ...e, nr: e.nr + p * EBENEN, ab: e.ab + p * JE_PFEILER, innen: rechteck(e.innen), aussen: rechteck(e.aussen), bahn: rechteck(e.bahn), amTurm: rechteck(e.amTurm),
    flaechen: alle(e.flaechen), bretter: alle(e.bretter), seile: e.seile.map((f) => ({ ...rechteck(f), von: punkt(f.von), bis: punkt(f.bis) })),
    // Gedreht wird es so, dass es wieder vom Turm weg zeigt: links wird rechts, vorn wird hinten
    haengt: e.haengt.map((h) => ({ ...h, pfeiler: p, dreh: h.dreh === 3 ? (istRechts(p) ? 1 : 3) : istHinten(p) ? 2 : 0 })),
    treppe: { ...rechteck(t), start: punkt(t.start), richtung: [istRechts(p) ? -t.richtung[0] : t.richtung[0], istHinten(p) ? -t.richtung[1] : t.richtung[1]], fuss: punkt(t.fuss), kopf: punkt(t.kopf) },
  };
}
// Ebene 0 ist der Boden, 1 bis 8 sind die Stege am ersten Pfeiler, 9 bis 16 die am zweiten und so weiter.
// ab: steht, sobald an diesem Pfeiler so viele Teile sitzen, gezählt wie in TURMTEILE. treppe, flaechen, seile und bretter kommen mit ihr dazu.
// haengt: freie Strecken außen am Steg (von und bis entlang der Seite i, n: die Kante)
// pfeiler: 0 bis 3. stufe: der wievielte Steg an diesem Pfeiler. unter: die Ebene darunter, ueber: die darüber (null: keine)
const [BODEN, ...STEGE] = baue();
export const GERUEST = [BODEN, ...Array.from({ length: PFEILERZAHL }, (_, p) => STEGE.map((e) => ({ ...gespiegelt(e, p), pfeiler: p }))).flat()]
  .map((e, nr) => (nr ? { ...e, stufe: (nr - 1) % EBENEN + 1, unter: nr % EBENEN === 1 ? 0 : nr - 1, ueber: nr % EBENEN ? nr + 1 : null } : { ...e, stufe: 0 }));
export const ersteEbene = (p) => p * EBENEN + 1;
// Welche Ebene kommt über dieser? Vom Boden aus hängt das davon ab, an welchem Pfeiler man ist
export const darueber = (nr, x, z) => (nr ? GERUEST[nr].ueber : ersteEbene(pfeilerBei(x, z)));
export const stufeVon = (baute) => GERUEST[baute.ebene ?? 0].stufe; // auf dem wievielten Steg etwas hängt, 0: am Boden
// Eine Stelle außen am Steg, siehe haengt
export function amSteg(h, n, d) { return amPfeiler(h.pfeiler, ...ort(h.i, n, d)); }
// An welchen beiden Seiten kann man dort aufhängen? Hinten sagt man besser „zur Seine“, sonst weiß niemand, wo hinten ist
export const haengeSeiten = (p) => `${istHinten(p) ? 'zur Seine hin' : 'vorn'} und ${istRechts(p) ? 'rechts' : 'links'}`;

// Hier landet man weich: links, vorn rechts und unter der höchsten Ebene, an den anderen Pfeilern gespiegelt
const HEU = [{ x: -3.9, z: -8.6 }, { x: 8.9, z: -4.7 }, { x: 13.5, z: -14.8 }];
export const HEUHAUFEN = Array.from({ length: PFEILERZAHL }, (_, p) => HEU.map((o) => { const [x, z] = amPfeiler(p, o.x, o.z); return { x, z, r: 1.2, h: 0.55 }; })).flat();

// Dort darf man nichts hinstellen, auch wenn die Treppe noch nicht steht
const alsKasten = (f, mehr = 0) => ({ x: (f.x1 + f.x2) / 2, z: (f.z1 + f.z2) / 2, b: f.x2 - f.x1 + mehr, t: f.z2 - f.z1 });
export const FREIHALTEN = [...Array.from({ length: PFEILERZAHL }, (_, p) => ersteEbene(p)).flatMap((nr) => [alsKasten(GERUEST[nr].treppe, 1.6), ...GERUEST[nr].bretter.map((b) => alsKasten(b))]), ...HEUHAUFEN];
