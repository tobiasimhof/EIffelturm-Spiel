// Funken und Rauch: viele kleine Körper, in zwei Rutschen gezeichnet

import * as THREE from 'three';
import { brocken, kasten } from './formen.js';

class Schwarm {
  constructor(geo, mat, anzahl) {
    this.netz = new THREE.InstancedMesh(geo, mat, anzahl);
    this.netz.frustumCulled = false;
    this.teile = Array.from({ length: anzahl }, () => ({ rest: 0, p: new THREE.Vector3(), v: new THREE.Vector3() }));
    this.naechstes = 0;
    this.m = new THREE.Matrix4();
  }
  neu(p, v, dauer, groesse, fall, wachse = 0, farbe = null) {
    const nr = this.naechstes++ % this.teile.length, t = this.teile[nr];
    if (farbe) { this.netz.setColorAt(nr, farbe); this.netz.instanceColor.needsUpdate = true; }
    t.p.copy(p); t.v.copy(v); Object.assign(t, { rest: dauer, dauer, groesse, fall, wachse });
  }
  zeige(dt) {
    this.teile.forEach((t, i) => {
      if (t.rest > 0) {
        t.rest -= dt;
        t.v.y -= t.fall * dt;
        t.p.addScaledVector(t.v, dt);
        if (t.fall > 0 && t.p.y < 0.03) { t.p.y = 0.03; t.v.set(0, 0, 0); }
      }
      const a = Math.max(0, t.rest / (t.dauer || 1));
      const g = t.rest > 0 ? (t.wachse ? t.groesse * (1 + (1 - a) * t.wachse) * Math.min(1, a * 3) : t.groesse * a) : 0;
      this.netz.setMatrixAt(i, this.m.makeScale(g, g, g).setPosition(t.p));
    });
    this.netz.instanceMatrix.needsUpdate = true;
  }
}

export function baueEffekte() {
  const gruppe = new THREE.Group();
  const funken = new Schwarm(kasten(1, 1, 1), new THREE.MeshBasicMaterial({ color: '#ffb640' }), 110);
  const rauch = new Schwarm(brocken(1), new THREE.MeshStandardMaterial({ color: '#cfcad2', transparent: true, opacity: 0.55, flatShading: true, depthWrite: false }), 80);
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
  const v = new THREE.Vector3(), r = () => Math.random() - 0.5;
  const rauchZeit = {}; // je Schornstein
  return {
    gruppe,
    funkenBei(p, anzahl = 8, kraft = 1) {
      for (let i = 0; i < anzahl; i++) funken.neu(p, v.set(r() * 2.6 * kraft, 0.8 + Math.random() * 1.8 * kraft, r() * 2.6 * kraft), 0.35 + Math.random() * 0.4, 0.035 + Math.random() * 0.025, 6);
    },
    // Brocken fliegen vom Haufen zur Figur hin. richtung: [x, z] vom Haufen weg
    brockenBei(p, richtung, farben, anzahl, gross) {
      for (let i = 0; i < anzahl; i++) {
        const w = 0.6 + Math.random() * 1.3;
        steine.neu(p, v.set(richtung[0] * w + r() * 1.7, 1.5 + Math.random() * 1.7, richtung[1] * w + r() * 1.7), 0.7 + Math.random() * 0.35, gross * (0.7 + Math.random() * 0.7), 9.5, 0, farben[Math.floor(Math.random() * farben.length)]);
      }
    },
    staubBei(p, anzahl) {
      for (let i = 0; i < anzahl; i++) rauch.neu(p, v.set(r() * 0.8, 0.2 + Math.random() * 0.3, r() * 0.8), 0.6, 0.032, -0.02, 1.8);
    },
    dampfBei(p, anzahl = 5) {
      for (let i = 0; i < anzahl; i++) rauch.neu(p, v.set(r() * 0.3, 0.35 + Math.random() * 0.3, r() * 0.3), 1.1, 0.07, -0.05, 2);
    },
    // Ein Hauch in Blickrichtung, schräg nach unten
    hauchBei(p, blick) {
      for (let i = 0; i < 2; i++) rauch.neu(p, v.set(Math.sin(blick) * 0.75 + r() * 0.18, -0.12 + r() * 0.12, Math.cos(blick) * 0.75 + r() * 0.18), 0.55, 0.022, 0, 2.2);
    },
    schornstein(p, dt, stark, wer = 'ofen') {
      rauchZeit[wer] = (rauchZeit[wer] ?? 0) - dt;
      if (rauchZeit[wer] > 0) return;
      rauchZeit[wer] = stark ? 0.16 : 0.42;
      rauch.neu(p, v.set(0.25 + r() * 0.1, 0.65 + Math.random() * 0.2, r() * 0.15), 3.2, stark ? 0.15 : 0.1, -0.04, 2.6);
    },
    schnipselBei(p, anzahl) {
      for (let i = 0; i < anzahl; i++) schnipsel.neu(p, v.set(r() * 3.2, 1.2 + Math.random() * 2.2, r() * 3.2), 2.6 + Math.random() * 1.4, 0.075 + Math.random() * 0.04, 1.9);
    },
    zeige(dt) { funken.zeige(dt); rauch.zeige(dt); steine.zeige(dt); schnipsel.zeige(dt); },
  };
}
