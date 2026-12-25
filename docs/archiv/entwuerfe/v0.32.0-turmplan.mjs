// Grober Entwurf zum Plan für v0.32.0 und v0.33.0: erste Etage und das Stück bis zur zweiten. Nicht Teil des Spiels, nur als Vorlage.
// Aufruf: node docs/archiv/entwuerfe/v0.32.0-turmplan.mjs [datei.json]. Zählt die Teile und schreibt auf Wunsch alle Strecken in eine Datei
import fs from 'node:fs';
import { TURMTEILE } from '../../../src/daten/turm.js';
import { MASSSTAB as M, PFEILER, TURM_MITTE, amPfeiler } from '../../../src/daten/baustelle.js';

const E = [[-1, 1], [1, 1], [1, -1], [-1, -1]], misch = (a, b, t) => a.map((w, i) => w + (b[i] - w) * t), lang = (a, b) => Math.hypot(...a.map((w, i) => b[i] - w));
const stuecke = (a, b, art, n = Math.max(1, Math.round(lang(a, b) / 1.35))) => Array.from({ length: n }, (_, i) => ({ art, von: misch(a, b, i / n), bis: misch(a, b, (i + 1) / n) }));
const Y1 = 57.6 * M, H = 58.1 * M; // zweite Etage auf 115,7 m
const weg = (u) => (22.5 + 19.8 * u - 7.8 * u * u) * M, halb = (u) => 2.1 - 0.8 * u + 0.2 * u * u, kh = (u) => 0.3 - 0.06 * u;
const ecke = (i, u, h = halb(u)) => [PFEILER.x + weg(u) + E[i][0] * h, Y1 + H * u, PFEILER.z - weg(u) + E[i][1] * h], kante = (e, k, u) => { const m = ecke(e, u), d = kh(u); return [m[0] + E[k][0] * d, m[1], m[2] + E[k][1] * d]; };
// Etage: Zwischen den Pfeilern ein hoher Gitterträger außen und einer innen, jeder Pfeiler baut bis zur Mitte
const etage = [];
const mx = TURM_MITTE.x, mz = TURM_MITTE.z;
for (const seite of [0, 1]) for (const tiefe of [0, 1]) {
  const a = ecke(seite ? (tiefe ? 2 : 3) : (tiefe ? 2 : 1), 0), b = seite ? [a[0], a[1], mz] : [mx, a[1], a[2]], t = 1.1;
  const u = (p, y) => [p[0], p[1] - y, p[2]], oben = stuecke(a, b, 'riegel', 5), unten = stuecke(u(a, t), u(b, t), 'riegel', 5);
  oben.forEach((o, i) => { const n = unten[i]; etage.push(o, n, { art: 'steg', von: n.von, bis: o.bis }, { art: 'steg', von: o.von, bis: n.bis }, { art: 'steg', von: n.bis, bis: o.bis }, { ...o, art: 'riegel', von: u(o.von, -0.12), bis: u(o.bis, -0.12) }); });
}
// Balken quer dazwischen, darauf liegt der Boden
for (const seite of [0, 1]) for (let k = 1; k <= 10; k++) { const [p, q] = seite ? [ecke(3, 0), ecke(2, 0)] : [ecke(1, 0), ecke(2, 0)], ziel = seite ? mz : mx, w = seite ? 2 : 0, s = p[w] + (ziel - p[w]) * k / 10, A = [...p], B = [...q]; A[w] = B[w] = s; etage.push(...stuecke(A, B, 'balken', 3)); if (k % 2) { const C = [...p], D = [...q]; C[w] = s; D[w] = p[w] + (ziel - p[w]) * (k + 1) / 10; etage.push(...stuecke(C, D, 'strebe', 3)); } }
// Bis zur zweiten Etage
const hoch = [], FELDER = 4, ST = 4;
for (let f = 0; f < FELDER; f++) {
  for (let st = 0; st < ST; st++) { const u = (f + st / ST) / FELDER, o = (f + (st + 1) / ST) / FELDER; for (let e = 0; e < 4; e++) for (let k = 0; k < 4; k++) hoch.push({ von: kante(e, k, u), bis: kante(e, k, o) }, { von: kante(e, (k + st) % 4, u), bis: kante(e, (k + st + 1) % 4, o) }, { von: kante(e, k, o), bis: kante(e, (k + 1) % 4, o) }); }
  const u = f / FELDER, o = (f + 1) / FELDER;
  for (let e = 0; e < 4; e++) { const g = (e + 1) % 4; for (const [a, b] of [[e, g], [g, e]]) hoch.push(...stuecke(ecke(a, u), ecke(b, o - 0.045), 'kreuz')); hoch.push(...stuecke(ecke(e, o), ecke(g, o), 'riegel')); }
}
const sp = (t) => [0, 1, 2, 3].map((p) => { const ort = ([x, y, z]) => { const [a, b] = amPfeiler(p, x, z); return [a, y, b]; }; return [ort(t.von), ort(t.bis)]; });
console.log({ etageJePfeiler: etage.length, hochJePfeiler: hoch.length, hoehe1: Y1.toFixed(1), hoehe2: (Y1 + H).toFixed(1), abstandInnenOben: (2 * (mx - (PFEILER.x + weg(1)) - halb(1) - kh(1))).toFixed(1), abstandInnenEtage: (2 * (mx - (PFEILER.x + weg(0)) - halb(0) - kh(0))).toFixed(1), jeEbene: (H / 8).toFixed(2) });
if (process.argv[2]) fs.writeFileSync(process.argv[2], JSON.stringify({ alt: TURMTEILE.map((t) => [t.von, t.bis]), etage: etage.flatMap(sp), hoch: hoch.flatMap(sp), mitte: [mx, mz] }));
