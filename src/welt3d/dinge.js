// Was die Figur trägt. Jedes Ding zeigt auch, wie viel es ist.

import * as THREE from 'three';
import { kasten, rolle, brocken, modell, glut, verschmelze, stoff, stoffEisen } from './formen.js';
import { EISEN, EISEN2, HOLZ, MESSING, FARBE_ERZ, FARBE_KOHLE } from './stationen.js';

export const schaufel = (farben) => modell([
  { g: rolle(0.018, 0.62, 6), f: HOLZ, r: [Math.PI / 2 - 0.25, 0, 0], p: [0, 0.07, -0.18] },
  { g: kasten(0.26, 0.03, 0.26), f: EISEN, p: [0, -0.03, 0.2] },
  { g: kasten(0.03, 0.08, 0.26), f: EISEN2, p: [-0.13, 0, 0.2] },
  { g: kasten(0.03, 0.08, 0.26), f: EISEN2, p: [0.13, 0, 0.2] },
  ...(farben ? [[-0.05, 0.05, 0.16, 0.1], [0.06, 0.05, 0.22, 0.1], [0, 0.13, 0.2, 0.09]].map(([x, y, z, r], i) => ({ g: brocken(r), f: farben[i], p: [x, y, z] })) : []),
]);
export const eimer = (farben) => modell([
  { g: rolle(0.13, 0.24, 10, 0.17), f: '#8f8da0' },
  { g: rolle(0.175, 0.03, 10), f: EISEN2, p: [0, 0.12, 0] },
  { g: rolle(0.15, 0.03, 10), f: MESSING, p: [0, -0.02, 0] },
  ...(farben ? [[-0.06, 0.03], [0.06, 0.04], [0, -0.06], [0, 0.02]].map(([x, z], i) => ({ g: brocken(0.09), f: farben[i], p: [x, 0.15 + (i === 3 ? 0.07 : 0), z] })) : []),
]);

function kohleOderErz(farben) {
  const g = new THREE.Group();
  const klumpen = modell([
    { g: brocken(0.13), f: farben[0], p: [-0.07, 0, 0] },
    { g: brocken(0.11), f: farben[2], p: [0.1, 0.01, 0.02] },
    { g: brocken(0.09), f: farben[1], p: [0.01, 0.1, 0] },
  ]);
  const teile = [klumpen, schaufel(farben), eimer(farben)];
  g.add(...teile);
  g.userData.menge = (m) => teile.forEach((t, i) => { t.visible = i === (m >= 5 ? 2 : m >= 3 ? 1 : 0); });
  return g;
}

// Mehrere gleiche Stücke übereinander
function stapel(bau, hoehe) {
  const g = new THREE.Group(), teile = [0, 1, 2].map((i) => { const o = bau(); o.position.y += i * hoehe; g.add(o); return o; });
  g.userData.menge = (m) => teile.forEach((t, i) => { t.visible = i < m; });
  return g;
}

// Ein Stück von allem, so wie es auf dem Förderband liegt und am Greifarm hängt. Quer zur Fahrt.
export function baueWaren(traegerGeo) {
  const klumpen = (f) => verschmelze([[0.1, -0.05, 0.07, -0.03], [0.085, 0.07, 0.06, 0.05], [0.07, 0.02, 0.15, 0]].map(([r, x, y, z], i) => ({ g: brocken(r), f: f[i], p: [x, y, z] })));
  const warm = glut();
  warm.userData.heiss(0.22);
  return {
    erz: { geo: klumpen(FARBE_ERZ), stoff },
    kohle: { geo: klumpen(FARBE_KOHLE), stoff },
    block: { geo: kasten(0.2, 0.13, 0.36).translate(0, 0.065, 0), stoff: warm },
    traeger: { geo: traegerGeo.clone().scale(1, 1, 0.66).translate(0, 0.09, -0.33), stoff: stoffEisen },
  };
}

export function trageDinge(traegerGeo) {
  const kelle = new THREE.Group();
  kelle.add(modell([
    { g: rolle(0.13, 0.15, 10, 0.16), f: EISEN2 },
    { g: rolle(0.018, 0.5, 6), f: EISEN, r: [Math.PI / 2 - 0.35, 0, 0], p: [0, 0.12, -0.3] },
  ], stoffEisen));
  const inhalt = new THREE.Mesh(rolle(0.135, 0.03, 10), glut());
  inhalt.position.y = 0.075;
  kelle.add(inhalt);
  kelle.userData.menge = (m) => kelle.scale.setScalar(1 + (m - 1) * 0.22);

  const warm = glut();
  warm.userData.heiss(0.2);
  const dinge = {
    erz: kohleOderErz(FARBE_ERZ),
    kohle: kohleOderErz(FARBE_KOHLE),
    kelle,
    block: stapel(() => new THREE.Mesh(kasten(0.5, 0.14, 0.24), warm), 0.15),
    traeger: stapel(() => {
      const o = new THREE.Mesh(traegerGeo, stoffEisen);
      o.scale.set(1, 1, 1.25);
      o.rotation.y = Math.PI / 2;
      o.position.x = -0.62;
      return o;
    }, 0.17),
  };
  for (const d of Object.values(dinge)) d.traverse((o) => { o.castShadow = true; });
  return dinge;
}
