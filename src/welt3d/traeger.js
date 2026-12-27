// Der Träger aus Eisen: ein I-Profil mit Nieten. Ein Modell für alle Stellen.

import * as THREE from 'three';
import { ETAGEN } from '../daten/geruest.js';
import { etageFertig } from '../regeln/turmbau.js';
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

// Ohne Nieten für den Turm: Dort hängen Tausende davon
export function traegerEinfach() {
  return verschmelze([
    { g: kasten(0.13, 0.03, 1), f: EISEN, p: [0, 0.06, 0.5] },
    { g: kasten(0.13, 0.03, 1), f: EISEN, p: [0, -0.06, 0.5] },
    { g: kasten(0.04, 0.09, 1), f: DUNKEL, p: [0, 0, 0.5] },
  ]);
}

// Aus der Ferne sieht man nur noch einen Balken. Dazu dunkler, weil die Schatten im Profil fehlen
export const traegerFern = () => verschmelze([{ g: kasten(0.13, 0.145, 1), f: '#7d5141', p: [0, 0, 0.5] }]);

// Und von ganz weit weg reichen drei Seiten ohne Enden: ein Sechstel vom einfachen Modell
export const traegerWeit = () => verschmelze([{ g: new THREE.CylinderGeometry(0.088, 0.088, 1, 3, 1, true).rotateX(Math.PI / 2), f: '#7d5141', p: [0, 0, 0.5] }]);
// Welches Modell zeigt man auf diese Entfernung? 0: genau, 1: ab FERN einfach, 2: ab WEIT nur noch grob. In Metern.
// Knapp an der Grenze bleibt es, wie es ist, damit nichts flackert
const FERN = 14, WEIT = 38;
export function genauigkeit(weg, bisher = null) {
  const neu = weg > WEIT ? 2 : weg > FERN ? 1 : 0;
  return bisher !== null && (Math.abs(weg - FERN) <= 1 || Math.abs(weg - WEIT) <= 1) ? bisher : neu;
}
// Liegt der Boden einer Etage dazwischen, sieht man fast nichts davon: Dann zählt es, als wäre es so viel weiter weg
export const hinterDemBoden = (s, y) => ETAGEN.reduce((n, e) => (etageFertig(s, e.nr) && Math.abs(y - e.y) > 2 && (s.figur.y > e.y - 0.5) !== (y > e.y) ? n + FERN : n), 0);

const DICKE = { kante: 1.15, ring: 0.6, strebe: 0.55, kreuz: 0.95, riegel: 0.95, steg: 0.55 };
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
