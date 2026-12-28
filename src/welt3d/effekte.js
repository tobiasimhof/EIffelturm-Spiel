// Funken, Rauch, Staub und Tropfen: viele kleine Körper, je Sorte in einem Rutsch gezeichnet. Rauch besteht aus weichen Tupfern (wolken.js)

import * as THREE from 'three';
import { brocken, kasten } from './formen.js';
import { rauchStoff } from './wolken.js';

class Schwarm {
  // weich: löst sich auf, statt am Ende kleiner zu werden
  constructor(geo, mat, anzahl, weich = false) {
    this.netz = new THREE.InstancedMesh(geo, mat, anzahl);
    this.netz.frustumCulled = false;
    this.teile = Array.from({ length: anzahl }, () => ({ rest: 0, p: new THREE.Vector3(), v: new THREE.Vector3() }));
    this.naechstes = 0;
    this.m = new THREE.Matrix4();
    if (weich) geo.setAttribute('leben', this.leben = new THREE.InstancedBufferAttribute(new Float32Array(anzahl * 2).map(() => Math.random()), 2));
  }
  neu(p, v, dauer, groesse, fall, wachse = 0, farbe = null) {
    const nr = this.naechstes++ % this.teile.length, t = this.teile[nr];
    if (farbe) { this.netz.setColorAt(nr, farbe); this.netz.instanceColor.needsUpdate = true; }
    t.p.copy(p); t.v.copy(v); Object.assign(t, { rest: dauer, dauer, groesse, fall, wachse });
  }
  // Gezeichnet wird nur, was gerade fliegt
  zeige(dt) {
    let bis = 0;
    this.teile.forEach((t, i) => {
      if (t.rest > 0) {
        bis = i + 1;
        t.rest -= dt;
        t.v.y -= t.fall * dt;
        t.p.addScaledVector(t.v, dt);
        if (t.fall > 0 && t.p.y < 0.03) { t.p.y = 0.03; t.v.set(0, 0, 0); }
      }
      const a = Math.max(0, t.rest / (t.dauer || 1));
      const g = t.rest > 0 ? (t.wachse ? t.groesse * (1 + (1 - a) * t.wachse) * (this.leben ? 1 : Math.min(1, a * 3)) : t.groesse * a) : 0;
      if (this.leben) this.leben.setX(i, a);
      this.netz.setMatrixAt(i, this.m.makeScale(g, g, g).setPosition(t.p));
    });
    if (bis || this.netz.count) { this.netz.instanceMatrix.needsUpdate = true; if (this.leben) this.leben.needsUpdate = true; }
    this.netz.count = bis;
  }
}

