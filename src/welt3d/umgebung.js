// Alles rund um die Baustelle: Himmel, Boden, Seine, Häuser, Bäume, Zaun

import * as THREE from 'three';
import { GRENZE, STATIONEN } from '../daten/baustelle.js';
import { kasten, rolle, brocken, modell, verschmelze, stoff, zufallsquelle } from './formen.js';

const HIMMEL_OBEN = new THREE.Color('#5fa8e0'), HIMMEL_UNTEN = new THREE.Color('#e6eef0');
export const DUNST = '#dbe7ea';

function himmel() {
  const g = new THREE.SphereGeometry(140, 24, 16);
  const p = g.attributes.position, f = new Float32Array(p.count * 3), c = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const h = Math.max(0, p.getY(i) / 140);
    c.copy(HIMMEL_UNTEN).lerp(HIMMEL_OBEN, Math.min(1, Math.pow(h, 0.65) * 1.25)).toArray(f, i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(f, 3));
  return new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false, depthWrite: false }));
}

function wolken() {
  const z = zufallsquelle(21), gruppe = new THREE.Group();
  const mat = new THREE.MeshBasicMaterial({ color: '#ffffff', fog: false, transparent: true, opacity: 0.9 });
  for (let i = 0; i < 11; i++) {
    const teile = [];
    for (let k = 0; k < 5; k++) teile.push({ g: brocken(2 + z() * 2), p: [(k - 2) * 2.6, z() * 1.2, z() * 2], s: [1.2, 0.55, 1] });
    const o = new THREE.Mesh(verschmelze(teile), mat);
    const w = (i / 11) * Math.PI * 2 + z() * 0.4, a = 70 + z() * 35;
    o.position.set(Math.cos(w) * a, 26 + z() * 18, Math.sin(w) * a);
    o.rotation.y = -w + Math.PI / 2;
    gruppe.add(o);
  }
  return gruppe;
}

// Der Boden wird einmal als Bild gemalt: Wiese, sandige Baustelle, ausgetretene Wege
const BODEN = 64;
function boden() {
  const px = 1024, k = px / BODEN;
  const b = document.createElement('canvas');
  b.width = b.height = px;
  const c = b.getContext('2d'), z = zufallsquelle(4);
  const X = (x) => (x + BODEN / 2) * k, Z = (y) => (y + BODEN / 2 + 6) * k;
  c.fillStyle = '#93b45f'; c.fillRect(0, 0, px, px);
  for (let i = 0; i < 900; i++) {
    c.fillStyle = z() < 0.5 ? 'rgba(120,160,75,.25)' : 'rgba(170,195,110,.22)';
    c.beginPath(); c.ellipse(z() * px, z() * px, 6 + z() * 26, 4 + z() * 14, z() * 3, 0, 7); c.fill();
  }
  const sand = (farbe, mehr) => {
    c.fillStyle = farbe; c.beginPath();
    const mx = (GRENZE.x1 + GRENZE.x2) / 2, mz = (GRENZE.z1 + GRENZE.z2) / 2;
    const rx = (GRENZE.x2 - GRENZE.x1) / 2 + mehr, rz = (GRENZE.z2 - GRENZE.z1) / 2 + mehr;
    for (let i = 0; i <= 90; i++) {
      const w = (i / 90) * Math.PI * 2, e = 0.32;
      const zack = 1 + Math.sin(w * 13) * 0.012 + Math.sin(w * 29 + 1) * 0.01;
      const px2 = mx + Math.sign(Math.cos(w)) * Math.abs(Math.cos(w)) ** e * rx * zack;
      const pz2 = mz + Math.sign(Math.sin(w)) * Math.abs(Math.sin(w)) ** e * rz * zack;
      if (i) c.lineTo(X(px2), Z(pz2)); else c.moveTo(X(px2), Z(pz2));
    }
    c.fill();
  };
  // Zufahrt nach vorn
  c.fillStyle = '#d3b98a'; c.fillRect(X(-2.6), Z(5), 5.2 * k, 40 * k);
  sand('#c8b67c', 1.1); sand('#dcc194', 0.5);
  for (let i = 0; i < 700; i++) {
    const x = GRENZE.x1 + z() * (GRENZE.x2 - GRENZE.x1), y = GRENZE.z1 + z() * (GRENZE.z2 - GRENZE.z1);
    c.fillStyle = z() < 0.5 ? 'rgba(190,155,105,.16)' : 'rgba(238,214,170,.25)';
    c.beginPath(); c.ellipse(X(x), Z(y), 2 + z() * 11, 1 + z() * 6, z() * 3, 0, 7); c.fill();
  }
  // Trampelpfade zwischen den Stationen
  const S = STATIONEN;
  c.strokeStyle = 'rgba(196,160,112,.5)'; c.lineCap = 'round'; c.lineJoin = 'round';
  for (const [dicke, wege] of [[1.0 * k, [[S.erz, { x: -4, z: 0.4 }, { x: 2.2, z: 0.3 }], [S.kohle, { x: -5, z: -1.2 }, { x: -4, z: 0.4 }], [{ x: 2.2, z: 0.3 }, { x: 0.6, z: -1.3 }, S.turm]]]]) {
    c.lineWidth = dicke;
    for (const w of wege) { c.beginPath(); w.forEach((p, i) => (i ? c.lineTo(X(p.x), Z(p.z)) : c.moveTo(X(p.x), Z(p.z)))); c.stroke(); }
  }
  for (const [st, farbe, r] of [[S.erz, 'rgba(140,75,50,.4)', 1.7], [S.kohle, 'rgba(45,42,52,.45)', 1.7], [S.ofen, 'rgba(70,55,50,.3)', 1.7]]) {
    c.fillStyle = farbe; c.beginPath(); c.ellipse(X(st.x), Z(st.z), r * k, r * 0.85 * k, 0, 0, 7); c.fill();
  }
  const bild = new THREE.CanvasTexture(b);
  bild.colorSpace = THREE.SRGBColorSpace;
  bild.anisotropy = 8;
  const o = new THREE.Mesh(new THREE.PlaneGeometry(BODEN, BODEN).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: bild, roughness: 1 }));
  o.position.z = -6;
  o.receiveShadow = true;
  const fern = new THREE.Mesh(new THREE.CircleGeometry(140, 40).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#93b45f', roughness: 1 }));
  fern.position.y = -0.06;
  return [o, fern];
}

