// Was man durch die Fernrohre in Paris entdecken kann: zehn kleine Szenen. Wo sie stehen und was dazu gesagt wird, steht in daten/fernrohr.js.
// Gebaut werden sie erst beim ersten Blick durch ein Fernrohr, und zu sehen sind sie nur dann.

import { L } from '../daten/sprache.js';
import * as THREE from 'three';
import { BLICK, FERNROHRE, FUNDE } from '../daten/fernrohr.js';
import { fernrohre } from '../regeln/fernrohr.js';
import { kasten, modell, rolle } from './formen.js';
import { baueMensch, formen as koerper, fuege, haltung, leuteStoff } from './leute.js';
import { koffer, tafel } from './schlange.js';
import { standschatten } from './stoffe.js';

const HOLZ = '#a9764c', HOLZ2 = '#8a5d3b', MESSING = '#d9a441', EISEN = '#444254', PAPIER = '#f4ead5', ROT = '#a63a30';
const weich = (...teile) => { const o = new THREE.Mesh(fuege(teile), stoff ??= leuteStoff(false, 0.14)); o.castShadow = o.receiveShadow = true; return o; };
let stoff = null;

// Eine Person in einer Szene. w: wohin sie schaut. art: ihre Haltung, auch wechselnd: (t) => Name
function person(g, wer, x, z, w, art, { y = 0, gross = 0.78, takt = Math.random() * 9, hand = null } = {}) {
  const m = baueMensch(wer, gross);
  m.gruppe.position.set(x, y, z); m.gruppe.rotation.y = w; g.add(m.gruppe);
  if (hand) m.halte(hand);
  return { m, zeige(t, dt) { m.nimm(haltung(typeof art === 'function' ? art(t) : art, t + takt), dt); } };
}
const alle = (...leute) => (t, dt) => { for (const p of leute) p.zeige(t, dt); };

// Ein Bild auf einer Leinwand oder einem Schild, frei gemalt
function bild(b, h, male, px = 500) {
  const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = b * px; c.height = h * px; male(x, c.width, c.height);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  const o = new THREE.Mesh(new THREE.PlaneGeometry(b, h), new THREE.MeshStandardMaterial({ map: t, roughness: 0.95, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: 0.16 })); o.receiveShadow = true; return o;
}
// Paris ohne Turm: Wo er hingehört, ist nur ein Fleck nackte Leinwand
function gemaelde(c, b, h) {
  const v = c.createLinearGradient(0, 0, 0, h * 0.62); v.addColorStop(0, '#7db4dc'); v.addColorStop(1, '#e3ecec'); c.fillStyle = v; c.fillRect(0, 0, b, h);
  c.fillStyle = '#ffffff'; for (const [x, y, r] of [[0.16, 0.18, 34], [0.22, 0.15, 44], [0.29, 0.19, 32], [0.78, 0.26, 38], [0.86, 0.23, 46]]) { c.beginPath(); c.ellipse(x * b, y * h, r * 1.5, r * 0.75, 0, 0, 7); c.fill(); }
  for (let i = 0; i < 26; i++) { const x = (i / 26) * b, hoch = 34 + ((i * 53) % 40); c.fillStyle = ['#e6cfa4', '#d8bd92', '#efe0c0'][i % 3]; c.fillRect(x, h * 0.62 - hoch, b / 26 + 1, hoch); c.fillStyle = '#6f7d8c'; c.fillRect(x, h * 0.62 - hoch - 11, b / 26 + 1, 12); }
  c.fillStyle = '#8fb35a'; c.fillRect(0, h * 0.62, b, h * 0.38); c.fillStyle = '#5f98ab'; c.fillRect(0, h * 0.7, b, h * 0.11);
  for (let i = 0; i < 15; i++) { c.fillStyle = i % 2 ? '#5f8a3f' : '#6d9a48'; c.beginPath(); c.arc(i * 47 + 18, h * 0.645, 19, 0, 7); c.fill(); }
  // Der Umriss des Turms, nicht ausgemalt
  c.beginPath(); c.moveTo(b * 0.5, h * 0.06); c.quadraticCurveTo(b * 0.525, h * 0.48, b * 0.64, h * 0.84); c.lineTo(b * 0.56, h * 0.84); c.quadraticCurveTo(b * 0.5, h * 0.66, b * 0.44, h * 0.84); c.lineTo(b * 0.36, h * 0.84); c.quadraticCurveTo(b * 0.475, h * 0.48, b * 0.5, h * 0.06); c.closePath();
  c.fillStyle = '#efe6d2'; c.fill(); c.setLineDash([9, 8]); c.lineWidth = 3; c.strokeStyle = 'rgba(80, 60, 50, .7)'; c.stroke();
}

