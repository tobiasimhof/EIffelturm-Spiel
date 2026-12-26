// Was die Figur trägt. Jedes Ding zeigt auch, wie viel es ist.

import * as THREE from 'three';
import { hoechstens } from '../regeln/training.js';
import { kasten, rolle, brocken, kugel, modell, verschmelze, stoff, STOFF_GUETE, stoffEisen } from './formen.js';
import { glut } from './stoffe.js';
import { EISEN, EISEN2, HOLZ, HOLZ2, MESSING, FARBE_ERZ, FARBE_KOHLE } from './stationen.js';

// Werkzeug zum Losschlagen, Stufe 1 bis 5. Der Stiel zeigt nach vorn (z), geschlagen wird mit dem Kopf quer dazu (x).
const BLANK = '#d5d9e4';
const stiel = (l, r = 0.016) => ({ g: rolle(r * 1.12, l, 10, r * 0.95), f: HOLZ, r: [Math.PI / 2, 0, 0], p: [0, 0, l / 2 - 0.05] });
const spitze = (l, r, farbe, x, z, richtung) => ({ g: rolle(r, l, 6, 0.005), f: farbe, r: [0, richtung * 0.22, richtung * -Math.PI / 2], p: [x + richtung * l / 2, 0, z - l * 0.1] });
const WERKZEUG = {
  1: () => [stiel(0.26), { g: kasten(0.13, 0.055, 0.055), f: '#7c6a5c', p: [0, 0, 0.2] }],
  2: () => [stiel(0.3, 0.019), { g: kasten(0.19, 0.1, 0.1), f: EISEN, p: [0, 0, 0.25] }, { g: kasten(0.02, 0.106, 0.106), f: MESSING, p: [0.07, 0, 0.25] }, { g: kasten(0.02, 0.106, 0.106), f: MESSING, p: [-0.07, 0, 0.25] }],
  3: () => [stiel(0.42, 0.018), { g: kasten(0.08, 0.05, 0.06), f: EISEN2, p: [0, 0, 0.36] }, spitze(0.2, 0.026, EISEN, 0.03, 0.36, 1), spitze(0.2, 0.026, EISEN, -0.03, 0.36, -1)],
  4: () => [stiel(0.46, 0.02), { g: kasten(0.1, 0.07, 0.08), f: MESSING, p: [0, 0, 0.4] }, spitze(0.26, 0.036, BLANK, 0.04, 0.4, 1), spitze(0.26, 0.036, BLANK, -0.04, 0.4, -1)],
  // Druckluftbohrer: hält man mit beiden Händen vor sich
  5: () => [
    { g: rolle(0.075, 0.34, 20), f: '#b5532f', r: [Math.PI / 2, 0, 0] },
    { g: rolle(0.083, 0.03, 20), f: MESSING, r: [Math.PI / 2, 0, 0], p: [0, 0, 0.13] },
    { g: rolle(0.083, 0.03, 20), f: MESSING, r: [Math.PI / 2, 0, 0], p: [0, 0, -0.13] },
    { g: rolle(0.045, 0.1, 8), f: EISEN, r: [Math.PI / 2, 0, 0], p: [0, 0, 0.21] },
    { g: rolle(0.026, 0.3, 6, 0.012), f: BLANK, r: [Math.PI / 2, 0, 0], p: [0, 0, 0.4] },
    { g: rolle(0.017, 0.44, 6), f: EISEN2, r: [0, 0, Math.PI / 2], p: [0, 0.03, -0.2] },
    { g: rolle(0.02, 0.22, 6), f: EISEN2, r: [0.9, 0, 0], p: [0, -0.09, -0.24] },
  ],
};
export const werkzeug = (stufe) => modell(WERKZEUG[stufe](), stoffEisen);

