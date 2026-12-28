// Die falsche Schlange vor der Baustelle: der Tisch vom Vorarbeiter mit seiner Kreidetafel und daneben das Kassenhäuschen der Weltausstellung, an dem niemand steht.
// Zu sehen nur in den Filmen am Anfang und am Ende (film.js), sonst ist hier nichts.

import { L } from '../daten/sprache.js';
import * as THREE from 'three';
import { kasten, modell, rolle } from './formen.js';
import { schreibeZahl } from './kreide.js';
import { EISEN2, HOLZ, HOLZ2, MESSING } from './stationen.js';
import { standschatten } from './stoffe.js';

// Der Vorarbeiter steht hinter dem Tisch, vorn steht, wer gerade dran ist, die anderen dahinter
export const TISCH = { x: 0.7, z: 9.9 }, CHEF = { x: 0.62, z: 9.22 }, PLATZ = (i) => ({ x: 0.7 + Math.sin(i * 2.1) * 0.06 * Math.min(i, 1), z: 10.82 + i * 0.68 }), KASSE = { x: -3.7, z: 10.1 };

const PAPIER = '#f4ead5', TINTE = '#38291f';
// Ein Schild mit mehreren Zeilen: [Text, Größe, Farbe]
export function tafel(b, h, zeilen, { grund = PAPIER, rand = '#43352e', px = 420 } = {}) {
  const bild = document.createElement('canvas'), c = bild.getContext('2d'), t = new THREE.CanvasTexture(bild);
  bild.width = b * px; bild.height = h * px;
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  const o = new THREE.Mesh(new THREE.PlaneGeometry(b, h), new THREE.MeshStandardMaterial({ map: t, roughness: 0.9, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: 0.16 }));
  o.receiveShadow = true;
  const male = (z) => {
    c.fillStyle = grund; c.fillRect(0, 0, bild.width, bild.height);
    if (rand) { c.strokeStyle = rand; c.lineWidth = px * 0.022; c.strokeRect(px * 0.02, px * 0.02, bild.width - px * 0.04, bild.height - px * 0.04); }
    c.textAlign = 'center'; c.textBaseline = 'middle';
    const hoch = z.reduce((n, [, g]) => n + g * 1.12, 0);
    let y = bild.height / 2 - (hoch * px) / 2;
    for (const [text, g, f = TINTE] of z) { c.font = `700 ${g * px}px "Zilla Slab", Georgia, serif`; c.fillStyle = f; c.fillText(text, bild.width / 2, y + g * px * 0.6, bild.width - px * 0.12); y += g * px * 1.12; }
    t.needsUpdate = true;
  };
  male(zeilen);
  return { o, male, c, t };
}

function tisch() {
  const g = new THREE.Group(), { x, z } = TISCH, teile = [{ g: kasten(1.05, 0.05, 0.46), f: HOLZ2, p: [x, 0.47, z] }, { g: kasten(0.98, 0.3, 0.05), f: HOLZ, p: [x, 0.3, z + 0.16] }];
  for (const a of [-0.46, 0.46]) for (const b of [-0.17, 0.17]) teile.push({ g: kasten(0.06, 0.46, 0.06), f: HOLZ2, p: [x + a, 0.23, z + b] });
  // Das dicke Buch mit den Nummern, Tintenfass und Feder
  teile.push({ g: kasten(0.36, 0.035, 0.25), f: '#7a3b30', p: [x - 0.14, 0.51, z - 0.03], r: [0, 0.08, 0] }, { g: kasten(0.165, 0.02, 0.225), f: '#fff6e0', p: [x - 0.228, 0.533, z - 0.022], r: [0, 0.08, 0.05] }, { g: kasten(0.165, 0.02, 0.225), f: '#f4ead5', p: [x - 0.055, 0.533, z - 0.036], r: [0, 0.08, -0.05] });
  teile.push({ g: rolle(0.034, 0.055, 9), f: EISEN2, p: [x + 0.4, 0.52, z - 0.06] }, { g: kasten(0.008, 0.15, 0.022), f: '#fff6e0', p: [x + 0.425, 0.6, z - 0.06], r: [0, 0.4, -0.5] });
  g.add(modell(teile), standschatten([[x, z, 1.05, 0.46]]));
  const { o } = tafel(0.72, 0.19, [[L('ARBEITER'), 0.125]]);
  o.position.set(x, 0.3, z + 0.187);
  g.add(o);
  return g;
}

