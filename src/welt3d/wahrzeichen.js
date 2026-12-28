// Die Bauwerke in der Ferne, so wie sie 1889 aussahen: der alte Trocadéro-Palast, Sacré-Cœur noch als Baustelle,
// die kleine Freiheitsstatue auf ihrer Insel und die Brücken über die Seine. Alles nur zum Anschauen, ohne Schatten.

import * as THREE from 'three';
import { TURM_MITTE as M, UFER } from '../daten/baustelle.js';
import { kasten, kugel, rolle, stoff, verschmelze } from './formen.js';

export const TROCADERO = { x: M.x, z: -136, y: 4 }; // y: so hoch liegt seine Terrasse
export const HUEGEL = { x: 152, z: -128, r: 50, h: 25 };
export const STATUE = { x: -36, z: UFER };

const HELL = '#ead9b4', BAND = '#d2a77c', FENSTER = '#6d6258', KUPPEL = '#7f8a92', GOLD = '#d9b45c', KIES = '#e8dcbc', WASSER = '#8fc3d2';
// Kürzel zum Bauen: x und z sind die Mitte, y ist unten
export const baukasten = () => {
  const t = [];
  return {
    teile: t,
    kiste: (b, h, d, f, x, y, z, r = [0, 0, 0]) => t.push({ g: kasten(b, h, d), f, m: 'glatt', p: [x, y + h / 2, z], r }),
    rund: (r, h, f, x, y, z, oben = r, ecken = 12) => t.push({ g: rolle(r, h, ecken, oben), f, m: 'glatt', p: [x, y + h / 2, z] }),
    teil: (g, f, p, r = [0, 0, 0], s = 1) => t.push({ g, f, m: 'glatt', p, r, s }),
    fertig: ({ x, y = 0, z }) => { const o = new THREE.Mesh(verschmelze(t), stoff); o.position.set(x, y, z); return o; },
  };
};

// Rundbau mit zwei hohen Türmen und zwei gebogenen Flügeln, davor der Garten mit den Wasserspielen
function trocadero() {
  const { kiste, rund, fertig } = baukasten(), { y } = TROCADERO, schraeg = Math.atan2(y, 46);
  kiste(80, y, 28, '#d8c8a2', 0, 0, -2);
  kiste(70, 0.3, 46.2, '#93b45f', 0, y / 2 - 0.25, 35, [schraeg, 0, 0]);
  for (const x of [-14, 14]) kiste(3, 0.3, 46.2, '#e0d2ae', x, y / 2 - 0.15, 35, [schraeg, 0, 0]);
  for (let i = 0; i < 6; i++) { const oben = y + 0.02 - i * 0.45, z = 14 + i * 5.2; kiste(9.4, 0.8, 5.4, KIES, 0, oben - 0.6, z); kiste(7.6, 0.1, 4.6, WASSER, 0, oben + 0.16, z); }
  rund(8, 0.5, KIES, 0, 0.2, 49, 8, 24); rund(7.2, 0.12, WASSER, 0, 0.68, 49, 7.2, 24);
  // Rundbau
  rund(11, 9.5, HELL, 0, y, 0, 11, 24); rund(11.35, 0.5, BAND, 0, y + 4.4, 0, 11.35, 24); rund(11.5, 0.7, HELL, 0, y + 9.2, 0, 11.5, 24); rund(9.6, 2.2, BAND, 0, y + 9.6, 0, 9.6, 24);
  rund(10, 3.4, KUPPEL, 0, y + 11.8, 0, 2.6, 24); rund(2.2, 1.6, HELL, 0, y + 15, 0); rund(2.5, 1.6, KUPPEL, 0, y + 16.6, 0, 0.2);
  for (let i = 0; i < 9; i++) { const w = ((i - 4) / 9) * Math.PI * 0.96, x = Math.sin(w) * 11.05, z = Math.cos(w) * 11.05; for (const [h, hoch] of [[0.6, 3.3], [5.3, 3.2]]) kiste(1.9, hoch, 0.3, FENSTER, x, y + h, z, [0, w, 0]); }
  // Zwei hohe Türme
  for (const s of [-1, 1]) {
    const x = s * 13.4;
    kiste(4.2, 23, 4.2, HELL, x, y, -3);
    for (const h of [6, 12, 18]) kiste(4.5, 0.5, 4.5, BAND, x, y + h, -3);
    for (const h of [7.4, 13.4]) for (const [dx, dz, b, d] of [[0, 2.15, 1.1, 0.1], [2.15, 0, 0.1, 1.1], [-2.15, 0, 0.1, 1.1]]) kiste(b, 3.2, d, FENSTER, x + dx, y + h, -3 + dz);
    for (const [dx, dz, b, d] of [[-0.9, 2.15, 0.9, 0.1], [0.9, 2.15, 0.9, 0.1], [2.15, 0, 0.1, 2.6], [-2.15, 0, 0.1, 2.6]]) kiste(b, 3, d, FENSTER, x + dx, y + 19.2, -3 + dz);
    kiste(4.9, 0.6, 4.9, HELL, x, y + 23, -3); rund(1.9, 1.7, HELL, x, y + 23.6, -3, 1.9, 8); rund(2.2, 2.6, GOLD, x, y + 25.3, -3, 0.15, 8);
  }
  // Zwei Flügel, die sich zum Fluss hin biegen
  for (const s of [-1, 1]) for (let i = 0; i < 9; i++) {
    const w = 0.08 + i * 0.145, R = 27, x = s * (15 + Math.sin(w) * R * 0.86), z = -3 + (1 - Math.cos(w)) * R, r = -s * w * 1.02, h = i === 8 ? 6.6 : 4.8; // das letzte Stück ist höher
    kiste(4.3, h, 4.4, HELL, x, y, z, [0, r, 0]); kiste(4.5, 0.4, 4.7, BAND, x, y + h, z, [0, r, 0]); kiste(3.9, 0.9, 3, KUPPEL, x, y + h + 0.4, z, [0, r, 0]);
    for (const q of [-1.1, 1.1]) kiste(1.2, 3.2, 0.3, FENSTER, x + Math.cos(r) * q + Math.sin(r) * 2.1, y + 0.6, z - Math.sin(r) * q + Math.cos(r) * 2.1, [0, r, 0]);
  }
  return fertig({ x: TROCADERO.x, z: TROCADERO.z });
}

