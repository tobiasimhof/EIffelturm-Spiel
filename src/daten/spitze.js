// Die dritte Etage und was darüber wächst: Galerien rund um die Kuppel und die Treppe ohne Zaun, die von einer zur nächsten führt. Nur Maße, kein 3D.
//
// Es gibt vier Stockwerke, stock 0 bis 3. 0 ist die dritte Etage selbst. Jedes weitere kommt dazu, sobald der Abschnitt darunter fertig ist, und mit ihm
// die Stiege dorthin. Von stock 3 aus erreicht man den Fahnenmast. Ein Geländer hat nur die Etage.

import { SCHACHT } from './aufzug.js';
import { TURM_MITTE } from './baustelle.js';
import { SPITZE } from './turm.js';

const { x: X, z: Z } = TURM_MITTE, H = SPITZE.stock;
// Alles von der Turmmitte aus: x nach rechts, z nach vorn, h über der dritten Etage
const flaeche = (x1, x2, z1, z2, h) => ({ x1: X + x1, x2: X + x2, z1: Z + z1, z2: Z + z2, y: SPITZE.y + h });
const kasten = (x1, x2, z1, z2) => ({ x: X + (x1 + x2) / 2, z: Z + (z1 + z2) / 2, b: x2 - x1, t: z2 - z1 });
const punkt = (x, z, h) => ({ x: X + x, z: Z + z, y: SPITZE.y + h });

// Eine Treppe aus einzelnen Brettern, jedes so hoch, dass man von selbst hinaufsteigt. Das letzte liegt eine Stufe unter dem nächsten Stockwerk
const STUFEN = 12;
function stufen(k, laengs, von, bis, quer1, quer2) {
  return Array.from({ length: STUFEN - 1 }, (_, i) => {
    const a = von + ((bis - von) * i) / (STUFEN - 1), b = von + ((bis - von) * (i + 1)) / (STUFEN - 1), h = H[k - 1] + ((H[k] - H[k - 1]) * (i + 1)) / STUFEN, [l1, l2] = [Math.min(a, b), Math.max(a, b)];
    return laengs === 'z' ? flaeche(quer1, quer2, l1, l2, h) : flaeche(l1, l2, quer1, quer2, h);
  });
}

// flaechen: der Boden, stufen: die Treppe dorthin (oder leitern). weg: von ihrem Fuß bis dahin, wo man oben sicher steht.
// um: darum geht man auf diesem Stockwerk herum. imWeg: Dort steht die Stiege, auf dem Stockwerk darunter. sperrt: durch die Laterne geht man nicht. r: So weit von der Mitte steht man zum Einsetzen
export const STOCK = [
  { h: 0, r: 2.72, flaechen: [], stufen: [], leitern: [], weg: [], um: [kasten(-SCHACHT, SCHACHT, -SCHACHT, SCHACHT)] },
  {
    h: H[1], r: 2.28, leitern: [], stufen: stufen(1, 'z', 1.4, -1.2, -3, -2.4), weg: [punkt(-2.7, 1.8, 0), punkt(-2.7, -1.55, H[1])],
    // Links bleibt über der Treppe ein Loch, daneben liegt ein schmaler Streifen. Außen ist sie etwas kleiner als die Etage: Wer hinunterfällt, landet meistens dort
    flaechen: [flaeche(-3, 3, -3, -2, H[1]), flaeche(-3, 3, 2, 3, H[1]), flaeche(2, 3, -2, 2, H[1]), flaeche(-3, -2, -2, -1.2, H[1]), flaeche(-2.35, -2, -1.2, 2, H[1])],
    um: [kasten(-1.82, 1.82, -1.82, 1.82), kasten(-3.3, -2.41, -1, 1.8)], imWeg: kasten(-3.4, -2.35, -1.2, 1.4),
  },
  {
    h: H[2], r: 1.3, leitern: [], stufen: stufen(2, 'x', 1.3, -1.3, -2.85, -2.25), weg: [punkt(1.7, -2.55, H[1]), punkt(-1.58, -2.55, H[2]), punkt(-1.58, -1.3, H[2])], // daneben kommt man am Turm entlang vorbei
    flaechen: [flaeche(-1.75, 1.75, -1.75, -0.85, H[2]), flaeche(-1.75, 1.75, 0.85, 1.75, H[2]), flaeche(-1.75, -0.85, -0.85, 0.85, H[2]), flaeche(0.85, 1.75, -0.85, 0.85, H[2]), flaeche(-1.85, -1.3, -2.85, -1.5, H[2])],
    um: [kasten(-0.7, 0.7, -0.7, 0.7)], sperrt: { ...kasten(-0.6, 0.6, -0.6, 0.6), hoch: 2.1 }, imWeg: kasten(-1.8, 1.25, -3, -2.28),
  },
  {
    h: H[3], r: 1, stufen: [], weg: [punkt(1.45, 1.6, H[2]), punkt(0.1, 1.6, H[3])],
    leitern: [{ leiter: true, eng: true, lauf: 0.36, x1: X + 0.5, x2: X + 1, z1: Z + 1.3, z2: Z + 1.9, y: SPITZE.y + H[2], y1: SPITZE.y + H[2], y2: SPITZE.y + H[3], start: [X + 1, Z + 1.6], richtung: [-1, 0], fuss: [X + 1.45, Z + 1.6], kopf: [X + 0.1, Z + 1.6] }],
    flaechen: [flaeche(-1.3, 1.3, -1.3, -0.72, H[3]), flaeche(-1.3, -0.72, -0.72, 0.72, H[3]), flaeche(0.72, 1.3, -0.72, 0.72, H[3]), flaeche(-1.3, 0.5, 0.72, 1.9, H[3]), flaeche(0.5, 1.3, 0.72, 1.05, H[3])],
    um: [kasten(-0.5, 0.5, -0.5, 0.5), kasten(0.6, 1.5, 1.3, 2.2)], sperrt: { ...kasten(-0.4, 0.4, -0.4, 0.4), hoch: 2.4 }, imWeg: kasten(0.6, 0.98, 1.36, 1.7),
  },
];
// Über dem Kopf des Aufzugschachts liegt ein Deckel, damit niemand von oben hineinfällt
export const DECKEL = flaeche(-1.1, 1.1, -1.1, 1.1, 3.4);