// Die Kreidetafel daneben: „Nr. 73“
function nummernTafel() {
  const g = new THREE.Group(), B = 0.6, H = 0.44, { o, c, t } = tafel(B, H, [], { grund: '#2f3a36', rand: null, px: 900 }), teile = [{ g: kasten(B + 0.08, H + 0.08, 0.035), f: HOLZ, p: [0, 0.78, 0] }];
  for (const s of [-1, 1]) teile.push({ g: kasten(0.045, 1.02, 0.045), f: HOLZ2, p: [s * 0.27, 0.51, -0.05] });
  teile.push({ g: kasten(0.045, 0.98, 0.045), f: HOLZ2, p: [0, 0.48, -0.26], r: [-0.32, 0, 0] }, { g: kasten(B + 0.08, 0.03, 0.07), f: HOLZ2, p: [0, 0.55, 0.025] }, { g: rolle(0.011, 0.07, 6), f: '#fbf6ee', p: [0.12, 0.575, 0.035], r: [0, 0, Math.PI / 2] });
  o.position.set(0, 0.79, 0.0195);
  g.add(modell(teile), o, standschatten([[0, -0.12, 0.6, 0.4]]));
  g.position.set(TISCH.x + 1.02, 0, TISCH.z - 0.12); g.rotation.y = 0.12;
  let alt = '';
  return {
    g,
    schreibe(zahl, anteil = 1) {
      const id = `${zahl}|${anteil}`;
      if (id === alt) return;
      alt = id;
      const { width: b, height: h } = c.canvas;
      c.fillStyle = '#2f3a36'; c.fillRect(0, 0, b, h);
      for (let i = 0; i < 26; i++) { c.fillStyle = 'rgba(235, 235, 225, .035)'; c.beginPath(); c.ellipse((i * 173) % b, (i * 97) % h, 90, 22, i * 0.4, 0, 7); c.fill(); } // verwischte Reste
      c.fillStyle = 'rgba(244, 240, 228, .88)'; c.textAlign = 'left'; c.textBaseline = 'alphabetic'; c.font = `italic 700 ${h * 0.36}px "Zilla Slab", Georgia, serif`; c.fillText(L('Nr.'), b * 0.07, h * 0.7);
      schreibeZahl(c, zahl, [b * 0.44, h * 0.2, b * 0.205, h * 0.56], anteil);
      t.needsUpdate = true;
    },
  };
}