const PFERD = '#8a5a38', MAEHNE = '#3a2a20';
function pferd() {
  const { ei, glied, perle } = koerper(14), g = new THREE.Group(), beine = [];
  g.add(weich(ei(PFERD, [0, 0.62, 0], [0.17, 0.19, 0.38], { v: [0.8, 1.05] }), ei(PFERD, [0, 0.8, 0.36], [0.085, 0.24, 0.12], { r: [0.62, 0, 0] }), ei(PFERD, [0, 0.98, 0.56], [0.075, 0.08, 0.17], { r: [0.5, 0, 0] }), ei('#e9d3b4', [0, 0.92, 0.685], [0.055, 0.05, 0.05]), ei(MAEHNE, [0, 0.93, 0.32], [0.035, 0.22, 0.06], { r: [0.62, 0, 0] }), ei(MAEHNE, [0, 0.58, -0.4], [0.03, 0.17, 0.04], { r: [-0.3, 0, 0] }), ...[-1, 1].flatMap((x) => [ei(PFERD, [x * 0.045, 1.09, 0.45], [0.018, 0.05, 0.02]), perle('#2a1c16', [x * 0.066, 1.0, 0.57], 0.014)]), ei('#7a2f2a', [0, 0.785, -0.02], [0.175, 0.06, 0.2]), glied('#5a3a22', 0.02, 0.1, [0, 0.86, 0.12])));
  for (const [x, z] of [[-0.1, 0.24], [0.1, 0.24], [-0.1, -0.25], [0.1, -0.25]]) { const b = new THREE.Group(); b.position.set(x, 0.5, z); b.add(weich(glied(PFERD, 0.042, 0.36, [0, -0.2, 0], { v: [0.7, 1] }), ei(MAEHNE, [0, -0.45, 0.012], [0.05, 0.05, 0.06]))); g.add(b); beine.push(b); }
  return { g, zeige(t) { beine.forEach((b, i) => { b.rotation.x = Math.sin(t * 9 + [0, 0.7, 2.6, 3.3][i]) * 0.65; }); g.position.y = Math.abs(Math.sin(t * 9)) * 0.06; g.rotation.x = Math.sin(t * 9 + 0.6) * 0.05; } };
}

