// Vier Orte in der Ferne, an denen man am Ende den Turm blitzen sieht: London, die Alpen, Pisa und New York (film.js).
//
// Jeder ist eine kleine Bühne weit weg von Paris (FERN), damit sich nichts in die Quere kommt. Man schaut immer nach hinten (-z). Gebaut wird jeder erst, wenn
// er an der Reihe ist. Alle Maße im selben Maßstab wie Paris, die Bauwerke stehen etwas näher als in echt.

import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { kasten, kugel, modell, rolle, zufallsquelle } from './formen.js';
import { formen as koerper, fuege, leuteStoff } from './leute.js';
import { gruenzeug } from './pflanzen.js';
import { standschatten } from './stoffe.js';
import { baukasten, freiheitsstatue } from './wahrzeichen.js';
import { wasserStoff } from './wasser.js';

export const FERN = 2000; // so weit rechts von Paris

const FENSTER = '#6d6258', mitAllem = (o) => { o.traverse((x) => { if (x.isMesh) x.castShadow = x.receiveShadow = true; }); return o; };
function ebene(b, t, x, y, z, material) { const o = new THREE.Mesh(new THREE.PlaneGeometry(b, t).rotateX(-Math.PI / 2), material); o.position.set(x, y, z); o.receiveShadow = true; return o; }
// Ein Bild als Boden: male(c, breit, tief) malt in Bildpunkten
function gemalt(px, b, t, male) { const bild = document.createElement('canvas'); bild.width = px; bild.height = Math.round((px * t) / b); male(bild.getContext('2d'), bild.width, bild.height); const k = new THREE.CanvasTexture(bild); k.colorSpace = THREE.SRGBColorSpace; k.anisotropy = 8; return new THREE.MeshStandardMaterial({ map: k, roughness: 1 }); }
const pflaster = (grund, fuge, n, m, saat) => (c, b, h) => { const z = zufallsquelle(saat); c.fillStyle = fuge; c.fillRect(0, 0, b, h); for (let i = 0; i < m; i++) for (let k = -1; k < n; k++) { const x = ((k + (i % 2) / 2) * b) / n, y = (i * h) / m; c.fillStyle = grund; c.fillRect(x + 1.5, y + 1.5, b / n - 3, h / m - 3); c.fillStyle = `rgba(${z() < 0.5 ? '255,250,235' : '60,45,35'}, ${z() * 0.13})`; c.fillRect(x + 1.5, y + 1.5, b / n - 3, h / m - 3); } };
const wiese = (farbe) => (c, b, h) => { const z = zufallsquelle(12); c.fillStyle = farbe; c.fillRect(0, 0, b, h); for (let i = 0; i < 900; i++) { c.fillStyle = z() < 0.5 ? 'rgba(110,150,65,.22)' : 'rgba(180,205,115,.2)'; c.beginPath(); c.ellipse(z() * b, z() * h, 4 + z() * 22, 3 + z() * 12, z() * 3, 0, 7); c.fill(); } };

// ---------- London: Uhrturm und Parlament auf der anderen Seite der Themse ----------

