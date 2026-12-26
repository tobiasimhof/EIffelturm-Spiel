// Der Kran: ein Gittermast aus Holz mit drehbarem Ausleger, Laufkatze und Haken. Wo der Haken gerade ist, sagt regeln/kran.js.
// Dazu die kleine Bühne unter allem, was oben an einem Steg hängt.

import * as THREE from 'three';
import { gueteBei } from '../regeln/sorten.js';
import { kasten, modell, rolle, stoffEisen, verschmelze, stoff, zeigeGuete } from './formen.js';
import { standschatten } from './stoffe.js';
import { EISEN, EISEN2, HOLZ, HOLZ2, MESSING } from './stationen.js';

const SEIL = '#d8c08e', ROT = '#b5532f', STEIN = '#bfb199';
const FELD = 0.8, FELDER = 18, BREIT = 0.32; // Höhe eines Mastfelds, so viele höchstens, Breite des Masts
const ARM = 4, HINTEN = 1.1; // der Ausleger ist so lang gebaut und wird auf die richtige Länge gezogen
const RUHE = { oben: 3.4, laenge: 2.4, winkel: Math.PI, r: 1.5, y: 2.4, last: 0 };

const v = new THREE.Vector3(), q = new THREE.Quaternion(), e = new THREE.Euler(), HOCH = new THREE.Vector3(0, 1, 0);
// Ein Stab von a nach b
function stab(a, b, dick, f, rund = false) {
  v.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
  const l = v.length();
  e.setFromQuaternion(q.setFromUnitVectors(HOCH, v.normalize()));
  return { g: rund ? rolle(dick, l, 6) : kasten(dick, l, dick), f, p: a.map((w, i) => (w + b[i]) / 2), r: [e.x, e.y, e.z] };
}

function mastfeld() {
  const h = BREIT / 2, teile = [];
  for (const x of [-h, h]) for (const z of [-h, h]) teile.push({ g: kasten(0.065, FELD, 0.065), f: HOLZ, p: [x, FELD / 2, z] }, { g: kasten(0.078, 0.06, 0.078), f: EISEN, p: [x, 0.03, z] });
  for (const i of [-1, 1]) {
    teile.push({ g: kasten(BREIT, 0.045, 0.03), f: HOLZ2, p: [0, 0.03, i * h] }, { g: kasten(0.03, 0.045, BREIT), f: HOLZ2, p: [i * h, 0.03, 0] });
    teile.push(stab([-h * i, 0.05, h * i], [h * i, FELD - 0.02, h * i], 0.032, HOLZ2), stab([h * i, 0.05, -h * i], [h * i, FELD - 0.02, h * i], 0.032, HOLZ2));
  }
  return verschmelze(teile);
}