const SZENEN = {
  maler(g) {
    const staffelei = new THREE.Group(); staffelei.position.set(0.42, 0, 0.1); staffelei.rotation.y = -0.18;
    const o = bild(0.98, 0.68, gemaelde); o.position.set(0, 0.82, 0.05); o.rotation.x = -0.1;
    staffelei.add(modell([{ g: kasten(1.03, 0.73, 0.03), f: PAPIER, p: [0, 0.82, 0.028], r: [-0.1, 0, 0] }, ...[-1, 1].map((s) => ({ g: kasten(0.035, 1.35, 0.035), f: HOLZ, m: 'holz', p: [s * 0.3, 0.64, 0], r: [-0.1, 0, s * 0.1] })), { g: kasten(0.035, 1.2, 0.035), f: HOLZ2, m: 'holz', p: [0, 0.56, -0.26], r: [0.36, 0, 0] }, { g: kasten(0.9, 0.035, 0.09), f: HOLZ2, m: 'holz', p: [0, 0.45, 0.09] }]), o);
    g.add(staffelei, modell([{ g: kasten(0.3, 0.14, 0.2), f: HOLZ2, m: 'holz', p: [-0.72, 0.07, 0.2] }, ...['#b0432f', '#4f7690', '#d9a441', '#5d8a3c'].map((f, i) => ({ g: rolle(0.018, 0.09, 6), f, m: 'glatt', p: [-0.82 + i * 0.065, 0.16, 0.2], r: [0, 0, Math.PI / 2 - 0.4] }))]), standschatten([[0.42, 0, 0.8, 0.4], [-0.72, 0.2, 0.3, 0.2]]));
    const palette = weich({ g: rolle(0.1, 0.012, 14), f: '#c9a06a', s: [1, 1, 0.75], r: [0.4, 0, 0] }, ...['#b0432f', '#4f7690', '#d9a441', '#5d8a3c'].map((f, i) => ({ g: new THREE.SphereGeometry(0.017, 6, 5), f, p: [Math.cos(i * 1.3) * 0.055, 0.012, Math.sin(i * 1.3) * 0.04] })));
    const p = baueMensch('maler'); p.gruppe.position.set(-0.34, 0, 0.34); g.add(p.gruppe); p.halte(palette, 0); p.halte(modell([{ g: rolle(0.007, 0.16, 5), f: HOLZ2, p: [0, 0, 0.06], r: [Math.PI / 2, 0, 0] }]), 1);
    // Er malt, schaut über die Schulter zum Turm und schüttelt den Kopf
    let w = 2.2;
    return (t, dt) => { const u = t % 7, schaut = u > 4.2 && u < 6.4, h = haltung(schaut ? 'wartet' : 'malt', t); w += ((schaut ? 0.25 : 2.2) - w) * Math.min(1, dt * 5); p.gruppe.rotation.y = w; p.nimm(schaut ? { ...h, dreht: Math.sin(t * 7) * 0.3, nickt: -0.18 } : h, dt); };
  },
  schriftsteller(g) {
    const tuch = bild(0.72, 0.72, (c, b, h) => { for (let i = 0; i < 8; i++) for (let k = 0; k < 8; k++) { c.fillStyle = (i + k) % 2 ? '#b0432f' : '#f7f1e2'; c.fillRect((i * b) / 8, (k * h) / 8, b / 8 + 1, h / 8 + 1); } }, 260); tuch.rotation.x = -Math.PI / 2; tuch.position.set(0, 0.485, -0.5);
    g.add(tuch, modell([{ g: kasten(0.74, 0.03, 0.74), f: '#f7f1e2', p: [0, 0.465, -0.5] }, { g: rolle(0.03, 0.45, 8), f: EISEN, p: [0, 0.23, -0.5] }, { g: rolle(0.2, 0.025, 14), f: EISEN, p: [0, 0.015, -0.5] },
      { g: rolle(0.13, 0.015, 18), f: '#fffaf0', p: [0, 0.497, -0.42] }, { g: rolle(0.045, 0.2, 10), f: '#3f5a38', p: [0.22, 0.585, -0.62] }, { g: rolle(0.017, 0.1, 8), f: '#3f5a38', p: [0.22, 0.73, -0.62] }, { g: rolle(0.034, 0.08, 10, 0.045), f: '#8a2f3a', p: [-0.2, 0.55, -0.58] },
      { g: kasten(0.36, 0.035, 0.34), f: HOLZ, m: 'holz', p: [0, 0.29, 0.04] }, { g: kasten(0.36, 0.1, 0.03), f: HOLZ, m: 'holz', p: [0, 0.52, 0.225], r: [0.08, 0, 0] }, ...[-1, 1].map((s) => ({ g: kasten(0.03, 0.3, 0.03), f: HOLZ2, m: 'holz', p: [s * 0.15, 0.42, 0.215], r: [0.08, 0, 0] })), ...[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => ({ g: kasten(0.03, 0.28, 0.03), f: HOLZ2, m: 'holz', p: [a * 0.15, 0.14, 0.04 + b * 0.14] }))]), standschatten([[0, -0.5, 0.7, 0.7], [0, 0.04, 0.4, 0.4]]));
    // Damit sich auch wirklich nichts in den Weg stellt
    const { o } = tafel(0.62, 0.3, [[L('Bitte nicht'), 0.09], [L('davorstellen'), 0.09]], { px: 520 }); o.position.set(0.72, 0.42, 0.3); o.rotation.set(-0.12, -0.2, 0); g.add(o, modell([{ g: kasten(0.68, 0.36, 0.02), f: HOLZ2, m: 'holz', p: [0.722, 0.418, 0.286], r: [-0.12, -0.2, 0] }, { g: kasten(0.045, 0.5, 0.045), f: HOLZ, m: 'holz', p: [0.72, 0.24, 0.255], r: [0, -0.2, 0] }]));
    const p = person(g, 'schriftsteller', 0, 0.02, Math.PI, 'sitzt', { y: 0.24 });
    return alle(p);
  },
  buffalo(g) {
    const ross = pferd(), r = baueMensch('buffalo'); r.gruppe.position.set(0, 0.68, -0.02); ross.g.add(r.gruppe);
    const reiter = new THREE.Group(); reiter.add(ross.g, standschatten([[0, 0, 0.4, 0.9]])); g.add(reiter);
    // Er reitet die Straße hin und her und verschwindet dabei nie ganz hinter den Häusern
    return (t, dt) => { const weit = 17, runde = 26, u = ((t / runde) % 1) * 2, hin = u < 1, x = (hin ? u : 2 - u) * 2 * weit - weit; reiter.position.x = x; const soll = hin ? Math.PI / 2 : -Math.PI / 2; reiter.rotation.y += Math.atan2(Math.sin(soll - reiter.rotation.y), Math.cos(soll - reiter.rotation.y)) * Math.min(1, dt * 6); ross.zeige(t); r.nimm(haltung('reitet', t), dt); };
  },
  edison(g) {
    const trichter = weich({ g: new THREE.LatheGeometry([[0.012, 0], [0.02, 0.12], [0.05, 0.24], [0.12, 0.32], [0.19, 0.35], [0.185, 0.352], [0.11, 0.325], [0.04, 0.25], [0.01, 0.12]].map(([r, y]) => new THREE.Vector2(r, y)), 22), f: MESSING, p: [0, 0.62, 0.02], r: [1.05, 0, 0] });
    const walze = modell([{ g: rolle(0.034, 0.17, 16), f: '#4a3a30', m: 'glatt', p: [0, 0.6, -0.02], r: [0, 0, Math.PI / 2] }]);
    g.add(trichter, walze, modell([{ g: kasten(0.44, 0.13, 0.28), f: '#7a5136', m: 'holz', p: [0, 0.5, 0] }, { g: kasten(0.62, 0.035, 0.42), f: HOLZ, m: 'holz', p: [0, 0.42, 0] }, ...[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => ({ g: kasten(0.04, 0.42, 0.04), f: HOLZ2, m: 'holz', p: [a * 0.26, 0.21, b * 0.16] })), { g: rolle(0.011, 0.12, 6), f: EISEN, p: [0.28, 0.6, -0.02], r: [0, 0, Math.PI / 2] }]), standschatten([[0, 0, 0.6, 0.42]]));
    const leute = [person(g, 'edison', -0.62, -0.05, 0.9, 'redet'), person(g, 'dame', 0.42, 0.85, 3.5, 'staunt'), person(g, 'junge', -0.2, 1.0, 3.0, 'wartet', { gross: 0.62 })];
    // Noten steigen aus dem Trichter
    const note = (f) => { const o = weich({ g: new THREE.SphereGeometry(0.034, 8, 6), f, s: [1.2, 0.85, 0.6] }, { g: rolle(0.008, 0.15, 5), f, p: [0.034, 0.075, 0] }, { g: kasten(0.05, 0.03, 0.012), f, p: [0.056, 0.14, 0] }); g.add(o); return o; }, noten = ['#33283f', '#8a2f3a', '#2f564d'].map(note), sag = alle(...leute);
    return (t, dt) => { sag(t, dt); walze.rotation.x = t * 3; trichter.rotation.z = Math.sin(t * 9) * 0.006; noten.forEach((o, i) => { const u = (t * 0.33 + i / 3) % 1; o.position.set(Math.sin(u * 7 + i) * 0.13, 0.85 + u * 0.95, 0.36 + u * 0.25); o.scale.setScalar(Math.sin(Math.min(1, u * 1.15) * Math.PI) * 1.1 + 0.001); o.rotation.z = Math.sin(u * 9) * 0.3; }); };
  },
  betrueger(g) {
    // Ein Schild mit einem Bild vom Turm und dem Preis
    const o = bild(0.8, 1.0, (c, b, h) => { c.fillStyle = PAPIER; c.fillRect(0, 0, b, h); c.strokeStyle = '#43352e'; c.lineWidth = 12; c.strokeRect(12, 12, b - 24, h - 24); c.fillStyle = '#7a4a3a'; c.beginPath(); c.moveTo(b * 0.5, h * 0.09); c.quadraticCurveTo(b * 0.54, h * 0.38, b * 0.72, h * 0.6); c.lineTo(b * 0.6, h * 0.6); c.quadraticCurveTo(b * 0.5, h * 0.44, b * 0.4, h * 0.6); c.lineTo(b * 0.28, h * 0.6); c.quadraticCurveTo(b * 0.46, h * 0.38, b * 0.5, h * 0.09); c.fill(); c.fillRect(b * 0.39, h * 0.4, b * 0.22, h * 0.022); c.textAlign = 'center'; c.fillStyle = ROT; c.font = `700 ${b * 0.15}px "Zilla Slab", Georgia, serif`; c.fillText(L('ZU VERKAUFEN'), b / 2, h * 0.76, b * 0.86); c.fillStyle = '#38291f'; c.font = `700 ${b * 0.105}px "Zilla Slab", Georgia, serif`; c.fillText(L('wie neu'), b / 2, h * 0.9); }, 420);
    o.position.set(-0.95, 0.78, 0.035);
    g.add(o, modell([{ g: kasten(0.86, 1.06, 0.03), f: HOLZ2, m: 'holz', p: [-0.95, 0.78, 0.01] }, ...[-1, 1].map((s) => ({ g: kasten(0.05, 1.3, 0.05), f: HOLZ, m: 'holz', p: [-0.95 + s * 0.3, 0.64, -0.03] }))]), standschatten([[-0.95, 0, 0.8, 0.2]]));
    const geld = modell([{ g: kasten(0.16, 0.09, 0.05), f: '#8fae7a', m: 'glatt', p: [0, -0.03, 0.03] }, { g: kasten(0.165, 0.095, 0.02), f: PAPIER, p: [0, -0.03, 0.03] }]);
    return alle(person(g, 'betrueger', -0.12, 0.15, 0.95, (t) => (t % 6 < 3.4 ? 'redet' : 'zeigt')), person(g, 'lord', 0.72, 0.42, -1.75, 'staunt', { hand: koffer('#5a3f2c') }), person(g, 'fotograf', 0.95, -0.3, -1.35, 'redet', { hand: geld }));
  },
  baguette(g) {
    const teile = [{ g: new THREE.CapsuleGeometry(0.21, 2.15, 6, 14), f: '#d59a4c', v: [0.85, 1.1] }];
    for (let i = 0; i < 6; i++) for (const s of [-1, 1]) teile.push({ g: new THREE.SphereGeometry(0.1, 8, 6), f: '#f2dcae', p: [s * 0.15, -0.9 + i * 0.36, s > 0 ? 0.1 : -0.1], s: [0.75, 1.5, 0.8], r: [0, 0, s * 0.5] });
    const o = weich(...teile); o.rotation.set(0.12, 0, 0.1); g.add(o);
    return () => {};
  },
  schlange(g) {
    const { o } = tafel(1.5, 0.62, [[L('WELTAUSSTELLUNG'), 0.15], [L('noch 2 Jahre'), 0.17, ROT]], { px: 420 }); o.position.set(-1.95, 1.12, 0.03); o.rotation.y = 0.5;
    const rahmen = modell([{ g: kasten(1.58, 0.7, 0.03), f: HOLZ2, m: 'holz', p: [0, 1.12, 0] }, ...[-1, 1].map((s) => ({ g: kasten(0.06, 1.45, 0.06), f: HOLZ, m: 'holz', p: [s * 0.6, 0.72, -0.03] }))]); rahmen.position.set(-1.95, 0, 0); rahmen.rotation.y = 0.5; o.position.set(-1.95 + Math.sin(0.5) * 0.02, 1.12, Math.cos(0.5) * 0.02);
    // Der Erste hat sich eingerichtet: ein Zelt, der Letzte schläft auf seinem Koffer
    const zelt = new THREE.Mesh(new THREE.ConeGeometry(0.62, 0.86, 4), new THREE.MeshStandardMaterial({ color: '#d8c49a', roughness: 1, flatShading: true })); zelt.position.set(-0.75, 0.43, -0.75); zelt.rotation.y = Math.PI / 4; zelt.castShadow = true;
    g.add(o, rahmen, zelt, standschatten([[-1.95, 0, 1.4, 0.3], [-0.75, -0.75, 0.9, 0.9]]));
    const k = koffer('#94622f'); k.position.set(1.72, 0.215, 0.1); g.add(k); const k2 = koffer('#6f8a5a'); k2.position.set(1.14, 0.215, 0.3); g.add(k2);
    const liegt = person(g, 'wartend4', 2.62, 0.08, 0, 'wartet'); liegt.m.gruppe.rotation.set(-Math.PI / 2, 0, Math.PI / 2); liegt.m.gruppe.position.set(2.4, 0.1, 0.12);
    const w = -Math.PI / 2; return alle(person(g, 'wartend1', -0.95, 0.05, w, 'wartet'), person(g, 'lady', -0.3, 0.12, w + 0.3, 'redet'), person(g, 'wartend2', 0.36, 0, w, 'wartet'), person(g, 'hirtin', 1.02, 0.1, w - 0.4, 'staunt'), liegt);
  },
  frosch(g) {
    const { ei, perle, glied } = koerper(12), GRUEN = '#6fae3f', HELL = '#cfe39a', frosch = new THREE.Group();
    frosch.add(weich(ei(GRUEN, [0, 0.12, 0], [0.12, 0.095, 0.14], { v: [0.8, 1.1] }), ei(HELL, [0, 0.095, 0.05], [0.09, 0.065, 0.095]), ...[-1, 1].flatMap((s) => [perle(GRUEN, [s * 0.06, 0.215, 0.075], 0.042), perle('#fffdf4', [s * 0.064, 0.226, 0.1], 0.028), perle('#1c1b20', [s * 0.066, 0.228, 0.123], 0.013), glied(GRUEN, 0.03, 0.1, [s * 0.13, 0.05, -0.07], { r: [1.2, 0, 0] }), ei(GRUEN, [s * 0.14, 0.015, 0.06], [0.035, 0.014, 0.06])]))); frosch.scale.setScalar(1.35);
    // Eine Speisekarte unter dem Arm wäre zu klein, also liegt sie am Beckenrand
    const { o } = tafel(0.5, 0.66, [['Menu', 0.13, ROT], ['Grenouille', 0.075], ['à la Provence', 0.06]], { px: 460 }); o.rotation.set(-0.32, 0.25, 0); o.position.set(0.105, 0.345, 3.02); g.add(o, modell([{ g: kasten(0.54, 0.7, 0.025), f: '#2f3a36', p: [0.1, 0.335, 2.982], r: [-0.32, 0.25, 0] }]));
    const kelle = modell([{ g: rolle(0.012, 0.36, 6), f: EISEN, p: [0, 0.14, 0.02] }, { g: new THREE.SphereGeometry(0.06, 10, 6, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), f: EISEN, p: [0, 0.34, 0.05], r: [0.4, 0, 0] }]), koch = person(g, 'koch', 0, 0, 0, 'jagt', { hand: kelle }), r = 2.45;
    g.add(frosch); const wo = new THREE.Vector3();
    return Object.assign((t, dt) => {
      koch.zeige(t, dt);
      const a = t * 0.62, b = a + 0.62 + Math.sin(t * 0.7) * 0.14, hop = (t * 2.1) % 1, hoch = Math.sin(hop * Math.PI);
      koch.m.gruppe.position.set(Math.sin(a) * r, 0, Math.cos(a) * r); koch.m.gruppe.rotation.y = a + Math.PI / 2;
      frosch.position.set(Math.sin(b) * r, hoch * 0.34, Math.cos(b) * r); frosch.rotation.set(-(0.5 - hop) * 0.9 * hoch, b + Math.PI / 2, 0); frosch.scale.set(1.7, 1.7 * (1 + hoch * 0.15), 1.7);
    }, { wo: () => frosch.getWorldPosition(wo).toArray() });
  },
  angler(g) {
    const rute = () => modell([{ g: rolle(0.008, 0.95, 5), f: HOLZ2, p: [0, 0.3, 0.32], r: [0.85, 0, 0] }, { g: rolle(0.0035, 0.85, 4), f: '#e9e4da', m: 'glatt', p: [0, 0.18, 0.68] }, { g: new THREE.SphereGeometry(0.022, 8, 6), f: '#d8402f', m: 'glatt', p: [0, -0.25, 0.68] }]);
    const { o } = tafel(0.74, 0.34, [['GRÈVE', 0.22, ROT]], { px: 420 }); o.position.set(-1.02, 0.92, -0.18);
    g.add(o, modell([{ g: kasten(0.8, 0.4, 0.025), f: HOLZ2, m: 'holz', p: [-1.02, 0.92, -0.2] }, { g: kasten(0.05, 0.95, 0.05), f: HOLZ, m: 'holz', p: [-1.02, 0.47, -0.22] }, { g: rolle(0.085, 0.15, 12, 0.1), f: '#565467', p: [0.78, 0.075, -0.12] }, { g: rolle(0.02, 0.12, 6, 0.012), f: '#8fb4c4', m: 'glatt', p: [0.77, 0.18, -0.12], r: [0.3, 0, 0.5] }]));
    return alle(person(g, 'wartend1', -0.5, 0, 0.1, 'angelt', { hand: rute() }), person(g, 'wartend2', 0.05, 0, -0.1, 'angelt', { hand: rute() }), person(g, 'wartend3', 0.55, 0, 0.15, 'angelt', { hand: rute() }));
  },
  pantomime(g) {
    const p = person(g, 'pantomime', 0, 0, 0, 'tastet'), ringe = weich(...[0.128, 0.156, 0.184, 0.21].map((y, i) => ({ g: new THREE.TorusGeometry([0.084, 0.085, 0.082, 0.073][i], 0.0052, 5, 24), f: '#2c2a2e', p: [0, y, 0], r: [Math.PI / 2, 0, 0], s: [1, 0.82, 1] })));
    ringe.scale.setScalar(0.78 / 0.395); p.m.gruppe.add(ringe);
    const hut = weich({ g: rolle(0.13, 0.012, 16), f: '#54483c', p: [0, 0.012, 0] }, { g: rolle(0.085, 0.08, 14, 0.08), f: '#54483c', p: [0, 0.05, 0] }, { g: rolle(0.022, 0.008, 10), f: MESSING, p: [0.02, 0.1, 0.02] }); hut.position.set(0.1, 0, 0.75); g.add(hut);
    const mit = alle(person(g, 'dame', -0.62, 1.15, 2.7, 'staunt'), person(g, 'urlauber', 0.68, 1.2, 3.6, 'redet'));
    let w = 0; return (t, dt) => { mit(t, dt); p.zeige(t, dt); const soll = Math.floor(t / 2.6) * 1.15; w += (soll - w) * Math.min(1, dt * 6); p.m.gruppe.rotation.y = w; };
  },
};

