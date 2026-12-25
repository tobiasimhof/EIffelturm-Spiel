// Der Löschwagen der Polizei: Beim Streik fährt er quer in die Zufahrt. Wer den Schlauch holt, zieht ihn hinter sich her

import * as THREE from 'three';
import { LOESCHWAGEN } from '../daten/streik.js';
import { hatSchlauch } from '../regeln/streik.js';
import { kasten, kugel, modell, rolle, stoffEisen } from './formen.js';
import { standschatten } from './stoffe.js';
import { EISEN2, HOLZ, HOLZ2, MESSING } from './stationen.js';

const BLAU = '#33508c', BLAU2 = '#27406f', CREME = '#f4ead5', ROT = '#b5432f', SCHLAUCH = '#d9c79c', SCHLAUCH2 = '#c2ad7e';
const LIEGT = [Math.PI / 2, 0, 0]; // eine Rolle mit der Achse quer zum Wagen

function schrift() {
  const b = document.createElement('canvas');
  b.width = 512; b.height = 104;
  const c = b.getContext('2d');
  c.fillStyle = BLAU; c.fillRect(0, 0, 512, 104);
  c.fillStyle = CREME; c.textAlign = 'center'; c.textBaseline = 'middle';
  c.font = '700 84px "Zilla Slab", Georgia, serif';
  c.letterSpacing = '14px';
  c.fillText('POLICE', 262, 56);
  const t = new THREE.CanvasTexture(b);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return new THREE.MeshStandardMaterial({ map: t, roughness: 0.7 });
}

