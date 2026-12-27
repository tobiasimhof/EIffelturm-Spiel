// Alles rund um die Baustelle: Himmel, Boden, Seine, Häuser, Bäume, Zaun. Die Stadt dahinter baut paris.js.
// Steht der erste Pfeiler, verschwindet rechts der Zaun samt Bäumen, und der Bauplatz reicht bis hinter den zweiten.
// Steht auch der, fällt der Zaun hinten, und der Platz reicht unter dem ganzen Turm hindurch bis kurz vor die Seine.

import * as THREE from 'three';
import { GRENZE, GRENZE_ALLE, GRENZE_ZWEI, STATIONEN, TURM_MITTE, UFER, VOR_DEM_TURM, PFEILER } from '../daten/baustelle.js';
import { JE_PFEILER } from '../daten/turm.js';
import { alleOffen, zweiterOffen } from '../regeln/turmbau.js';
import { baufeld, baufeldNeu, FELD, FELD_HINTEN, FELD_ZWEI } from './baufeld.js';
import { kasten, rolle, brocken, modell, verschmelze, stoff, zufallsquelle } from './formen.js';
import { baueParis, WASSER, WEIT, WIESE } from './paris.js';
import { gruenzeug, windWeht } from './pflanzen.js';
import { bodenStoff, standschatten } from './stoffe.js';
import { wasserLaeuft, wasserStoff } from './wasser.js';

const HIMMEL_OBEN = new THREE.Color('#5fa8e0'), HIMMEL_UNTEN = new THREE.Color('#e6eef0');
export const DUNST = '#dbe7ea';
export const SONNE_VON = new THREE.Vector3(-19.6, 38, 20); // von hier scheint die Sonne
// Hier steht später der ganze Turm: keine Bäume
const imTurm = (x, z) => x > PFEILER.x - 7 && x < 2 * TURM_MITTE.x - PFEILER.x + 7 && z < -3 && z > 2 * TURM_MITTE.z - PFEILER.z - 7;

function himmel() {
  const g = new THREE.SphereGeometry(WEIT, 24, 16);
  const p = g.attributes.position, f = new Float32Array(p.count * 3), c = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const h = Math.max(0, p.getY(i) / WEIT);
    // Ganz unten hat er die Farbe des Dunstes, damit die Stadt ohne Kante in ihm verschwindet
    if (h < 0.01) c.set(DUNST); else c.copy(HIMMEL_UNTEN).lerp(HIMMEL_OBEN, Math.min(1, Math.pow(h, 0.65) * 1.25));
    c.toArray(f, i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(f, 3));
  const mat = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false, depthWrite: false });
  // Die Sonne selbst, etwas größer als in echt, mit einem Hof. Sie ist viel heller als Weiß und strahlt deshalb (leuchten.js)
  mat.onBeforeCompile = (s) => {
    s.uniforms.sonne = { value: SONNE_VON.clone().normalize() };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWelt;').replace('#include <project_vertex>', '#include <project_vertex>\nvWelt = (modelMatrix * vec4(transformed, 1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWelt; uniform vec3 sonne;').replace('#include <opaque_fragment>', `
  float c = max(dot(normalize(vWelt - cameraPosition), sonne), 0.);
  outgoingLight += vec3(1., .93, .78) * (smoothstep(.99955, .9998, c) * 6. + pow(c, 1400.) * .45 + pow(c, 160.) * .10 + pow(c, 14.) * .03);
  #include <opaque_fragment>`);
  };
  return new THREE.Mesh(g, mat);
}

function wolken() {
  const z = zufallsquelle(21), gruppe = new THREE.Group();
  const mat = new THREE.MeshBasicMaterial({ color: '#ffffff', fog: false, transparent: true, opacity: 0.9 });
  mat.color.multiplyScalar(1.15); // sonst werden sie mit dem Leuchten grau (leuchten.js)
  for (let i = 0; i < 11; i++) {
    const teile = [];
    for (let k = 0; k < 5; k++) teile.push({ g: brocken(2 + z() * 2), p: [(k - 2) * 2.6, z() * 1.2, z() * 2], s: [1.2, 0.55, 1] });
    const o = new THREE.Mesh(verschmelze(teile), mat);
    const w = (i / 11) * Math.PI * 2 + z() * 0.4, a = 380 + z() * 150;
    o.position.set(Math.cos(w) * a, 150 + z() * 90, Math.sin(w) * a); // auch von der Spitze aus noch weit oben
    o.rotation.y = -w + Math.PI / 2;
    o.scale.setScalar(5);
    gruppe.add(o);
  }
  return gruppe;
}