// Womit man Erz und Kohle trägt: Korb (2 kg), Eimer (3 kg), Schubkarre (5 kg). Der Ursprung ist der Boden des Behälters.
const latten = Array.from({ length: 10 }, (_, i) => (i * Math.PI) / 5);
const BEHAELTER = {
  2: [
    { g: rolle(0.13, 0.17, 20, 0.17), f: '#c08a4e', p: [0, 0.085, 0] },
    ...latten.map((w) => ({ g: kasten(0.035, 0.17, 0.02), f: '#dcae6c', r: [0, w, 0], p: [Math.sin(w) * 0.153, 0.085, Math.cos(w) * 0.153] })),
    { g: rolle(0.168, 0.004, 20), f: '#5a3c20', m: 'holz', p: [0, 0.171, 0] }, { g: new THREE.TorusGeometry(0.174, 0.016, 8, 24), f: '#9a6a38', r: [Math.PI / 2, 0, 0], p: [0, 0.17, 0] },
    { g: rolle(0.14, 0.03, 20), f: '#9a6a38', p: [0, 0.015, 0] },
    { g: kasten(0.05, 0.03, 0.1), f: '#9a6a38', p: [0.2, 0.17, 0] }, { g: kasten(0.05, 0.03, 0.1), f: '#9a6a38', p: [-0.2, 0.17, 0] },
  ],
  3: [
    { g: rolle(0.14, 0.26, 20, 0.18), f: '#8f8da0', p: [0, 0.13, 0] },
    { g: rolle(0.176, 0.004, 20), f: '#2c2a33', p: [0, 0.261, 0] }, { g: new THREE.TorusGeometry(0.181, 0.012, 8, 24), f: '#8f8da0', r: [Math.PI / 2, 0, 0], p: [0, 0.262, 0] },
    { g: rolle(0.162, 0.03, 20), f: MESSING, p: [0, 0.11, 0] },
    { g: kasten(0.03, 0.12, 0.03), f: EISEN2, p: [0.185, 0.27, 0] }, { g: kasten(0.03, 0.12, 0.03), f: EISEN2, p: [-0.185, 0.27, 0] },
  ],
  5: [
    { g: kasten(0.42, 0.03, 0.46), f: HOLZ2, p: [0, 0.22, 0] },
    { g: kasten(0.03, 0.17, 0.5), f: '#b8743f', r: [0, 0, -0.3], p: [0.23, 0.3, 0] }, { g: kasten(0.03, 0.17, 0.5), f: '#b8743f', r: [0, 0, 0.3], p: [-0.23, 0.3, 0] },
    { g: kasten(0.46, 0.19, 0.03), f: '#a5642f', r: [0.45, 0, 0], p: [0, 0.31, 0.26] }, { g: kasten(0.46, 0.13, 0.03), f: '#a5642f', r: [-0.2, 0, 0], p: [0, 0.28, -0.24] },
    ...[-0.17, 0.17].flatMap((x) => [{ g: kasten(0.035, 0.035, 1.0), f: HOLZ, r: [0.1, 0, 0], p: [x, 0.23, -0.16] }, { g: kasten(0.035, 0.2, 0.035), f: EISEN2, p: [x, 0.1, -0.2] }, { g: kasten(0.02, 0.16, 0.03), f: EISEN, p: [x * 0.4, 0.17, 0.36] }]),
    { g: rolle(0.13, 0.05, 24), f: EISEN2, r: [0, 0, Math.PI / 2], p: [0, 0.13, 0.38] }, { g: rolle(0.05, 0.07, 8), f: MESSING, r: [0, 0, Math.PI / 2], p: [0, 0.13, 0.38] },
  ],
};
// Wo die einzelnen Brocken darin liegen: für jedes Kilo zwei
const LIEGT = {
  2: [[-0.05, 0.16, 0.03], [0.06, 0.17, -0.05], [0.05, 0.19, 0.06], [-0.04, 0.23, -0.04]],
  3: [[-0.06, 0.2, 0.02], [0.06, 0.2, -0.05], [0.03, 0.24, 0.07], [-0.05, 0.26, -0.06], [0.05, 0.3, 0.01], [-0.04, 0.32, 0.04]],
  5: [[-0.1, 0.28, 0.1], [0.09, 0.28, 0.02], [0.0, 0.29, -0.12], [0.12, 0.31, 0.14], [-0.12, 0.31, -0.06], [0.03, 0.36, 0.08], [-0.04, 0.37, 0.0], [0.09, 0.37, -0.07], [-0.06, 0.41, 0.09], [0.03, 0.43, 0.01]],
};
export function behaelter(kg, farben) {
  const g = new THREE.Group(), stuecke = farben ? LIEGT[kg].map(([x, y, z], i) => { const o = modell([{ g: brocken(kg === 5 ? 0.095 : 0.075), f: farben[i % 4], r: [i, i * 2, 0] }]); o.position.set(x, y, z); return o; }) : [];
  g.add(modell(BEHAELTER[kg]), ...stuecke);
  g.userData.menge = (m) => stuecke.forEach((o, i) => { o.visible = i < m * 2; });
  return g;
}

// Kugelhantel, wie Kraftmenschen sie um 1890 stemmten. Die Stange liegt quer (x). Mit jeder Stufe werden die Kugeln dicker, ab Stufe 5 nur noch wenig
export function hantel() {
  const g = new THREE.Group();
  const kugeln = [-1, 1].map((seite) => {
    const o = modell([
      { g: kugel(1), f: EISEN2, s: 0.1 },
      { g: rolle(0.036, 0.03, 14), f: MESSING, r: [0, 0, Math.PI / 2], p: [seite * -0.1, 0, 0] },
    ], stoffEisen);
    o.position.x = seite * 0.36;
    g.add(o);
    return o;
  });
  g.add(modell([
    { g: rolle(0.017, 0.62, 12), f: '#8c8a9e', r: [0, 0, Math.PI / 2] },
    ...[-0.13, 0.13].map((x) => ({ g: rolle(0.0205, 0.13, 12), f: '#7d4f27', r: [0, 0, Math.PI / 2], p: [x, 0, 0] })),
  ], stoffEisen));
  g.userData.stufe = (n) => kugeln.forEach((o) => o.scale.setScalar(0.82 + Math.min(n, 5) * 0.13 + Math.min(3, Math.max(0, n - 5)) * 0.035 + Math.max(0, n - 8) * 0.03));
  g.userData.stufe(1);
  return g;
}

