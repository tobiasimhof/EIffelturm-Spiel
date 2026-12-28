// Zahlen mit Kreide, wie von Hand geschrieben: auf der Tafel des Vorarbeiters (schlange.js) und am Turm (namen.js)

import * as THREE from 'three';
import { zufallsquelle } from './formen.js';

// Jede Ziffer besteht aus Strichen, jeder Strich aus Punkten in einem Feld von 1 × 1. y zeigt nach unten
const ZIFFERN = {
  1: [[[0.22, 0.27], [0.55, 0.04], [0.53, 1]]],
  2: [[[0.1, 0.27], [0.45, 0.02], [0.85, 0.24], [0.6, 0.6], [0.08, 0.98]], [[0.08, 0.98], [0.94, 0.94]]],
  3: [[[0.12, 0.13], [0.5, 0.01], [0.86, 0.2], [0.68, 0.43], [0.38, 0.48]], [[0.38, 0.48], [0.8, 0.55], [0.92, 0.8], [0.52, 1.01], [0.06, 0.86]]],
  4: [[[0.6, 0.02], [0.32, 0.36], [0.06, 0.66], [0.96, 0.62]], [[0.68, 0.38], [0.64, 1.02]]],
  7: [[[0.04, 0.09], [0.9, 0.03]], [[0.9, 0.03], [0.6, 0.45], [0.34, 1.02]], [[0.26, 0.54], [0.8, 0.49]]],
};
// Schreibt eine Zahl. feld: linke obere Ecke, Breite einer Ziffer und Höhe in Bildpunkten. anteil: So viel davon ist schon geschrieben
export function schreibeZahl(c, zahl, [x, y, b, h], anteil = 1) {
  const striche = [...String(zahl)].flatMap((z, i) => (ZIFFERN[z] ?? []).map((punkte) => new THREE.CatmullRomCurve3(punkte.map(([u, v]) => new THREE.Vector3(x + (i * 1.22 + u) * b, y + v * h, 0)), false, 'catmullrom', 0.6)));
  const lang = striche.map((s) => s.getLength()), alles = lang.reduce((a, l) => a + l, 0), dick = h * 0.062, zufall = zufallsquelle(73);
  let bis = alles * anteil;
  striche.forEach((s, i) => {
    const n = Math.ceil(lang[i] / (dick * 0.1));
    for (let k = 0; k <= n; k++) {
      const p = s.getPointAt(k / n), da = (k / n) * lang[i] <= bis;
      // Kreide krümelt: viele kleine Tupfer, am Rand weniger. Gewürfelt wird immer gleich oft, damit beim Schreiben nichts springt
      for (let j = 0; j < 14; j++) {
        const w = zufall() * 7, r = Math.sqrt(zufall()) * dick, g = dick * (0.05 + zufall() * 0.11), hell = 0.3 + zufall() * 0.55;
        if (!da) continue;
        c.fillStyle = `rgba(250, 246, 236, ${hell * (1 - (r / dick) * 0.55)})`;
        c.beginPath(); c.arc(p.x + Math.cos(w) * r, p.y + Math.sin(w) * r, g, 0, 7); c.fill();
      }
    }
    bis -= lang[i];
  });
}
