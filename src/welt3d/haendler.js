// Die Stände auf der Baustelle mit ihren Händlern. Den dritten gibt es erst, wenn 500 Träger sitzen

import { L } from '../daten/sprache.js';
import * as THREE from 'three';
import { kasten, rolle, modell } from './formen.js';
import { standschatten } from './stoffe.js';
import { HOLZ, HOLZ2, EISEN, EISEN2, MESSING } from './stationen.js';
import { behaelter, werkzeug } from './dinge.js';
import { baueMensch, haltung } from './leute.js';
import { SELTEN } from '../daten/arbeiter.js';

export function schild(text) {
  const b = document.createElement('canvas');
  b.width = 512; b.height = 112;
  const c = b.getContext('2d');
  c.fillStyle = '#f4ead5'; c.fillRect(0, 0, 512, 112);
  c.strokeStyle = '#43352e'; c.lineWidth = 10; c.strokeRect(5, 5, 502, 102);
  c.fillStyle = '#38291f'; c.textAlign = 'center'; c.textBaseline = 'middle';
  c.font = '700 72px "Zilla Slab", Georgia, serif';
  c.fillText(text, 256, 60, 470);
  const t = new THREE.CanvasTexture(b);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return new THREE.Mesh(new THREE.PlaneGeometry(1.72, 0.376), new THREE.MeshBasicMaterial({ map: t }));
}

function stand(text, farbe, wer) {
  const g = new THREE.Group();
  const teile = [
    { g: kasten(2, 0.08, 1.1), f: HOLZ2, p: [0, 0.04, 0] },
    { g: kasten(1.9, 0.42, 0.1), f: HOLZ, p: [0, 0.29, 0.38] },
    { g: kasten(2, 0.07, 0.38), f: HOLZ2, p: [0, 0.53, 0.36] },
    { g: kasten(1.9, 0.9, 0.06), f: HOLZ, p: [0, 0.5, -0.5] },
    { g: kasten(0.7, 0.24, 0.5), f: HOLZ2, p: [0, 0.2, -0.1] }, // Tritt, damit man die Leute hinter der Theke sieht
  ];
  for (const x of [-0.94, 0.94]) for (const z of [-0.48, 0.48]) teile.push({ g: kasten(0.09, z > 0 ? 1.42 : 1.72, 0.09), f: HOLZ2, p: [x, z > 0 ? 0.71 : 0.86, z] });
  // Gestreiftes Stoffdach
  for (let i = 0; i < 8; i++) teile.push({ g: kasten(0.285, 0.05, 1.36), f: i % 2 ? '#f4ead5' : farbe, p: [-0.9975 + i * 0.285, 1.6, 0.06], r: [0.27, 0, 0] });
  for (let i = 0; i < 8; i++) teile.push({ g: kasten(0.285, 0.14, 0.04), f: i % 2 ? '#e9dbbd' : farbe, p: [-0.9975 + i * 0.285, 1.35, 0.71] });
  g.add(modell(teile));
  const brett = schild(text);
  brett.position.set(0, 1.87, 0.2);
  const halter = modell([{ g: kasten(1.8, 0.44, 0.05), f: HOLZ2, p: [0, 1.87, 0.17] }, { g: kasten(0.07, 0.5, 0.07), f: HOLZ2, p: [-0.7, 1.7, 0.14] }, { g: kasten(0.07, 0.5, 0.07), f: HOLZ2, p: [0.7, 1.7, 0.14] }]);
  g.add(brett, halter, standschatten([[0, 0, 2, 1.1]]));

  const mensch = baueMensch(wer), person = mensch.gruppe;
  person.position.set(0, 0.32, -0.08);
  g.add(person);

  // Ausrufezeichen: Hier kann man sich gerade etwas leisten
  const ruf = new THREE.Mesh(new THREE.OctahedronGeometry(0.2), new THREE.MeshBasicMaterial({ color: '#ffb347' }));
  const strich = modell([{ g: kasten(0.09, 0.3, 0.09), f: '#ff8a1f', p: [0, 0.12, 0] }, { g: kasten(0.09, 0.09, 0.09), f: '#ff8a1f', p: [0, -0.13, 0] }], new THREE.MeshBasicMaterial({ vertexColors: true }));
  ruf.geometry.dispose();
  ruf.geometry = rolle(0.27, 0.05, 20).rotateX(Math.PI / 2);
  ruf.material.color.set('#fff6e0');
  const blase = new THREE.Group();
  strich.position.z = 0.03;
  strich.castShadow = false;
  blase.add(ruf, strich);
  blase.position.set(0, 2.45, 0.2);
  g.add(blase);
  return { gruppe: g, person, mensch, blase };
}

