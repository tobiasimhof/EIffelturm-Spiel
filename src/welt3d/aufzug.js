// Der Aufzug in 3D: der Boden in der Mitte der beiden Etagen, der Schacht mit der Kabine, die Hebebühne und im Schaft der Rundgang darunter. Maße: daten/aufzug.js.
// Gebaut wird jedes Teil erst, wenn man es zum ersten Mal braucht

import { L } from '../daten/sprache.js';
import * as THREE from 'three';
import { AUFZUG_PLATZ, BAUFELD, BUEHNEN, ETAGE_Y, HALTE, KABINE, MITTEN, SCHACHT, UM_DEN_SCHACHT } from '../daten/aufzug.js';
import { GERUEST, UEBER } from '../daten/geruest.js';
import { stehtEbene } from '../regeln/klettern.js';
import { TURM_MITTE } from '../daten/baustelle.js';
import { EBENEN } from '../daten/geruest.js';
import { HUB } from '../daten/turm.js';
import { KNOPF, buehneForm, buehneRuht, haltHoehe, haltestellen, hatAufzug, istOffen, kabineSteht, kenntAufzug, leiternAuf, rundgang } from '../regeln/aufzug.js';
import { aufzugPlatzFrei } from '../regeln/bauen.js';
import { bodenHier } from '../regeln/oben.js';
import { etageFertig } from '../regeln/turmbau.js';
import { kasten, modell, rolle, stoff, verschmelze, zufallsquelle } from './formen.js';
import { balken, belag, leiter, seile } from './geruest.js';
import { schild } from './haendler.js';
import { EISEN, HOLZ, HOLZ2, MESSING } from './stationen.js';
import { standschatten } from './stoffe.js';
import { genauigkeit } from './traeger.js';
import { baueWasserrad } from './wasserrad.js';

const { x: X, z: Z } = TURM_MITTE, ROT = '#b5532f', TURMROT = '#6f4638', TURMROT2 = '#8a5a48', HELL = '#e8dec9';
const FELD = ETAGE_Y / EBENEN, HINAUS = 2.75; // ein Stück Schacht, und so weit ragt er über den höchsten Halt
const FELDER = Math.ceil((BUEHNEN.at(-1).y + HINAUS) / FELD);
const P = SCHACHT + 0.045; // Mitte der Eckpfosten
// Alles hier ist um die Mitte des Turms herum gebaut, die Maße in daten/ liegen in der Welt
const herum = (f) => ({ ...f, x1: f.x1 - X, x2: f.x2 - X, z1: f.z1 - Z, z2: f.z2 - Z, ...(f.von ? { von: [f.von[0] - X, f.von[1] - Z], bis: [f.bis[0] - X, f.bis[1] - Z] } : {}) });

function mittenboden({ y, loch: LOCH, flaechen }, stufe) {
  const teile = [], z = zufallsquelle(91), r = LOCH + 0.1;
  for (const f of flaechen) belag(herum(f), z, teile, stufe > 0);
  // Unter der Fuge zum übrigen Boden liegt ein Balken, sonst sieht man dort hindurch
  for (const s of [-LOCH, LOCH]) teile.push(balken([s, y - 0.14, -r], [s, y - 0.14, r], 0.14, HOLZ), balken([-r, y - 0.14, s], [r, y - 0.14, s], 0.14, HOLZ));
  // Unterzüge von Gitterträger zu Gitterträger, dazwischen Querhölzer um den Schacht
  for (const v of [-LOCH * 0.62, -SCHACHT - 0.1, SCHACHT + 0.1, LOCH * 0.62]) teile.push(balken([v, y - 0.22, -r], [v, y - 0.22, r], 0.16, HOLZ2), balken([-r, y - 0.38, v], [r, y - 0.38, v], 0.16, HOLZ));
  return modell(teile);
}

