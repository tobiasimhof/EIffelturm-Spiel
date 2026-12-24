// Alles rund um die Baustelle: Himmel, Boden, Seine, Häuser, Bäume, Zaun

import * as THREE from 'three';
import { GRENZE, STATIONEN, PFEILER } from '../daten/baustelle.js';
import { TURM_MITTE } from '../daten/turm.js';
import { kasten, rolle, brocken, modell, verschmelze, stoff, zufallsquelle } from './formen.js';
import { bodenStoff, standschatten } from './stoffe.js';
import { FARBE_ERZ, FARBE_KOHLE } from './stationen.js';

const HIMMEL_OBEN = new THREE.Color('#5fa8e0'), HIMMEL_UNTEN = new THREE.Color('#e6eef0');
export const DUNST = '#dbe7ea';
const WEIT = 210; // Radius des Himmels
const UFER = -62; // Mitte der Seine
// Hier steht später der ganze Turm: keine Bäume
const imTurm = (x, z) => x > PFEILER.x - 7 && x < 2 * TURM_MITTE.x - PFEILER.x + 7 && z < -3 && z > 2 * TURM_MITTE.z - PFEILER.z - 7;

function himmel() {
  const g = new THREE.SphereGeometry(WEIT, 24, 16);
  const p = g.attributes.position, f = new Float32Array(p.count * 3), c = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const h = Math.max(0, p.getY(i) / WEIT);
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
    const w = (i / 11) * Math.PI * 2 + z() * 0.4, a = 110 + z() * 45;
    o.position.set(Math.cos(w) * a, 40 + z() * 26, Math.sin(w) * a);
    o.rotation.y = -w + Math.PI / 2;
    o.scale.setScalar(1.5);
    gruppe.add(o);
  }
  return gruppe;
}