function london() {
  const g = new THREE.Group(), b = baukasten(), { kiste, rund, teil } = b, STEIN = '#cdb585', HELL = '#dcc79b', DUNKEL = '#ab935f', DACH = '#5f6874', z = zufallsquelle(3);
  // Das Parlament: lange Front mit Pfeilern und vielen kleinen Spitzen
  kiste(58, 8.4, 9, STEIN, -17, -1, -51); kiste(58.6, 0.5, 9.6, HELL, -17, 3.4, -51); kiste(58.6, 0.5, 9.6, HELL, -17, 7.2, -51); kiste(56, 1.7, 5, DACH, -17, 7.6, -52);
  for (let i = 0; i < 24; i++) { const x = -44.6 + i * 2.4; kiste(0.42, 9.4, 0.5, DUNKEL, x, -1, -46.4); teil(rolle(0.34, 1.9, 4, 0.02), HELL, [x, 9.3, -46.4]); if (i < 23) for (const y of [0.3, 4.2]) for (const q of [0.78, 1.62]) kiste(0.46, 2.4, 0.2, FENSTER, x + q, y, -46.46); }
  for (const x of [-30, -8]) { kiste(4.4, 13, 4.4, STEIN, x, -1, -50); for (const [p, q] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) teil(rolle(0.42, 3.4, 6, 0.03), HELL, [x + p * 2, 13.6, -50 + q * 2]); }
  // Der große Turm ganz links
  kiste(8, 28, 8, STEIN, -50, -1, -54); for (const y of [6, 13, 20]) { kiste(8.4, 0.5, 8.4, HELL, -50, y, -54); for (const q of [-2, 0, 2]) kiste(1.1, 4.8, 0.2, FENSTER, -50 + q, y + 1, -49.95); } for (const [p, q] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) { kiste(1.5, 30, 1.5, DUNKEL, -50 + p * 4, -1, -54 + q * 4); teil(rolle(1, 3.6, 6, 0.05), HELL, [-50 + p * 4, 30.6, -54 + q * 4]); }
  // Der Uhrturm
  const X = 15.5, Z = -48;
  kiste(4.4, 21, 4.4, STEIN, X, -1, Z); for (const q of [-1.75, -0.6, 0.6, 1.75]) kiste(0.3, 20, 0.24, DUNKEL, X + q, -1, Z + 2.24); for (const y of [2, 6.6, 11.2, 15.8]) { kiste(4.7, 0.36, 4.7, HELL, X, y, Z); for (const q of [-1.17, 0, 1.17]) kiste(0.5, 2.9, 0.14, FENSTER, X + q, y + 0.9, Z + 2.2); }
  kiste(5.3, 5.4, 5.3, STEIN, X, 20, Z); kiste(5.7, 0.4, 5.7, HELL, X, 19.9, Z); kiste(5.8, 0.5, 5.8, HELL, X, 25.2, Z);
  teil(rolle(2.25, 0.14, 40), '#3a3f3c', [X, 22.7, Z + 2.66], [Math.PI / 2, 0, 0]); teil(rolle(2.02, 0.16, 40), '#fbf6e6', [X, 22.7, Z + 2.68], [Math.PI / 2, 0, 0]);
  for (let i = 0; i < 12; i++) { const w = (i / 12) * Math.PI * 2; teil(kasten(0.1, 0.36, 0.05), '#33383a', [X + Math.sin(w) * 1.72, 22.7 + Math.cos(w) * 1.72, Z + 2.78], [0, 0, -w]); }
  teil(kasten(0.13, 1.6, 0.05), '#23282a', [X + 0.17, 23.42, Z + 2.82], [0, 0, -0.24]); teil(kasten(0.19, 1.1, 0.05), '#23282a', [X - 0.42, 22.98, Z + 2.81], [0, 0, 0.95]);
  for (const [p, q] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) teil(rolle(0.3, 2.2, 6, 0.02), HELL, [X + p * 2.6, 26.6, Z + q * 2.6]);
  kiste(4.3, 2.2, 4.3, STEIN, X, 25.6, Z); for (const q of [-1.3, 0, 1.3]) kiste(0.8, 1.6, 0.1, '#463c33', X + q, 25.9, Z + 2.17);
  teil(rolle(3.35, 4.2, 4, 1.5), DACH, [X, 29.9, Z], [0, Math.PI / 4, 0]); kiste(2, 1.2, 2, '#c9a24a', X, 32, Z); teil(rolle(1.55, 5.4, 4, 0.03), DACH, [X, 35.9, Z], [0, Math.PI / 4, 0]); teil(kugel(0.24), '#d9b45c', [X, 38.7, Z]);
  // Häuser und Schornsteine ringsum, halb im Dunst
  for (let i = 0; i < 34; i++) { const x = 21 + i * 3.4 + z() * 1.6, h = 3.6 + z() * 4; kiste(3.5, h, 5, ['#b59a7c', '#a88a70', '#c0a88a'][i % 3], x, -1, -53 - z() * 8); kiste(3.7, 0.8, 5.2, DACH, x, h - 1, -53 - z() * 8); if (z() < 0.4) kiste(0.6, 1.6, 0.6, '#8d6a54', x + 1, h - 0.6, -53); }
  for (let i = 0; i < 22; i++) { const x = -58 - i * 3.6, h = 3.6 + z() * 4; kiste(3.6, h, 5, ['#b59a7c', '#a88a70', '#c0a88a'][i % 3], x, -1, -54 - z() * 6); kiste(3.8, 0.8, 5.2, DACH, x, h - 1, -54); }
  kiste(260, 1.6, 4, '#a39880', 0, -1.4, -44.5);
  // Ein Lastensegler auf der Themse
  kiste(5, 0.7, 1.5, '#4b3a30', -12, -1.1, -26); kiste(0.14, 5.6, 0.14, '#6b4f3a', -12.4, -0.6, -26); teil(new THREE.ExtrudeGeometry(new THREE.Shape([[0, 0], [2.9, 0.3], [2.3, 3.6], [0, 4.4]].map(([x, y]) => new THREE.Vector2(x, y))), { depth: 0.05, bevelEnabled: false }), '#a3533a', [-12.3, 0.1, -26]); teil(new THREE.ExtrudeGeometry(new THREE.Shape([[0, 0], [-2, 0], [0, 4]].map(([x, y]) => new THREE.Vector2(x, y))), { depth: 0.05, bevelEnabled: false }), '#b5664a', [-12.5, 0.1, -26]);
  g.add(mitAllem(b.fertig({ x: 0, z: 0 })), ebene(400, 44, 0, -1, -24, wasserStoff({ fluss: [0.25, 0.02], welle: 1.2, tief: '#3b5450', seicht: '#6f877c' })), ebene(30, 9, 0, 0, 1.1, gemalt(1024, 30, 9, pflaster('#bdb3a2', '#8d8474', 26, 14, 5))));
  // Die Ufermauer mit zwei Laternen
  const teile = [{ g: kasten(30, 1.5, 0.34), f: '#c9bfab', m: 'stein', p: [0, -0.32, -3.5] }, { g: kasten(30, 0.08, 0.46), f: '#d9cfba', m: 'stein', p: [0, 0.46, -3.5] }];
  for (const x of [-3.1, 4.2]) teile.push({ g: kasten(0.42, 0.62, 0.5), f: '#d0c6b1', m: 'stein', p: [x, 0.31, -3.5] }, { g: rolle(0.13, 0.16, 8, 0.07), f: '#2f3335', p: [x, 0.7, -3.5] }, { g: rolle(0.045, 1.5, 8, 0.032), f: '#2f3335', p: [x, 1.45, -3.5] }, { g: rolle(0.085, 0.3, 6, 0.14), f: '#fbeec2', m: 'glatt', p: [x, 2.32, -3.5] }, { g: rolle(0.16, 0.12, 6, 0.03), f: '#2f3335', p: [x, 2.53, -3.5] }, { g: kasten(0.36, 0.025, 0.025), f: '#2f3335', p: [x, 2.1, -3.5] });
  g.add(modell(teile));
  // Es ist bedeckt: Vor dem blauen Himmel hängt eine graue Decke
  const decke = new THREE.Mesh(new THREE.SphereGeometry(360, 20, 12), new THREE.MeshBasicMaterial({ color: '#c6ccce', transparent: true, opacity: 0.8, side: THREE.BackSide, fog: false, depthWrite: false })); decke.renderOrder = -19; g.add(decke);
  return { g, dunst: ['#c9cfcf', 14, 150], sonne: 1.9, himmel: '#ffffff', blitz: [35.5, 7.6, -50], gruen: null };
}

