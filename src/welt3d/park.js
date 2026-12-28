// Der Trainingspark: Podest mit Kugelhantel, Regal mit kleinen Hanteln und Schild. Daneben Laufband und Sprungglocke (geraete.js).
// Man kommt von der Baustelle, deshalb zeigt alles dorthin (-z).

import { L } from '../daten/sprache.js';
import * as THREE from 'three';
import { STATIONEN } from '../daten/baustelle.js';
import { tragkraft } from '../regeln/training.js';
import { kasten, rolle, kugel, modell, stoffEisen } from './formen.js';
import { standschatten } from './stoffe.js';
import { EISEN, EISEN2, HOLZ, HOLZ2, MESSING } from './stationen.js';
import { hantel } from './dinge.js';
import { laufband, sprungglocke } from './geraete.js';
import { schild } from './haendler.js';

const QUER = [0, 0, Math.PI / 2];
// Kleine Kugelhantel und Kugel mit Griff
const klein = (x, y, z, r) => [
  ...[-1, 1].map((i) => ({ g: kugel(1), f: EISEN2, s: r, p: [x + i * r * 1.9, y + r, z] })),
  { g: rolle(r * 0.32, r * 3, 10), f: '#8c8a9e', r: QUER, p: [x, y + r, z] },
];
const mitGriff = (x, y, z, r) => [
  { g: kugel(1), f: EISEN, s: r, p: [x, y + r * 0.92, z] },
  { g: new THREE.TorusGeometry(r * 0.55, r * 0.16, 8, 18), f: EISEN2, p: [x, y + r * 2.05, z] },
];

export function baueTrainingspark() {
  const st = STATIONEN.hantel, park = new THREE.Group(), gruppe = new THREE.Group();
  gruppe.rotation.y = Math.PI; // ab hier: vorn ist +z
  park.add(gruppe);
  const holz = [
    // Podest aus Bohlen
    ...Array.from({ length: 6 }, (_, i) => ({ g: kasten(2.2, 0.05, 0.19), f: i % 2 ? HOLZ : '#b0835a', p: [0, 0.085, -0.5 + i * 0.2] })),
    { g: kasten(2.14, 0.06, 1.14), f: HOLZ2, p: [0, 0.03, 0] },
    // Regal hinten
    ...[-0.98, 0, 0.98].map((x) => ({ g: kasten(0.07, 0.62, 0.3), f: HOLZ2, p: [x, 0.42, -0.4] })),
    ...[0.33, 0.62].map((y) => ({ g: kasten(2.06, 0.04, 0.32), f: HOLZ, p: [0, y, -0.4] })),
    // Pfosten für das Schild
    ...[-0.98, 0.98].map((x) => ({ g: kasten(0.08, 1.62, 0.08), f: HOLZ2, p: [x, 0.81, -0.54] })),
    { g: kasten(2.04, 0.46, 0.05), f: HOLZ2, p: [0, 1.38, -0.53] },
    // Zwei Böcke, darauf liegt die große Hantel
    ...[-0.21, 0.21].flatMap((x) => [
      { g: kasten(0.07, 0.4, 0.07), f: HOLZ2, p: [x, 0.31, 0.24] },
      { g: kasten(0.07, 0.05, 0.34), f: HOLZ2, p: [x, 0.13, 0.24] },
      ...[-1, 1].map((i) => ({ g: kasten(0.07, 0.11, 0.03), f: HOLZ2, p: [x, 0.54, 0.24 + i * 0.045], r: [i * 0.35, 0, 0] })),
    ]),
  ];
  const eisen = [
    ...klein(-0.68, 0.64, -0.4, 0.05), ...klein(-0.24, 0.64, -0.4, 0.06), ...klein(0.28, 0.64, -0.4, 0.07),
    ...mitGriff(0.76, 0.64, -0.4, 0.075),
    ...mitGriff(-0.72, 0.35, -0.38, 0.08), ...mitGriff(-0.36, 0.35, -0.38, 0.07), ...klein(0.42, 0.35, -0.38, 0.075),
    ...mitGriff(-0.88, 0.11, 0.3, 0.1), ...mitGriff(0.9, 0.11, 0.12, 0.085),
    { g: kugel(1), f: MESSING, s: 0.05, p: [-0.98, 1.66, -0.54] }, { g: kugel(1), f: MESSING, s: 0.05, p: [0.98, 1.66, -0.54] },
  ];
  const brett = schild(L('Training'));
  brett.position.set(0, 1.38, -0.495);
  // Wimpel in Blau, Weiß und Rot unter dem Schild
  const wimpel = Array.from({ length: 9 }, (_, i) => ({ g: rolle(0.075, 0.15, 3, 0).scale(1, 1, 0.12), f: ['#3f6394', '#f4ead5', '#b5432f'][i % 3], p: [-0.8 + i * 0.2, 1.07, -0.5], r: [Math.PI, 0, 0] }));
  const gross = hantel();
  gross.position.set(0, 0.55, 0.24);
  gruppe.add(modell(holz), modell(eisen, stoffEisen), modell(wimpel), brett, gross, standschatten([[0, 0, st.b, st.t]]));
  const weitere = { laufband: laufband(), glocke: sprungglocke() }, gruppen = { hantel: park };
  for (const [id, o] of Object.entries(weitere)) { o.gruppe.rotation.y = Math.PI; gruppen[id] = new THREE.Group().add(o.gruppe); }
  const alle = new THREE.Group().add(...Object.values(gruppen));
  return {
    gruppe: alle, gruppen,
    laeute: weitere.glocke.treffer,
    zeige(s, dt) {
      gross.userData.stufe(tragkraft(s));
      gross.visible = s.uebung?.uebt !== 'staerke'; // dann hat man sie in den Händen (haende.js)
      for (const o of Object.values(weitere)) o.zeige(s, dt);
    },
  };
}
