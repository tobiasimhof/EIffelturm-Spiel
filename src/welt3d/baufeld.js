// Das Gelände aus der Nähe: Wagenspuren, Fußspuren, Asche und Schutt. Einmal als Bild gemalt

import * as THREE from 'three';
import { GRENZE, GRENZE_ALLE, GRENZE_ZWEI, PFEILER, TURM_MITTE, spiegle } from '../daten/baustelle.js';
import { zufallsquelle } from './formen.js';

// f: { x, z, l, t }: linke hintere Ecke, Länge und Tiefe in Metern. c rechnet schon in Metern
function male(c, f, wege, gaenge, z) {
  c.lineCap = 'round'; c.lineJoin = 'round';
  const dunkel = (x, y, r, farbe, wie) => { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(${farbe},${wie})`); g.addColorStop(0.55, `rgba(${farbe},${wie * 0.7})`); g.addColorStop(1, `rgba(${farbe},0)`); c.fillStyle = g; c.fillRect(x - r, y - r, 2 * r, 2 * r); };
  // Grobe und feine Flecken im Sand
  const alles = () => [f.x + z() * f.l, f.z + z() * f.t];
  for (let i = 0; i < 0.385 * f.l * f.t; i++) { const [x, y] = alles(); dunkel(x, y, 0.5 + z() * 1.3, z() < 0.55 ? '150,112,68' : '244,224,184', 0.1 + z() * 0.12); }
  // Wege, auf denen man läuft: festgetreten, mit Fußspuren
  const punkte = (weg, schritt) => { const kurve = new THREE.CatmullRomCurve3(weg.map(([x, y]) => new THREE.Vector3(x, 0, y))), l = kurve.getLength(), aus = []; for (let i = 0; i <= l / schritt; i++) { const u = Math.min(1, (i * schritt) / l), p = kurve.getPointAt(u), t = kurve.getTangentAt(u); aus.push([p.x, p.z, t.x, t.z]); } return aus; };
  const spur = (ps, seite, breite, farbe) => { c.strokeStyle = farbe; c.lineWidth = breite; c.beginPath(); ps.forEach(([x, y, tx, ty], i) => { const a = x - ty * seite, d = y + tx * seite; if (i) c.lineTo(a, d); else c.moveTo(a, d); }); c.stroke(); };
  for (const g of gaenge) { const ps = punkte(g, 0.2); spur(ps, 0, 1.0, 'rgba(158,118,72,.13)'); spur(ps, 0.05, 0.6, 'rgba(150,110,66,.14)'); }
  for (const g of gaenge) for (let r = 0; r < 3; r++) punkte(g, 0.27).forEach(([x, y, tx, ty], i) => {
    if (z() < 0.25) return;
    const s = (r - 1) * 0.24 + (i % 2 ? 0.055 : -0.055) + (z() - 0.5) * 0.06, w = Math.atan2(ty, tx) + (z() - 0.5) * 0.3 + (r % 2 ? Math.PI : 0), a = x - ty * s, d = y + tx * s;
    c.save(); c.translate(a, d); c.rotate(w);
    c.fillStyle = 'rgba(116,82,46,.30)'; c.beginPath(); c.ellipse(0.02, 0, 0.044, 0.022, 0, 0, 7); c.ellipse(-0.045, 0, 0.022, 0.018, 0, 0, 7); c.fill();
    c.restore();
  });
  // Wagenspuren: zwei Rinnen, in der Mitte die Hufe
  for (const weg of wege) {
    const ps = punkte(weg, 0.12);
    for (const seite of [-0.33, 0.33]) {
      spur(ps, seite, 0.2, 'rgba(146,106,62,.16)'); spur(ps, seite, 0.085, 'rgba(112,78,44,.34)');
      spur(ps, seite - 0.065, 0.03, 'rgba(248,230,192,.30)');
    }
    ps.forEach(([x, y], i) => { if (i % 3 === 0) { c.strokeStyle = 'rgba(112,80,46,.28)'; c.lineWidth = 0.02; c.beginPath(); c.arc(x + (z() - 0.5) * 0.2, y + (z() - 0.5) * 0.2, 0.035, z() * 6, z() * 6 + 4.5); c.stroke(); } });
  }
  // Kleine Kiesel überall
  for (let i = 0; i < 3.85 * f.l * f.t; i++) { const [x, y] = alles(), r = 0.008 + z() * 0.018; c.fillStyle = 'rgba(110,82,52,.35)'; c.beginPath(); c.ellipse(x + r * 0.5, y + r * 0.4, r * 1.2, r * 0.8, 0, 0, 7); c.fill(); c.fillStyle = ['rgba(236,220,190,.8)', 'rgba(188,164,128,.8)', 'rgba(164,150,136,.8)'][i % 3]; c.beginPath(); c.ellipse(x, y, r, r * 0.7, 0, 0, 7); c.fill(); }
}

// Der erste Bauplatz, viermal so fein wie das große Bild (grob)
export const FELD = { x: -12.5, z: -18.5, l: 26, t: 26 };
const WEGE = [
  [[0, 7.6], [0.1, 4], [1.6, 1.6], [6, 1.15], [10.6, 1.2]], // Wagen zu den Händlern
  [[-0.3, 7.6], [-0.9, 4.6], [-3.6, 2.6], [-5.6, 2.9]], // zum Erz
  [[-1.4, 3.6], [-3.4, 1.3], [-4.9, -1.2], [-5.6, -4.6], [-7.6, -5.4]], // zur Kohle
  [[4.6, 1.3], [4.5, -2], [3.4, -5.2], [2.8, -8.6]], // zum Pfeiler
];
const GAENGE = [[[-5.8, 1.1], [-4.2, 0.4], [-3.4, 0.2]], [[-5.8, -2.9], [-5, -1], [-4.2, 0.2]], [[-3.4, 0.2], [-0.9, 0.15], [2.3, 0.2]], [[2.3, 0.2], [0.8, -1.4], [0.7, -4]], [[2.3, 0.4], [6.4, 0.6], [9.2, 0.6]], [[-0.8, 4.6], [-2.5, 2.4], [-5.8, 1.6]], [[6.9, 0.8], [7.6, 2.4], [8.2, 4.2]]];
export function baufeld(grob, X, Z, k) {
  const n = 2048, m = n / FELD.l, b = document.createElement('canvas');
  b.width = b.height = n;
  const c = b.getContext('2d');
  c.drawImage(grob, X(FELD.x), Z(FELD.z), FELD.l * k, FELD.l * k, 0, 0, n, n);
  c.setTransform(m, 0, 0, m, -FELD.x * m, -FELD.z * m); // ab hier in Metern
  male(c, FELD, WEGE, GAENGE, zufallsquelle(77));
  return b;
}

// Was später dazukommt: Außen herum bleibt das Bild durchsichtig, dort, wo es an ein altes stößt, läuft es weich aus
const RAND = 1.6, P2 = spiegle(PFEILER.x), M = TURM_MITTE.x;
// Steht der erste Pfeiler: Sand vom alten Zaun bis hinter den zweiten Pfeiler, dazwischen ein festgefahrener Weg
export const FELD_ZWEI = {
  x: GRENZE.x2 - 5.5, z: GRENZE.z1 - RAND, l: GRENZE_ZWEI.x2 - GRENZE.x2 + 5.5 + RAND, t: GRENZE.z2 - GRENZE.z1 + 2 * RAND, breit: 2048, saat: 78, links: true,
  haupt: [[[8.6, 1.2], [12, 1.1], [16, 0.7], [22, 0.9], [27.5, 0.2], [31.4, -2.2], [P2 - 1, -5.4], [P2 - 0.4, -8.4]]], // hinüber zum Pfeiler
  wege: [
    [[27.5, 0.2], [33, 1.8], [39, 2.2], [44, 0.6]], // rechts daran vorbei
    [[15, -19.5], [21, -18.6], [27, -17.6], [32, -16.4]], // hinten herum
  ],
  gaenge: [[[10, 0.4], [17, 1.4], [24, 0.2], [30, -1.6], [33.4, -5]], [[14, -9], [19, -8], [24, -8.6], [29, -9.4]], [[33, -3.4], [37.4, -4.4], [41.6, -8]]],
};
// Stehen beide vorderen: Sand von dort bis ans Ufer. Der Weg kommt aus der Mitte und gabelt sich zu den zwei hinteren Pfeilern
const beide = (weg) => [weg, weg.map(([x, z]) => [spiegle(x), z])];
export const FELD_HINTEN = {
  x: GRENZE_ALLE.x1 - RAND, z: GRENZE_ALLE.z1 - RAND, l: GRENZE_ALLE.x2 - GRENZE_ALLE.x1 + 2 * RAND, t: GRENZE.z1 + 3 - GRENZE_ALLE.z1 + RAND, breit: 2560, saat: 79, vorn: true,
  haupt: beide([[M, -20.4], [M - 0.2, -25], [M - 3, -29.6], [10.4, -32.6], [6.4, -35.4], [3.4, -38.6]]),
  wege: [...beide([[-7.4, -21], [-7.8, -28], [-7, -36], [-6.6, -43], [-3, -48.6]]), [[4, -49.6], [12, -48.4], [M, -47.8], [25.2, -48.4], [33.2, -49.6]]], // außen herum und an der Seine entlang
  gaenge: [...beide([[M - 1, -21], [15.6, -26], [9.6, -31], [6.6, -34]]), ...beide([[3.7, -47.6], [8.4, -46.4], [13, -43], [M, -41.4]]), [[10, -37.4], [M, -36], [27.2, -37.4]]],
};
export function baufeldNeu(f) {
  const m = f.breit / f.l, b = document.createElement('canvas'), z = zufallsquelle(f.saat);
  b.width = f.breit; b.height = Math.round(f.t * m);
  const c = b.getContext('2d');
  c.setTransform(m, 0, 0, m, -f.x * m, -f.z * m);
  // Sand mit ausgefranstem Rand
  const sand = (farbe, mehr) => {
    const x1 = f.links ? f.x - 2 : f.x + RAND - mehr, x2 = f.x + f.l - RAND + mehr, z1 = f.z + RAND - mehr, z2 = f.vorn ? f.z + f.t + 2 : f.z + f.t - RAND + mehr, zack = (w) => Math.sin(w * 2.1) * 0.13 + Math.sin(w * 5.3 + 1) * 0.08;
    c.fillStyle = farbe; c.beginPath(); c.moveTo(x1, z1 + (f.links ? 0 : 1.6));
    for (let x = x1 + (f.links ? 0 : 1.6); x < x2 - 1.6; x += 0.3) c.lineTo(x, z1 + zack(x));
    for (let y = z1 + 1.6; y < z2 - 1.6; y += 0.3) c.lineTo(x2 + zack(y + 9), y);
    for (let x = x2 - 1.6; x > x1 + (f.links ? 0 : 1.6); x -= 0.3) c.lineTo(x, z2 + zack(x + 4));
    if (!f.links) for (let y = z2 - 1.6; y > z1 + 1.6; y -= 0.3) c.lineTo(x1 - zack(y + 2), y);
    c.closePath(); c.fill();
  };
  sand('rgba(200,182,124,.9)', 1.1); sand('#dcc194', 0.5);
  c.globalCompositeOperation = 'source-atop';
  // Die Hauptwege: breit und festgefahren, am Rand heller Staub
  c.lineCap = c.lineJoin = 'round';
  for (const [breite, farbe] of [[3.4, 'rgba(250,232,196,.22)'], [2.9, 'rgba(250,232,196,.25)'], [2.3, 'rgba(166,124,76,.24)'], [1.9, 'rgba(158,116,70,.24)']]) {
    c.strokeStyle = farbe; c.lineWidth = breite; c.beginPath();
    for (const haupt of f.haupt) new THREE.CatmullRomCurve3(haupt.map(([x, y]) => new THREE.Vector3(x, 0, y))).getSpacedPoints(160).forEach((p, i) => { const w = Math.sin(i * 0.7) * 0.05; if (i) c.lineTo(p.x, p.z + w); else c.moveTo(p.x, p.z + w); });
    c.stroke();
  }
  male(c, f, [...f.haupt, ...f.wege], f.gaenge, z);
  // Zum alten Bauplatz hin weich auslaufen
  c.globalCompositeOperation = 'destination-out';
  const g = f.links ? c.createLinearGradient(f.x, 0, f.x + 1.6, 0) : c.createLinearGradient(0, f.z + f.t, 0, f.z + f.t - 1.6);
  g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(1, 'rgba(0,0,0,0)');
  c.fillStyle = g;
  if (f.links) c.fillRect(f.x, f.z, 1.6, f.t); else c.fillRect(f.x, f.z + f.t - 1.6, f.l, 1.6);
  return b;
}
