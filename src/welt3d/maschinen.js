// Die beiden Maschinen, die an einer Anlage stehen: Rührmaschine am Ofen, Walzmotor am Walzwerk. An gekauften Öfen hängt ein kleines Rührwerk.
// Beide haben denselben kleinen stehenden Kessel. Vorn ist +z, die Mitte ist ihr Platz aus baustelle.js.

import * as THREE from 'three';
import { kasten, rolle, modell, stoffEisen } from './formen.js';
import { standschatten } from './stoffe.js';
import { EISEN, EISEN2, HOLZ2, MESSING } from './stationen.js';

const KUPFER = '#c07a4f', GRUEN = '#5f7f6a', BLANK = '#8c8a9e', HELL = '#c9c7d6', ROT = '#b5532f';
const VORN = [Math.PI / 2, 0, 0];

const kessel = (farbe, y = 0, z = 0) => [
  { g: kasten(0.36, 0.08, 0.34), f: HOLZ2, p: [0, y + 0.04, z] }, { g: rolle(0.16, 0.06, 18), f: EISEN2, p: [0, y + 0.11, z] },
  { g: rolle(0.145, 0.42, 20), f: farbe, p: [0, y + 0.35, z] }, { g: rolle(0.152, 0.035, 20), f: MESSING, p: [0, y + 0.22, z] }, { g: rolle(0.152, 0.035, 20), f: MESSING, p: [0, y + 0.5, z] },
  { g: rolle(0.145, 0.09, 20, 0.07), f: farbe, p: [0, y + 0.605, z] }, { g: rolle(0.05, 0.34, 10), f: EISEN, p: [0, y + 0.8, z] }, { g: rolle(0.05, 0.06, 10, 0.075), f: EISEN2, p: [0, y + 0.99, z] },
];
const messuhr = (x, y, z) => [{ g: rolle(0.05, 0.03, 14), f: MESSING, r: VORN, p: [x, y, z] }, { g: rolle(0.04, 0.034, 14), f: '#f4ead5', r: VORN, p: [x, y, z + 0.002] }];
function speichenrad(r, x, y, z) {
  const o = modell([
    { g: new THREE.TorusGeometry(r, 0.022, 8, 28), f: ROT }, { g: rolle(0.035, 0.07, 10), f: MESSING, r: VORN },
    ...[0, 1, 2].map((i) => ({ g: kasten(0.028, r * 1.95, 0.02), f: '#8f4027', r: [0, 0, (i * Math.PI) / 3 + 0.2] })),
  ], stoffEisen);
  o.position.set(x, y, z);
  return o;
}
// Riemen über zwei Räder: oben und unten je ein gerades Stück
function riemen(x1, y1, r1, x2, y2, r2, z) {
  const l = Math.hypot(x2 - x1, y2 - y1), w = Math.atan2(y2 - y1, x2 - x1), a = Math.asin((r1 - r2) / l);
  return [1, -1].map((i) => {
    const n = w + i * (Math.PI / 2 - a), p = [x1 + Math.cos(n) * r1, y1 + Math.sin(n) * r1], q = [x2 + Math.cos(n) * r2, y2 + Math.sin(n) * r2];
    return { g: kasten(Math.hypot(q[0] - p[0], q[1] - p[1]), 0.014, 0.05), f: '#6b4630', r: [0, 0, Math.atan2(q[1] - p[1], q[0] - p[0])], p: [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, z] };
  });
}