// Lose Steine überall
function schutt(g, n, saat) {
  const z = zufallsquelle(saat), teile = [];
  for (let i = 0; i < n; i++) { const x = g.x1 + z() * (g.x2 - g.x1), y = g.z1 + z() * (g.z2 - g.z1), r = 0.012 + z() * 0.03; teile.push({ g: brocken(r), f: ['#cdb894', '#a99880', '#bfae92', '#94877a'][i % 4], m: 'stein', p: [x, r * 0.4, y], r: [z() * 3, z() * 3, 0], s: [1, 0.7, 1] }); }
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
  // Straßen rund um die Wiese. An ihnen hört dieses Bild auf, dahinter geht es in paris.js weiter
  c.fillStyle = '#cdbf9e';
  for (const [a, e, u, o] of [[-60, WIESE.x1, -70, 40], [WIESE.x2, 60, -70, 40], [-60, 60, -70, WIESE.z1], [-60, 60, WIESE.z2, 40]]) c.fillRect(X(a), Z(u), (e - a) * k, (o - u) * k);
  c.fillStyle = '#5f98ab'; c.fillRect(0, 0, px, Z(UFER + 6.5)); // unter der Seine
  // Zufahrt nach vorn
  c.fillStyle = '#d3b98a'; c.fillRect(X(-2.6), Z(5), 5.2 * k, (WIESE.z2 - 4.9) * k);
  sand('#c8b67c', 1.1); sand('#dcc194', 0.5);
  for (let i = 0; i < 700; i++) {
    const x = GRENZE.x1 + z() * (GRENZE.x2 - GRENZE.x1), y = GRENZE.z1 + z() * (GRENZE.z2 - GRENZE.z1);
    c.fillStyle = z() < 0.5 ? 'rgba(190,155,105,.16)' : 'rgba(238,214,170,.25)';
    c.beginPath(); c.ellipse(X(x), Z(y), 2 + z() * 11, 1 + z() * 6, z() * 3, 0, 7); c.fill();
  }
  // Trampelpfade zwischen den Stationen
  const S = STATIONEN;
  c.strokeStyle = 'rgba(196,160,112,.5)'; c.lineCap = 'round'; c.lineJoin = 'round';
  for (const [dicke, wege] of [[1.0 * k, [[S.erz, { x: -4, z: 0.4 }, { x: 2.2, z: 0.3 }], [S.kohle, { x: -5, z: -1.2 }, { x: -4, z: 0.4 }], [{ x: 2.2, z: 0.3 }, { x: 0.6, z: -1.3 }, VOR_DEM_TURM], [{ x: 2.2, z: 0.3 }, { x: S.werkzeuge.x, z: 0.7 }, { x: S.upgrades.x, z: 0.7 }]]]]) {
    c.lineWidth = dicke;
    for (const w of wege) { c.beginPath(); w.forEach((p, i) => (i ? c.lineTo(X(p.x), Z(p.z)) : c.moveTo(X(p.x), Z(p.z)))); c.stroke(); }
  }
  const alsBild = (x) => { const t = new THREE.CanvasTexture(x); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
  const o = new THREE.Mesh(new THREE.PlaneGeometry(BODEN, BODEN).rotateX(-Math.PI / 2), bodenStoff(alsBild(b), alsBild(baufeld(b, X, Z, k)), FELD));
  o.position.set(BODEN_X, 0, BODEN_Z);
  o.receiveShadow = true;
  return o;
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

function haeuser(bild) {
  const z = zufallsquelle(8), plaetze = [];
  const reihe = (n, f) => { for (let i = 0; i < n; i++) { const p = f(i); if (p.w || Math.abs(p.x - TURM_MITTE.x) > 42) plaetze.push(p); } }; // hinten bleibt der Blick auf den Trocadéro frei
  reihe(27, (i) => ({ x: -62 + i * 6, z: -78 - z() * 1.2, w: 0 }));
  reihe(26, (i) => ({ x: -59 + i * 6, z: -86, w: 0, mehr: 2.5 }));
  reihe(14, (i) => ({ x: -35 - z(), z: -50 + i * 6, w: Math.PI / 2 }));
  reihe(14, (i) => ({ x: 62 + z(), z: -50 + i * 6, w: -Math.PI / 2 }));
  const wand = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ map: bild, roughness: 1 }), plaetze.length);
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
  const dach = new THREE.Mesh(verschmelze(daecher), stoff);
  for (const o of [wand, dach]) { o.receiveShadow = true; o.userData.wirftWeit = true; }
  return [wand, dach];
}