// Pariser Häuser: helle Fassade mit Fensterreihen, graues Mansarddach, rote Schornsteine
function fassade() {
  const b = document.createElement('canvas');
  b.width = 128; b.height = 192;
  const c = b.getContext('2d');
  c.fillStyle = '#ffffff'; c.fillRect(0, 0, 128, 192);
  for (let r = 0; r < 4; r++) {
    const y = r * 48;
    c.fillStyle = 'rgba(120,95,70,.28)'; c.fillRect(0, y + 44, 128, 4);
    for (let s = 0; s < 3; s++) {
      const x = 10 + s * 42;
      c.fillStyle = 'rgba(120,95,70,.25)'; c.fillRect(x - 3, y + 5, 28, 38);
      c.fillStyle = r === 3 ? '#6b5145' : '#5d7286'; c.fillRect(x, y + 8, 22, 34);
      c.fillStyle = 'rgba(255,255,255,.55)'; c.fillRect(x + 10, y + 8, 2, 34); c.fillRect(x, y + 20, 22, 2);
      if (r === 1) { c.fillStyle = '#4a4650'; c.fillRect(x - 4, y + 36, 30, 7); }
    }
  }
  const t = new THREE.CanvasTexture(b);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 4;
  return t;
}

function haeuser() {
  const z = zufallsquelle(8), plaetze = [];
  const reihe = (n, f) => { for (let i = 0; i < n; i++) plaetze.push(f(i)); };
  reihe(16, (i) => ({ x: -45 + i * 6, z: -43 - z() * 1.2, w: 0 }));
  reihe(15, (i) => ({ x: -42 + i * 6, z: -51, w: 0, mehr: 2.5 }));
  reihe(9, (i) => ({ x: -35 - z(), z: -20 + i * 6, w: Math.PI / 2 }));
  reihe(9, (i) => ({ x: 34 + z(), z: -20 + i * 6, w: -Math.PI / 2 }));
  const wand = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ map: fassade(), roughness: 1 }), plaetze.length);
  const daecher = [], m = new THREE.Matrix4(), q = new THREE.Quaternion(), oben = new THREE.Vector3(0, 1, 0), c = new THREE.Color();
  const putz = ['#f0e2c4', '#ead7b8', '#f4ead2', '#e6cdb0', '#efdcc6'];
  plaetze.forEach((p, i) => {
    const h = 5.2 + z() * 1.8 + (p.mehr ?? 0), b = 5.9, t = 5;
    m.compose(new THREE.Vector3(p.x, h / 2, p.z), q.setFromAxisAngle(oben, p.w), new THREE.Vector3(b, h, t));
    wand.setMatrixAt(i, m);
    wand.setColorAt(i, c.set(putz[Math.floor(z() * putz.length)]));
    daecher.push({ g: rolle(0.707, 1, 4, 0.53).rotateY(Math.PI / 4), f: z() < 0.5 ? '#74808f' : '#67727f', p: [p.x, h + 0.75, p.z], r: [0, p.w, 0], s: [b * 1.02, 1.5, t * 1.04] });
    for (const s of [-0.38, 0.36]) {
      const dx = Math.cos(p.w) * b * s, dz = -Math.sin(p.w) * b * s;
      daecher.push({ g: kasten(0.5, 1.2, 0.9), f: '#b9694d', p: [p.x + dx, h + 1.7, p.z + dz] });
    }
  });
  return [wand, new THREE.Mesh(verschmelze(daecher), stoff)];
}