// Ein Stück Schacht: vier Pfosten, oben ein Rahmen, an drei Seiten ein Kreuz. Vorn bleibt es offen
function schachtfeld() {
  const teile = [], e = [[-P, P], [-P, -P], [P, -P], [P, P]];
  for (const [x, z] of e) teile.push({ g: kasten(0.09, FELD, 0.09), f: TURMROT, p: [x, FELD / 2, z] });
  for (let i = 0; i < 4; i++) {
    const [a, b] = [e[i], e[(i + 1) % 4]];
    teile.push(balken([a[0], FELD - 0.04, a[1]], [b[0], FELD - 0.04, b[1]], 0.06, TURMROT));
    if (i < 3) teile.push(balken([a[0], 0.04, a[1]], [b[0], FELD - 0.08, b[1]], 0.035, TURMROT2), balken([b[0], 0.04, b[1]], [a[0], FELD - 0.08, a[1]], 0.035, TURMROT2));
  }
  return verschmelze(teile.map((t) => ({ ...t, m: 'walzeisen' })));
}

// Ganz oben drehen sich die Seilscheiben
function schachtkopf() {
  const teile = [];
  for (const s of [-1, 1]) teile.push(balken([s * P, 0, -P - 0.14], [s * P, 0, P + 0.14], 0.13, TURMROT), balken([-P, 0.02, s * P], [P, 0.02, s * P], 0.1, TURMROT));
  for (const s of [-1, 1]) teile.push(balken([s * 0.16, 0.06, -P], [s * 0.16, 0.06, P], 0.1, TURMROT2), { g: kasten(0.06, 0.34, 0.16), f: EISEN, p: [s * 0.13, 0.22, 0.17] });
  return modell(teile);
}
const scheibe = () => modell([
  { g: rolle(0.36, 0.07, 22).rotateZ(Math.PI / 2), f: ROT, p: [0, 0, 0] }, { g: rolle(0.07, 0.3, 10).rotateZ(Math.PI / 2), f: MESSING },
  ...[0, 1, 2].map((i) => ({ g: kasten(0.09, 0.62, 0.05), f: MESSING, r: [(i * Math.PI) / 3, 0, 0] })),
]);

// Ein Scherengitter, 1 breit und ab der linken Kante. Offen ist es zusammengeschoben
function gitter(breit, hoch) {
  const teile = [], n = 6;
  for (let i = 0; i <= n; i++) teile.push({ g: kasten(0.025, hoch, 0.025), f: EISEN, p: [(i / n) * breit, hoch / 2, 0] });
  for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) {
    const a = (i / n) * breit, b = ((i + 1) / n) * breit, y1 = (k / 3) * hoch + 0.03, y2 = ((k + 1) / 3) * hoch - 0.03;
    teile.push(balken([a, y1, 0], [b, y2, 0], 0.014, MESSING), balken([a, y2, 0], [b, y1, 0], 0.014, MESSING));
  }
  const o = modell(teile), g = new THREE.Group();
  g.add(o); g.position.x = -breit / 2;
  g.userData.offen = 0;
  return g;
}
function schiebe(tor, offen, dt) {
  const w = tor.userData.offen = dt === null ? offen : THREE.MathUtils.clamp(tor.userData.offen + (offen ? dt : -dt) / 0.35, 0, 1);
  tor.scale.x = 1 - 0.88 * w * w * (3 - 2 * w);
}