function seine() {
  const wasser = new THREE.Mesh(new THREE.PlaneGeometry(WASSER, 13, 80, 1).rotateX(-Math.PI / 2), wasserStoff({ fluss: [0.34, 0.02], welle: 1.15, ufer: [UFER, 6.4], spiegelt: true }));
  Object.assign(wasser.material, { polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -8 }); // sonst scheint flach von der Seite der Boden darunter durch
  wasser.position.set(0, 0.02, UFER);
  wasser.receiveShadow = true;
  const mauer = [];
  for (const [zz, f] of [[UFER + 6.7, '#d9cdb4'], [UFER - 6.7, '#cfc2a8']]) mauer.push({ g: kasten(WASSER, 0.7, 0.6), f, p: [0, 0.3, zz] }, { g: kasten(WASSER, 0.12, 0.8), f: '#e6dcc6', p: [0, 0.7, zz] });
  // Zwei Lastkähne. Sie schaukeln ein wenig
  const kaehne = [[4, UFER + 2.5], [27, UFER - 2.5]].map(([x, zz]) => {
    const o = new THREE.Mesh(verschmelze([{ g: kasten(6, 0.7, 1.6), f: '#7a4f3a', p: [0, 0.3, 0] }, { g: kasten(1.4, 0.7, 1.2), f: '#d9c08f', p: [1.8, 0.95, 0] }, { g: kasten(3, 0.35, 1.2), f: '#3a3944', p: [-1, 0.75, 0] }]), stoff);
    o.position.set(x, 0, zz);
    return o;
  });
  let zeit = 0;
  const mauern = new THREE.Mesh(verschmelze(mauer), stoff);
  for (const o of [mauern, ...kaehne]) { o.receiveShadow = true; o.userData.nurWeich = o.userData.wirftWeit = true; }
  return {
    wasser, teile: [wasser, mauern, ...kaehne],
    zeige(dt) {
      zeit += dt; wasserLaeuft(dt);
      kaehne.forEach((o, i) => { const w = zeit * 0.9 + i * 2.1; o.position.y = Math.sin(w) * 0.035; o.rotation.set(Math.sin(w * 0.83 + 1) * 0.018, 0, Math.sin(w * 0.61) * 0.008); });
    },
  };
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
    // Bäume und Gras werfen nur dann Schatten, wenn die weichen an sind (schatten.js)
    alle.castShadow = schatten; alle.receiveShadow = true; alle.userData.nurWeich = !schatten; alle.userData.wirftWeit = true;
    aus.push(alle);
  });
  return aus;
}