// Vorn ist +x, die Räder stehen bei y = 0
function wagen() {
  const g = new THREE.Group(), teile = [
    { g: kasten(3.1, 0.12, 0.62), f: EISEN2, p: [0, 0.4, 0] },
    // Aufbau mit Zierleisten
    { g: kasten(1.85, 0.6, 1.0), f: BLAU, p: [-0.62, 0.79, 0] }, { g: kasten(1.89, 0.05, 1.04), f: CREME, p: [-0.62, 0.74, 0] }, { g: kasten(1.89, 0.05, 1.04), f: BLAU2, p: [-0.62, 1.1, 0] },
    // Fahrerplatz: Boden, Bank mit Lehne, Spritzbrett und Lenkrad
    { g: kasten(0.72, 0.08, 1.0), f: HOLZ2, p: [0.62, 0.5, 0] }, { g: kasten(0.36, 0.2, 0.9), f: '#7c4a30', p: [0.46, 0.64, 0] }, { g: kasten(0.09, 0.42, 0.9), f: '#8d5638', p: [0.28, 0.95, 0], r: [0, 0, 0.12] },
    { g: kasten(0.05, 0.36, 0.96), f: BLAU, p: [0.98, 0.72, 0] },
    // Haube, Trittbretter und Kotflügel
    { g: kasten(0.6, 0.38, 0.66), f: BLAU, p: [1.28, 0.68, 0] }, { g: kasten(0.62, 0.05, 0.7), f: BLAU2, p: [1.28, 0.89, 0] }, { g: kasten(0.05, 0.34, 0.6), f: EISEN2, p: [1.6, 0.68, 0] },
    ...[-1, 1].flatMap((z) => [{ g: kasten(0.86, 0.05, 0.26), f: BLAU2, p: [1.08, 0.78, z * 0.56] }, { g: kasten(0.9, 0.04, 0.22), f: HOLZ, p: [0.1, 0.33, z * 0.56] }]),
    // Wassertank mit Reifen und Einfüllstutzen
    { g: rolle(0.33, 1.1, 18), f: ROT, p: [-0.32, 1.28, 0], r: [0, 0, Math.PI / 2] },
    // Die Leiter obendrauf
    ...[-0.13, 0.13].map((z) => ({ g: kasten(2.5, 0.05, 0.04), f: HOLZ, p: [-0.2, 1.72, z] })), ...Array.from({ length: 9 }, (_, i) => ({ g: rolle(0.014, 0.28, 6), f: HOLZ2, p: [-1.3 + i * 0.275, 1.72, 0], r: LIEGT })),
    ...[-0.8, 0.2].map((x) => ({ g: kasten(0.05, 0.16, 0.34), f: EISEN2, p: [x, 1.63, 0] })),
    // Trommel mit dem Schlauch, hinten
    { g: rolle(0.29, 0.6, 20), f: SCHLAUCH, p: [-1.26, 1.32, 0], r: LIEGT }, ...[-0.2, -0.1, 0, 0.1, 0.2].map((z) => ({ g: rolle(0.3, 0.05, 20), f: SCHLAUCH2, p: [-1.26, 1.32, z], r: LIEGT })),
    ...[-0.33, 0.33].flatMap((z) => [{ g: rolle(0.36, 0.04, 20), f: ROT, p: [-1.26, 1.32, z], r: LIEGT }, { g: rolle(0.1, 0.05, 12), f: EISEN2, p: [-1.26, 1.32, z * 1.06], r: LIEGT }]),
  ];
  // Räder mit Speichen
  for (const x of [-1.05, 1.08]) for (const z of [-0.58, 0.58]) {
    teile.push({ g: rolle(0.36, 0.1, 20), f: '#3a322f', p: [x, 0.36, z], r: LIEGT }, { g: rolle(0.29, 0.115, 20), f: '#5a4636', p: [x, 0.36, z], r: LIEGT });
    for (let i = 0; i < 4; i++) teile.push({ g: kasten(0.58, 0.05, 0.13), f: ROT, p: [x, 0.36, z], r: [0, 0, (i * Math.PI) / 4] });
    teile.push({ g: rolle(0.07, 0.17, 10), f: MESSING, p: [x, 0.36, z], r: LIEGT });
  }
  const messing = [
    ...[-0.6, -0.04].map((x) => ({ g: rolle(0.338, 0.05, 18), f: MESSING, p: [x, 1.28, 0], r: [0, 0, Math.PI / 2] })), { g: rolle(0.07, 0.1, 10), f: MESSING, p: [-0.32, 1.62, 0] },
    { g: kasten(0.03, 0.4, 0.66), f: MESSING, p: [1.63, 0.68, 0] }, ...[-0.2, -0.1, 0, 0.1, 0.2].map((z) => ({ g: kasten(0.02, 0.3, 0.05), f: EISEN2, p: [1.645, 0.68, z] })),
    ...[-0.4, 0.4].map((z) => ({ g: rolle(0.1, 0.13, 12, 0.075), f: MESSING, p: [1.6, 0.93, z], r: [0, 0, Math.PI / 2] })), ...[-0.4, 0.4].map((z) => ({ g: rolle(0.075, 0.02, 12), f: '#fff2c9', p: [1.665, 0.93, z], r: [0, 0, Math.PI / 2] })),
    // Lenkrad und Glocke
    { g: rolle(0.018, 0.5, 6), f: EISEN2, p: [0.86, 0.86, 0.2], r: [0, 0, 0.5] }, { g: new THREE.TorusGeometry(0.13, 0.017, 6, 18), f: HOLZ2, p: [0.74, 1.08, 0.2], r: [Math.PI / 2 + 0.05, -0.5, 0] },
    { g: rolle(0.02, 0.34, 6), f: EISEN2, p: [0.98, 1.06, -0.36] }, { g: rolle(0.1, 0.13, 12, 0.045), f: MESSING, p: [0.98, 1.2, -0.36] },
    { g: rolle(0.022, 0.5, 6), f: EISEN2, p: [0.98, 1.1, 0.36] },
  ];
  const tafeln = [-1, 1].map((z) => { const o = new THREE.Mesh(new THREE.PlaneGeometry(1.45, 0.295), schriftStoff); o.position.set(-0.62, 0.92, z * 0.506); o.rotation.y = z < 0 ? Math.PI : 0; return o; });
  const licht = new THREE.Mesh(kugel(0.075), new THREE.MeshBasicMaterial({ color: '#4f9dff' }));
  licht.position.set(0.98, 1.4, 0.36);
  g.add(modell(teile), modell(messing, stoffEisen), ...tafeln, licht, standschatten([[0, 0, 3.3, 1.35]]));
  return { gruppe: g, licht };
}
let schriftStoff = null;

const FAHRT = 3.2; // Sekunden für die Anfahrt
const TROMMEL = [1.26, 0.97, -0.3]; // Hier kommt der Schlauch heraus. Der Wagen steht mit der Front nach links (−x)
const STUECK = 0.4, STUECKE = 260;