const FUNKEN = '#ffb640', STERN = '#ffd65a';
const RAUCH = new THREE.Color('#d9d4d6'), RUSS = new THREE.Color('#a39c9e'), STAUB = new THREE.Color('#dcc59c'), DAMPF = new THREE.Color('#ffffff');
export function baueEffekte(sonne) {
  const gruppe = new THREE.Group();
  const funken = new Schwarm(kasten(1, 1, 1), new THREE.MeshBasicMaterial({ color: FUNKEN }), 110);
  const rauch = new Schwarm(new THREE.PlaneGeometry(2, 2), rauchStoff(sonne), 260, true);
  const steine = new Schwarm(brocken(1), new THREE.MeshStandardMaterial({ flatShading: true, roughness: 0.9 }), 70);
  steine.netz.castShadow = true;
  const SCHNIPSEL = 320;
  // Papierschnipsel in den Farben der Trikolore, wenn ein Bauabschnitt fertig ist
  const schnipsel = new Schwarm(kasten(1, 0.15, 0.7), new THREE.MeshBasicMaterial(), SCHNIPSEL);
  const TRIKOLORE = ['#2f4f9e', '#ffffff', '#d8392c'].map((f) => new THREE.Color(f));
  for (let i = 0; i < SCHNIPSEL; i++) schnipsel.netz.setColorAt(i, TRIKOLORE[i % 3]);
  const weiss = new THREE.Color('#ffffff');
  for (let i = 0; i < 70; i++) steine.netz.setColorAt(i, weiss);
  gruppe.add(funken.netz, rauch.netz, steine.netz, schnipsel.netz);
  // Wasser aus dem Schlauch
  const wasser = new Schwarm(brocken(1), new THREE.MeshStandardMaterial({ color: '#cdeefb', emissive: '#5fa9c9', emissiveIntensity: 0.35, roughness: 0.2, transparent: true, opacity: 0.82 }), 240);
  gruppe.add(wasser.netz);
  // Goldene Sterne, wenn ein Glanzstück entsteht
  const sterne = new Schwarm(new THREE.OctahedronGeometry(1).scale(0.45, 1, 0.45), new THREE.MeshBasicMaterial({ color: STERN }), 60);
  gruppe.add(sterne.netz);
  const ab = new THREE.Vector3(), v = new THREE.Vector3(), r = () => Math.random() - 0.5;
  const rauchZeit = {}; // je Schornstein
  return {
    gruppe,
    // Mit dem Leuchten strahlen auch die Funken
    hell(an) { funken.netz.material.color.set(FUNKEN).multiplyScalar(an ? 2.6 : 1); sterne.netz.material.color.set(STERN).multiplyScalar(an ? 2 : 1); },
    funkenBei(p, anzahl = 8, kraft = 1) {
      for (let i = 0; i < anzahl; i++) funken.neu(p, v.set(r() * 2.6 * kraft, 0.8 + Math.random() * 1.8 * kraft, r() * 2.6 * kraft), 0.35 + Math.random() * 0.4, 0.035 + Math.random() * 0.025, 6);
    },
    // Sie steigen langsam auf und verglühen
    funkelnBei(p, anzahl = 22) {
      for (let i = 0; i < anzahl; i++) sterne.neu(ab.set(p.x + r() * 0.9, p.y + r() * 0.25, p.z + r() * 0.5), v.set(r() * 0.5, 0.35 + Math.random() * 0.75, r() * 0.5), 0.7 + Math.random() * 0.9, 0.03 + Math.random() * 0.035, 0);
    },
    // Brocken fliegen vom Haufen zur Figur hin. richtung: [x, z] vom Haufen weg
    brockenBei(p, richtung, farben, anzahl, gross) {
      for (let i = 0; i < anzahl; i++) {
        const w = 0.6 + Math.random() * 1.3;
        steine.neu(p, v.set(richtung[0] * w + r() * 1.7, 1.5 + Math.random() * 1.7, richtung[1] * w + r() * 1.7), 0.7 + Math.random() * 0.35, gross * (0.7 + Math.random() * 0.7), 9.5, 0, farben[Math.floor(Math.random() * farben.length)]);
      }
    },
    staubBei(p, anzahl) {
      for (let i = 0; i < anzahl; i++) rauch.neu(p, v.set(r() * 0.8, 0.2 + Math.random() * 0.3, r() * 0.8), 0.8, 0.07, -0.02, 2.2, STAUB);
    },
    dampfBei(p, anzahl = 5) {
      for (let i = 0; i < anzahl; i++) rauch.neu(p, v.set(r() * 0.3, 0.35 + Math.random() * 0.3, r() * 0.3), 1.4, 0.13, -0.05, 2.2, DAMPF);
    },
    // Ein Hauch in Blickrichtung, schräg nach unten
    hauchBei(p, blick) {
      for (let i = 0; i < 2; i++) rauch.neu(p, v.set(Math.sin(blick) * 0.75 + r() * 0.18, -0.12 + r() * 0.12, Math.cos(blick) * 0.75 + r() * 0.18), 0.6, 0.04, 0, 2.6, DAMPF);
    },
    // Ein Strahl von p nach ziel. Die Tropfen fliegen in einem flachen Bogen und spritzen dort auseinander
    // Alle, die seit dem letzten Bild losgeflogen sind, sind schon verschieden weit. So bleibt der Strahl auch bei wenigen Bildern geschlossen
    strahlBei(p, ziel, dt) {
      const n = Math.min(80, Math.max(1, Math.round(dt * 260))), vor = () => dt * Math.random();
      for (let i = 0; i < n; i++) {
        const l = Math.max(0.3, p.distanceTo(ziel)), dauer = l / 12, fall = 3;
        v.subVectors(ziel, p).divideScalar(dauer);
        v.y += (fall * dauer) / 2;
        v.x += r() * 1.1; v.y += r() * 1.1; v.z += r() * 1.1;
        const w = vor();
        wasser.neu(ab.copy(p).addScaledVector(v, -w), v, dauer * (0.8 + Math.random() * 0.35) + w, 0.013 + Math.random() * 0.008, fall, 3.4);
      }
      for (let i = 0; i < Math.ceil(n / 3); i++) { const w = vor(); wasser.neu(ab.copy(ziel).addScaledVector(v.set(r() * 2.6, 0.7 + Math.random() * 1.5, r() * 2.6), -w), v, 0.3 + Math.random() * 0.2 + w, 0.03, 7); }
    },
    // Wer nass ist, tropft
    tropfenBei(p, anzahl = 1) {
      for (let i = 0; i < anzahl; i++) wasser.neu(p, v.set(r() * 0.5, r() * 0.3, r() * 0.5), 0.45, 0.018, 5);
    },
    schornstein(p, dt, stark, wer = 'ofen') {
      rauchZeit[wer] = (rauchZeit[wer] ?? 0) - dt;
      if (rauchZeit[wer] > 0) return;
      rauchZeit[wer] = stark ? 0.16 : 0.42;
      rauch.neu(p, v.set(0.25 + r() * 0.1, 0.65 + Math.random() * 0.2, r() * 0.15), 4, stark ? 0.24 : 0.17, -0.04, 3, stark ? RUSS : RAUCH);
    },
    schnipselBei(p, anzahl) {
      for (let i = 0; i < anzahl; i++) schnipsel.neu(p, v.set(r() * 3.2, 1.2 + Math.random() * 2.2, r() * 3.2), 2.6 + Math.random() * 1.4, 0.075 + Math.random() * 0.04, 1.9);
    },
    zeige(dt) { funken.zeige(dt); sterne.zeige(dt); wasser.zeige(dt); rauch.zeige(dt); steine.zeige(dt); schnipsel.zeige(dt); },
  };
}