// Die Fernrohre selbst: ein eiserner Ständer mit einem Rohr aus Messing, das über das Seil hinausschaut
export function baueFernrohre() {
  const gruppe = new THREE.Group(), koepfe = [];
  const baue = () => FERNROHRE.forEach(({ x, y, z, w }) => {
    const g = new THREE.Group(), kopf = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = w;
    g.add(modell([{ g: rolle(0.15, 0.04, 16), f: EISEN, p: [0, 0.02, 0] }, { g: rolle(0.06, 0.72, 12, 0.04), f: '#5f7f6a', p: [0, 0.4, 0] }, { g: rolle(0.055, 0.05, 12), f: MESSING, p: [0, 0.76, 0] }, { g: kasten(0.035, 0.18, 0.035), f: EISEN, p: [0.075, 0.86, 0] }, { g: kasten(0.035, 0.18, 0.035), f: EISEN, p: [-0.075, 0.86, 0] }]), standschatten([[0, 0, 0.3, 0.3]]));
    const quer = [Math.PI / 2, 0, 0]; kopf.position.set(0, 0.92, 0); kopf.rotation.x = -0.14;
    kopf.add(modell([{ g: rolle(0.052, 0.34, 18, 0.06), f: MESSING, p: [0, 0, 0.03], r: quer }, { g: rolle(0.066, 0.2, 18, 0.074), f: '#4b2f22', m: 'leder', p: [0, 0, -0.2], r: quer }, { g: rolle(0.08, 0.035, 18), f: MESSING, p: [0, 0, -0.31], r: quer }, { g: rolle(0.036, 0.12, 14), f: '#4b2f22', m: 'leder', p: [0, 0, 0.25], r: quer }, { g: rolle(0.046, 0.025, 14), f: MESSING, p: [0, 0, 0.31], r: quer }, { g: rolle(0.066, 0.006, 18), f: '#8fb4c4', m: 'glatt', p: [0, 0, -0.326], r: quer }]));
    g.add(kopf); gruppe.add(g); koepfe.push(kopf);
  });
  return {
    gruppe,
    // durch: Durch dieses schaut man gerade, dann ist sein Rohr nicht im Weg
    zeige(s, durch = null) { const da = fernrohre(s).length > 0; if (da && !koepfe.length) baue(); gruppe.visible = da; koepfe.forEach((k, i) => { k.visible = i !== durch; }); },
  };
}
// Stellt die Kamera hinter ein Fernrohr. dreh und neig: von der Mitte aus nach links und nach unten
export function schaueHindurch(kamera, nr, { dreh, neig, feld }) {
  const { x, y, z, w } = FERNROHRE[nr];
  kamera.position.set(x - Math.sin(w) * BLICK.vor, y + BLICK.auge, z - Math.cos(w) * BLICK.vor);
  kamera.rotation.set(-neig, w + dreh, 0); kamera.fov = feld; kamera.updateProjectionMatrix(); kamera.updateMatrixWorld();
}