export function baueUmgebung(szene, modelle) {
  const gruppe = new THREE.Group();
  const wolkenGruppe = wolken(), bild = fassade(), paris = baueParis(bild), fluss = seine();
  gruppe.add(himmel(), wolkenGruppe, boden(), schutt(GRENZE, 150, 53), ...haeuser(bild), ...fluss.teile, paris.gruppe);
  // vorher: was weichen muss, wenn rechts der Zaun aufgeht. nachher: was dann dort steht.
  // hinterm: was weicht, wenn auch hinten alles aufgeht. dazwischen: steht nur so lange, wie rechts schon offen ist und hinten noch nicht. ganz: was am Ende dort steht
  const vorher = new THREE.Group(), nachher = new THREE.Group(), hinterm = new THREE.Group(), dazwischen = new THREE.Group(), ganz = new THREE.Group();
  gruppe.add(vorher, nachher, hinterm, dazwischen, ganz);

  const z = zufallsquelle(12), R = 0.9;
  const { x1, x2, z1, z2 } = { x1: GRENZE.x1 - R, x2: GRENZE.x2 + R, z1: GRENZE.z1 - R, z2: GRENZE.z2 + R }, x3 = GRENZE_ZWEI.x2 + R, z3 = GRENZE_ALLE.z1 - R;
  const imNeuen = ({ x, z: zz }, mehr = 2) => x > x2 - 0.5 && x < x3 + mehr && zz > z1 - mehr && zz < z2 + mehr;
  const imHinteren = ({ x, z: zz }) => x > x1 - 2 && x < x3 + 2 && zz > z3 + 0.6 && zz < z1 + 1; // die Allee am Ufer bleibt
  // Zaun rundum, vorn mit einer Lücke für die Zufahrt
  const zaun = [], rechts = [], neuer = [], hinten = [], hintenNeu = [], ganzHinten = [], hoch = [1, 1.7, 1];
  const nx = Math.round(x2 - x1), nz = Math.round(z2 - z1);
  for (let i = 0; i < nx; i++) {
    const x = x1 + (i + 0.5) * ((x2 - x1) / nx);
    hinten.push({ x, z: z1 + 0.48, s: hoch });
    if (Math.abs(x) > 2.6) zaun.push({ x, z: z2 + 0.48, s: hoch });
  }
  for (let i = 0; i < nz; i++) {
    const y = z1 + (i + 0.5) * ((z2 - z1) / nz);
    zaun.push({ x: x1 + 0.48, z: y, w: Math.PI / 2, s: hoch });
    rechts.push({ x: x2 + 0.48, z: y, w: Math.PI / 2, s: hoch });
    neuer.push({ x: x3 + 0.48, z: y, w: Math.PI / 2, s: hoch });
  }
  for (let i = 0, n = Math.round(x3 - x2); i < n; i++) for (const [zz, reihe] of [[z1, hintenNeu], [z2, neuer]]) reihe.push({ x: x2 + (i + 0.5) * ((x3 - x2) / n), z: zz + 0.48, s: hoch });
  for (let i = 0, n = Math.round(z1 - z3); i < n; i++) for (const x of [x1, x3]) ganzHinten.push({ x: x + 0.48, z: z3 + (i + 0.5) * ((z1 - z3) / n), w: Math.PI / 2, s: hoch });
  for (let i = 0, n = Math.round(x3 - x1); i < n; i++) ganzHinten.push({ x: x1 + (i + 0.5) * ((x3 - x1) / n), z: z3 + 0.48, s: hoch });
  gruppe.add(...vieleVon(modelle.fence_planks, zaun, true));
  vorher.add(...vieleVon(modelle.fence_planks, rechts, true));
  nachher.add(...vieleVon(modelle.fence_planks, neuer, true));
  hinterm.add(...vieleVon(modelle.fence_planks, hinten, true));
  dazwischen.add(...vieleVon(modelle.fence_planks, hintenNeu, true));
  ganz.add(...vieleVon(modelle.fence_planks, ganzHinten, true));

  // Bäume: Allee am Ufer, lockere Gruppen an den Seiten
  const sorten = { tree_default: [], tree_oak: [], tree_fat: [] };
  const setze = (x, zz, s) => {
    const n = ['tree_default', 'tree_oak', 'tree_fat'][Math.floor(z() * 3)], w = z() * 6;
    // Keine Bäume auf der Brücke hinter dem Turm und auf den Straßen
    if (Math.abs(x - TURM_MITTE.x) < 4.5 && zz < UFER + 12) return;
    if (zz > WIESE.z1 && (x < WIESE.x1 + 1 || x > WIESE.x2 - 1)) return;
    sorten[n].push({ x, z: zz, w, s });
  };
  for (let i = 0; i < 44; i++) setze(-55 + i * 3.2 + z() * 0.6, UFER + 9 + z() * 0.5, 2.3 + z() * 0.7);
  for (let i = 0; i < 44; i++) setze(-55 + i * 3.2 + z() * 0.6, UFER - 9.3 + z() * 0.5, 2.3 + z() * 0.6);
  for (let i = 0; i < 110; i++) {
    const x = i % 2 ? x2 + 3 + z() * 42 : x1 - 3 - z() * 16, y = -50 + z() * 74, s = 1.9 + z() * 1.2;
    if (!imTurm(x, y)) setze(x, y, s);
  }
  // Jede Sorte in drei Rutschen: was stehen bleibt und was in einem der neuen Bauplätze steht
  // Alles, was wächst, gibt es zweimal: aus Blättern und einfach. Was davon zu sehen ist, sagt der Schalter im Menü (pflanzen.js)
  const gruen = gruenzeug(), einfach = (g, vorlage, orte) => gruen.einfach(g, () => vieleVon(vorlage, orte, false)), blaettrig = (g, art, orte) => gruen.blaettrig(g, art, orte);
  const verteile = (orte, tu) => {
    const wohin = (p) => (imNeuen(p) ? vorher : imHinteren(p) ? hinterm : gruppe);
    for (const g of [vorher, hinterm, gruppe]) { const hier = orte.filter((p) => wohin(p) === g); if (hier.length) tu(g, hier); }
  };
  const NEU = { tree_default: 'platane', tree_oak: 'linde', tree_fat: 'kastanie' };
  for (const [n, orte] of Object.entries(sorten)) verteile(orte, (g, hier) => { einfach(g, modelle[n], hier); blaettrig(g, NEU[n], hier); });
  // Wo ein altes Grasbüschel stand, wächst jetzt ein ganzer Fleck
  const zg = zufallsquelle(88), fleck = (orte, n = 7) => orte.flatMap((p) => Array.from({ length: n }, () => ({ x: p.x + (zg() - 0.5) * 0.9, z: p.z + (zg() - 0.5) * 0.9, w: zg() * 6, s: 0.7 + zg() * 0.8 })));

  const gras = [], busch = [];
  for (let i = 0; i < 130; i++) {
    const w = z() * Math.PI * 2, a = 1.5 + z() * 12;
    const x = Math.cos(w) > 0 ? x2 + 0.6 : x1 - 0.6, y = Math.sin(w) > 0 ? z2 + 0.9 : z1 - 0.6;
    const p = z() < 0.5 ? { x: x + Math.cos(w) * a, z: z1 + z() * (z2 - z1) } : { x: x1 + z() * (x2 - x1), z: y + Math.sin(w) * a * 0.5 };
    if (Math.abs(p.x) < 3 && p.z > 4) continue;
    (i % 4 ? gras : busch).push({ ...p, w: z() * 6, s: 1.2 + z() * 1.2 });
  }
  verteile(gras, (g, hier) => { einfach(g, modelle.grass_large, hier); blaettrig(g, 'gras', fleck(hier)); });
  verteile(busch, (g, hier) => { einfach(g, modelle.plant_bushLarge, hier); blaettrig(g, 'busch', hier.map((p) => ({ ...p, s: p.s * 1.5 }))); });
  // Und ringsum steht die Wiese voll davon, dicht am Zaun am meisten. Auf Sand, Straßen und Baufeld wächst nichts
  const wiese = [];
  for (let i = 0; i < 5200; i++) {
    const am = zg() < 0.6, x = am ? (zg() < 0.5 ? x1 - 0.5 - zg() ** 2 * 14 : x1 + zg() * (x2 - x1)) : WIESE.x1 + 1 + zg() * (WIESE.x2 - WIESE.x1 - 2), y = am ? (x < x1 ? z1 - 8 + zg() * (z2 - z1 + 18) : z2 + 1.4 + zg() ** 2 * 12) : WIESE.z1 + 1 + zg() * (WIESE.z2 - WIESE.z1 - 2);
    const aufSand = x > x1 - 0.4 && x < x2 + 0.6 && y > z1 - 0.6 && y < z2 + 1.3, weg = Math.abs(x) < 3 && y > 4, feld = Math.hypot(x - TURM_MITTE.x, y - TURM_MITTE.z) < 26;
    if (aufSand || weg || feld || y < UFER + 11 || x < WIESE.x1 || y > WIESE.z2) continue;
    wiese.push({ x, z: y, w: zg() * 6, s: 0.55 + zg() * 0.8 });
  }
  verteile(wiese, (g, hier) => blaettrig(g, 'gras', hier));
  gruppe.add(...vieleVon(modelle.log_stack, [{ x: -12.8, z: -8.6, w: 1.2, s: 2 }], true));
  vorher.add(...vieleVon(modelle.log_stack, [{ x: 17.8, z: 3.4, w: 0.3, s: 2 }], true));
  // Am neuen Zaun wächst auch wieder etwas
  const wuchs = (p) => ({ ...p, w: z() * 6, s: 1.2 + z() * 1.2 });
  const mehrGras = Array.from({ length: 60 }, () => (z() < 0.4 ? { x: x3 + 0.8 + z() * 4, z: z1 + z() * (z2 - z1) } : { x: x2 + z() * (x3 - x2), z: z() < 0.5 ? z2 + 0.9 + z() * 4 : z1 - 0.7 - z() * 3 })).map(wuchs);
  const amZaun = (g, orte) => { einfach(g, modelle.grass_large, orte); blaettrig(g, 'gras', fleck(orte)); };
  amZaun(nachher, mehrGras.filter((p) => !imHinteren(p)));
  nachher.add(...vieleVon(modelle.log_stack, [{ x: x3 + 2.4, z: 1.2, w: 1.3, s: 2 }], true), schutt({ ...GRENZE_ZWEI, x1: GRENZE.x2 }, 130, 54));
  amZaun(dazwischen, mehrGras.filter((p) => imHinteren(p)));
  const grasHinten = Array.from({ length: 70 }, () => wuchs(z() < 0.5 ? { x: z() < 0.5 ? x1 - 0.8 - z() * 4 : x3 + 0.8 + z() * 4, z: z3 + z() * (z1 - z3) } : { x: x1 + z() * (x3 - x1), z: z3 - 0.3 - z() * 1.6 }));
  amZaun(ganz, grasHinten);
  ganz.add(...vieleVon(modelle.log_stack, [{ x: x3 + 2.6, z: -33, w: 1.4, s: 2 }, { x: x1 - 2.4, z: -40, w: 1.7, s: 2 }], true), schutt({ ...GRENZE_ALLE, z2: GRENZE.z1 }, 220, 55));

  // Ein paar Kisten und Fässer am Zaun, wo man nicht hinläuft
  const kram = (kisten, faesser = []) => {
    const teile = [];
    for (const [x, zz, w] of kisten) teile.push({ g: kasten(0.62, 0.55, 0.62), f: '#b0835a', p: [x, 0.28, zz], r: [0, w, 0] }, { g: kasten(0.66, 0.06, 0.66), f: '#8d6446', p: [x, 0.42, zz], r: [0, w, 0] });
    for (const [x, zz] of faesser) teile.push({ g: rolle(0.24, 0.6, 9), f: '#96694a', p: [x, 0.3, zz] }, { g: rolle(0.255, 0.05, 9), f: '#565467', p: [x, 0.44, zz] }, { g: rolle(0.255, 0.05, 9), f: '#565467', p: [x, 0.16, zz] });
    return [modell(teile), standschatten([...kisten.map(([x, zz]) => [x, zz, 0.6, 0.6]), ...faesser.map(([x, zz]) => [x, zz, 0.5, 0.5])])];
  };
  gruppe.add(...kram([[-10.4, -12, 0.1]], [[-10.4, 5.3]]));
  vorher.add(...kram([[15.55, 3.5, 0.1], [15.52, 2.7, 0]], [[15.5, -6.3], [15.52, -5.7]]));
  nachher.add(...kram([[x3 - 0.4, 3.5, 0.1], [x3 - 0.4, 2.7, 0], [28.4, z1 + 0.3, 0.2]], [[x3 - 0.4, -6.3], [x3 - 0.4, -5.7], [27.7, z1 + 0.35]]));

  ganz.add(...kram([[17.6, z3 + 0.4, 0.1], [18.4, z3 + 0.4, -0.05], [x3 - 0.4, -34, 0], [x1 + 0.4, -31, 0.1]], [[19.2, z3 + 0.4], [x3 - 0.4, -34.7], [x1 + 0.4, -31.7]]));

  // Neuer Boden liegt hauchdünn über dem alten. Gemalt wird er kurz bevor man ihn braucht
  function maleBoden(f, lage) {
    const bild = new THREE.CanvasTexture(baufeldNeu(f)), mat = bodenStoff(bild);
    bild.colorSpace = THREE.SRGBColorSpace; bild.anisotropy = 4;
    Object.assign(mat, { transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -lage, polygonOffsetUnits: -lage });
    const o = new THREE.Mesh(new THREE.PlaneGeometry(f.l, f.t).rotateX(-Math.PI / 2), mat);
    o.position.set(f.x + f.l / 2, 0.003 * lage, f.z + f.t / 2);
    o.renderOrder = lage - 3; // vor allem anderen, was durchsichtig ist, und der hintere über dem rechten
    o.receiveShadow = true;
    o.visible = false;
    gruppe.add(o);
    return o;
  }
  szene.add(gruppe);
  // Zwei Schritte, erst rechts, dann hinten. da: 0 heißt Zaun zu, 1 offen. Der Boden wird gemalt, kurz bevor es so weit ist
  const schritte = [{ offen: zweiterOffen, ab: JE_PFEILER, feld: FELD_ZWEI }, { offen: alleOffen, ab: 2 * JE_PFEILER, feld: FELD_HINTEN }].map((x) => ({ ...x, da: 0, boden: null }));
  const [rechtsAuf, hintenAuf] = schritte, immer = { da: 1 }, nie = { da: 0 };
  const gruppen = [[vorher, immer, rechtsAuf], [nachher, rechtsAuf, nie], [hinterm, immer, hintenAuf], [dazwischen, rechtsAuf, hintenAuf], [ganz, hintenAuf, nie]]; // womit es kommt und womit es wieder geht
  let stand = null;
  return {
    gruppe, wasser: fluss.wasser,
    laub(an) { gruen.zeige(an); paris.laub(an); },
    get zaun() { return schritte.map((x) => x.da === 1).join(); }, // welcher Zaun ist ganz weg?
    // Wo gerade der Zaun fällt, für den Staub: je Pfeiler, der ihn öffnet
    zaunorte: [rechts.map((p) => new THREE.Vector3(p.x - 0.4, 0.3, p.z)), [...hinten, ...hintenNeu].map((p) => new THREE.Vector3(p.x, 0.3, p.z - 0.4))].map((orte) => orte.filter((_, i) => i % 2)),
    zeige(dt, s, auge) {
      wolkenGruppe.rotation.y += dt * 0.002;
      paris.zeige(auge.y);
      fluss.zeige(dt); windWeht(dt); gruen.naehe(auge);
      const neu = stand !== s; // gerade geladen: ohne Bewegung
      stand = s;
      let anders = neu;
      schritte.forEach((x, i) => {
        if (!x.boden && s.platziert > x.ab - 60) { x.boden = maleBoden(x.feld, i + 1); anders = true; }
        const vor = x.da;
        x.da = !x.offen(s) ? 0 : neu ? 1 : Math.min(1, x.da + dt / 3);
        anders ||= x.da !== vor;
        if (anders && x.boden) { x.boden.visible = x.da > 0; x.boden.material.opacity = Math.min(1, x.da * 1.6); }
      });
      // Neues wächst aus dem Boden, Altes verschwindet darin
      if (anders) for (const [g, kommt, geht] of gruppen) { g.visible = kommt.da > 0 && geht.da < 1; g.position.y = -2.2 * (1 - kommt.da) ** 2 - 7 * geht.da ** 2; }
    },
  };
}
