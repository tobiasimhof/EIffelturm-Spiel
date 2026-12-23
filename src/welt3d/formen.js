// Kleine Werkzeuge, um eigene Modelle aus einfachen Körpern zu bauen.
// Alle Teile eines Modells werden zu einem einzigen Körper verschmolzen, das zeichnet sich schnell.

import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export const kasten = (b, h, t) => new THREE.BoxGeometry(b, h, t);
export const rolle = (r, l, ecken = 12, r2 = r) => new THREE.CylinderGeometry(r2, r, l, ecken);
export const brocken = (r) => new THREE.IcosahedronGeometry(r, 0);

// teile: [{ g, f: Farbe, p: [x,y,z], r: [x,y,z], s: Zahl oder [x,y,z] }]
export function verschmelze(teile) {
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
  const c = new THREE.Color();
  return mergeGeometries(teile.map(({ g, f = '#ffffff', p = [0, 0, 0], r = [0, 0, 0], s = 1 }) => {
    const o = g.index ? g.toNonIndexed() : g.clone();
    for (const name of Object.keys(o.attributes)) if (name !== 'position') o.deleteAttribute(name);
    m.compose(new THREE.Vector3(...p), q.setFromEuler(e.set(...r)), Array.isArray(s) ? new THREE.Vector3(...s) : new THREE.Vector3(s, s, s));
    o.applyMatrix4(m);
    o.computeVertexNormals();
    c.set(f);
    const n = o.attributes.position.count;
    const farben = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) c.toArray(farben, i * 3);
    o.setAttribute('color', new THREE.BufferAttribute(farben, 3));
    return o;
  }));
}

export const stoff = new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.85, metalness: 0 });
export const stoffEisen = new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.5, metalness: 0.25 });

export function modell(teile, material = stoff) {
  const o = new THREE.Mesh(verschmelze(teile), material);
  o.castShadow = o.receiveShadow = true;
  return o;
}

// Glühendes Eisen: eigene Leuchtfarbe, die sich ändern lässt (heiss von 0 bis 1)
const KALT = new THREE.Color('#5d4a45'), ROT = new THREE.Color('#d8401c'), HELL = new THREE.Color('#ffb347');
export function glut() {
  const mat = new THREE.MeshStandardMaterial({ flatShading: true, roughness: 0.6 });
  mat.userData.heiss = (h) => {
    const f = h > 0.5 ? ROT.clone().lerp(HELL, (h - 0.5) * 2) : KALT.clone().lerp(ROT, h * 2);
    mat.color.copy(f);
    mat.emissive.copy(f).multiplyScalar(Math.min(1, h * 1.4));
  };
  mat.userData.heiss(1);
  return mat;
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
