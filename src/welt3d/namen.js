// Die 72 Namen außen unter der ersten Etage, 18 auf jeder Seite, in goldenen Buchstaben wie am echten Turm. Sie stehen dort, sobald die Etage fertig ist.
// Wer das Ende gesehen hat, findet vorn in der Mitte darunter noch eine 73, mit Kreide geschrieben.

import * as THREE from 'three';
import { TURM_MITTE as M } from '../daten/baustelle.js';
import { NAMEN } from '../daten/geschichte.js';
import { GERUEST, ebeneNr } from '../daten/geruest.js';
import { ETAGE } from '../daten/turm.js';
import { etageFertig } from '../regeln/turmbau.js';
import { kasten, modell, stoffEisen } from './formen.js';
import { schreibeZahl } from './kreide.js';

const VOR = GERUEST[ebeneNr(0, 8)].aussen.z2 - M.z + 0.03; // so weit vor der Turmmitte hängt das Blech, außen am Rand der Etage
const HOCH = 0.66, OBEN = ETAGE.y - 0.1, BREIT = 2 * VOR, JE = BREIT / 18, MITTE = OBEN - HOCH / 2;
export const FRIES = { z: M.z + VOR + 0.05, y: MITTE, je: JE, tafel: OBEN - HOCH - 0.43 }; // für die Kamera im Film. tafel: Mitte der Kreidetafel
const SEITEN = [['vorn', 0], ['rechts', Math.PI / 2], ['hinten', Math.PI], ['links', -Math.PI / 2]];
const EISEN = '#6f4638', EISEN2 = '#8a5a48';

// Ein Bild für alle vier Seiten: acht Zeilen mit je neun Namen
const PB = 4096, PH = 1024, ZEILE = PH / 8, FELD = PB / 9;
function malNamen() {
  const b = document.createElement('canvas'), c = b.getContext('2d');
  b.width = PB; b.height = PH;
  c.fillStyle = '#5b382c'; c.fillRect(0, 0, PB, PH);
  c.textAlign = 'center'; c.textBaseline = 'middle';
  SEITEN.forEach(([seite], s) => NAMEN[seite].forEach((name, i) => {
    const x = (i % 9) * FELD, y = (s * 2 + Math.floor(i / 9)) * ZEILE, t = name.toUpperCase();
    // Ein flacher Rahmen je Name
    c.strokeStyle = 'rgba(30, 14, 8, .55)'; c.lineWidth = 5; c.strokeRect(x + 15, y + 13, FELD - 30, ZEILE - 26);
    c.strokeStyle = 'rgba(214, 160, 120, .28)'; c.lineWidth = 2; c.strokeRect(x + 19, y + 17, FELD - 38, ZEILE - 34);
    c.font = '700 74px "Zilla Slab", Georgia, serif'; c.letterSpacing = '5px';
    // Erhaben: unten rechts Schatten, oben links Licht
    for (const [dx, dy, f] of [[5, 6, 'rgba(24, 10, 4, .8)'], [2.5, 3, '#7a4d12'], [-1.5, -1.5, '#ffeeb4'], [0, 0, '#dda436']]) { c.fillStyle = f; c.fillText(t, x + FELD / 2 + dx, y + ZEILE / 2 + 5 + dy, FELD - 66); }
  }));
  const t = new THREE.CanvasTexture(b);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}

// Eine Seite: zwei Hälften mit Namen, oben und unten eine Leiste, dazwischen schmale Stege
function seite(nr, stoffNamen) {
  const g = new THREE.Group(), teile = [];
  for (const h of [0, 1]) {
    const p = new THREE.PlaneGeometry(BREIT / 2, HOCH), uv = p.attributes.uv, zeile = nr * 2 + h;
    for (let i = 0; i < uv.count; i++) uv.setY(i, 1 - (zeile + 1 - uv.getY(i)) / 8);
    const o = new THREE.Mesh(p, stoffNamen);
    o.position.set((h - 0.5) * (BREIT / 2), MITTE, VOR + 0.032);
    o.receiveShadow = true;
    g.add(o);
  }
  teile.push({ g: kasten(BREIT, HOCH, 0.05), f: EISEN, p: [0, MITTE, VOR] });
  for (const [y, dick, vor] of [[OBEN, 0.07, 0.13], [OBEN - HOCH, 0.055, 0.1]]) teile.push({ g: kasten(BREIT + vor, dick, vor), f: EISEN2, p: [0, y, VOR + 0.02] });
  for (let i = 0; i <= 18; i++) teile.push({ g: kasten(0.045, HOCH, 0.075), f: EISEN2, p: [-BREIT / 2 + i * JE, MITTE, VOR + 0.02] });
  g.add(modell(teile, stoffEisen));
  return g;
}