function kabine() {
  const b = KABINE.halb + 0.03, h = KABINE.hoch, teile = [{ g: kasten(2 * b, 0.05, 0.98), f: HOLZ2, p: [0, -0.025, 0.5] }];
  for (let i = 0; i < 4; i++) teile.push({ g: kasten(2 * b - 0.04, 0.012, 0.225), f: i % 2 ? '#b98d5e' : '#a97e52', m: 'holz', p: [0, 0.002, 0.14 + i * 0.24] });
  for (const x of [-b, b]) {
    for (const z of [0.03, 0.96]) teile.push({ g: kasten(0.055, h, 0.055), f: ROT, p: [x, h / 2, z] });
    // Unten Blech, darüber freie Sicht, dazwischen ein Handlauf
    teile.push({ g: kasten(0.03, 0.42, 0.9), f: ROT, p: [x, 0.23, 0.5] }, { g: kasten(0.05, 0.045, 0.92), f: MESSING, p: [x, 0.47, 0.5] }, { g: kasten(0.03, 0.03, 0.9), f: MESSING, p: [x, h * 0.62, 0.5] });
    teile.push({ g: kasten(0.05, 0.09, 0.96), f: ROT, p: [x, h - 0.05, 0.5] });
    for (const z of [0.34, 0.66]) teile.push({ g: kasten(0.022, h - 0.5, 0.022), f: MESSING, p: [x, 0.47 + (h - 0.5) / 2, z] });
  }
  teile.push({ g: kasten(2 * b, 0.42, 0.03), f: ROT, p: [0, 0.23, 0.02] }, { g: kasten(2 * b, 0.045, 0.05), f: MESSING, p: [0, 0.47, 0.025] }, { g: kasten(2 * b, 0.09, 0.05), f: ROT, p: [0, h - 0.05, 0.03] }, { g: kasten(2 * b, 0.09, 0.05), f: ROT, p: [0, h - 0.05, 0.96] });
  // Das Brett mit den Knöpfen
  teile.push({ g: kasten(KNOPF.b + 0.12, 0.66, 0.035), f: HOLZ2, p: [0, 0.8, 0.025] }, { g: kasten(KNOPF.b + 0.2, 0.05, 0.06), f: MESSING, p: [0, 1.14, 0.03] });
  for (const x of [-0.62, 0.62]) teile.push({ g: kasten(0.022, h - 0.5, 0.022), f: MESSING, p: [x, 0.47 + (h - 0.5) / 2, 0.025] });
  // Dach
  teile.push({ g: kasten(2 * b + 0.06, 0.05, 1.02), f: HELL, m: 'holz', p: [0, h + 0.02, 0.5] }, { g: kasten(1.5, 0.08, 0.74), f: '#5f7f6a', p: [0, h + 0.08, 0.5] }, { g: kasten(0.9, 0.07, 0.42), f: '#5f7f6a', p: [0, h + 0.15, 0.5] }, { g: kasten(0.16, 0.16, 0.16), f: EISEN, p: [0, h + 0.24, 0.17] });
  return modell(teile);
}

// Die Knöpfe, neu gemalt, sobald sich etwas ändert
function tafel() {
  const b = document.createElement('canvas'), c = b.getContext('2d'), m = 1180, hoch = 0.62;
  b.width = KNOPF.b * m; b.height = hoch * m;
  const t = new THREE.CanvasTexture(b);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  const o = new THREE.Mesh(new THREE.PlaneGeometry(KNOPF.b, hoch), new THREE.MeshBasicMaterial({ map: t }));
  const unten = KNOPF.y(0, 4) - 0.015;
  o.position.set(0, unten + hoch / 2, 0.047);
  let alt = '';
  return {
    o,
    zeige(s, station) {
      const halte = haltestellen(s), lage = halte.map(({ id }) => (haltHoehe(s, id) === null ? 'zu' : s.aufzug.nach !== id ? '' : kabineSteht(s) ? 'hier' : 'ziel') + (station?.halt === id && station.art === 'knopf' ? '!' : '')), id = lage.join('|');
      if (id === alt) return;
      alt = id;
      c.fillStyle = '#5a4030'; c.fillRect(0, 0, b.width, b.height);
      halte.forEach(({ name }, i) => {
        const l = lage[i], y = b.height - (KNOPF.y(i, halte.length) - unten + KNOPF.h / 2) * m, h = KNOPF.h * m, zu = l.startsWith('zu');
        c.fillStyle = zu ? '#b7aa94' : '#f4ead5'; c.fillRect(8, y - h / 2, b.width - 16, h);
        c.strokeStyle = l.endsWith('!') ? '#ff8a1f' : '#43352e'; c.lineWidth = l.endsWith('!') ? 12 : 6; c.strokeRect(11, y - h / 2 + 3, b.width - 22, h - 6);
        c.fillStyle = zu ? '#8d816f' : l.startsWith('ziel') ? '#ff8a1f' : l.startsWith('hier') ? '#5d8a4a' : '#b5532f';
        c.beginPath(); c.arc(82, y, 50, 0, 7); c.fill(); c.lineWidth = 7; c.strokeStyle = zu ? '#75695a' : '#d9a441'; c.stroke();
        c.fillStyle = '#fff6e0'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '700 64px "Zilla Slab", Georgia, serif'; c.fillText(String(i + 1), 82, y + 4);
        c.fillStyle = zu ? '#75695a' : '#38291f'; c.textAlign = 'left'; c.font = '700 50px "Zilla Slab", Georgia, serif'; c.fillText(name, 152, y + 3, b.width - 176);
      });
      t.needsUpdate = true;
    },
  };
}

