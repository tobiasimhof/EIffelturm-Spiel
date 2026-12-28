// Die Spitze in 3D: der Boden der dritten Etage, die Galerien um die Kuppel, die Treppe ohne Zaun und ganz am Ende die Fahne. Maße: daten/spitze.js.
// Die Träger selbst zeichnet turm.js. Gebaut wird jedes Stockwerk erst, wenn man es zum ersten Mal braucht

import * as THREE from 'three';
import { DRITTE } from '../daten/aufzug.js';
import { TURM_MITTE } from '../daten/baustelle.js';
import { STOCK } from '../daten/spitze.js';
import { SPITZE } from '../daten/turm.js';
import { stockBis } from '../regeln/spitze.js';
import { fertig } from '../regeln/turmbau.js';
import { modell, zufallsquelle } from './formen.js';
import { balken, belag, leiter, seile } from './geruest.js';
import { HOLZ, HOLZ2 } from './stationen.js';
import { genauigkeit } from './traeger.js';

const { x: X, z: Z } = TURM_MITTE, Y = SPITZE.y, ROT = '#b5532f', { bogen } = SPITZE;

// Der Boden der Etage mit rotem Rand und Geländer
function etage(stufe) {
  const teile = [], z = zufallsquelle(131), r = SPITZE.halb;
  for (const f of DRITTE.flaechen) belag({ ...f, y: Y }, z, teile, stufe > 0);
  seile({ seile: DRITTE.seile.map((s) => ({ ...s, y: Y, schraeg: 0 })) }, teile, stufe > 0);
  for (const s of [-1, 1]) teile.push(balken([X + s * r, Y - 0.14, Z - r - 0.05], [X + s * r, Y - 0.14, Z + r + 0.05], 0.13, ROT), balken([X - r - 0.05, Y - 0.14, Z + s * r], [X + r + 0.05, Y - 0.14, Z + s * r], 0.13, ROT));
  return modell(teile);
}

// Eine Galerie mit der Stiege dorthin. Sie stützt sich schräg auf die Kuppel
function galerie(k, stufe) {
  const teile = [], z = zufallsquelle(140 + k), { h, flaechen, stufen, leitern, weg } = STOCK[k], grob = stufe > 0, unten = STOCK[k - 1].h;
  for (const f of flaechen) belag(f, z, teile, grob);
  for (const f of stufen) teile.push(...stufenBrett(f));
  for (const l of leitern) leiter(l, teile, grob);
  // Zwei Wangen tragen die Stufen. Die Treppe liegt längs auf z oder auf x
  if (stufen.length) {
    const [a, b] = [stufen[0], stufen.at(-1)], laengs = Math.abs(weg[1].z - weg[0].z) > Math.abs(weg[1].x - weg[0].x), mitte = (f) => [(f.x1 + f.x2) / 2, (f.z1 + f.z2) / 2];
    for (const s of [-1, 1]) {
      const an = (f, y) => { const [mx, mz] = mitte(f); return laengs ? [mx + s * ((f.x2 - f.x1) / 2 - 0.05), y, mz] : [mx, y, mz + s * ((f.z2 - f.z1) / 2 - 0.05)]; };
      teile.push(balken(an(a, a.y - 0.13), an(b, b.y - 0.13), 0.09, HOLZ));
    }
  }
  // Streben von den Bögen nach außen. Ganz oben sitzt sie auf der Laterne
  if (!grob) {
    const aussen = k === 1 ? 2.75 : k === 2 ? 1.6 : 1.15, tief = k === 1 ? 0.7 : 0.55, innen = k === 3 ? 0.55 : bogen(Math.min(4.7, h - tief)) - 0.05;
    for (const s of [-1, 1]) for (const q of [-1, 1]) teile.push(balken([X + s * innen, Y + h - tief, Z + q * innen], [X + s * aussen, Y + h - 0.12, Z + q * aussen], 0.075, HOLZ2));
    // Unter dem Absatz der zweiten Treppe steht noch eine Stütze
    if (k === 2) teile.push(balken([X - 1.72, Y + unten, Z - 2.7], [X - 1.72, Y + h - 0.1, Z - 2.7], 0.09, HOLZ), balken([X - 1.4, Y + unten, Z - 2.7], [X - 1.4, Y + h - 0.1, Z - 2.7], 0.09, HOLZ));
  }
  return modell(teile);
}
const stufenBrett = (f) => { const teile = []; belag({ ...f }, () => 0.5, teile, true); return teile; };