const GENAU = 11; // so nah sieht man die Händler fein
export function baueHaendler() {
  const gruppe = new THREE.Group();
  const staende = {
    werkzeuge: stand(L('Werkzeuge'), '#b5532f', 'werkzeuge'),
    upgrades: stand(L('Upgrades'), '#4f7690', 'ingenieurin'),
    arbeiter: stand(L('Arbeiter'), '#5d8a3c', 'werber'),
  };
  // Ausgestellt: Spitzhacke und Eimer auf der Theke, die Schubkarre daneben
  const s1 = werkzeug(3), s2 = behaelter(3), karre = behaelter(5);
  s1.position.set(-0.78, 0.6, 0.4); s1.rotation.y = 1.45;
  s2.position.set(0.66, 0.565, 0.36);
  karre.position.set(-1.35, 0, 0.35); karre.rotation.y = 0.5;
  staende.werkzeuge.gruppe.add(s1, s2, karre, modell([{ g: rolle(0.1, 0.06, 8), f: MESSING, p: [0.35, 0.6, 0.42] }, { g: kasten(0.06, 0.05, 0.36), f: EISEN, p: [-0.98, 0.9, 0.52], r: [1.3, 0, 0] }]));
  // Bauplan, Papierrollen und ein kleines Turmmodell
  const turm = [];
  for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) turm.push({ g: kasten(0.035, 0.26, 0.035), f: '#8a5a48', p: [0.66 + x * 0.055, 0.68, 0.36 + z * 0.055], r: [z * -0.24, 0, x * 0.24] });
  turm.push({ g: kasten(0.12, 0.02, 0.12), f: '#6f4638', p: [0.66, 0.73, 0.36] }, { g: rolle(0.03, 0.26, 4, 0.008), f: '#8a5a48', p: [0.66, 0.92, 0.36] });
  staende.upgrades.gruppe.add(modell([
    ...turm,
    { g: kasten(0.5, 0.012, 0.3), f: '#8fb4cc', p: [-0.42, 0.575, 0.36], r: [0, 0.12, 0] },
    { g: rolle(0.03, 0.36, 8), f: '#fff6e0', p: [-0.02, 0.6, 0.4], r: [Math.PI / 2, 0, 0.7] },
    { g: rolle(0.03, 0.36, 8), f: '#e9dbbd', p: [0.1, 0.6, 0.32], r: [Math.PI / 2, 0, 0.4] },
    { g: kasten(0.03, 0.03, 0.03), f: EISEN2, p: [-0.62, 0.6, 0.28] },
  ]));
  // Helme in den Farben der vier Seltenheiten, der Vertrag und ein Tintenfass
  staende.arbeiter.gruppe.add(modell([
    ...Object.values(SELTEN).flatMap(({ farbe }, i) => { const x = -0.78 + i * 0.26; return [{ g: new THREE.SphereGeometry(0.085, 12, 5, 0, Math.PI * 2, 0, Math.PI / 2), f: farbe, p: [x, 0.572, 0.38] }, { g: rolle(0.105, 0.014, 14), f: farbe, p: [x, 0.572, 0.39] }, { g: kasten(0.026, 0.028, 0.15), f: farbe, p: [x, 0.645, 0.38] }]; }),
    { g: kasten(0.26, 0.01, 0.2), f: '#fff6e0', p: [0.42, 0.572, 0.38], r: [0, 0.2, 0] }, { g: rolle(0.035, 0.06, 8), f: EISEN2, p: [0.68, 0.595, 0.34] }, { g: kasten(0.008, 0.16, 0.02), f: '#f4ead5', p: [0.69, 0.68, 0.34], r: [0, 0, -0.35] },
  ]));
  gruppe.add(...Object.values(staende).map((s) => s.gruppe));
  let zeit = 0;
  const wo = new THREE.Vector3(), q = new THREE.Quaternion();
  return {
    gruppe, staende: Object.fromEntries(Object.entries(staende).map(([id, s]) => [id, s.gruppe])),
    zeige(dt, figur, lohnt, kamera) {
      zeit += dt;
      for (const [id, s] of Object.entries(staende)) {
        if (!s.gruppe.visible) continue;
        s.mensch.genau(kamera.position.distanceTo(s.gruppe.position) < GENAU);
        s.mensch.nimm(haltung('steht', zeit + id.length * 2.3));
        // Die Händler schauen einen an, wenn man in der Nähe ist
        const { x: dx, z: dz } = s.gruppe.worldToLocal(wo.set(figur.x, 0, figur.z));
        const soll = Math.hypot(dx, dz) < 5 && dz > -0.2 ? Math.atan2(dx, dz + 0.3) * 0.7 : 0;
        s.person.rotation.y += (soll - s.person.rotation.y) * Math.min(1, dt * 5);
        s.blase.visible = lohnt.includes(id);
        s.blase.position.y = 2.45 + Math.sin(zeit * 3) * 0.06;
        s.blase.quaternion.copy(q.copy(s.gruppe.quaternion).invert()).multiply(kamera.quaternion);
      }
    },
  };
}