// Steht hinten auf dem Walzwerk und treibt die obere Walze über einen Riemen an. Die Walze liegt 0,66 weiter links in 0,8 Höhe
export function walzmotor() {
  const g = new THREE.Group(), Y = 0.2, HINTEN = -0.235, WALZE = [-0.66, 0.8];
  g.add(modell([
    ...kessel(GRUEN, Y, -0.03), ...messuhr(0.03, Y + 0.44, 0.115),
    { g: rolle(0.02, 0.2, 8), f: HELL, r: VORN, p: [-0.02, Y + 0.4, -0.18] },
    { g: rolle(0.03, 0.24, 8), f: BLANK, r: VORN, p: [...WALZE, -0.16] },
    ...riemen(-0.02, Y + 0.4, 0.16, ...WALZE, 0.21, HINTEN),
  ], stoffEisen));
  const klein = speichenrad(0.14, -0.02, Y + 0.4, HINTEN), gross = speichenrad(0.19, ...WALZE, HINTEN);
  g.add(klein, gross);
  return {
    gruppe: g, rauch: new THREE.Vector3(0, Y + 1.06, -0.03),
    zeige(_, laeuft, dt) { if (laeuft) { gross.rotation.z += dt * 4; klein.rotation.z += dt * 5.4; } },
  };
}

// Die Poliermaschine: zwei stehende Bürsten aus Filz links und rechts vom Stapel, eine Walze darüber, gehalten von einem Bogen.
// Sie sitzt gleich hinter den Walzen, gemessen von der Mitte des Walzwerks
export function polierbuersten() {
  const g = new THREE.Group(), FILZ = '#f0e2c4', X = 0.4, SEITE = 0.27, HOCH = 1.4;
  g.add(modell([
    ...[-1, 1].flatMap((i) => [{ g: kasten(0.07, HOCH - 0.24, 0.05), f: ROT, p: [X, 0.24 + (HOCH - 0.24) / 2, i * (SEITE + 0.11)] }, { g: kasten(0.1, 0.05, 0.16), f: MESSING, p: [X, 0.56, i * (SEITE + 0.03)] }, { g: rolle(0.016, 0.8, 8), f: HELL, p: [X, 0.96, i * SEITE] }]),
    { g: kasten(0.11, 0.08, 2 * SEITE + 0.29), f: ROT, p: [X, HOCH, 0] }, { g: rolle(0.055, 0.07, 14), f: MESSING, p: [X, HOCH + 0.07, 0] },
    ...[-1, 1].map((i) => ({ g: rolle(0.05, 0.05, 12), f: MESSING, p: [X, HOCH + 0.06, i * SEITE] })),
  ], stoffEisen));
  // Vier Leisten je Bürste, damit man sieht, dass sie sich dreht
  const buerste = (r, l) => modell([{ g: rolle(r, l, 14), f: FILZ, m: 'glatt' }, ...[0, 1, 2, 3].map((i) => ({ g: kasten(0.02, l * 0.96, 0.02), f: '#cdb68a', m: 'glatt', p: [Math.cos((i * Math.PI) / 2) * r, 0, Math.sin((i * Math.PI) / 2) * r] })), ...[-1, 1].map((i) => ({ g: rolle(r * 0.7, 0.03, 12), f: MESSING, p: [0, i * (l / 2 + 0.01), 0] }))]);
  const stehend = [-1, 1].map((i) => { const o = buerste(0.075, 0.56); o.position.set(X, 0.92, i * SEITE); g.add(o); return o; });
  g.visible = false;
  return { gruppe: g, dreh(w) { stehend.forEach((o, i) => { o.rotation.y = (i ? -1 : 1) * w * 2.2; }); } };
}