// ---------- In den Alpen: Wiese, Hütte, Schneeberge ----------

// Ein Berg aus vielen Flächen: unten Wald und Wiese, dann Fels, oben Schnee
function berg(r, h, saat, x, z, schneeAb = 0.52) {
  const z0 = zufallsquelle(saat), g = new THREE.ConeGeometry(r, h, 26, 12, true).toNonIndexed(), p = g.attributes.position, f = new Float32Array(p.count * 3), c = new THREE.Color(), wer = new Map(), phase = [z0() * 6, z0() * 6, z0() * 6];
  // Grate und Rinnen: Jede Ecke rückt nach innen oder außen, gleiche Stellen gleich weit
  const rau = (px, py, pz) => { const id = `${px.toFixed(2)}|${py.toFixed(2)}|${pz.toFixed(2)}`; if (!wer.has(id)) { const w = Math.atan2(pz, px), t = 0.5 - py / h; wer.set(id, 1 + (Math.sin(w * 3 + phase[0]) * 0.13 + Math.sin(w * 7 + phase[1]) * 0.09 + Math.sin(w * 13 + phase[2] + t * 6) * 0.06 + (z0() - 0.5) * 0.16) * Math.min(1, t * 2.4)); } return wer.get(id); };
  for (let i = 0; i < p.count; i++) { const k = rau(p.getX(i), p.getY(i), p.getZ(i)); p.setXYZ(i, p.getX(i) * k, p.getY(i) + (k - 1) * h * 0.32, p.getZ(i) * k); }
  g.computeVertexNormals();
  const n = g.attributes.normal;
  for (let i = 0; i < p.count; i += 3) {
    const t = (p.getY(i) + p.getY(i + 1) + p.getY(i + 2)) / 3 / h + 0.5, steil = 1 - n.getY(i), schnee = t + (z0() - 0.5) * 0.14 - steil * 0.12 > schneeAb - 0.05;
    c.set(schnee ? '#f3f6fa' : t < 0.2 ? '#6f8f4e' : t < 0.32 ? '#5d7350' : ['#8d8a88', '#7f7d7e', '#9a958f'][Math.floor(z0() * 3)]).multiplyScalar(0.94 + z0() * 0.1);
    for (let j = 0; j < 3; j++) c.toArray(f, (i + j) * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(f, 3)); g.deleteAttribute('uv');
  return g.translate(x, h / 2 - 1, z);
}
function alpen() {
  const g = new THREE.Group(), z = zufallsquelle(6);
  const berge = new THREE.Mesh(mergeGeometries([berg(66, 62, 1, -20, -170, 0.44), berg(52, 46, 2, 46, -150, 0.5), berg(58, 52, 3, -92, -175, 0.46), berg(50, 40, 4, 104, -165, 0.52), berg(34, 22, 5, 10, -104, 0.8), berg(40, 24, 6, -58, -112, 0.78), berg(44, 25, 7, 74, -110, 0.8), berg(60, 20, 8, 20, -118, 1.2), berg(60, 19, 9, -30, -122, 1.2)]), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, flatShading: true })); berge.position.y = -7;
  // Die Wiese fällt nach hinten ab und ist hügelig
  const boden = new THREE.PlaneGeometry(260, 130, 90, 50).rotateX(-Math.PI / 2).translate(0, 0, -52), p = boden.attributes.position;
  const hoch = (x, zz) => { const weg = Math.max(0, -zz - 5); return -Math.min(9, weg * 0.13) + (Math.sin(x * 0.12 + 1) * Math.cos(zz * 0.1) * 0.9 + Math.sin(x * 0.31 + zz * 0.17) * 0.3) * Math.min(1, weg / 14) + Math.max(0, Math.abs(x) - 60) * 0.12; };
  for (let i = 0; i < p.count; i++) p.setY(i, hoch(p.getX(i), p.getZ(i)));
  boden.computeVertexNormals();
  const wiesenGrund = new THREE.Mesh(boden, gemalt(1024, 260, 130, wiese('#8fb558'))); wiesenGrund.receiveShadow = true;
  g.add(berge, wiesenGrund, ebene(900, 500, 0, -9.6, -250, new THREE.MeshStandardMaterial({ color: '#86a95a', roughness: 1 })));
  // Eine Hütte aus Balken, das Dach mit Steinen beschwert
  const H = [6.6, hoch(6.6, -11), -11], teile = [{ g: kasten(4.4, 0.7, 3.4), f: '#cfc5b0', m: 'stein', p: [0, 0.35, 0] }], ab = (o) => ({ ...o, p: [o.p[0] + H[0], o.p[1] + H[1], o.p[2] + H[2]] });
  for (let i = 0; i < 8; i++) teile.push({ g: kasten(4.5, 0.22, 3.5), f: i % 2 ? '#8a5d3b' : '#96694a', m: 'holz', p: [0, 0.8 + i * 0.215, 0] });
  for (const s of [-1, 1]) { teile.push({ g: kasten(5.6, 0.12, 2.9), f: '#7a5136', m: 'holz', p: [0, 2.92, s * 1.22], r: [s * 0.42, 0, 0] }); for (let i = 0; i < 6; i++) teile.push({ g: new THREE.IcosahedronGeometry(0.16, 0), f: '#a49c90', m: 'stein', p: [-2.3 + i * 0.9 + z() * 0.3, 2.86 + (i % 2) * 0.22, s * (1.62 - (i % 2) * 0.5)] }); }
  for (const s of [-1, 1]) teile.push({ g: new THREE.ExtrudeGeometry(new THREE.Shape([[-1.75, 0], [1.75, 0], [0, 0.82]].map(([a, b]) => new THREE.Vector2(a, b))), { depth: 0.08, bevelEnabled: false }), f: '#96694a', m: 'holz', p: [s * 2.2, 2.46, 0], r: [0, Math.PI / 2, 0] });
  teile.push({ g: kasten(0.7, 1.35, 0.08), f: '#5d3f2a', m: 'holz', p: [-1.2, 1.35, 1.76] }, { g: kasten(3.2, 0.07, 0.5), f: '#a97e52', m: 'holz', p: [0.3, 1.16, 2.0] });
  for (const x of [0.1, 1.35]) { teile.push({ g: kasten(0.6, 0.55, 0.06), f: '#f1e8d6', p: [x, 1.75, 1.76] }, { g: kasten(0.46, 0.42, 0.08), f: '#6d7f88', p: [x, 1.75, 1.765] }, { g: kasten(0.66, 0.14, 0.2), f: '#8a5d3b', m: 'holz', p: [x, 1.4, 1.86] }); for (let i = 0; i < 5; i++) teile.push({ g: new THREE.IcosahedronGeometry(0.075, 0), f: i % 2 ? '#d8402f' : '#e8705a', p: [x - 0.24 + i * 0.12, 1.51, 1.9] }); }
  // Ein Lattenzaun quer über die Wiese
  for (let i = 0; i < 9; i++) { const x = -9.5 + i * 1.5, y = hoch(x, -4.6); teile.push({ g: kasten(0.09, 0.75, 0.09), f: '#8a5d3b', m: 'holz', p: [x - H[0], y + 0.34 - H[1], -4.6 - H[2]], r: [0, 0, (z() - 0.5) * 0.14] }); if (i < 8) for (const h of [0.3, 0.55]) teile.push({ g: kasten(1.56, 0.07, 0.04), f: '#a9764c', m: 'holz', p: [x + 0.75 - H[0], (y + hoch(x + 1.5, -4.6)) / 2 + h - H[1], -4.54 - H[2]], r: [0, 0, (z() - 0.5) * 0.06] }); }
  g.add(modell(teile.map(ab)));
  const gruen = gruenzeug(), tannen = [];
  gruen.pflanze(g, 'gras', Array.from({ length: 1500 }, () => { const x = (z() - 0.5) * 30, zz = 3 - z() ** 0.8 * 22; return { x, y: hoch(x, zz), z: zz, w: z() * 6, s: 0.4 + z() * 0.7 }; }));
  // Tannen aus drei Kegeln
  for (let i = 0; i < 90; i++) { const links = z() < 0.5, x = (links ? -1 : 1) * (12 + z() * 60), zz = -16 - z() * 60, s = 1.4 + z() * 1.6, y = hoch(x, zz); tannen.push({ g: rolle(0.1 * s, 0.7 * s, 5), f: '#5d4633', p: [x, y + 0.2 * s, zz] }); for (const [r, h, u] of [[0.78, 1.5, 1], [0.6, 1.3, 1.8], [0.4, 1.1, 2.6]]) tannen.push({ g: rolle(r * s, h * s, 8, 0.02), f: ['#3f5f3a', '#486a40', '#385534'][i % 3], m: 'glatt', p: [x, y + u * s, zz], r: [0, i, 0] }); }
  // Bunte Tupfer in der Wiese
  const blumen = []; for (let i = 0; i < 320; i++) { const x = (z() - 0.5) * 16, zz = 2.6 - z() * 7; if (Math.abs(x) < 1.6 && zz > -1) continue; blumen.push({ g: new THREE.IcosahedronGeometry(0.013 + z() * 0.011, 0), f: ['#fff6e0', '#f2c640', '#d86a9a', '#7a86d8'][i % 4], m: 'glatt', p: [x, hoch(x, zz) + 0.1 + z() * 0.08, zz] }); }
  g.add(modell(tannen), modell(blumen));
  return { g, dunst: ['#d4e4ee', 60, 420], sonne: 3.5, himmel: '#ffffff', blitz: [-40, 7, -96], gruen };
}