function seine() {
  const wasser = new THREE.Mesh(new THREE.PlaneGeometry(200, 13).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#5f98ab', roughness: 0.25, metalness: 0.1 }));
  wasser.position.set(0, 0.02, -28.5);
  const mauer = [];
  for (const [zz, f] of [[-21.8, '#d9cdb4'], [-35.2, '#cfc2a8']]) mauer.push({ g: kasten(200, 0.7, 0.6), f, p: [0, 0.3, zz] }, { g: kasten(200, 0.12, 0.8), f: '#e6dcc6', p: [0, 0.7, zz] });
  // Steinbrücke
  for (const zz of [-24.5, -28.5, -32.5]) mauer.push({ g: kasten(3.6, 1.4, 0.9), f: '#cdbfa3', p: [17, 0.6, zz] });
  mauer.push({ g: kasten(3.4, 0.4, 15), f: '#dccfb4', p: [17, 1.35, -28.5] });
  for (const x of [15.4, 18.6]) mauer.push({ g: kasten(0.2, 0.45, 15), f: '#e6dcc6', p: [x, 1.75, -28.5] });
  // Zwei Lastkähne
  for (const [x, zz] of [[-14, -26], [3, -31]]) mauer.push({ g: kasten(6, 0.7, 1.6), f: '#7a4f3a', p: [x, 0.3, zz] }, { g: kasten(1.4, 0.7, 1.2), f: '#d9c08f', p: [x + 1.8, 0.95, zz] }, { g: kasten(3, 0.35, 1.2), f: '#3a3944', p: [x - 1, 0.75, zz] });
  return [wasser, new THREE.Mesh(verschmelze(mauer), stoff)];
}

// Pflanzen von Kenney in etwas natürlicheren Farben, jede Sorte in einem Rutsch gezeichnet
const FARBEN = { leafsGreen: '#6f9f4a', grass: '#7fae52', woodBark: '#8d6446', wood: '#b0835a', woodDark: '#8d6446', woodInner: '#e0c49c', _defaultMat: '#c95f4a' };
function vieleVon(vorlage, orte, schatten) {
  vorlage.updateMatrixWorld(true);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), oben = new THREE.Vector3(0, 1, 0), aus = [];
  vorlage.traverse((o) => {
    if (!o.isMesh) return;
    const mat = o.material.clone();
    mat.metalness = 0; mat.roughness = 1; mat.flatShading = true;
    if (FARBEN[mat.name]) mat.color.set(FARBEN[mat.name]);
    const alle = new THREE.InstancedMesh(o.geometry, mat, orte.length);
    orte.forEach((p, i) => {
      m.compose(new THREE.Vector3(p.x, p.y ?? 0, p.z), q.setFromAxisAngle(oben, p.w ?? 0), Array.isArray(p.s) ? new THREE.Vector3(...p.s) : new THREE.Vector3().setScalar(p.s ?? 1));
      alle.setMatrixAt(i, m.multiply(o.matrixWorld));
    });
    alle.castShadow = alle.receiveShadow = schatten;
    aus.push(alle);
  });
  return aus;
}