function kreidetafel() {
  const b = document.createElement('canvas'), c = b.getContext('2d'), g = new THREE.Group(), B = 1.36, H = 0.62;
  b.width = 1024; b.height = Math.round((1024 * H) / B);
  const t = new THREE.CanvasTexture(b);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  const o = new THREE.Mesh(new THREE.PlaneGeometry(B, H), new THREE.MeshStandardMaterial({ map: t, roughness: 0.85 }));
  o.position.set(0, FRIES.tafel, VOR + 0.032); o.receiveShadow = true;
  g.add(o, modell([
    { g: kasten(B, H, 0.05), f: EISEN, p: [0, FRIES.tafel, VOR] },
    ...[-1, 1].map((s) => ({ g: kasten(0.05, 0.2, 0.04), f: EISEN2, p: [s * B * 0.36, OBEN - HOCH - 0.06, VOR] })),
    ...[-1, 1].map((s) => ({ g: kasten(B + 0.06, 0.045, 0.08), f: EISEN2, p: [0, FRIES.tafel + (s * H) / 2, VOR + 0.01] })), ...[-1, 1].map((s) => ({ g: kasten(0.045, H, 0.08), f: EISEN2, p: [(s * B) / 2, FRIES.tafel, VOR + 0.01] })),
  ], stoffEisen));
  let alt = -1;
  return {
    g,
    // anteil: So weit ist die Zahl schon geschrieben
    schreibe(anteil) {
      if (anteil === alt) return;
      alt = anteil;
      c.fillStyle = '#5b382c'; c.fillRect(0, 0, b.width, b.height);
      for (let i = 0; i < 40; i++) { c.fillStyle = i % 2 ? 'rgba(120, 76, 56, .10)' : 'rgba(40, 20, 12, .10)'; c.beginPath(); c.ellipse((i * 397) % b.width, (i * 211) % b.height, 60 + (i * 37) % 90, 14 + (i * 13) % 30, i, 0, 7); c.fill(); }
      if (anteil > 0) schreibeZahl(c, 73, [330, 88, 170, 290], anteil);
      t.needsUpdate = true;
    },
  };
}

export function baueNamen() {
  const gruppe = new THREE.Group();
  gruppe.position.set(M.x, 0, M.z);
  let schilder = null, tafel = null;
  return {
    gruppe,
    // kreide: im Film, wie weit die 73 schon geschrieben ist. Sonst steht sie da, sobald man das Ende gesehen hat
    zeige(s, kreide = s.ende ? 1 : null) {
      const da = etageFertig(s);
      if (da && !schilder) {
        // Auch im Schatten schimmert das Gold ein wenig
        const stoff = new THREE.MeshStandardMaterial({ map: malNamen(), roughness: 0.55, metalness: 0.1, emissive: '#ffffff', emissiveIntensity: 0.22 });
        stoff.emissiveMap = stoff.map;
        schilder = SEITEN.map(([, w], i) => { const o = seite(i, stoff); o.rotation.y = w; return o; });
        gruppe.add(...schilder);
      }
      if (schilder) for (const o of schilder) o.visible = da;
      const mit = da && kreide !== null;
      if (mit && !tafel) { tafel = kreidetafel(); gruppe.add(tafel.g); }
      if (tafel) tafel.g.visible = mit;
      if (mit) tafel.schreibe(kreide);
    },
  };
}