// ---------- Pisa: der schiefe Turm ----------

function pisa() {
  const g = new THREE.Group(), b = baukasten(), { kiste, rund, teil } = b, MARMOR = '#f2e9d6', GRAU = '#d6cbb6', SCHATTEN = '#8d8070', ROT = '#b9694d';
  // Der Dom daneben mit seinem Kreuzgang, dahinter die Taufkirche
  kiste(15, 7.5, 26, MARMOR, -20, 0, -46); kiste(9, 4, 26, MARMOR, -20, 7.4, -46); teil(new THREE.CylinderGeometry(0.01, 6.3, 2.1, 4, 1).rotateY(Math.PI / 4), ROT, [-20, 12.2, -46], [0, 0, 0], [1, 1, 3]);
  for (let i = 0; i < 4; i++) { const w = 13.6 - i * 2.4, y = 0.6 + i * 2.9; kiste(w, 0.22, 0.6, GRAU, -20, y + 2.5, -32.8); for (let k = 0; k < 9 - i * 2; k++) { const x = -20 + (k - (8 - i * 2) / 2) * 1.5; rund(0.13, 2.4, MARMOR, x, y, -32.75, 0.11, 8); kiste(0.9, 1.9, 0.1, SCHATTEN, x + 0.75, y + 0.2, -32.98); } }
  rund(6, 7, MARMOR, 22, 0, -52, 6, 24); rund(6.3, 0.4, GRAU, 22, 3.4, -52, 6.3, 24); rund(6.3, 0.4, GRAU, 22, 6.9, -52, 6.3, 24); teil(new THREE.SphereGeometry(5.6, 24, 10, 0, Math.PI * 2, 0, Math.PI / 2), ROT, [22, 7.2, -52]); teil(rolle(1.4, 2.6, 12, 0.1), ROT, [22, 13.6, -52]);
  for (let i = 0; i < 16; i++) { const w = (i / 16) * Math.PI * 2; for (const y of [0.4, 4]) teil(kasten(1.3, 2.4, 0.2), SCHATTEN, [22 + Math.sin(w) * 5.98, y + 1.2, -52 + Math.cos(w) * 5.98], [0, w, 0]); }
  // Eine niedrige Mauer und Häuser mit roten Dächern
  kiste(140, 2.4, 1, '#c9a985', 0, 0, -66); const z = zufallsquelle(9); for (let i = 0; i < 40; i++) { const x = -80 + i * 4.1, h = 3.4 + z() * 2.6; kiste(4, h, 5, ['#e6cfa4', '#dcb98c', '#e9d9bb'][i % 3], x, 0, -70 - z() * 5); kiste(4.4, 0.6, 5.6, ROT, x, h, -71); }
  g.add(mitAllem(b.fertig({ x: 0, z: 0 })));
  // Der Turm: unten geschlossen, darüber sechs Säulengänge, oben die Glockenstube. Er steht auf einem Drehpunkt, deshalb kann er kippen
  const t = baukasten(), R = 2.35;
  t.rund(R + 0.42, 0.4, GRAU, 0, 0, 0, R + 0.42, 28); t.rund(R + 0.2, 2.9, MARMOR, 0, 0.3, 0, R + 0.2, 28); t.rund(R + 0.44, 0.22, GRAU, 0, 3.2, 0, R + 0.44, 28);
  for (let i = 0; i < 15; i++) { const w = (i / 15) * Math.PI * 2; t.teil(kasten(0.12, 2.7, 0.12), GRAU, [Math.sin(w) * (R + 0.24), 1.7, Math.cos(w) * (R + 0.24)], [0, w, 0]); }
  t.kiste(0.8, 1.7, 0.2, '#5a4a3c', 0, 0.4, R + 0.18);
  for (let e = 0; e < 6; e++) { const y = 3.42 + e * 2.05; t.rund(R - 0.36, 2.05, '#c9bca6', 0, y, 0, R - 0.36, 24); for (let i = 0; i < 26; i++) { const w = (i / 26) * Math.PI * 2; t.teil(rolle(0.075, 1.6, 6), MARMOR, [Math.sin(w) * (R + 0.24), y + 0.8, Math.cos(w) * (R + 0.24)]); t.teil(kasten(0.44, 0.2, 0.18), MARMOR, [Math.sin(w) * (R + 0.24), y + 1.7, Math.cos(w) * (R + 0.24)], [0, w, 0]); } t.rund(R + 0.44, 0.24, GRAU, 0, y + 1.8, 0, R + 0.44, 28); }
  const o = 3.42 + 6 * 2.05; t.rund(R - 0.5, 2.1, MARMOR, 0, o, 0, R - 0.5, 20); t.rund(R - 0.24, 0.24, GRAU, 0, o + 2.05, 0, R - 0.24, 24); for (let i = 0; i < 10; i++) { const w = (i / 10) * Math.PI * 2 + 0.3; t.teil(kasten(0.66, 1.4, 0.12), '#6d6050', [Math.sin(w) * (R - 0.5), o + 0.95, Math.cos(w) * (R - 0.5)], [0, w, 0]); }
  t.rund(0.04, 1.6, '#5a4a3c', 0, o + 2.3, 0, 0.03, 6); t.kiste(0.8, 0.45, 0.03, '#b0432f', 0.42, o + 3.3, 0);
  const turm = new THREE.Group(), TX = 5.6, TZ = -25; turm.position.set(TX, -0.1, TZ); turm.add(mitAllem(t.fertig({ x: 0, z: 0 })));
  g.add(turm, ebene(200, 90, 0, 0, -36, gemalt(1024, 200, 90, wiese('#8db455'))), ebene(30, 3.4, 0, 0.012, 0.6, gemalt(1024, 30, 3.4, pflaster('#d9cbb0', '#b3a386', 30, 4, 8))), ebene(3, 40, 1, 0.01, -21, gemalt(256, 3, 40, pflaster('#d9cbb0', '#b3a386', 3, 44, 9))));
  // Zypressen
  const teile = []; for (const [x, zz, s] of [[-10, -30, 1], [-8.4, -34, 1.2], [12.5, -34, 1.1], [14.6, -31, 0.9], [-12, -26, 0.8], [30, -40, 1.2], [33, -42, 1]]) teile.push({ g: rolle(0.16, 1, 6), f: '#6b4f3a', p: [x, 0.5, zz] }, { g: new THREE.SphereGeometry(1, 9, 9), f: '#3f5a38', m: 'glatt', p: [x, 4.1 * s, zz], s: [0.95 * s, 3.7 * s, 0.95 * s] }, { g: rolle(0.6 * s, 2 * s, 8, 0.02), f: '#466340', m: 'glatt', p: [x, 7.9 * s, zz] });
  g.add(modell(teile));
  const gruen = gruenzeug(), zz = zufallsquelle(21); gruen.pflanze(g, 'gras', Array.from({ length: 700 }, () => ({ x: (zz() - 0.5) * 30, z: -1.3 - zz() * 18, w: zz() * 6, s: 0.5 + zz() * 0.7 })).filter((p) => Math.abs(p.x - 1) > 1.7));
  g.add(plattenkamera(-1.35, 0.55, 1.95));
  return { g, dunst: ['#e6eadf', 40, 240], sonne: 3.6, himmel: '#ffffff', blitz: [-34, 8.6, -62], gruen, turm };
}
// Der Fotoapparat auf drei Beinen mit schwarzem Tuch
export function plattenkamera(x, z, w) {
  const teile = [{ g: kasten(0.2, 0.2, 0.06), f: '#7a5136', m: 'holz', p: [0, 0.68, 0.08] }, { g: kasten(0.22, 0.22, 0.09), f: '#8a5d3b', m: 'holz', p: [0, 0.68, -0.1] }, ...[0, 1, 2].map((i) => ({ g: kasten(0.19 - i * 0.012, 0.19 - i * 0.012, 0.04), f: '#33292a', m: 'glatt', p: [0, 0.68, -0.035 + i * 0.045] })), { g: rolle(0.05, 0.07, 14), f: '#d9a441', p: [0, 0.68, 0.14], r: [Math.PI / 2, 0, 0] }, { g: rolle(0.036, 0.074, 14), f: '#22242a', p: [0, 0.68, 0.142], r: [Math.PI / 2, 0, 0] }, { g: kasten(0.16, 0.03, 0.26), f: '#8a5d3b', m: 'holz', p: [0, 0.56, -0.01] }];
  for (const v of [0.4, 2.5, 4.6]) teile.push({ g: kasten(0.024, 0.58, 0.024), f: '#8a5d3b', m: 'holz', p: [Math.sin(v) * 0.11, 0.28, Math.cos(v) * 0.11], r: [-Math.cos(v) * 0.36, 0, Math.sin(v) * 0.36] });
  teile.push({ g: new THREE.SphereGeometry(0.17, 10, 8, 0, Math.PI * 2, 0, Math.PI / 2), f: '#2c2a2e', m: 'glatt', p: [0, 0.62, -0.2], s: [0.95, 1.05, 1.1] });
  const o = modell(teile); o.position.set(x, 0, z); o.rotation.y = w; return o;
}