export function baueUmgebung(szene, modelle) {
  const gruppe = new THREE.Group();
  const wolkenGruppe = wolken();
  gruppe.add(himmel(), wolkenGruppe, ...boden(), ...haeuser(), ...seine());

  const z = zufallsquelle(12), R = 0.9;
  const { x1, x2, z1, z2 } = { x1: GRENZE.x1 - R, x2: GRENZE.x2 + R, z1: GRENZE.z1 - R, z2: GRENZE.z2 + R };
  // Zaun rundum, vorn mit einer Lücke für die Zufahrt
  const zaun = [], hoch = [1, 1.7, 1];
  const nx = Math.round(x2 - x1), nz = Math.round(z2 - z1);
  for (let i = 0; i < nx; i++) {
    const x = x1 + (i + 0.5) * ((x2 - x1) / nx);
    zaun.push({ x, z: z1 + 0.48, s: hoch });
    if (Math.abs(x) > 2.6) zaun.push({ x, z: z2 + 0.48, s: hoch });
  }
  for (let i = 0; i < nz; i++) {
    const y = z1 + (i + 0.5) * ((z2 - z1) / nz);
    zaun.push({ x: x1 + 0.48, z: y, w: Math.PI / 2, s: hoch }, { x: x2 + 0.48, z: y, w: Math.PI / 2, s: hoch });
  }
  gruppe.add(...vieleVon(modelle.fence_planks, zaun, true));

  // Bäume: Allee am Ufer, lockere Gruppen an den Seiten
  const sorten = { tree_default: [], tree_oak: [], tree_fat: [] };
  const setze = (x, zz, s) => { const n = ['tree_default', 'tree_oak', 'tree_fat'][Math.floor(z() * 3)]; sorten[n].push({ x, z: zz, w: z() * 6, s }); };
  for (let i = 0; i < 26; i++) setze(-40 + i * 3.2 + z() * 0.6, -19.4 + z() * 0.5, 2.3 + z() * 0.7);
  for (let i = 0; i < 26; i++) setze(-40 + i * 3.2 + z() * 0.6, -37.4 + z() * 0.5, 2.3 + z() * 0.6);
  for (let i = 0; i < 46; i++) {
    const links = i % 2 ? 1 : -1;
    setze(links > 0 ? x2 + 3 + z() * 17 : x1 - 3 - z() * 16, -15 + z() * 38, 1.9 + z() * 1.2);
  }
  for (const [n, orte] of Object.entries(sorten)) gruppe.add(...vieleVon(modelle[n], orte, false));

  const gras = [], busch = [];
  for (let i = 0; i < 130; i++) {
    const w = z() * Math.PI * 2, a = 1.5 + z() * 12;
    const x = Math.cos(w) > 0 ? x2 + 0.6 : x1 - 0.6, y = Math.sin(w) > 0 ? z2 + 0.9 : z1 - 0.6;
    const p = z() < 0.5 ? { x: x + Math.cos(w) * a, z: z1 + z() * (z2 - z1) } : { x: x1 + z() * (x2 - x1), z: y + Math.sin(w) * a * 0.5 };
    if (Math.abs(p.x) < 3 && p.z > 4) continue;
    (i % 4 ? gras : busch).push({ ...p, w: z() * 6, s: 1.2 + z() * 1.2 });
  }
  gruppe.add(...vieleVon(modelle.grass_large, gras, false), ...vieleVon(modelle.plant_bushLarge, busch, false));
  gruppe.add(...vieleVon(modelle.log_stack, [{ x: 6.4, z: 4.6, w: 0.3, s: 2 }, { x: -8.9, z: -8.6, w: 1.2, s: 2 }], true));

  // Ein paar Kisten und Fässer auf der Baustelle
  const kram = [];
  for (const [x, zz, w] of [[6.3, 2.2, 0.2], [6.9, 1.5, 0.7], [5.6, -9.6, 0.4]]) kram.push({ g: kasten(0.62, 0.55, 0.62), f: '#b0835a', p: [x, 0.28, zz], r: [0, w, 0] }, { g: kasten(0.66, 0.06, 0.66), f: '#8d6446', p: [x, 0.42, zz], r: [0, w, 0] });
  for (const [x, zz] of [[6.6, -8.9], [6.1, -8.3], [-9.2, 5.3]]) kram.push({ g: rolle(0.24, 0.6, 9), f: '#96694a', p: [x, 0.3, zz] }, { g: rolle(0.255, 0.05, 9), f: '#565467', p: [x, 0.44, zz] }, { g: rolle(0.255, 0.05, 9), f: '#565467', p: [x, 0.16, zz] });
  gruppe.add(modell(kram));
  szene.add(gruppe);
  return { zeige(dt) { wolkenGruppe.rotation.y += dt * 0.003; } };
}