// 1889 stand nur der untere Teil. Die große Kuppel kam erst zehn Jahre später
function sacreCoeur() {
  const { kiste, rund, fertig } = baukasten(), WEISS = '#f6f0e2', STEIN = '#ddd2bd', HOLZ = '#a9764c';
  kiste(24, 4, 26, STEIN, 0, -3.4, 0); kiste(14, 9, 18, WEISS, 0, 0.6, 0); kiste(18, 7.5, 9, WEISS, 0, 0.6, 0); kiste(10, 6, 3, WEISS, 0, 0.6, 10); kiste(14.6, 0.5, 18.6, STEIN, 0, 9.4, 0);
  for (const x of [-3, 0, 3]) kiste(1.9, 3.8, 0.3, FENSTER, x, 0.8, 11.5);
  for (const x of [-4.4, -1.5, 1.5, 4.4]) kiste(1.2, 3.2, 0.3, FENSTER, x, 5.2, 9.05);
  for (const s of [-1, 1]) for (const z of [-3, 0, 3]) kiste(0.3, 3.4, 1.3, FENSTER, s * 9.05, 2.6, z);
  // Vier Stümpfe und der Ring für die große Kuppel
  for (const x of [-5, 5]) for (const z of [-5.6, 5.6]) rund(1.9, x > 0 ? 2.6 : 1.6, WEISS, x, 9.8, z);
  rund(4.6, 3.2, WEISS, 0, 9.8, 0, 4.6, 18); rund(4.8, 0.4, STEIN, 0, 12.6, 0, 4.8, 18);
  // Gerüst
  for (const y of [12, 16, 20]) for (const s of [-1, 1]) { kiste(12.5, 0.35, 0.35, HOLZ, 0, y, s * 6.1); kiste(0.35, 0.35, 12.5, HOLZ, s * 6.1, y, 0); }
  for (const x of [-6.1, -2, 2, 6.1]) for (const z of [-6.1, 6.1]) { kiste(0.38, 11.6, 0.38, HOLZ, x, 9.6, z); kiste(0.38, 11.6, 0.38, HOLZ, z, 9.6, x); }
  for (const s of [-1, 1]) for (const q of [-1, 1]) { kiste(0.28, 9.2, 0.28, HOLZ, q * 3, 11.2, s * 6.15, [0, 0, q * 0.72]); kiste(0.28, 9.2, 0.28, HOLZ, s * 6.15, 11.2, q * 3, [q * -0.72, 0, 0]); }
  kiste(12.6, 0.2, 2, '#c08a4e', 0, 16.3, 5.4); kiste(2, 0.2, 12.6, '#c08a4e', 5.4, 12.3, 0);
  // Der Kran oben drauf, mit einem Stein am Haken
  kiste(0.6, 8, 0.6, HOLZ, -2, 20.4, 0); kiste(11, 0.5, 0.5, HOLZ, 1.6, 27.2, 0, [0, 0, 0.16]); kiste(0.12, 7, 0.12, '#3a3944', 6.4, 20.8, 0); kiste(1.5, 1.1, 1.5, WEISS, 6.4, 19.8, 0);
  const o = fertig({ x: HUEGEL.x, y: HUEGEL.h - 0.4, z: HUEGEL.z });
  o.rotation.y = Math.atan2(M.x - HUEGEL.x, M.z - HUEGEL.z) + 0.35;
  return o;
}