export function baueFunde(fackel) {
  const gruppe = new THREE.Group(), da = {};
  gruppe.visible = false;
  let zeit = 0;
  return {
    gruppe,
    // Wo etwas gerade ist, wenn es sich bewegt. Sonst null
    wo: (id) => da[id]?.wo?.() ?? null,
    zeige(an, dt) {
      gruppe.visible = an;
      if (fackel) fackel.visible = !an;
      if (!an) return;
      if (!da.maler) for (const { id, ort: [x, y, z], gross } of FUNDE) {
        const g = new THREE.Group(), spiel = SZENEN[id](g);
        // Der Ort ist die Mitte, gestellt wird die Szene auf den Boden darunter
        g.position.set(x, id === 'baguette' ? y : HOEHE[id] ?? 0, z);
        g.scale.setScalar(gross); g.rotation.y = DREHT[id] ?? 0;
        gruppe.add(g);
        const v = new THREE.Vector3(), reiter = id === 'buffalo' ? g.children[0] : null;
        da[id] = { spiel, wo: spiel.wo ?? (reiter ? () => reiter.getWorldPosition(v).setY(y).toArray() : null) };
      }
      zeit += dt;
      for (const { spiel } of Object.values(da)) spiel(zeit, dt);
    },
  };
}
// Wie hoch der Boden dort liegt, und wie die Szene gedreht ist, damit man sie vom Turm aus gut sieht
const HOEHE = { angler: 0.66, maler: 0.05 }, DREHT = { schriftsteller: Math.PI - 0.15, buffalo: 0, edison: -Math.PI / 2, betrueger: Math.PI / 2, pantomime: -Math.PI / 2, schlange: Math.PI, frosch: Math.PI };