// Die Fahne, 7,5 Meter breit. Sie weht: Jede Spalte schwingt ein wenig später als die davor
const BREIT = 2.4, HOCH = 1.44, SPALTEN = 18, HISSEN = 6; // Sekunden, bis sie oben ist
function fahne() {
  const g = new THREE.PlaneGeometry(BREIT, HOCH, SPALTEN, 4).translate(BREIT / 2, -HOCH / 2, 0).toNonIndexed(), p = g.attributes.position, farben = new Float32Array(p.count * 3), c = new THREE.Color();
  for (let i = 0; i < p.count; i += 3) {
    const mitte = (p.getX(i) + p.getX(i + 1) + p.getX(i + 2)) / 3;
    c.set(mitte < BREIT / 3 ? '#24408e' : mitte < (2 * BREIT) / 3 ? '#f6f2ea' : '#c9352b');
    for (let j = 0; j < 3; j++) c.toArray(farben, (i + j) * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(farben, 3));
  const o = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, side: THREE.DoubleSide })), ruhe = p.array.slice();
  o.castShadow = true; o.frustumCulled = false;
  return {
    o,
    wehe(zeit) {
      for (let i = 0; i < p.count; i++) { const x = ruhe[i * 3], w = x / BREIT; p.setXYZ(i, x * (1 - 0.03 * w), ruhe[i * 3 + 1] - 0.12 * w * w + Math.sin(zeit * 3.1 - x * 2.2) * 0.03 * w, Math.sin(zeit * 4.2 - x * 2.9) * 0.2 * w); }
      p.needsUpdate = true;
      g.computeVertexNormals();
    },
  };
}

export function baueSpitze() {
  const gruppe = new THREE.Group(), gebaut = {};
  const hole = (id, baue) => { if (!gebaut[id]) { gebaut[id] = baue(); gruppe.add(gebaut[id].o ?? gebaut[id]); } return gebaut[id]; };
  let stand = null, genau = 0, zeit = 0, gehisst = 0;
  return {
    gruppe,
    hisse() { gehisst = 0.4; }, // im Film am Ende steigt sie noch einmal, das letzte Stück
    zeige(s, dt) {
      const neu = stand !== s;
      stand = s; zeit += dt;
      for (const o of Object.values(gebaut)) (o.o ?? o).visible = false;
      if (!s.aufzug.abgebaut) { gehisst = 0; return; }
      genau = genauigkeit(Math.hypot(Math.max(0, Math.abs(s.figur.x - X) - 3), s.figur.y - Y, Math.max(0, Math.abs(s.figur.z - Z) - 3)), neu ? null : genau);
      hole(`etage-${genau}`, () => etage(genau)).visible = true;
      for (let k = 1; k <= stockBis(s); k++) hole(`galerie-${k}-${genau}`, () => galerie(k, genau)).visible = true;
      // Sitzt der letzte Träger, steigt die Fahne am Mast hinauf
      if (!fertig(s)) { gehisst = 0; return; }
      gehisst = neu ? 1 : Math.min(1, gehisst + dt / HISSEN);
      const f = hole('fahne', fahne), unten = Y + STOCK[3].h + 1.9, oben = Y + SPITZE.mast - 0.06, w = gehisst * gehisst * (3 - 2 * gehisst);
      f.o.visible = true;
      f.o.position.set(X + 0.05, unten + (oben - unten) * w, Z);
      f.o.rotation.y = -0.5 + Math.sin(zeit * 0.35) * 0.12;
      f.wehe(zeit);
    },
  };
}