// Die Tür an einer Haltestelle: Rahmen, Schild und Gitter. Oben links und rechts daneben Seile, dahinter steht der Trog des Wasserrads
function haltestelle({ id, name }) {
  // Über der zweiten Etage hängt gleich die Hebebühne: Dort ist die Tür niedriger, und das Schild sitzt auf dem Rahmen
  // Über der dritten liegt die erste Galerie
  const flach = id === 'zwei' || id === 'drei', hoch = flach ? 1.86 : 2.12, g = new THREE.Group(), z = P + 0.03, teile = [{ g: kasten(2 * P + 0.2, 0.1, 0.1), f: ROT, p: [0, hoch, z] }];
  for (const x of [-P, P]) teile.push({ g: kasten(0.12, hoch, 0.1), f: ROT, p: [x, hoch / 2, z] });
  if (id === 'boden') teile.push({ g: kasten(2.5, 0.05, 2.5), f: '#bfb199', p: [0, 0.025, 0] }, { g: kasten(1.9, 0.07, 0.4), f: '#cbbd9f', p: [0, 0.035, P + 0.24] });
  else seile({ seile: [-1.12, 1.12].map((x) => ({ y: 0, schraeg: 0, von: [x, 0.08], bis: [x, 1.12] })) }, teile, false);
  g.add(modell(teile));
  const brett = schild(id === 'boden' ? L('Aufzug') : name), tor = gitter(2 * KABINE.halb, hoch - 0.12);
  brett.scale.setScalar(0.78); brett.position.set(0, flach ? 1.78 : 2.32, z + (flach ? 0.08 : 0.03));
  tor.position.z = P;
  g.add(brett, tor);
  if (id === 'boden') { const m = messingschild(); m.position.set(P + 0.34, 0.92, z + 0.05); g.add(m); }
  return { g, tor };
}

// Das kleine Messingschild unten an der Tür. Es erinnert an den Arbeiter, der beim Einbau eines Aufzugs verunglückte
function messingschild() {
  const b = document.createElement('canvas'), c = b.getContext('2d'), B = 0.5, H = 0.17;
  b.width = 1000; b.height = 340;
  const v = c.createLinearGradient(0, 0, 1000, 340);
  for (const [ort, f] of [[0, '#c9973c'], [0.35, '#e9c36c'], [0.55, '#d2a045'], [1, '#b98530']]) v.addColorStop(ort, f);
  c.fillStyle = v; c.fillRect(0, 0, 1000, 340);
  c.strokeStyle = 'rgba(70, 40, 8, .75)'; c.lineWidth = 7; c.strokeRect(22, 22, 956, 296);
  for (const x of [52, 948]) for (const y of [52, 288]) { c.fillStyle = '#8a6020'; c.beginPath(); c.arc(x, y, 13, 0, 7); c.fill(); c.fillStyle = '#f3d68c'; c.beginPath(); c.arc(x - 3, y - 3, 6, 0, 7); c.fill(); }
  c.textAlign = 'center'; c.textBaseline = 'middle';
  // Graviert: dunkel in der Rille, unten ein heller Rand
  for (const [text, gross, y] of [['Ascenseur', 92, 112], ['Angelo Scagliotti', 112, 226]]) { c.font = `700 ${gross}px "Zilla Slab", Georgia, serif`; c.fillStyle = 'rgba(255, 236, 178, .8)'; c.fillText(text, 502, y + 4, 860); c.fillStyle = '#4a2c0c'; c.fillText(text, 500, y, 860); }
  const t = new THREE.CanvasTexture(b);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  const o = new THREE.Mesh(new THREE.PlaneGeometry(B, H), new THREE.MeshStandardMaterial({ map: t, roughness: 0.42, metalness: 0.15, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: 0.3 })), g = new THREE.Group();
  o.position.z = 0.0165; o.receiveShadow = true;
  g.add(o, modell([{ g: kasten(B + 0.05, H + 0.05, 0.03), f: EISEN }, { g: kasten(0.2, 0.03, 0.03), f: EISEN, p: [-B / 2 - 0.02, 0, -0.02] }]));
  return g;
}