// Steht vorn neben dem Ofen und schiebt eine lange Stange durch das flüssige Eisen in der Rinne
export function ruehrmaschine() {
  const g = new THREE.Group(), stange = new THREE.Group();
  g.add(modell([
    ...kessel(KUPFER), ...messuhr(-0.05, 0.42, 0.15),
    { g: rolle(0.02, 0.2, 8), f: HELL, r: VORN, p: [0.08, 0.42, 0.18] },
    { g: kasten(0.05, 0.36, 0.05), f: EISEN2, p: [0.42, 0.24, 0.32] }, { g: kasten(0.09, 0.07, 0.09), f: MESSING, p: [0.42, 0.475, 0.32] },
  ], stoffEisen), standschatten([[0, 0, 0.42, 0.42]]));
  const rad = speichenrad(0.14, 0.08, 0.42, 0.26);
  stange.add(modell([
    { g: rolle(0.02, 1.08, 8), f: BLANK, r: [0, 0, Math.PI / 2], p: [0.66, 0, 0] },
    { g: kasten(0.03, 0.03, 0.22), f: BLANK, p: [1.18, 0, -0.1] }, { g: kasten(0.03, 0.15, 0.03), f: BLANK, p: [1.18, -0.06, -0.2] }, { g: kasten(0.05, 0.05, 0.22), f: EISEN2, p: [1.18, -0.13, -0.2] },
  ], stoffEisen));
  stange.position.set(0, 0.475, 0.32);
  g.add(rad, stange);
  let w = 0;
  return {
    gruppe: g, rauch: new THREE.Vector3(0, 1.06, 0),
    zeige(_, laeuft, dt) {
      if (laeuft) w += dt * 5;
      rad.rotation.z = -w;
      stange.position.x = Math.sin(w) * 0.17;
    },
  };
}

// Das eingebaute Rührwerk eines gekauften Ofens: Es hängt rechts an der Wand und braucht keinen Platz am Boden. Gemessen von der Mitte des Ofens
export function ruehrwerk() {
  const g = new THREE.Group(), stange = new THREE.Group(), X = 1.02, Y = 0.7, VORNE = 0.82, klein = 0.72;
  const oben = modell(kessel(KUPFER), stoffEisen);
  oben.scale.setScalar(klein);
  oben.position.set(X, Y, 0.06);
  g.add(oben, modell([
    // Konsole an der Wand mit zwei Streben
    { g: kasten(0.32, 0.05, 0.62), f: EISEN2, p: [X - 0.02, Y - 0.025, 0.2] }, { g: kasten(0.04, 0.4, 0.62), f: EISEN, p: [0.88, Y - 0.17, 0.2] },
    ...[0, 0.42].map((z) => ({ g: kasten(0.04, 0.36, 0.05), f: EISEN2, p: [X - 0.02, Y - 0.17, z], r: [0, 0, -0.75] })),
    // Gabel, in der die Stange läuft
    { g: rolle(0.02, 0.36, 8), f: HELL, r: VORN, p: [X, Y + 0.18, 0.36] }, { g: kasten(0.05, 0.3, 0.05), f: EISEN2, p: [X - 0.06, Y - 0.12, VORNE - 0.05] }, { g: kasten(0.09, 0.07, 0.1), f: MESSING, p: [X - 0.06, 0.475, VORNE] },
    { g: kasten(0.05, 0.05, 0.34), f: EISEN2, p: [X - 0.06, Y - 0.02, 0.66] },
  ], stoffEisen));
  const rad = speichenrad(0.13, X, Y + 0.18, 0.5);
  stange.add(modell([
    { g: rolle(0.02, 0.92, 8), f: BLANK, r: [0, 0, Math.PI / 2], p: [-0.4, 0, 0] },
    { g: kasten(0.03, 0.03, 0.22), f: BLANK, p: [-0.84, 0, -0.1] }, { g: kasten(0.03, 0.15, 0.03), f: BLANK, p: [-0.84, -0.06, -0.2] }, { g: kasten(0.05, 0.05, 0.22), f: EISEN2, p: [-0.84, -0.13, -0.2] },
  ], stoffEisen));
  stange.position.set(X, 0.475, VORNE);
  g.add(rad, stange);
  let w = 0;
  return {
    gruppe: g, rauch: new THREE.Vector3(X, Y + 1.06 * klein, 0.06),
    zeige(_, laeuft, dt) {
      if (laeuft) w += dt * 5;
      rad.rotation.z = -w;
      stange.position.x = X - 0.1 + Math.sin(w) * 0.14;
    },
  };
}