// Zeigt nach +z. Oben ein Gurt aus Eisen, unten zwei Balken, auf denen die Laufkatze fährt
function ausleger() {
  const teile = [], n = 7;
  for (const x of [-0.11, 0.11]) teile.push({ g: kasten(0.05, 0.07, ARM), f: HOLZ, p: [x, 0, ARM / 2] });
  teile.push(stab([0, 0.3, 0.1], [0, 0.12, ARM - 0.05], 0.05, HOLZ2));
  for (let i = 0; i <= n; i++) {
    const z = 0.12 + ((ARM - 0.2) * i) / n, y = 0.3 - 0.18 * (z / ARM);
    for (const x of [-0.11, 0.11]) teile.push(stab([x, 0.02, z], [0, y, Math.min(ARM - 0.06, z + (i < n ? 0.27 : 0))], 0.024, EISEN));
    teile.push({ g: kasten(0.24, 0.03, 0.04), f: EISEN2, p: [0, 0.04, z] });
  }
  teile.push({ g: kasten(0.3, 0.12, 0.06), f: ROT, p: [0, 0.02, ARM] }, stab([0, 0.98, 0], [0, 0.2, ARM * 0.82], 0.014, SEIL, true));
  return modell(teile);
}
// Dreht sich mit: der Kopf des Masts und hinten das Gegengewicht
function kopf() {
  const teile = [
    { g: rolle(0.25, 0.07, 16), f: EISEN2, p: [0, -0.07, 0] }, { g: kasten(0.12, 1, 0.12), f: HOLZ, p: [0, 0.48, 0] }, { g: kasten(0.16, 0.07, 0.16), f: EISEN, p: [0, 0.98, 0] },
    { g: kasten(0.3, 0.2, 0.3), f: HOLZ2, p: [0, 0.06, 0] },
    { g: kasten(0.42, 0.34, 0.3), f: STEIN, p: [0, -0.06, -HINTEN] }, { g: kasten(0.45, 0.04, 0.33), f: EISEN, p: [0, 0.06, -HINTEN] }, { g: kasten(0.45, 0.04, 0.33), f: EISEN, p: [0, -0.18, -HINTEN] },
    stab([0, 0.98, 0], [0, 0.1, -HINTEN], 0.014, SEIL, true),
  ];
  for (const x of [-0.11, 0.11]) teile.push({ g: kasten(0.05, 0.07, HINTEN), f: HOLZ, p: [x, 0, -HINTEN / 2] });
  return modell(teile);
}
const sockel = () => modell([
  ...[-0.3, 0, 0.3].map((z) => ({ g: kasten(0.88, 0.07, 0.16), f: HOLZ2, p: [0, 0.035, z] })),
  ...[-0.32, 0.32].map((x) => ({ g: kasten(0.12, 0.09, 0.88), f: HOLZ, p: [x, 0.11, 0] })),
  { g: kasten(0.5, 0.05, 0.5), f: EISEN, p: [0, 0.16, 0] },
  // Streben halten den Mast
  ...[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([x, z]) => stab([x * 0.4, 0.14, z * 0.4], [x * 0.17, 0.95, z * 0.17], 0.055, HOLZ2)),
  // Lager der Winde
  ...[-0.15, 0.15].map((x) => ({ g: kasten(0.035, 0.34, 0.1), f: EISEN2, p: [x, 0.3, 0.32] })),
]);
const trommel = () => modell([
  { g: rolle(0.075, 0.26, 14), f: SEIL, r: [0, 0, Math.PI / 2] }, ...[-0.13, 0.13].map((x) => ({ g: rolle(0.115, 0.02, 18), f: EISEN, r: [0, 0, Math.PI / 2], p: [x, 0, 0] })),
  { g: rolle(0.018, 0.46, 8), f: EISEN2, r: [0, 0, Math.PI / 2] }, { g: kasten(0.02, 0.2, 0.03), f: EISEN2, p: [0.23, 0.08, 0] }, { g: rolle(0.018, 0.1, 8), f: HOLZ, r: [0, 0, Math.PI / 2], p: [0.28, 0.17, 0] },
], stoffEisen);
// Die Dampfwinde hat einen kleinen Kessel. Er steht neben dem Mast auf dem Sockel
const kessel = () => modell([
  { g: rolle(0.13, 0.05, 18), f: EISEN2, p: [-0.3, 0.18, -0.28] }, { g: rolle(0.115, 0.36, 18), f: '#5f7f6a', p: [-0.3, 0.37, -0.28] },
  ...[0.27, 0.49].map((y) => ({ g: rolle(0.121, 0.025, 18), f: MESSING, p: [-0.3, y, -0.28] })),
  { g: rolle(0.115, 0.07, 18, 0.05), f: '#5f7f6a', p: [-0.3, 0.585, -0.28] }, { g: rolle(0.035, 0.32, 10), f: EISEN, p: [-0.3, 0.76, -0.28] }, { g: rolle(0.035, 0.05, 10, 0.055), f: EISEN2, p: [-0.3, 0.94, -0.28] },
], stoffEisen);
const katze = () => modell([
  { g: kasten(0.3, 0.05, 0.24), f: EISEN2, p: [0, -0.075, 0] }, ...[-0.11, 0.11].flatMap((x) => [-0.08, 0.08].map((z) => ({ g: rolle(0.035, 0.03, 10), f: EISEN, r: [0, 0, Math.PI / 2], p: [x, -0.05, z] }))),
], stoffEisen);
const haken = () => modell([
  { g: kasten(0.12, 0.13, 0.07), f: ROT, p: [0, 0, 0] }, { g: rolle(0.05, 0.085, 12), f: MESSING, r: [Math.PI / 2, 0, 0] },
  { g: new THREE.TorusGeometry(0.045, 0.014, 6, 12, Math.PI * 1.5), f: EISEN2, p: [0, -0.11, 0], r: [0, 0, Math.PI * 0.75] },
], stoffEisen);