function kohleOderErz(farben) {
  const g = new THREE.Group();
  const klumpen = modell([
    { g: brocken(0.13), f: farben[0], p: [-0.07, 0, 0] },
    { g: brocken(0.11), f: farben[2], p: [0.1, 0.01, 0.02] },
    { g: brocken(0.09), f: farben[1], p: [0.01, 0.1, 0] },
  ]);
  const teile = { 1: klumpen, 2: behaelter(2, farben), 3: behaelter(3, farben), 5: behaelter(5, farben) };
  teile[2].position.set(0, -0.1, 0.03); teile[3].position.set(0, -0.14, 0.03);
  teile[5].position.set(0, -0.34, 0.42); // die Karre schiebt man, sie rollt am Boden
  g.add(...Object.values(teile));
  g.userData.menge = (m, k) => { for (const [kg, o] of Object.entries(teile)) { o.visible = +kg === k.hol; if (o.visible) o.userData.menge?.(m); } };
  return g;
}

// Mehrere gleiche Stücke übereinander, ab dem neunten in einem zweiten Stapel davor
function stapel(bau, hoehe, tief) {
  const g = new THREE.Group(), teile = Array.from({ length: hoechstens('staerke') }, (_, i) => { const o = bau(); o.position.y += (i % 8) * hoehe; o.position.z += Math.floor(i / 8) * tief; g.add(o); return o; });
  g.userData.menge = (m) => teile.forEach((t, i) => { t.visible = i < m; });
  return g;
}

// So heißt es dort. Träger gibt es in drei Güten (sorten.js)
export const wareVon = (art, guete = 0) => (art === 'traeger' ? ['traeger', 'poliert', 'glanz'][guete] : art);
// Ein Stück von allem, so wie es auf dem Förderband liegt und am Greifarm hängt. Quer zur Fahrt.
export function baueWaren(traegerGeo) {
  const klumpen = (f) => verschmelze([[0.1, -0.05, 0.07, -0.03], [0.085, 0.07, 0.06, 0.05], [0.07, 0.02, 0.15, 0]].map(([r, x, y, z], i) => ({ g: brocken(r), f: f[i], p: [x, y, z] })));
  const warm = glut();
  warm.userData.heiss(0.22);
  const fluessig = glut();
  fluessig.userData.heiss(1);
  const quer = traegerGeo.clone().scale(1, 1, 0.66).translate(0, 0.09, -0.33);
  return {
    erz: { geo: klumpen(FARBE_ERZ), stoff },
    kohle: { geo: klumpen(FARBE_KOHLE), stoff },
    block: { geo: kasten(0.2, 0.13, 0.36).translate(0, 0.065, 0), stoff: warm },
    eisen: { geo: kasten(0.34, 0.05, 0.2), stoff: fluessig }, // läuft durch die Gießrinne
    ...Object.fromEntries(STOFF_GUETE.map((x, guete) => [wareVon('traeger', guete), { geo: quer, stoff: x }])),
  };
}

export function trageDinge(traegerGeo) {
  const kelle = new THREE.Group();
  kelle.add(modell([
    { g: rolle(0.13, 0.15, 18, 0.16), f: EISEN2 },
    { g: new THREE.TorusGeometry(0.158, 0.011, 6, 20), f: EISEN, r: [Math.PI / 2, 0, 0], p: [0, 0.075, 0] },
    { g: rolle(0.018, 0.5, 10), f: EISEN, r: [Math.PI / 2 - 0.35, 0, 0], p: [0, 0.12, -0.3] },
  ], stoffEisen));
  const inhalt = new THREE.Mesh(rolle(0.152, 0.01, 18), glut());
  inhalt.position.y = 0.0755;
  kelle.add(inhalt);
  kelle.userData.menge = (m) => kelle.scale.setScalar(1 + (m - 1) * 0.16);

  const warm = glut();
  warm.userData.heiss(0.2);
  const dinge = {
    erz: kohleOderErz(FARBE_ERZ),
    kohle: kohleOderErz(FARBE_KOHLE),
    kelle,
    block: stapel(() => new THREE.Mesh(kasten(0.5, 0.13, 0.24), warm), 0.137, 0.25),
    traeger: stapel(() => {
      const o = new THREE.Mesh(traegerGeo, stoffEisen);
      o.scale.set(1, 1, 1.25);
      o.rotation.y = Math.PI / 2;
      o.position.x = -0.62;
      return o;
    }, 0.16, 0.17),
  };
  for (const d of Object.values(dinge)) d.traverse((o) => { o.castShadow = true; });
  return dinge;
}
