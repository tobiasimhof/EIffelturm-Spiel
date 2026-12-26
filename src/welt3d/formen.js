// Kleine Werkzeuge, um eigene Modelle aus einfachen Körpern zu bauen.
// Alle Teile eines Modells werden zu einem einzigen Körper verschmolzen, das zeichnet sich schnell.

import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { materialStoff, merkeStoff } from './stoffe.js';

export const kasten = (b, h, t) => new THREE.BoxGeometry(b, h, t);
export const rolle = (r, l, ecken = 12, r2 = r) => new THREE.CylinderGeometry(r2, r, l, ecken);
export const brocken = (r) => new THREE.IcosahedronGeometry(r, 0);
export const kugel = (r) => new THREE.SphereGeometry(r, 12, 8);
export const kapsel = (r, l) => new THREE.CapsuleGeometry(r, l, 3, 8);
// Eine Fläche aus Punkten [x, y] mit Löchern, in die Tiefe gezogen und an den Kanten gebrochen. Mitte bei z = 0
export function platte(punkte, tiefe, loecher = [], fase = 0.008) {
  const pfad = (ps, art) => { const p = new art(); ps.forEach(([x, y], i) => (i ? p.lineTo(x, y) : p.moveTo(x, y))); p.closePath(); return p; };
  const flaeche = pfad(punkte, THREE.Shape);
  flaeche.holes = loecher.map((l) => pfad(l, THREE.Path));
  return new THREE.ExtrudeGeometry(flaeche, { depth: tiefe - 2 * fase, bevelEnabled: fase > 0, bevelSize: fase, bevelOffset: -fase, bevelThickness: fase, bevelSegments: 1, steps: 1 }).translate(0, 0, fase - tiefe / 2);
}
export const bogen = (r, von, bis, n, x = 0, y = 0) => Array.from({ length: n + 1 }, (_, i) => { const w = von + ((bis - von) * i) / n; return [x + Math.cos(w) * r, y + Math.sin(w) * r]; });
// Ein Zahnrad mit Speichenlöchern. Achse in z
export function zahnrad(r, zaehne, dicke) {
  const rand = [];
  for (let i = 0; i < zaehne; i++) for (const [t, k] of [[-0.3, 0.84], [-0.17, 1], [0.17, 1], [0.3, 0.84]]) { const w = ((i + t) / zaehne) * Math.PI * 2; rand.push([Math.cos(w) * r * k, Math.sin(w) * r * k]); }
  const loecher = Array.from({ length: 5 }, (_, i) => { const w = (i / 5) * Math.PI * 2; return bogen(r * 0.17, 0, -Math.PI * 1.8, 9, Math.cos(w) * r * 0.5, Math.sin(w) * r * 0.5); });
  return platte(rand, dicke, loecher, Math.min(0.008, dicke * 0.2));
}

// teile: [{ g, f: Farbe, m: Material (sonst nach der Farbe, siehe stoffe.js), p: [x,y,z], r: [x,y,z], s: Zahl oder [x,y,z] }]
export function verschmelze(teile) {
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
  const c = new THREE.Color();
  return mergeGeometries(teile.map(({ g, f = '#ffffff', m: material, p = [0, 0, 0], r = [0, 0, 0], s = 1 }) => {
    const o = g.index ? g.toNonIndexed() : g.clone();
    for (const name of Object.keys(o.attributes)) if (name !== 'position' && name !== 'normal') o.deleteAttribute(name);
    o.clearGroups();
    merkeStoff(o, g, { f, m: material, s });
    m.compose(new THREE.Vector3(...p), q.setFromEuler(e.set(...r)), Array.isArray(s) ? new THREE.Vector3(...s) : new THREE.Vector3(s, s, s));
    o.applyMatrix4(m);
    c.set(f);
    const n = o.attributes.position.count;
    const farben = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) c.toArray(farben, i * 3);
    o.setAttribute('color', new THREE.BufferAttribute(farben, 3));
    return o;
  }));
}

const WERTE = { roughness: 0.85, metalness: 0 }, WERTE_EISEN = { roughness: 0.5, metalness: 0.25 };
export const stoff = materialStoff(WERTE), stoffEisen = materialStoff(WERTE_EISEN);
// Dieselben noch einmal für die Hände, die in einer eigenen Szene liegen
export const stoffHand = materialStoff(WERTE, { amBoden: false }), stoffHandEisen = materialStoff(WERTE_EISEN, { amBoden: false });
// Die Farben der drei Güten (sorten.js): Aus dem Rotbraun wird mit BLANK heller Stahl und mit GOLD ein Glanzstück.
// GUETE färbt einzelne Träger in einem Stapel und am Turm, die Stoffe darunter sind für Träger, die einzeln gezeichnet werden
const WEISS = new THREE.Color(1, 1, 1), BLANK = new THREE.Color(1.9, 4.7, 7.8), GOLD = new THREE.Color(3.4, 5.9, 1.4);
export const GUETE = [WEISS, BLANK, GOLD];
const jeGuete = (mehr) => [materialStoff({ ...WERTE_EISEN, color: BLANK }, mehr), materialStoff({ ...WERTE_EISEN, color: GOLD }, { ...mehr, gold: true })];
export const STOFF_GUETE = [stoffEisen, ...jeGuete()], STOFF_HAND_GUETE = [stoffHandEisen, ...jeGuete({ amBoden: false })];
// guete(i): die Güte des i-ten in diesem Stapel
export function zeigeGuete(netz, guete) {
  let einer = !!netz.instanceColor;
  for (let i = 0; i < netz.count && !einer; i++) einer = guete(i) > 0;
  if (!einer) return; // solange alle normal sind, kostet es nichts
  for (let i = 0; i < netz.count; i++) netz.setColorAt(i, GUETE[guete(i)]);
  netz.instanceColor.needsUpdate = true;
}
export const stoffTurm = materialStoff(WERTE_EISEN, { inWelt: true });

export function modell(teile, material = stoff) {
  const o = new THREE.Mesh(verschmelze(teile), material);
  o.castShadow = o.receiveShadow = true;
  return o;
}

// Immer gleicher Zufall, damit die Welt bei jedem Start gleich aussieht
export function zufallsquelle(saat) {
  let a = saat;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