export function baueLoeschwagen(gltf) {
  schriftStoff ??= schrift();
  const gruppe = new THREE.Group(), { gruppe: auto, licht } = wagen(), { x: X, z: Z } = LOESCHWAGEN;
  const mann = gltf.scene, mixer = new THREE.AnimationMixer(mann);
  mann.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  const bewegt = (name) => mixer.clipAction(gltf.animations.find((a) => a.name === name)), steht = bewegt('idle'), faehrt = bewegt('drive');
  steht.play(); faehrt.play();
  // Der Schlauch am Boden: lauter kurze gerade Stücke entlang des Wegs, den man gegangen ist
  const seil = new THREE.InstancedMesh(rolle(0.034, 1, 7).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({ color: SCHLAUCH, roughness: 0.9 }), STUECKE);
  seil.frustumCulled = false; seil.receiveShadow = true;
  gruppe.add(auto, mann, seil);
  const V = (x, y, z) => new THREE.Vector3(x, y, z), m = new THREE.Matrix4(), q = new THREE.Quaternion(), VORN = V(0, 0, 1), d = V(0, 0, 0), g = V(1, 1, 1), p = V(0, 0, 0);
  let weg = [], stand = null, da = 0, zeit = 0; // da: 0 weg, 1 steht vor dem Tor
  function legeSchlauch(s) {
    seil.visible = hatSchlauch(s) && da === 1;
    if (!hatSchlauch(s)) { weg = []; return; }
    if (!weg.length) weg = [V(X + TROMMEL[0], TROMMEL[1], Z + TROMMEL[2]), V(X + TROMMEL[0], 0.035, Z + TROMMEL[2] - 0.75)];
    const { x, z, blick } = s.figur, y = s.figur.y + 0.035, letzte = weg.at(-1);
    if (Math.hypot(letzte.x - x, letzte.y - y, letzte.z - z) > STUECK) {
      // Kommt man wieder an einer alten Stelle vorbei, liegt keine Schlaufe da
      const alt = weg.findIndex((w, i) => i && i < weg.length - 3 && Math.hypot(w.x - x, 2 * (w.y - y), w.z - z) < 0.55);
      if (alt > 0) weg.length = alt + 1;
      weg.push(V(x, y, z));
      // Ecken werden rund
      if (weg.length > 4) weg.at(-2).lerp(d.addVectors(weg.at(-3), weg.at(-1)).multiplyScalar(0.5), 0.5);
      if (weg.length > STUECKE - 2) weg.splice(2, 1);
    }
    const alle = [...weg, V(x - Math.sin(blick) * 0.12, y + 0.1, z - Math.cos(blick) * 0.12)];
    seil.count = alle.length - 1;
    for (let i = 1; i < alle.length; i++) {
      d.subVectors(alle[i], alle[i - 1]);
      const l = d.length() || 1e-3;
      seil.setMatrixAt(i - 1, m.compose(p.addVectors(alle[i], alle[i - 1]).multiplyScalar(0.5), q.setFromUnitVectors(VORN, d.divideScalar(l)), g.set(1, 1, l + 0.03)));
    }
    seil.instanceMatrix.needsUpdate = true;
  }
  const weich = THREE.MathUtils.smoothstep;
  return {
    gruppe,
    // staub(ort): Beim Bremsen wirbelt es auf
    zeige(s, dt, { staub }) {
      const an = s.streik.an, vorher = da;
      zeit += dt;
      if (stand !== s) { stand = s; da = an ? 1 : 0; weg = []; } else da = THREE.MathUtils.clamp(da + (an ? dt : -dt) / FAHRT, 0, 1);
      gruppe.visible = da > 0;
      legeSchlauch(s);
      if (!gruppe.visible) return;
      // Kommt die Zufahrt herauf, dreht sich zum Schluss quer und fährt danach vorwärts wieder davon
      const u = 1 - (1 - da) ** 2, quer = weich(da, 0.62, 1), blick = an || da === 1 ? Math.PI / 2 + quer * (Math.PI / 2) : Math.PI * 1.5 - quer * (Math.PI / 2);
      auto.position.set(X + Math.sin(quer * Math.PI) * 0.5, da < 1 ? Math.abs(Math.sin(zeit * 26)) * 0.018 : 0, Z + (1 - u) * 34);
      auto.rotation.y = blick;
      if (an && vorher < 1 && da > 0.72) staub(p.set(auto.position.x + (Math.random() - 0.5) * 2.4, 0.08, auto.position.z + 0.5));
      licht.material.color.set(an && Math.sin(zeit * 7) > 0 ? '#9fd0ff' : '#2f6fd0');
      steht.setEffectiveWeight(da < 1 ? 0 : 1); faehrt.setEffectiveWeight(da < 1 ? 1 : 0);
      mixer.update(dt);
      if (da < 1) {
        // Während der Fahrt sitzt er am Lenkrad
        mann.position.copy(auto.localToWorld(p.set(0.5, 0.62, 0.1))); mann.rotation.y = blick + Math.PI / 2; mann.scale.setScalar(0.85);
      } else {
        mann.position.set(X - 2.15, 0, Z - 0.45); mann.scale.setScalar(1);
        const soll = Math.atan2(s.figur.x - mann.position.x, s.figur.z - mann.position.z);
        mann.rotation.y += Math.atan2(Math.sin(soll - mann.rotation.y), Math.cos(soll - mann.rotation.y)) * Math.min(1, dt * 5);
      }
    },
  };
}