// ---------- New York: am Hafen ----------

function newYork() {
  const g = new THREE.Group(), b = baukasten(), { kiste, rund, teil } = b, z = zufallsquelle(14);
  // Die Statue auf ihrer Insel
  const s = baukasten(); freiheitsstatue(s.teil); const statue = mitAllem(s.fertig({ x: -14, y: 2.2, z: -46 })); statue.scale.setScalar(1.8); statue.rotation.y = -Math.PI / 2 + 0.25;
  rund(13, 1.4, '#b9ad95', -14, -1.2, -47, 12.4, 14); rund(11, 0.4, '#8db455', -14, 0.1, -47, 11, 14); rund(7.4, 1.9, '#d9cdb4', -14, 0.3, -46, 7, 11);
  // Links Manhattan mit Kirchturm, noch ganz ohne Wolkenkratzer
  for (let i = 0; i < 42; i++) { const x = 13 + i * 2.7 + z(), h = 4 + z() * 6, t = -84 - z() * 9; kiste(2.6, h, 4, ['#a8614a', '#b98a6a', '#c9b28e', '#8f5442'][i % 4], x, -1, t); kiste(2.8, 0.35, 4.3, '#d6c7a6', x, h - 1, t); for (let k = 0; k < 3; k++) for (let y = 1; y < h - 1.6; y += 1.7) kiste(0.42, 0.9, 0.1, FENSTER, x - 0.8 + k * 0.8, y - 0.6, t + 2.02); }
  kiste(3, 9, 3, '#8d6a54', 40, -1, -80); teil(rolle(2, 10, 8, 0.05), '#6f5444', [40, 13, -80]);
  // Die Brücke mit ihren zwei Türmen und den Seilen
  const T = '#c2ab86', br = [58, 104];
  for (const x of br) { for (const q of [-3, 0, 3]) kiste(1.7, 25, 3.2, T, x + q, -2, -100); kiste(8.6, 3, 3.6, T, x, 21, -100); kiste(9, 0.6, 4, '#d6c4a2', x, 24, -100); for (const q of [-1.5, 1.5]) teil(rolle(1.05, 1.9, 3, 0.02), T, [x + q, 20.6, -100], [0, Math.PI / 6, Math.PI]); }
  kiste(176, 0.9, 3, '#7c6a5c', 104, 9, -100); for (let i = 0; i < 9; i++) kiste(1.2, 11, 2.6, T, 17 + i * 3.4, -2, -100);
  const seile = []; for (const q of [-1.2, 1.2]) for (const [a, h1, c, h2] of [[20, 9.9, 58, 23.4], [58, 23.4, 104, 23.4], [104, 23.4, 150, 9.6]]) { const kurve = new THREE.CatmullRomCurve3(Array.from({ length: 13 }, (_, i) => { const u = i / 12; return new THREE.Vector3(a + (c - a) * u, h1 + (h2 - h1) * u - Math.sin(u * Math.PI) * (h1 === h2 ? 12.4 : 4.4), -100 + q); })); seile.push({ g: new THREE.TubeGeometry(kurve, 30, 0.16, 4), f: '#4b4a55', m: 'glatt' }); for (let i = 1; i < 12; i++) { const p = kurve.getPoint(i / 12); if (p.y > 10.2) seile.push({ g: kasten(0.09, p.y - 9.8, 0.09), f: '#5d5b68', m: 'glatt', p: [p.x, (p.y + 9.8) / 2, p.z] }); } }
  // Ein Dampfer und ein Segler
  kiste(9, 1.4, 2.2, '#2f3a4a', 15, -1.2, -34); kiste(6.4, 1.1, 1.7, '#f1e8d6', 14.6, 0.2, -34); kiste(3, 0.8, 1.4, '#f1e8d6', 14, 1.3, -34); for (const x of [13, 15.4]) { rund(0.36, 2.4, '#b5432f', x, 1.6, -34, 0.34, 10); rund(0.38, 0.4, '#2c2b33', x, 3.8, -34, 0.38, 10); }
  g.add(mitAllem(b.fertig({ x: 0, z: 0 })), statue, modell(seile), ebene(500, 150, 0, -1, -74, wasserStoff({ fluss: [0.12, 0.1], welle: 1.5, tief: '#23525f', seicht: '#5b939a' })));
  // Der Steg, auf dem man steht: Bohlen, Poller mit Tau, Kisten
  const teile = []; for (let i = 0; i < 46; i++) teile.push({ g: kasten(0.44, 0.07, 6), f: ['#a08468', '#957a5f', '#aa8f72', '#8d7259'][Math.floor(z() * 4)], m: 'holz', p: [-10.3 + i * 0.46, -0.035 - z() * 0.012, 0.6] });
  teile.push({ g: kasten(22, 0.2, 0.2), f: '#7a5f48', m: 'holz', p: [0, -0.12, -2.4] });
  for (const x of [-7.2, -2.5, 2.2, 6.9]) teile.push({ g: rolle(0.13, 1.6, 9, 0.12), f: '#6d543f', m: 'holz', p: [x, 0.02, -2.35] }, { g: rolle(0.155, 0.05, 9), f: '#4b4a55', p: [x, 0.8, -2.35] });
  for (const x of [-7.2, -2.5, 2.2]) for (let i = 0; i < 8; i++) { const u = (i + 0.5) / 8, tief = (v) => 0.62 - Math.sin(v * Math.PI) * 0.26, d = tief((i + 1) / 8) - tief(i / 8); teile.push({ g: rolle(0.028, 0.62, 6), f: '#c9b28a', m: 'seil', p: [x + u * 4.7, tief(u), -2.35], r: [0, 0, Math.PI / 2 + Math.atan2(d, 4.7 / 8)] }); }
  for (const [x, y, zz, w, k] of [[3.3, 0.24, -1.2, 0.2, 0.48], [3.9, 0.24, -1.45, -0.1, 0.48], [3.55, 0.67, -1.3, 0.5, 0.38], [-4.6, 0.24, -1.5, 0.3, 0.48]]) teile.push({ g: kasten(k, k, k), f: '#b0835a', m: 'holz', p: [x, y, zz], r: [0, w, 0] }, { g: kasten(k + 0.03, 0.05, k + 0.03), f: '#8d6446', m: 'holz', p: [x, y + k * 0.28, zz], r: [0, w, 0] }, { g: kasten(k + 0.03, 0.05, k + 0.03), f: '#8d6446', m: 'holz', p: [x, y - k * 0.28, zz], r: [0, w, 0] });
  for (const x of [-4.1, 4.6]) teile.push({ g: rolle(0.2, 0.5, 12, 0.2), f: '#8a5d3b', m: 'holz', p: [x, 0.25, -0.95] }, { g: rolle(0.212, 0.04, 12), f: '#4b4a55', p: [x, 0.38, -0.95] }, { g: rolle(0.212, 0.04, 12), f: '#4b4a55', p: [x, 0.13, -0.95] });
  g.add(modell(teile), standschatten([[3.3, -1.2, 0.5, 0.5], [3.9, -1.45, 0.5, 0.5], [-4.6, -1.5, 0.5, 0.5]]));
  return { g, dunst: ['#dbe6ea', 60, 300], sonne: 3.5, himmel: '#ffffff', blitz: [24, 7.2, -92], gruen: null };
}

