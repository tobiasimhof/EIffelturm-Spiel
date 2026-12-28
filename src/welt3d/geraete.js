// Laufband und Sprungglocke im Trainingspark. Vorn ist +z, dort steht man davor.

import { L } from '../daten/sprache.js';
import * as THREE from 'three';
import { STATIONEN } from '../daten/baustelle.js';
import { FIGUR, LAUFBAND, SPRUNG } from '../daten/werte.js';
import { sprunghoehe } from '../regeln/training.js';
import { kasten, kugel, modell, rolle, stoffEisen, zahnrad } from './formen.js';
import { standschatten } from './stoffe.js';
import { EISEN, EISEN2, HOLZ, HOLZ2, MESSING } from './stationen.js';
import { schild } from './haendler.js';

const QUER = [0, 0, Math.PI / 2], NACH_VORN = [Math.PI / 2, 0, 0];
const TAFEL = { blau: '#3f6394', weiss: '#f4ead5', rot: '#b5432f' };
const tafel = (text, breit, y, z) => { const o = schild(text); o.scale.setScalar(breit / 1.72); o.position.set(0, y, z); return o; };

const LATTE = 0.118; // Abstand der Latten auf dem Laufband
export function laufband() {
  const { b, t } = STATIONEN.laufband, g = new THREE.Group(), latten = new THREE.Group();
  // Die Latten laufen auf den Spieler zu und verschwinden unter den Abdeckungen an beiden Enden
  const n = Math.floor((t - 0.42) / LATTE);
  latten.add(modell(Array.from({ length: n + 1 }, (_, i) => ({ g: kasten(b - 0.24, 0.03, LATTE - 0.018), f: i % 4 ? (i % 2 ? HOLZ : '#b0835a') : HOLZ2, p: [0, 0.185, (i - n / 2) * LATTE] }))));
  const holz = [
    ...[-1, 1].map((i) => ({ g: kasten(0.09, 0.17, t), f: HOLZ2, p: [i * (b / 2 - 0.06), 0.125, 0] })),
    ...[-1, 1].map((i) => ({ g: kasten(b, 0.075, 0.2), f: HOLZ, p: [0, 0.215, i * (t / 2 - 0.12)] })),
    { g: kasten(b - 0.2, 0.05, t - 0.2), f: '#3b2a20', p: [0, 0.1, 0] },
    // Geländer mit Griff
    ...[-1, 1].flatMap((i) => [
      { g: kasten(0.07, 0.9, 0.07), f: HOLZ2, p: [i * (b / 2 - 0.06), 0.6, -t / 2 + 0.2] },
      { g: kasten(0.05, 0.05, 0.62), f: HOLZ, p: [i * (b / 2 - 0.06), 0.8, -t / 2 + 0.46], r: [0.32, 0, 0] },
    ]),
    { g: rolle(0.032, b + 0.02, 12), f: '#7d4f27', r: QUER, p: [0, 1.03, -t / 2 + 0.2] },
  ];
  const eisen = [
    ...[-1, 1].map((i) => ({ g: rolle(0.045, b + 0.06, 14), f: EISEN2, r: QUER, p: [0, 0.13, i * (t / 2 - 0.1)] })),
    { g: rolle(0.17, 0.05, 28), f: MESSING, r: NACH_VORN, p: [0, 1.19, -t / 2 + 0.17] },
    { g: kasten(0.07, 0.14, 0.04), f: EISEN2, p: [0, 1.03, -t / 2 + 0.17] },
  ];
  // Tacho: eine runde Uhr mit Strichen, der Zeiger zeigt, wie schnell es gerade läuft
  const uhr = [{ g: rolle(0.148, 0.012, 28), f: TAFEL.weiss, r: NACH_VORN, p: [0, 1.19, -t / 2 + 0.198] }];
  const winkel = (w) => 2.3 - 4.6 * w; // 0 = ganz links unten, 1 = ganz rechts unten
  for (let i = 0; i <= 8; i++) { const w = winkel(i / 8); uhr.push({ g: kasten(0.012, 0.03, 0.006), f: i > 5 ? TAFEL.rot : '#38291f', p: [-Math.sin(w) * 0.118, 1.19 + Math.cos(w) * 0.118, -t / 2 + 0.207], r: [0, 0, w] }); }
  const nadel = modell([{ g: kasten(0.014, 0.11, 0.008).translate(0, 0.04, 0), f: TAFEL.rot }, { g: rolle(0.02, 0.016, 12), f: '#38291f', r: NACH_VORN }], stoffEisen);
  nadel.position.set(0, 1.19, -t / 2 + 0.212);
  const rad = modell([{ g: zahnrad(0.21, 16, 0.04).rotateY(Math.PI / 2), f: EISEN }], stoffEisen);
  rad.position.set(b / 2 + 0.005, 0.24, -t / 2 + 0.42);
  g.add(modell(holz), modell(eisen, stoffEisen), modell(uhr), latten, nadel, rad, tafel(L('Tempo'), 0.72, 0.84, -t / 2 + 0.245), standschatten([[0, 0, b, t]]));
  let weg = 0, tempo = 0, zeigt = 0;
  return {
    gruppe: g,
    zeige(s, dt) {
      const u = s.uebung?.uebt === 'tempo' ? s.uebung : null;
      tempo = THREE.MathUtils.damp(tempo, u ? 0.62 / u.takt : 0, u ? 6 : 2.5, dt);
      zeigt = THREE.MathUtils.damp(zeigt, u ? (LAUFBAND.takt / u.takt) / (LAUFBAND.takt / LAUFBAND.kuerzester) : 0, 5, dt);
      weg += tempo * dt;
      latten.position.z = (weg % LATTE) - LATTE / 2;
      rad.rotation.x = weg / 0.21;
      nadel.rotation.z = winkel(zeigt * 0.94);
    },
  };
}