// Das Kassenhäuschen für die Weltausstellung mit einer ordentlich abgesperrten Bahn davor
function kasse() {
  const g = new THREE.Group(), { x, z } = KASSE, teile = [], ROT = '#b5532f', HELL = '#f4ead5';
  teile.push({ g: kasten(1.5, 0.62, 1), f: '#4f7690', m: 'holz', p: [x, 0.31, z] }, { g: kasten(1.62, 0.06, 0.3), f: HOLZ2, p: [x, 0.64, z + 0.5] }, { g: kasten(1.5, 0.78, 0.06), f: '#5f86a0', m: 'holz', p: [x, 1.0, z - 0.47] });
  for (const a of [-0.71, 0.71]) for (const b of [-0.46, 0.46]) teile.push({ g: kasten(0.08, 1.5, 0.08), f: HELL, m: 'holz', p: [x + a, 0.75, z + b] });
  for (let i = 0; i < 8; i++) { const a = x - 0.84 + i * 0.24, f = i % 2 ? HELL : ROT; teile.push({ g: kasten(0.241, 0.045, 1.42), f, p: [a, 1.62, z + 0.08], r: [0.2, 0, 0] }, { g: kasten(0.241, 0.13, 0.03), f, p: [a, 1.42, z + 0.78] }); }
  // Pfosten mit Seilen: eine Bahn, vorn offen
  const pfosten = [];
  for (const s of [-0.52, 0.52]) for (let i = 0; i < 4; i++) { const px = x + s, pz = z + 1.35 + i * 1.25; pfosten.push([px, pz]); teile.push({ g: rolle(0.022, 0.56, 8), f: MESSING, p: [px, 0.28, pz] }, { g: rolle(0.09, 0.03, 12), f: MESSING, p: [px, 0.015, pz] }, { g: new THREE.SphereGeometry(0.036, 8, 6), f: MESSING, p: [px, 0.585, pz] }); if (i) for (const h of [0, 1]) teile.push({ g: rolle(0.018, 0.645, 6), f: '#a63a30', m: 'glatt', p: [px, 0.465, pz - 1.25 + 0.3125 + h * 0.625], r: [Math.PI / 2 + (h ? -0.2 : 0.2), 0, 0] }); }
  g.add(modell(teile), standschatten([[x, z, 1.5, 1], ...pfosten.map(([a, b]) => [a, b, 0.12, 0.12])]));
  const brett = tafel(1.9, 0.5, [[L('WELTAUSSTELLUNG'), 0.19], ['1889', 0.17, '#a63a30']], { px: 360 });
  brett.o.position.set(x, 1.93, z + 0.62);
  const zettel = tafel(0.98, 0.5, [[L('Geschlossen'), 0.15, '#a63a30'], [L('bis 1889'), 0.13]]);
  zettel.o.position.set(x, 0.98, z + 0.36);
  g.add(brett.o, modell([{ g: kasten(1.98, 0.58, 0.04), f: HOLZ2, p: [x, 1.93, z + 0.59] }, { g: kasten(0.06, 0.4, 0.06), f: HOLZ2, p: [x - 0.7, 1.7, z + 0.52] }, { g: kasten(0.06, 0.4, 0.06), f: HOLZ2, p: [x + 0.7, 1.7, z + 0.52] }, { g: kasten(1.36, 0.72, 0.03), f: '#7d9db3', m: 'holz', p: [x, 0.99, z + 0.335] }]), zettel.o);
  return { g, zettel };
}

export function baueSchlange() {
  const gruppe = new THREE.Group(), nummer = nummernTafel(), k = kasse();
  gruppe.add(tisch(), nummer.g, k.g);
  let alt = null;
  return {
    gruppe, nummer: nummer.schreibe,
    // Ist die Weltausstellung schon offen?
    offen(ja) { if (ja === alt) return; alt = ja; k.zettel.male(ja ? [[L('Eintritt'), 0.17, '#4f7a3a'], [L('hier anstellen'), 0.12]] : [[L('Geschlossen'), 0.16, '#a63a30'], [L('bis 1889'), 0.13]]); },
  };
}

// Ein Koffer zum Tragen. Der Griff ist oben in der Mitte, dort hält ihn die Hand
export function koffer(farbe = '#94622f') {
  const B = 0.27, H = 0.18, T = 0.09, y = -H / 2 - 0.035;
  return modell([
    { g: kasten(T, H, B), f: farbe, m: 'leder', p: [0, y, 0] }, ...[-0.07, 0.07].map((z) => ({ g: kasten(T + 0.008, H + 0.008, 0.022), f: '#5a3a22', m: 'leder', p: [0, y, z] })),
    ...[-1, 1].flatMap((a) => [-1, 1].map((b) => ({ g: kasten(T + 0.01, 0.035, 0.035), f: MESSING, p: [0, y + a * (H / 2 - 0.016), b * (B / 2 - 0.016)] }))),
    { g: new THREE.TorusGeometry(0.036, 0.009, 5, 10, Math.PI), f: '#5a3a22', m: 'leder', p: [0, -0.034, 0], r: [0, Math.PI / 2, 0] },
  ]);
}