function buehne(form, stufe) {
  const teile = [], z = zufallsquelle(95 + form.stufe), { halb: g, lang: l } = form;
  for (const f of form.flaechen) belag(herum(f), z, teile, stufe > 0);
  // Ein roter Rahmen rundherum, darunter Träger von einem Ende zum anderen
  for (const f of form.rand.map(herum)) { const quer = f.von[0] === f.bis[0]; teile.push({ g: quer ? kasten(0.07, 0.26, f.z2 - f.z1 + 0.07) : kasten(f.x2 - f.x1 + 0.07, 0.26, 0.07), f: ROT, p: [(f.x1 + f.x2) / 2, -0.17, (f.z1 + f.z2) / 2] }); }
  // Wo eine Treppe durch die Bühne kommt, liegen sie neben der Öffnung
  // Über der zweiten Etage sind sie flacher und die Streben kürzer: Darunter geht man hindurch
  const flach = form.stufe >= UEBER, dick = flach ? 0.12 : 0.18, [y1, y2, tief, weit] = flach ? [-0.15, -0.27, -1, 2.2] : [-0.24, -0.42, -1.7, 3.6];
  const rand = (arm) => (form.auf?.arm === arm ? form.auf.innen - 0.13 : g - 0.3);
  for (const s of [-1, 1]) {
    for (const v of [SCHACHT + 0.14, rand('z')]) teile.push(balken([s * v, y1, -l], [s * v, y1, l], dick, TURMROT));
    for (const v of [SCHACHT + 0.14, rand('x')]) teile.push(balken([-l, y2, s * v], [l, y2, s * v], dick, TURMROT2));
  }
  // Schräge Streben stützen sie am Schacht ab
  if (stufe < 2) for (const s of [-1, 1]) for (const q of [-1, 1]) teile.push(
    balken([s * (P + 0.08), tief, q * P], [s * Math.min(l - 0.5, weit), y2 - 0.03, q * P], 0.1, TURMROT), balken([q * P, tief, s * (P + 0.08)], [q * P, y2 - 0.03, s * Math.min(l - 0.5, weit)], 0.1, TURMROT));
  return modell(teile);
}
// Der Rundgang um den Turm. Er hängt an Stangen unter den Armen der Bühne. b: wie breit die Arme sind
function steg({ innen, aussen, flaechen, seile: um }, stufe, b) {
  const teile = [], z = zufallsquelle(97);
  for (const f of flaechen) belag(herum(f), z, teile, stufe > 0);
  seile({ seile: um.map((f) => ({ ...herum(f), y: 0, schraeg: 0 })) }, teile, stufe > 0);
  for (const r of [innen + 0.1, aussen - 0.1]) for (const s of [-1, 1]) teile.push(balken([s * r, -0.16, -r], [s * r, -0.16, r], 0.11, ROT), balken([-r, -0.16, s * r], [r, -0.16, s * r], 0.11, ROT));
  if (stufe < 2) for (const s of [-1, 1]) for (const q of [-1, 1]) {
    const v = q * (b - 0.14), r = aussen - 0.04;
    teile.push(balken([v, -0.12, s * r], [v, HUB - 0.2, s * r], 0.05, EISEN), balken([s * r, -0.12, v], [s * r, HUB - 0.2, v], 0.05, EISEN));
  }
  return modell(teile);
}
const gelaender = (liste, stufe) => { const teile = []; seile({ seile: liste.map(herum) }, teile, stufe > 0); return modell(teile); };