const BALKEN = FIGUR.auge + SPRUNG.hoch.at(-1) + 0.48; // so hoch hängt die Glocke am Querbalken. Auch auf der höchsten Stufe passt sie noch darunter
export function sprungglocke() {
  const { b, t } = STATIONEN.glocke, g = new THREE.Group(), z0 = -0.2;
  const seite = b / 2 - 0.12;
  const holz = [
    ...Array.from({ length: 6 }, (_, i) => ({ g: kasten(b, 0.05, 0.19), f: i % 2 ? HOLZ : '#b0835a', p: [0, 0.085, -0.5 + i * 0.2] })),
    { g: kasten(b - 0.06, 0.06, t - 0.06), f: HOLZ2, p: [0, 0.03, 0] },
    ...[-1, 1].flatMap((i) => [
      { g: kasten(0.1, BALKEN, 0.1), f: HOLZ2, p: [i * seite, BALKEN / 2, z0] },
      { g: kasten(0.07, 0.75, 0.07), f: HOLZ, p: [i * seite, 0.38, z0 - 0.2], r: [0.55, 0, 0] },
      { g: kasten(0.07, 0.5, 0.07), f: HOLZ, p: [i * (seite - 0.17), BALKEN - 0.16, z0], r: [0, 0, i * 0.8] },
    ]),
    { g: kasten(b + 0.14, 0.12, 0.14), f: HOLZ, p: [0, BALKEN + 0.05, z0] },
    // Ein Strohballen zum Weichlanden
    { g: kasten(0.62, 0.26, 0.34), f: '#d9b65c', p: [0, 0.24, -0.36] }, { g: kasten(0.035, 0.272, 0.352), f: '#a9843a', p: [-0.16, 0.24, -0.36] }, { g: kasten(0.035, 0.272, 0.352), f: '#a9843a', p: [0.16, 0.24, -0.36] },
    // Messlatte an beiden Pfosten: eine Farbe je Stufe
    ...SPRUNG.hoch.flatMap((h, i) => [-1, 1].map((k) => ({ g: kasten(0.115, 0.05, 0.115), f: [TAFEL.blau, TAFEL.weiss, TAFEL.rot][i % 3], p: [k * seite, FIGUR.auge + h + 0.16, z0] }))),
  ];
  // Die Glocke hängt am Seil und schwingt, wenn man sie trifft
  const haengt = new THREE.Group(), seil = modell([{ g: rolle(0.014, 1, 8), f: '#c9a978', p: [0, -0.5, 0] }]);
  const profil = [[0.001, 0.1], [0.045, 0.1], [0.07, 0.07], [0.085, 0], [0.1, -0.07], [0.142, -0.125], [0.142, -0.145], [0.12, -0.145], [0.08, -0.06], [0.001, -0.04]].map(([x, y]) => new THREE.Vector2(x, y));
  const glocke = modell([
    { g: new THREE.LatheGeometry(profil, 28), f: MESSING },
    { g: new THREE.TorusGeometry(0.03, 0.01, 8, 16), f: EISEN2, p: [0, 0.125, 0] },
    { g: rolle(0.008, 0.12, 6), f: EISEN2, p: [0, -0.1, 0] }, { g: kugel(1), f: EISEN2, s: 0.03, p: [0, -0.165, 0] },
  ], stoffEisen);
  haengt.add(seil, glocke);
  haengt.position.set(0, BALKEN, z0);
  g.add(modell(holz), haengt, tafel(L('Sprungkraft'), 0.94, 0.62, -0.17), standschatten([[0, 0, b, t]]));
  let hoch = null, schwung = 0, seit = 9;
  return {
    gruppe: g,
    treffer() { schwung = 0.55; seit = 0; },
    zeige(s, dt) {
      // Mit jeder Stufe hängt sie höher, gerade so, dass man sie noch erreicht
      const soll = FIGUR.auge + sprunghoehe(s) + 0.2;
      hoch = hoch === null ? soll : THREE.MathUtils.damp(hoch, soll, 3, dt);
      seil.scale.y = BALKEN - hoch - 0.14;
      glocke.position.y = hoch - BALKEN;
      seit += dt;
      schwung = THREE.MathUtils.damp(schwung, 0, 1.3, dt);
      haengt.rotation.x = -Math.sin(seit * 6.5) * schwung;
    },
  };
}