const JE_LAGE = 6, LAGE = 0.142, AB = 0.32; // das Bündel hängt so weit unter dem Haken
// waren: { geo, stoff } eines Trägers
export function kran({ geo, stoff: eisen }) {
  const g = new THREE.Group(), dreht = new THREE.Group(), last = new THREE.Group(), arm = ausleger(), k = katze(), rolleUnten = trommel(), dampf = kessel();
  const mast = new THREE.InstancedMesh(mastfeld(), stoff, FELDER), m = new THREE.Matrix4(), ort = new THREE.Vector3(), gross = new THREE.Vector3(1, 1, 1);
  mast.castShadow = mast.receiveShadow = true;
  mast.frustumCulled = false;
  mast.userData.umriss = true; // auch beim Hinstellen zu sehen
  rolleUnten.position.set(0, 0.4, 0.32);
  dreht.add(kopf(), arm, k);
  const seile = [-0.03, 0.03].map((x) => { const o = modell([{ g: rolle(0.009, 1, 5), f: SEIL, p: [x, 0.5, 0] }]); return o; }), zugseil = modell([{ g: rolle(0.009, 1, 5), f: SEIL, p: [0, 0.5, 0] }]);
  zugseil.position.set(0, 0.4, 0.19);
  const schlingen = modell([-1, 1].flatMap((i) => [stab([0, -0.13, 0], [i * 0.36, -AB, 0.2], 0.012, SEIL, true), stab([0, -0.13, 0], [i * 0.36, -AB, -0.2], 0.012, SEIL, true)]));
  const buendel = new THREE.InstancedMesh(geo, eisen, 42), quer = new THREE.Quaternion().setFromAxisAngle(HOCH, Math.PI / 2);
  buendel.castShadow = buendel.receiveShadow = true;
  buendel.frustumCulled = false;
  last.add(haken(), schlingen, buendel);
  g.add(sockel(), rolleUnten, dampf, mast, dreht, zugseil, ...seile, last, standschatten([[0, 0, 0.9, 0.9]]));
  let hoch = null, menge = -1, vorher = null;
  return {
    gruppe: g, rauch: new THREE.Vector3(-0.3, 1, -0.28),
    // w: wo der Haken ist (hakenVon in regeln/kran.js). stark: mit Dampfwinde. sofort: ohne langsam zu wachsen
    zeige(b, an, dt, { w = RUHE, stark = false, sofort = false } = {}) {
      const grund = g.position.y, eigen = g.rotation.y, soll = w.oben - (w === RUHE ? 0 : grund);
      // Der Mast wächst, wenn weiter oben eine Sammelstation dazukommt
      const alt = hoch;
      hoch = hoch === null || sofort || !dt ? soll : hoch + Math.min(dt * 3, Math.max(-dt * 3, soll - hoch));
      if (alt !== hoch) {
        const h = hoch - 0.27, n = Math.min(FELDER, Math.max(1, Math.round(h / FELD)));
        for (let i = 0; i < n; i++) mast.setMatrixAt(i, m.compose(ort.set(0, 0.17 + (h * i) / n, 0), q.identity(), gross.set(1, h / n / FELD, 1)));
        mast.count = n;
        mast.instanceMatrix.needsUpdate = true;
        zugseil.scale.y = Math.max(0.1, hoch - 0.45);
      }
      dampf.visible = stark;
      dreht.position.y = hoch;
      dreht.rotation.y = w.winkel - eigen;
      arm.scale.z = w.laenge / ARM;
      k.position.z = w.r;
      const y = Math.min(w === RUHE ? w.y : w.y - grund, hoch - 0.4), x = Math.sin(w.winkel - eigen) * w.r, z = Math.cos(w.winkel - eigen) * w.r;
      last.position.set(x, y, z);
      last.rotation.y = w.last - eigen;
      seile.forEach((o) => { o.position.set(x, y + 0.05, z); o.rotation.y = w.winkel - eigen; o.scale.y = Math.max(0.05, hoch - 0.12 - y); });
      // Die Trommel dreht sich, solange sich der Haken hebt oder senkt
      if (vorher !== null) rolleUnten.rotation.x += (y - vorher) * 7;
      vorher = y;
      const jetzt = b.hand ? Math.min(42, b.menge) : 0;
      schlingen.visible = buendel.visible = jetzt > 0;
      if (jetzt === menge) return;
      menge = buendel.count = jetzt;
      for (let i = 0; i < jetzt; i++) buendel.setMatrixAt(i, m.compose(ort.set(i % 2 ? 0.31 : -0.31, -AB - LAGE * (1 + Math.floor(i / JE_LAGE)), 0.14 - Math.floor((i % JE_LAGE) / 2) * 0.14), quer, gross.set(0.95, 0.95, 0.9)));
      buendel.instanceMatrix.needsUpdate = true;
      zeigeGuete(buendel, (i) => gueteBei(b, i, jetzt));
    },
  };
}

// Trägt, was außen am Steg hängt: Bohlen auf zwei Balken, die unter dem Steg weiterlaufen. b, t: wie groß, der Steg liegt hinten (-z)
export function buehne(b, t) {
  const teile = [], n = Math.round((t + 0.1) / 0.2);
  for (let i = 0; i < n; i++) teile.push({ g: kasten(b + 0.12, 0.06, (t + 0.1) / n - 0.015), f: ['#b98d5e', '#a97e52', '#c39a6b'][i % 3], m: 'holz', p: [0, -0.035, -(t + 0.1) / 2 + ((i + 0.5) * (t + 0.1)) / n + 0.03] });
  for (const x of [-b / 2 + 0.14, b / 2 - 0.14]) teile.push({ g: kasten(0.09, 0.11, t + 1.15), f: HOLZ2, p: [x, -0.225, -0.5] }, { g: kasten(0.07, 0.11, t), f: HOLZ, p: [x, -0.12, 0.03] });
  for (const z of [-t * 0.3, t * 0.35]) teile.push({ g: kasten(b + 0.06, 0.06, 0.07), f: HOLZ2, p: [0, -0.1, z] });
  return modell(teile);
}