const BAU = { london, alpen, pisa, newyork: newYork };
// Holt einen Ort und baut ihn beim ersten Mal. laub: wie im Menü eingestellt
export function baueOrte() {
  const da = {};
  return {
    hole(id, laub) {
      if (!BAU[id]) return null;
      if (!da[id]) { da[id] = BAU[id](); da[id].g.position.x = FERN; }
      da[id].gruen?.zeige(laub);
      return da[id];
    },
    vergiss() { for (const o of Object.values(da)) o.g.traverse((x) => { x.geometry?.dispose(); if (x.material?.map) { x.material.map.dispose(); x.material.dispose(); } }); for (const id of Object.keys(da)) delete da[id]; },
  };
}

// Die Ziege Berta. Sie kaut
export function baueZiege() {
  const { ei, perle, glied } = koerper(14), FELL = '#f1e8d6', BRAUN = '#a9764c', HORN = '#6b5a48', gruppe = new THREE.Group(), stoff = leuteStoff(false, 0.12), netz = (teile) => { const o = new THREE.Mesh(fuege(teile), stoff); o.castShadow = o.receiveShadow = true; return o; };
  const leib = netz([ei(FELL, [0, 0.3, 0], [0.105, 0.11, 0.19], { v: [0.8, 1.05] }), ei(BRAUN, [0, 0.33, -0.08], [0.107, 0.095, 0.12]), ei(FELL, [0, 0.38, 0.17], [0.055, 0.1, 0.06], { r: [0.5, 0, 0] }), ei(FELL, [0, 0.39, -0.2], [0.02, 0.05, 0.025], { r: [-0.5, 0, 0] }), ...[[-1, 1], [1, 1], [-1, -1], [1, -1]].flatMap(([a, b]) => [glied(b > 0 ? FELL : BRAUN, 0.023, 0.2, [a * 0.052, 0.145, b * 0.115]), ei('#4a3a30', [a * 0.055, 0.018, b * 0.12 + 0.006], [0.025, 0.02, 0.032])])]);
  const kopf = new THREE.Group(), k = netz([ei(FELL, [0, 0.02, 0.03], [0.05, 0.052, 0.075], { r: [0.35, 0, 0] }), ei(BRAUN, [0, 0.045, 0.0], [0.046, 0.04, 0.05]), ei('#e59a7c', [0, -0.005, 0.098], [0.024, 0.018, 0.016]), glied(FELL, 0.012, 0.03, [0, -0.055, 0.075]), ...[-1, 1].flatMap((x) => [ei(BRAUN, [x * 0.068, 0.03, -0.012], [0.034, 0.012, 0.02], { r: [0, 0, x * -0.35] }), perle('#33231d', [x * 0.041, 0.04, 0.045], 0.0095), perle('#ffffff', [x * 0.044, 0.044, 0.05], 0.003), glied(HORN, 0.011, 0.055, [x * 0.024, 0.092, -0.022], { r: [-0.65, 0, x * -0.2] })])]);
  kopf.position.set(0, 0.46, 0.21); kopf.add(k);
  const glocke = netz([{ g: new THREE.TorusGeometry(0.056, 0.007, 6, 16), f: '#8a3b30', p: [0, 0.4, 0.165], r: [1.15, 0, 0] }, { g: rolle(0.026, 0.04, 10, 0.016), f: '#d9a441', p: [0, 0.335, 0.2] }]);
  gruppe.add(leib, kopf, glocke);
  return { gruppe, zeige(t, hin = 0) { kopf.rotation.set(Math.sin(t * 7) * 0.05 + 0.08, hin + Math.sin(t * 0.6) * 0.12, 0); glocke.rotation.z = Math.sin(t * 7) * 0.02; } };
}
