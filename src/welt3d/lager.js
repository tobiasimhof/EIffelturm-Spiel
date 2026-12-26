// Die Sammelstation: ein Holzrost mit Rungen an den Seiten, dazwischen liegen die Träger im Stapel.
// Vorn und hinten steht auf einer Tafel, wie viele es sind.

import * as THREE from 'three';
import { ANFANG } from '../daten/werte.js';
import { gueteBei } from '../regeln/sorten.js';
import { kasten, modell, zeigeGuete } from './formen.js';
import { standschatten } from './stoffe.js';
import { EISEN, EISEN2, HOLZ, HOLZ2 } from './stationen.js';
import { traegerEinfach } from './traeger.js';

const JE_LAGE = 12, LAGE = 0.142, UNTEN = 0.13; // zwei Reihen zu sechs Trägern
const stufeVon = (platz) => (platz > 50 ? 3 : platz > 25 ? 2 : platz > ANFANG.platz ? 1 : 0);
const HOEHEN = [0.42, 0.62, 0.92, 1.45]; // so hoch sind die Rungen, wenn 10, 25, 50 oder 100 Träger hineinpassen

const rost = () => [
  { g: kasten(1.3, 0.05, 0.9), f: HOLZ2, p: [0, 0.025, 0] },
  ...[-0.48, -0.12, 0.12, 0.48].map((x) => ({ g: kasten(0.09, 0.07, 0.88), f: HOLZ, p: [x, 0.085, 0] })),
];
function rungen(i) {
  const h = HOEHEN[i], eisen = i > 1, teile = [];
  for (const z of [-0.44, 0.44]) {
    for (const x of [-0.56, 0, 0.56]) teile.push({ g: kasten(0.06, h, 0.05), f: eisen ? EISEN2 : HOLZ2, p: [x, h / 2, z] }, { g: kasten(0.075, 0.05, 0.065), f: EISEN, p: [x, h, z] });
    for (let y = 0.3; y < h - 0.05; y += 0.36) teile.push({ g: kasten(1.2, 0.035, 0.03), f: eisen ? EISEN : HOLZ, p: [0, y, z] });
  }
  return teile;
}

// Tafel mit der Anzahl, wird nur neu gemalt, wenn sich etwas ändert
function tafel() {
  const b = document.createElement('canvas'), c = b.getContext('2d');
  b.width = 256; b.height = 112;
  const bild = new THREE.CanvasTexture(b);
  bild.colorSpace = THREE.SRGBColorSpace; bild.anisotropy = 4;
  let alt = '';
  const rand = new THREE.MeshLambertMaterial({ color: '#5a3f2b' }), vorn = new THREE.MeshLambertMaterial({ map: bild });
  return {
    stoff: [rand, rand, rand, rand, vorn, vorn],
    schreibe(n, platz) {
      const text = `${n} / ${platz}`;
      if (alt === text) return;
      alt = text;
      c.fillStyle = n >= platz ? '#d98a3a' : '#e9d9b8'; c.fillRect(0, 0, b.width, b.height);
      c.strokeStyle = '#5a3f2b'; c.lineWidth = 10; c.strokeRect(5, 5, b.width - 10, b.height - 10);
      c.fillStyle = '#33261f'; c.font = '700 62px "Zilla Slab", Rockwell, Georgia, serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillText(text, b.width / 2, b.height / 2 + 4);
      bild.needsUpdate = true;
    },
  };
}

let einfach = null; // alle Stationen teilen sich die Form

export function sammelstation({ stoff }) {
  einfach ??= traegerEinfach();
  const g = new THREE.Group(), stufen = HOEHEN.map((_, i) => modell(rungen(i))), brett = tafel();
  g.add(modell(rost()), ...stufen, standschatten([[0, 0, 1.3, 0.9]]));
  const schilder = [1, -1].map((i) => { const o = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.175, 0.02), brett.stoff); o.position.set(-0.28, 0.24, 0.475 * i); g.add(o); return o; });
  // Ohne Nieten: Ein volles Lager hat hundert Träger, mit Nieten wären das zehnmal so viele Dreiecke
  const stapel = new THREE.InstancedMesh(einfach, stoff, 108), m = new THREE.Matrix4();
  stapel.castShadow = stapel.receiveShadow = true;
  // Die Träger liegen quer, das Modell zeigt nach hinten
  const quer = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI / 2), gross = new THREE.Vector3(0.95, 0.95, 0.9), ort = new THREE.Vector3();
  for (let i = 0; i < 108; i++) {
    const j = i % JE_LAGE;
    stapel.setMatrixAt(i, m.compose(ort.set(j % 2 ? 0.31 : -0.31, UNTEN + Math.floor(i / JE_LAGE) * LAGE, 0.35 - Math.floor(j / 2) * 0.14), quer, gross));
  }
  stapel.computeBoundingSphere(); // für den vollen Stapel: Außerhalb des Bildes wird er nicht gezeichnet
  stapel.count = 0;
  g.add(stapel);
  let alt = '';
  return {
    gruppe: g,
    zeige(b, an, dt, platz = ANFANG.platz) {
      const stufe = stufeVon(platz), n = b.traeger ?? 0;
      stufen.forEach((o, i) => { o.visible = i === stufe; });
      stapel.count = Math.min(108, n);
      stapel.visible = n > 0;
      // Die besten liegen oben
      const neu = `${n}|${b.poliert}|${b.glanz}`;
      if (neu !== alt) { alt = neu; zeigeGuete(stapel, (i) => gueteBei(b, i, stapel.count)); }
      brett.schreibe(n, platz);
      schilder.forEach((o) => { o.visible = b.id !== undefined; });
    },
  };
}