// Die Freiheitsstatue. Dieselbe steht am Ende auch in New York, dort viel größer (orte.js)
// fackel: false lässt sie weg, dann ist die Hand leer (FACKEL)
export function freiheitsstatue(teil, fackel = true) {
  const GRUEN = '#86b7a2', DUNKEL = '#74a591';
  teil(kasten(3, 0.8, 3), '#e6dcc6', [0, 0.4, 0]); teil(kasten(2.1, 3, 2.1), '#efe5cf', [0, 2.2, 0]); teil(kasten(2.5, 0.4, 2.5), '#e6dcc6', [0, 3.8, 0]);
  const y = 4;
  teil(rolle(1, 2.6, 9, 0.72), GRUEN, [0, y + 1.3, 0]); teil(rolle(0.72, 1.7, 9, 0.6), DUNKEL, [0, y + 3.3, 0]); teil(rolle(0.62, 0.5, 9, 0.24), GRUEN, [0, y + 4.35, 0]);
  for (let i = 0; i < 7; i++) { const w = (i / 7) * Math.PI * 2; teil(kasten(0.16, 2.9, 0.16), DUNKEL, [Math.cos(w) * 0.86, y + 1.5, Math.sin(w) * 0.86], [0, -w, 0.09]); }
  // Kopf und Strahlenkranz
  teil(kugel(0.42), GRUEN, [0, y + 4.9, 0], [0, 0, 0], [0.95, 1.15, 0.95]);
  for (let i = 0; i < 7; i++) { const w = ((i - 3) / 6) * 2.5; teil(rolle(0.07, 0.75, 4, 0.01), DUNKEL, [0, y + 5.35 + Math.cos(w) * 0.3, Math.sin(w) * 0.6], [w, 0, 0]); }
  // Rechts die Fackel, links die Tafel
  teil(rolle(0.24, 2.2, 7, 0.17), GRUEN, [0, y + 5.05, 0.95], [0.32, 0, 0]); if (fackel) baueFackel(teil);
  teil(rolle(0.22, 1.4, 7), GRUEN, [0.35, y + 3.6, -0.75], [0, 0, -0.9]); teil(kasten(0.22, 1.2, 0.8), DUNKEL, [0.8, y + 3.4, -0.75], [0, 0, 0.2]);
}
const baueFackel = (teil) => { const y = 4; teil(rolle(0.12, 0.6, 8, 0.3), '#74a591', [0, y + 6.35, 1.3]); teil(rolle(0.24, 0.6, 7, 0.02), '#f0c25a', [0, y + 6.9, 1.3]); };
// Sie schaut zum Turm, so wie bis 1937. Ihre Fackel ist ein eigenes Teil: Durch das Fernrohr hält sie etwas anderes (funde.js)
function statue() {
  const insel = baukasten(), { teil, fertig } = baukasten(), licht = baukasten();
  insel.kiste(46, 0.9, 5, '#d9cdb4', -18, -0.15, 0); insel.kiste(45, 0.16, 4, '#93b45f', -18.4, 0.72, 0); insel.rund(2.5, 0.9, '#d9cdb4', 5, -0.15, 0, 2.5, 14);
  freiheitsstatue(teil, false);
  baueFackel(licht.teil);
  const o = fertig({ x: STATUE.x + 4, y: 0.75, z: STATUE.z });
  const f = licht.fertig({ x: 0, z: 0 });
  f.name = 'fackel'; o.add(f);
  o.scale.setScalar(1.3); // etwas größer als in echt, sonst übersieht man sie
  return [insel.fertig(STATUE), o];
}

function bruecken() {
  const { kiste, fertig } = baukasten();
  for (const [x, breit] of [[M.x, 6], [-96, 4.6], [98, 4.6], [170, 4.6], [262, 4.6], [-190, 4.6]]) {
    for (const z of [4, 0, -4]) kiste(breit + 0.2, 1, 0.9, '#cdbfa3', x, -0.1, z);
    kiste(breit, 0.3, 14.2, '#dccfb4', x, 0.8, 0);
    // An beiden Enden eine kurze Rampe zur Straße hinunter, dazu die Geländer
    for (const s of [-1, 1]) { kiste(breit, 0.3, 2.1, '#dccfb4', x, 0.38, s * 7.95, [s * 0.52, 0, 0]); kiste(0.2, 0.45, 14.2, '#e6dcc6', x + s * (breit / 2), 1.1, 0); }
  }
  return fertig({ x: 0, z: UFER });
}

export function baueWahrzeichen() {
  const g = new THREE.Group();
  g.add(trocadero(), sacreCoeur(), ...statue(), bruecken());
  return g;
}
