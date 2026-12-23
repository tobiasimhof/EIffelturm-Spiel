// Der Träger aus Eisen: ein I-Profil mit Nieten. Ein Modell für alle Stellen.

import * as THREE from 'three';
import { kasten, verschmelze } from './formen.js';

const EISEN = '#8a5a48', DUNKEL = '#6f4638', NIETE = '#a87460';

// Länge 1 entlang der z-Achse, von 0 bis 1
export function traegerForm() {
  const teile = [
    { g: kasten(0.13, 0.026, 1), f: EISEN, p: [0, 0.062, 0.5] },
    { g: kasten(0.13, 0.026, 1), f: EISEN, p: [0, -0.062, 0.5] },
    { g: kasten(0.03, 0.1, 1), f: DUNKEL, p: [0, 0, 0.5] },
  ];
  for (let i = 0; i < 7; i++) {
    const z = 0.05 + i * 0.15;
    for (const x of [-0.042, 0.042]) {
      teile.push({ g: kasten(0.022, 0.014, 0.022), f: NIETE, p: [x, 0.08, z] });
      teile.push({ g: kasten(0.022, 0.014, 0.022), f: NIETE, p: [x, -0.08, z] });
    }
  }
  return verschmelze(teile);
}

const DICKE = { stuetze: 1.5, riegel: 1, strebe: 0.75 };
const vor = new THREE.Vector3(0, 0, 1), dir = new THREE.Vector3();

// Lage eines Bauteils aus dem Bauplan als Matrix
export function teilLage(teil, ziel = new THREE.Matrix4(), mehr = 1) {
  const von = new THREE.Vector3(...teil.von);
  dir.set(...teil.bis).sub(von);
  const laenge = dir.length();
  const d = DICKE[teil.art] * mehr;
  const q = new THREE.Quaternion().setFromUnitVectors(vor, dir.normalize());
  return ziel.compose(von, q, new THREE.Vector3(d, d, laenge));
}