// Dort darf man auf der Bühne bauen: Sie wird weiter oben schmaler (BAUFELD). Erscheint nur, solange man baut
function baufeld() {
  const [a, b, c] = BAUFELD, flaechen = [[-a.b, a.b, SCHACHT, a.t], [-a.b, a.b, -a.t, -SCHACHT]];
  for (const s of [-1, 1]) { const x = (v, w) => (s > 0 ? [v, w] : [-w, -v]); flaechen.push([...x(SCHACHT, a.b), -SCHACHT, SCHACHT], [...x(a.b, b.b), -b.t, b.t], [...x(a.b, c.b), b.t, c.t], [...x(a.b, c.b), -c.t, -b.t]); }
  const o = new THREE.Group(), hell = new THREE.MeshBasicMaterial({ color: '#fff3cf', transparent: true, opacity: 0.32, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });
  for (const [x1, x2, z1, z2] of flaechen) { const p = new THREE.Mesh(new THREE.PlaneGeometry(x2 - x1, z2 - z1).rotateX(-Math.PI / 2), hell); p.position.set((x1 + x2) / 2, 0.012, (z1 + z2) / 2); p.renderOrder = 2; o.add(p); }
  return o;
}

// Der Platz am Boden, solange der Aufzug noch nicht steht
function markierung() {
  const { b, t } = AUFZUG_PLATZ, m = 160, bild = document.createElement('canvas'), c = bild.getContext('2d');
  bild.width = b * m; bild.height = t * m;
  c.fillStyle = 'rgba(255,255,255,.22)'; c.fillRect(0, 0, bild.width, bild.height);
  c.strokeStyle = '#fff'; c.lineWidth = 16; c.setLineDash([46, 26]); c.strokeRect(10, 10, bild.width - 20, bild.height - 20);
  c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle';
  for (const [text, gross, y] of [[L('Platz für den'), 50, -62], [L('Aufzug'), 98, 26]]) { c.font = `700 ${gross}px "Zilla Slab", Georgia, serif`; c.fillText(text, bild.width / 2, bild.height / 2 + y); }
  const karte = new THREE.CanvasTexture(bild);
  karte.colorSpace = THREE.SRGBColorSpace; karte.anisotropy = 8;
  const o = new THREE.Mesh(new THREE.PlaneGeometry(b, t).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: karte, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }));
  o.position.set(AUFZUG_PLATZ.x - X, 0.02, AUFZUG_PLATZ.z - Z); o.renderOrder = 2;
  return o;
}