// Das Gelände der Baustelle, noch einmal viermal so fein: Wagenspuren, Fußspuren, Asche und Schutt
const FELD = { x: -12.5, z: -18.5, l: 26 };
const WEGE = [
  [[0, 7.6], [0.1, 4], [1.6, 1.6], [6, 1.15], [10.6, 1.2]], // Wagen zu den Händlern
  [[-0.3, 7.6], [-0.9, 4.6], [-3.6, 2.6], [-5.6, 2.9]], // zum Erz
  [[-1.4, 3.6], [-3.4, 1.3], [-4.9, -1.2], [-5.6, -4.6], [-7.6, -5.4]], // zur Kohle
  [[4.6, 1.3], [4.5, -2], [3.4, -5.2], [2.8, -8.6]], // zum Pfeiler
];
const GAENGE = [[[-5.8, 1.1], [-4.2, 0.4], [-3.4, 0.2]], [[-5.8, -2.9], [-5, -1], [-4.2, 0.2]], [[-3.4, 0.2], [-0.9, 0.15], [2.3, 0.2]], [[2.3, 0.2], [0.8, -1.4], [0.7, -4]], [[2.3, 0.4], [6.4, 0.6], [9.2, 0.6]], [[-0.8, 4.6], [-2.5, 2.4], [-5.8, 1.6]], [[6.9, 0.8], [7.6, 2.4], [8.2, 4.2]]];
function baufeld(grob, X, Z, k) {
  const n = 2048, m = n / FELD.l, b = document.createElement('canvas'), z = zufallsquelle(77);
  b.width = b.height = n;
  const c = b.getContext('2d');
  c.drawImage(grob, X(FELD.x), Z(FELD.z), FELD.l * k, FELD.l * k, 0, 0, n, n);
  c.setTransform(m, 0, 0, m, -FELD.x * m, -FELD.z * m); // ab hier in Metern
  c.lineCap = 'round'; c.lineJoin = 'round';
  const flecken = (x, y, r, anzahl, farben, gross) => { for (let i = 0; i < anzahl; i++) { const w = z() * 7, a = Math.sqrt(z()) * r; c.fillStyle = farben[Math.floor(z() * farben.length)]; c.beginPath(); c.ellipse(x + Math.cos(w) * a, y + Math.sin(w) * a, gross * (0.4 + z()), gross * (0.25 + z() * 0.6), z() * 3, 0, 7); c.fill(); } };
  const dunkel = (x, y, r, farbe, wie) => { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(${farbe},${wie})`); g.addColorStop(0.55, `rgba(${farbe},${wie * 0.7})`); g.addColorStop(1, `rgba(${farbe},0)`); c.fillStyle = g; c.fillRect(x - r, y - r, 2 * r, 2 * r); };
  // Grobe und feine Flecken im Sand
  const alles = () => [FELD.x + z() * FELD.l, FELD.z + z() * FELD.l];
  for (let i = 0; i < 260; i++) { const [x, y] = alles(); dunkel(x, y, 0.5 + z() * 1.3, z() < 0.55 ? '150,112,68' : '244,224,184', 0.1 + z() * 0.12); }
  // Wege, auf denen man läuft: festgetreten, mit Fußspuren
  const punkte = (weg, schritt) => { const kurve = new THREE.CatmullRomCurve3(weg.map(([x, y]) => new THREE.Vector3(x, 0, y))), l = kurve.getLength(), aus = []; for (let i = 0; i <= l / schritt; i++) { const u = Math.min(1, (i * schritt) / l), p = kurve.getPointAt(u), t = kurve.getTangentAt(u); aus.push([p.x, p.z, t.x, t.z]); } return aus; };
  const spur = (ps, seite, breite, farbe) => { c.strokeStyle = farbe; c.lineWidth = breite; c.beginPath(); ps.forEach(([x, y, tx, ty], i) => { const a = x - ty * seite, d = y + tx * seite; if (i) c.lineTo(a, d); else c.moveTo(a, d); }); c.stroke(); };
  for (const g of GAENGE) { const ps = punkte(g, 0.2); spur(ps, 0, 1.0, 'rgba(158,118,72,.13)'); spur(ps, 0.05, 0.6, 'rgba(150,110,66,.14)'); }
  for (const g of GAENGE) for (let r = 0; r < 3; r++) punkte(g, 0.27).forEach(([x, y, tx, ty], i) => {
    if (z() < 0.25) return;
    const s = (r - 1) * 0.24 + (i % 2 ? 0.055 : -0.055) + (z() - 0.5) * 0.06, w = Math.atan2(ty, tx) + (z() - 0.5) * 0.3 + (r % 2 ? Math.PI : 0), a = x - ty * s, d = y + tx * s;
    c.save(); c.translate(a, d); c.rotate(w);
    c.fillStyle = 'rgba(116,82,46,.30)'; c.beginPath(); c.ellipse(0.02, 0, 0.044, 0.022, 0, 0, 7); c.ellipse(-0.045, 0, 0.022, 0.018, 0, 0, 7); c.fill();
    c.restore();
  });
  // Wagenspuren: zwei Rinnen, in der Mitte die Hufe
  for (const weg of WEGE) {
    const ps = punkte(weg, 0.12);
    for (const seite of [-0.33, 0.33]) {
      spur(ps, seite, 0.2, 'rgba(146,106,62,.16)'); spur(ps, seite, 0.085, 'rgba(112,78,44,.34)');
      spur(ps, seite - 0.065, 0.03, 'rgba(248,230,192,.30)');
    }
    ps.forEach(([x, y], i) => { if (i % 3 === 0) { c.strokeStyle = 'rgba(112,80,46,.28)'; c.lineWidth = 0.02; c.beginPath(); c.arc(x + (z() - 0.5) * 0.2, y + (z() - 0.5) * 0.2, 0.035, z() * 6, z() * 6 + 4.5); c.stroke(); } });
  }
  // Asche am Ofen, Kohlenstaub und rote Erde an den Haufen
  const { ofen, kohle, erz, walzwerk, seilzug } = STATIONEN;
  dunkel(ofen.x, ofen.z + 0.7, 2.3, '58,44,36', 0.5); dunkel(ofen.x, ofen.z, 1.9, '58,44,36', 0.5);
  dunkel(kohle.x, kohle.z, 2.3, '34,30,34', 0.72); dunkel(erz.x, erz.z, 2.3, '126,62,36', 0.6);
  dunkel(walzwerk.x, walzwerk.z + 0.4, 1.9, '84,58,38', 0.34); dunkel(seilzug.x, seilzug.z, 1.4, '104,76,46', 0.3);
  flecken(kohle.x, kohle.z, 2.2, 700, ['rgba(30,28,34,.5)', 'rgba(56,52,60,.4)'], 0.035);
  flecken(erz.x, erz.z, 2.2, 700, ['rgba(140,68,40,.5)', 'rgba(110,52,34,.45)', 'rgba(190,110,70,.4)'], 0.035);
  flecken(ofen.x, ofen.z + 0.7, 2.0, 600, ['rgba(48,40,38,.4)', 'rgba(120,104,92,.35)', 'rgba(196,184,170,.3)'], 0.03);
  flecken(walzwerk.x, walzwerk.z + 0.3, 1.6, 260, ['rgba(70,48,40,.4)', 'rgba(120,64,40,.35)'], 0.022);
  // Kleine Kiesel überall
  for (let i = 0; i < 2600; i++) { const [x, y] = alles(), r = 0.008 + z() * 0.018; c.fillStyle = 'rgba(110,82,52,.35)'; c.beginPath(); c.ellipse(x + r * 0.5, y + r * 0.4, r * 1.2, r * 0.8, 0, 0, 7); c.fill(); c.fillStyle = ['rgba(236,220,190,.8)', 'rgba(188,164,128,.8)', 'rgba(164,150,136,.8)'][i % 3]; c.beginPath(); c.ellipse(x, y, r, r * 0.7, 0, 0, 7); c.fill(); }
  return b;
}

// Bohlenwege vom Ofen zu Walzwerk, Seilzug und Händlern. Nur zum Ansehen: Man läuft und baut darauf wie auf Sand
function bohlen() {
  const z = zufallsquelle(31), teile = [], farben = ['#a08058', '#8f6f4c', '#ab8c64', '#99784f'];
  const reihe = (x1, z1, x2, z2, breit) => {
    const l = Math.hypot(x2 - x1, z2 - z1), w = Math.atan2(-(z2 - z1), x2 - x1);
    for (let d = 0.12; d < l; d += 0.255) {
      if (z() < 0.05) continue; // hier fehlt eine
      const t = d / l, dreh = w + (z() - 0.5) * 0.07;
      teile.push({ g: kasten(0.235, 0.03, breit * (0.94 + z() * 0.1)), f: farben[Math.floor(z() * 4)], m: 'holz', p: [x1 + (x2 - x1) * t + (z() - 0.5) * 0.02, 0.006 + z() * 0.006, z1 + (z2 - z1) * t + (z() - 0.5) * 0.08], r: [(z() - 0.5) * 0.012, dreh, (z() - 0.5) * 0.02] });
    }
  };
  reihe(-4.4, 0.32, 3.2, 0.32, 0.86);
  reihe(0.62, -0.2, 0.62, -4.3, 0.8);
  reihe(5.3, 0.62, 10.3, 0.62, 0.8);
  return modell(teile);
}

// Lose Steine um Haufen und Ofen
function schutt() {
  const z = zufallsquelle(53), teile = [];
  const streue = (x, zz, innen, aussen, n, farben, gross) => { for (let i = 0; i < n; i++) { const w = z() * 7, a = innen + (aussen - innen) * z() ** 1.7, r = gross * (0.35 + z() * z()); teile.push({ g: brocken(r), f: farben[Math.floor(z() * farben.length)], m: 'stein', p: [x + Math.cos(w) * a, r * 0.45, zz + Math.sin(w) * a], r: [z() * 3, z() * 3, 0], s: [1, 0.75, 1] }); } };
  const { ofen, kohle, erz } = STATIONEN;
  streue(erz.x, erz.z, 1.15, 2.3, 70, FARBE_ERZ, 0.055);
  streue(kohle.x, kohle.z, 1.15, 2.3, 70, FARBE_KOHLE, 0.055);
  streue(ofen.x, ofen.z, 1.05, 2.0, 50, ['#8a7f76', '#6d625b', '#b8664b', ...FARBE_KOHLE], 0.04);
  for (let i = 0; i < 150; i++) { const x = GRENZE.x1 + z() * (GRENZE.x2 - GRENZE.x1), y = GRENZE.z1 + z() * (GRENZE.z2 - GRENZE.z1), r = 0.012 + z() * 0.03; teile.push({ g: brocken(r), f: ['#cdb894', '#a99880', '#bfae92', '#94877a'][i % 4], m: 'stein', p: [x, r * 0.4, y], r: [z() * 3, z() * 3, 0], s: [1, 0.7, 1] }); }
  return modell(teile);
}

// Der Boden wird einmal als Bild gemalt: Wiese, sandige Baustelle, ausgetretene Wege
const BODEN = 96, BODEN_X = 8, BODEN_Z = -14;
function boden() {
  const px = 2048, k = px / BODEN;
  const b = document.createElement('canvas');
  b.width = b.height = px;
  const c = b.getContext('2d'), z = zufallsquelle(4);
  const X = (x) => (x - BODEN_X + BODEN / 2) * k, Z = (y) => (y - BODEN_Z + BODEN / 2) * k;
  c.fillStyle = '#93b45f'; c.fillRect(0, 0, px, px);
  for (let i = 0; i < 1600; i++) {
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
  // Das Baufeld für den ganzen Turm
  c.fillStyle = 'rgba(214,190,140,.55)'; c.beginPath();
  for (let i = 0; i <= 60; i++) { const w = (i / 60) * Math.PI * 2, r = 25 + Math.sin(w * 7) * 0.7 + Math.sin(w * 17) * 0.4; c.lineTo(X(TURM_MITTE.x + Math.cos(w) * r), Z(TURM_MITTE.z + Math.sin(w) * r)); }
  c.fill();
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
  for (const [dicke, wege] of [[1.0 * k, [[S.erz, { x: -4, z: 0.4 }, { x: 2.2, z: 0.3 }], [S.kohle, { x: -5, z: -1.2 }, { x: -4, z: 0.4 }], [{ x: 2.2, z: 0.3 }, { x: 0.6, z: -1.3 }, S.seilzug], [{ x: 2.2, z: 0.3 }, { x: S.werkzeuge.x, z: 0.7 }, { x: S.upgrades.x, z: 0.7 }]]]]) {
    c.lineWidth = dicke;
    for (const w of wege) { c.beginPath(); w.forEach((p, i) => (i ? c.lineTo(X(p.x), Z(p.z)) : c.moveTo(X(p.x), Z(p.z)))); c.stroke(); }
  }
  for (const [st, farbe, r] of [[S.erz, 'rgba(140,75,50,.4)', 1.7], [S.kohle, 'rgba(45,42,52,.45)', 1.7], [S.ofen, 'rgba(70,55,50,.3)', 1.7]]) {
    c.fillStyle = farbe; c.beginPath(); c.ellipse(X(st.x), Z(st.z), r * k, r * 0.85 * k, 0, 0, 7); c.fill();
  }
  const alsBild = (x) => { const t = new THREE.CanvasTexture(x); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
  const o = new THREE.Mesh(new THREE.PlaneGeometry(BODEN, BODEN).rotateX(-Math.PI / 2), bodenStoff(alsBild(b), alsBild(baufeld(b, X, Z, k)), FELD));
  o.position.set(BODEN_X, 0, BODEN_Z);
  o.receiveShadow = true;
  const fern = new THREE.Mesh(new THREE.CircleGeometry(WEIT, 40).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#93b45f', roughness: 1 }));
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
  reihe(27, (i) => ({ x: -62 + i * 6, z: -78 - z() * 1.2, w: 0 }));
  reihe(26, (i) => ({ x: -59 + i * 6, z: -86, w: 0, mehr: 2.5 }));
  reihe(14, (i) => ({ x: -35 - z(), z: -50 + i * 6, w: Math.PI / 2 }));
  reihe(14, (i) => ({ x: 62 + z(), z: -50 + i * 6, w: -Math.PI / 2 }));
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
  const wasser = new THREE.Mesh(new THREE.PlaneGeometry(360, 13).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#5f98ab', roughness: 0.25, metalness: 0.1 }));
  wasser.position.set(0, 0.02, UFER);
  const mauer = [];
  for (const [zz, f] of [[UFER + 6.7, '#d9cdb4'], [UFER - 6.7, '#cfc2a8']]) mauer.push({ g: kasten(360, 0.7, 0.6), f, p: [0, 0.3, zz] }, { g: kasten(360, 0.12, 0.8), f: '#e6dcc6', p: [0, 0.7, zz] });
  // Steinbrücke
  for (const zz of [4, 0, -4]) mauer.push({ g: kasten(3.6, 1.4, 0.9), f: '#cdbfa3', p: [-14, 0.6, UFER + zz] });
  mauer.push({ g: kasten(3.4, 0.4, 15), f: '#dccfb4', p: [-14, 1.35, UFER] });
  for (const x of [-15.6, -12.4]) mauer.push({ g: kasten(0.2, 0.45, 15), f: '#e6dcc6', p: [x, 1.75, UFER] });
  // Zwei Lastkähne
  for (const [x, zz] of [[4, UFER + 2.5], [27, UFER - 2.5]]) mauer.push({ g: kasten(6, 0.7, 1.6), f: '#7a4f3a', p: [x, 0.3, zz] }, { g: kasten(1.4, 0.7, 1.2), f: '#d9c08f', p: [x + 1.8, 0.95, zz] }, { g: kasten(3, 0.35, 1.2), f: '#3a3944', p: [x - 1, 0.75, zz] });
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
  gruppe.add(himmel(), wolkenGruppe, ...boden(), bohlen(), schutt(), ...haeuser(), ...seine());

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
  for (let i = 0; i < 44; i++) setze(-55 + i * 3.2 + z() * 0.6, UFER + 9 + z() * 0.5, 2.3 + z() * 0.7);
  for (let i = 0; i < 44; i++) setze(-55 + i * 3.2 + z() * 0.6, UFER - 9.3 + z() * 0.5, 2.3 + z() * 0.6);
  for (let i = 0; i < 110; i++) {
    const x = i % 2 ? x2 + 3 + z() * 42 : x1 - 3 - z() * 16, y = -50 + z() * 74, s = 1.9 + z() * 1.2;
    if (!imTurm(x, y)) setze(x, y, s);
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
  gruppe.add(...vieleVon(modelle.log_stack, [{ x: 17.8, z: 3.4, w: 0.3, s: 2 }, { x: -12.8, z: -8.6, w: 1.2, s: 2 }], true));

  // Ein paar Kisten und Fässer am Zaun, wo man nicht hinläuft
  const kram = [];
  for (const [x, zz, w] of [[15.55, 3.5, 0.1], [15.52, 2.7, 0], [-10.4, -12, 0.1]]) kram.push({ g: kasten(0.62, 0.55, 0.62), f: '#b0835a', p: [x, 0.28, zz], r: [0, w, 0] }, { g: kasten(0.66, 0.06, 0.66), f: '#8d6446', p: [x, 0.42, zz], r: [0, w, 0] });
  for (const [x, zz] of [[15.5, -6.3], [15.52, -5.7], [-10.4, 5.3]]) kram.push({ g: rolle(0.24, 0.6, 9), f: '#96694a', p: [x, 0.3, zz] }, { g: rolle(0.255, 0.05, 9), f: '#565467', p: [x, 0.44, zz] }, { g: rolle(0.255, 0.05, 9), f: '#565467', p: [x, 0.16, zz] });
  gruppe.add(modell(kram), standschatten([[15.55, 3.5, 0.6, 0.6], [15.52, 2.7, 0.6, 0.6], [-10.4, -12, 0.6, 0.6], [15.5, -6.3, 0.5, 0.5], [15.52, -5.7, 0.5, 0.5], [-10.4, 5.3, 0.5, 0.5]]));
  szene.add(gruppe);
  return { zeige(dt) { wolkenGruppe.rotation.y += dt * 0.003; } };
}