export function baueAufzug(traegerStoff) {
  const gruppe = new THREE.Group(), gebaut = {};
  gruppe.position.set(X, 0, Z);
  // Beim ersten Mal bauen, sonst nur zeigen
  const hole = (id, baue, wohin = gruppe) => { if (!gebaut[id]) { gebaut[id] = baue(); wohin.add(gebaut[id].g ?? gebaut[id]); } return gebaut[id]; };
  let stand = null, genauBuehne = 0;
  const genauOben = MITTEN.map(() => 0);
  function baueWerk() {
    const g = new THREE.Group(), felder = new THREE.InstancedMesh(schachtfeld(), stoff, FELDER), kopf = schachtkopf(), rad = scheibe(), k = new THREE.Group(), t = tafel(), tor = gitter(2 * KABINE.halb, 1.96), gewicht = modell([{ g: kasten(1.1, 0.7, 0.12), f: EISEN, p: [0, 0, 0] }, { g: kasten(1.16, 0.07, 0.14), f: ROT, p: [0, 0.3, 0] }, { g: kasten(1.16, 0.07, 0.14), f: ROT, p: [0, -0.3, 0] }]);
    felder.castShadow = felder.receiveShadow = true; felder.frustumCulled = false;
    tor.position.z = 0.985;
    k.add(kabine(), t.o, tor);
    const seil = () => { const o = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 1, 6).translate(0, 0.5, 0), new THREE.MeshLambertMaterial({ color: '#3d3b4a' })); return o; };
    const seil1 = seil(), seil2 = seil();
    seil1.position.z = 0.36 - 0.12; seil2.position.z = -0.12;
    rad.position.z = 0.06;
    gewicht.position.z = -0.12;
    const halte = HALTE.map((h) => haltestelle(h));
    g.add(felder, kopf, rad, k, seil1, seil2, gewicht, standschatten([[0, 0, 2.2, 2.2]]), ...halte.map((h) => h.g));
    return { g, felder, kopf, rad, k, t, tor, seil1, seil2, gewicht, halte, bis: -1 };
  }
  const m = new THREE.Matrix4();
  // Der Schacht reicht bis über den höchsten Halt. Das letzte Stück wächst mit
  function schacht(w, hoch) {
    if (w.bis === hoch) return;
    w.bis = hoch;
    const n = Math.min(FELDER, Math.ceil(hoch / FELD - 1e-6));
    for (let i = 0; i < n; i++) w.felder.setMatrixAt(i, m.makeScale(1, Math.min(1, (hoch - i * FELD) / FELD), 1).setPosition(0, i * FELD, 0));
    w.felder.count = n;
    w.felder.instanceMatrix.needsUpdate = true;
  }
  // Die Leitern der Bühne, von jeder Ebene eine je Pfeiler, im Schaft bis zu zwei je Ecke. Sie stehen nur, solange die Bühne dort hält und der Steg darüber schon da ist
  const LEITERN = GERUEST.filter((e) => e.leiter || e.leitern), baueLeiter = (t, grob) => { const teile = []; leiter(t, teile, grob); const o = modell(teile); o.position.set(-X, 0, -Z); return o; };
  // Im Schaft sieht die Bühne auf jeder Ebene gleich aus. Was sich dort ändert, wird immer neu gebaut und das alte weggeworfen
  const wechselnd = new Map();
  const holeNeu = (was, id, baue) => {
    const alt = wechselnd.get(was);
    if (alt?.id === id) return alt.o;
    if (alt) { gruppe.remove(alt.o); alt.o.traverse((x) => x.geometry?.dispose()); }
    const o = baue();
    gruppe.add(o); wechselnd.set(was, { id, o });
    return o;
  };
  let eng = 1, letzterRund = null; // wie weit der Rundgang unterwegs noch vom Turm weg ist
  return {
    gruppe,
    zeige(s, dt, station = null) {
      const neu = stand !== s, da = hatAufzug(s), weit = (y) => Math.hypot(Math.max(0, Math.abs(s.figur.x - X) - 5), s.figur.y - y, Math.max(0, Math.abs(s.figur.z - Z) - 5));
      stand = s;
      for (const o of Object.values(gebaut)) (o.g ?? o).visible = false;
      for (const { o } of wechselnd.values()) o.visible = false;
      if (kenntAufzug(s) && !da) {
        const o = hole('platz', markierung);
        o.visible = true;
        o.material.color.set(aufzugPlatzFrei(s) ? '#fff3cf' : '#ff5a36');
      }
      MITTEN.forEach((mitte, i) => {
        if (!etageFertig(s, i)) return;
        genauOben[i] = genauigkeit(weit(mitte.y), neu ? null : genauOben[i]);
        hole(`boden${i}-${genauOben[i] ? 1 : 0}`, () => mittenboden(mitte, genauOben[i])).visible = true;
        if (!da) { const o = hole(`loch${i}`, () => gelaender(UM_DEN_SCHACHT, 0)); o.position.y = mitte.y; o.visible = true; }
      });
      if (!da) return;
      const w = hole('werk', baueWerk), a = s.aufzug, hoch = (a.buehne || ETAGE_Y) + HINAUS, form = buehneForm(s);
      w.g.visible = true;
      schacht(w, hoch);
      w.kopf.position.y = hoch;
      w.rad.position.y = hoch + 0.3;
      w.rad.rotation.x = -a.y / 0.36;
      w.k.position.y = a.y;
      const dach = a.y + KABINE.hoch + 0.3, gewicht = Math.max(1, hoch - 0.9 - a.y);
      w.seil1.position.y = dach; w.seil1.scale.y = Math.max(0.01, hoch + 0.3 - dach);
      w.gewicht.position.y = gewicht;
      w.seil2.position.y = gewicht; w.seil2.scale.y = Math.max(0.01, hoch + 0.3 - gewicht);
      w.t.zeige(s, station);
      schiebe(w.tor, kabineSteht(s) ? 1 : 0, neu ? null : dt);
      HALTE.forEach(({ id }, i) => {
        const y = haltHoehe(s, id), h = w.halte[i];
        h.g.visible = y !== null;
        if (y === null) return;
        h.g.position.y = id === 'boden' ? 0 : y;
        schiebe(h.tor, istOffen(s, id) ? 1 : 0, neu ? null : dt);
      });
      hole('wasserrad', () => { const r = baueWasserrad(traegerStoff); r.g = r.gruppe; return r; }).g.visible = true;
      gebaut.wasserrad.zeige(s);
      if (!form || a.abgebaut) return; // die dritte Etage steht in spitze.js
      if ((s.bandbau || s.bau?.baute.art === 'sammel') && bodenHier(s) === 'buehne') { const o = hole('baufeld', baufeld); o.visible = true; o.position.y = a.buehne; }
      genauBuehne = genauigkeit(weit(a.buehne), neu ? null : genauBuehne);
      const ruht = !!buehneRuht(s), oben = form.stufe > UEBER, nr = `${Math.min(form.stufe, UEBER)}-${genauBuehne}`, grob = genauBuehne > 0;
      for (const e of LEITERN) leiternAuf(s, e).forEach((t, i) => {
        if (!stehtEbene(s, e.nr)) return;
        const id = `leiter-${e.nr}-${e.leitern?.indexOf(t) ?? 0}-${grob ? 1 : 0}`;
        (e.imSchaft ? holeNeu(`leiter-${e.pfeiler}-${i}`, id, () => baueLeiter(t, grob)) : hole(id, () => baueLeiter(t, grob))).visible = true;
      });
      // Eine Spur tiefer als die Stege, damit an den Kanten nichts flimmert
      const zaun = ruht ? form.seile : form.rand;
      for (const o of [hole(`buehne-${nr}`, () => buehne(form, genauBuehne)), oben && ruht ? holeNeu('seile', `${form.stufe}-${genauBuehne}`, () => gelaender(zaun, genauBuehne)) : hole(`seile-${ruht}-${nr}`, () => gelaender(zaun, genauBuehne))]) { o.visible = true; o.position.y = a.buehne - 0.015; }
      // Der Rundgang steigt mit und rückt dabei näher an den Turm
      const rund = rundgang(s);
      if (!rund) return;
      if (letzterRund !== rund.form) { eng = neu || !letzterRund ? 1 : letzterRund.innen / rund.form.innen; letzterRund = rund.form; }
      const o = holeNeu('rundgang', `${rund.form.k}-${genauBuehne}`, () => steg(rund.form, genauBuehne, form.halb)), enger = ruht ? 1 : THREE.MathUtils.lerp(eng, 1, Math.min(1, Math.max(0, 1 - (form.y - a.buehne) / HUB)));
      o.visible = true; o.position.y = rund.y - 0.015; o.scale.set(enger, 1, enger);
    },
  };
}
