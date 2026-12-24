// Was man selbst hinstellt: Formen und Maschinen. Dazu der Umriss beim Hinstellen.

import * as THREE from 'three';
import { BAUARTEN } from '../daten/baustelle.js';
import { ANFANG } from '../daten/werte.js';
import { wegeVonArm } from '../regeln/transport.js';
import { greifarm } from './baender.js';
import { kasten, rolle, modell, zahnrad, stoffEisen } from './formen.js';
import { glut, hof, schein, standschatten } from './stoffe.js';
import { EISEN, EISEN2, HOLZ, HOLZ2, MESSING } from './stationen.js';

const KUPFER = '#c07a4f', GRUEN = '#5f7f6a';

const FORMSAND = '#a98a5c', MULDE = '#7d6340';
function form() {
  const g = new THREE.Group();
  const teile = [
    { g: kasten(1.48, 0.08, 0.68), f: HOLZ2, p: [0, 0.05, 0] },
    { g: kasten(1.5, 0.24, 0.09), f: HOLZ, p: [0, 0.18, 0.305] },
    { g: kasten(1.5, 0.24, 0.09), f: HOLZ, p: [0, 0.18, -0.305] },
    { g: kasten(0.1, 0.23, 0.52), f: HOLZ, p: [-0.68, 0.18, 0] },
    { g: kasten(0.1, 0.23, 0.52), f: HOLZ, p: [0.68, 0.18, 0] },
    // Formsand mit dem Abdruck für das Eisen
    { g: kasten(0.8, 0.05, 0.44), f: MULDE, m: 'sand', p: [0, 0.115, 0] },
    { g: kasten(1.26, 0.16, 0.06), f: FORMSAND, m: 'sand', p: [0, 0.17, 0.233] },
    { g: kasten(1.26, 0.16, 0.06), f: FORMSAND, m: 'sand', p: [0, 0.17, -0.233] },
    { g: kasten(0.24, 0.158, 0.41), f: FORMSAND, m: 'sand', p: [-0.51, 0.17, 0] },
    { g: kasten(0.24, 0.158, 0.41), f: FORMSAND, m: 'sand', p: [0.51, 0.17, 0] },
  ];
  // Eisenwinkel halten die Ecken, Zwingen die langen Bretter. Der Sand bleibt frei
  for (const x of [-1, 1]) for (const z of [-1, 1]) {
    teile.push({ g: kasten(0.12, 0.2, 0.014), f: EISEN, p: [x * 0.69, 0.18, z * 0.355] }, { g: kasten(0.014, 0.2, 0.12), f: EISEN, p: [x * 0.754, 0.18, z * 0.3] });
    teile.push({ g: kasten(0.06, 0.27, 0.016), f: EISEN2, p: [x * 0.36, 0.17, z * 0.356] }, { g: kasten(0.06, 0.016, 0.13), f: EISEN2, p: [x * 0.36, 0.307, z * 0.3] });
  }
  for (const x of [-1, 1]) teile.push({ g: new THREE.TorusGeometry(0.055, 0.011, 6, 14), f: EISEN2, p: [x * 0.768, 0.17, 0], r: [0, Math.PI / 2, 0] });
  g.add(modell(teile), standschatten([[0, 0, 1.5, 0.7]]));
  const stoffHeiss = glut();
  const eisen = new THREE.Mesh(kasten(0.76, 0.14, 0.4), stoffHeiss), licht = schein(2.6, 1.8), dunst = hof(1.25);
  eisen.position.y = 0.21;
  eisen.castShadow = true;
  dunst.position.y = 0.36;
  g.add(eisen, licht, dunst);
  return {
    gruppe: g,
    zeige(b) {
      const heiss = b.zustand === 'kuehlt' ? 0.18 + 0.82 * Math.min(1, b.rest / (b.dauer ?? ANFANG.abkuehlen)) : 0.12;
      eisen.visible = b.zustand !== undefined && b.zustand !== 'leer';
      stoffHeiss.userData.heiss(heiss);
      licht.visible = dunst.visible = eisen.visible && heiss > 0.2;
      licht.material.opacity = (heiss - 0.18) * 0.55;
      dunst.material.opacity = (heiss - 0.18) * 0.42;
    },
  };
}

// Kleine Dampfmaschine: Kessel, Schornstein, Schwungrad. Beide Maschinen sind so gebaut.
function dampfmaschine({ breite, kessel, farbe, raeder }) {
  const g = new THREE.Group(), b = breite / 2;
  g.add(modell([
    { g: kasten(breite, 0.12, 0.9), f: HOLZ2, p: [0, 0.06, 0] },
    { g: kasten(breite - 0.1, 0.1, 0.12), f: EISEN2, p: [0, 0.17, 0.3] },
    { g: kasten(breite - 0.1, 0.1, 0.12), f: EISEN2, p: [0, 0.17, -0.3] },
    { g: rolle(0.27, kessel, 18), f: farbe, r: [0, 0, Math.PI / 2], p: [0, 0.52, -0.08] },
    { g: rolle(0.285, 0.05, 18), f: MESSING, r: [0, 0, Math.PI / 2], p: [-kessel * 0.32, 0.52, -0.08] },
    { g: rolle(0.285, 0.05, 18), f: MESSING, r: [0, 0, Math.PI / 2], p: [kessel * 0.32, 0.52, -0.08] },
    { g: kasten(0.09, 0.2, 0.42), f: EISEN2, p: [-kessel * 0.32, 0.24, -0.08] }, { g: kasten(0.09, 0.2, 0.42), f: EISEN2, p: [kessel * 0.32, 0.24, -0.08] },
    { g: rolle(0.085, 0.03, 14), f: MESSING, r: [Math.PI / 2, 0, 0], p: [b - 0.28, 0.96, -0.05] }, { g: rolle(0.07, 0.034, 14), f: '#f4ead5', r: [Math.PI / 2, 0, 0], p: [b - 0.28, 0.96, -0.047] }, // Druckmesser
    { g: rolle(0.075, 0.6, 8), f: EISEN, p: [-b + 0.24, 1.0, -0.08] },
    { g: rolle(0.09, 0.08, 8, 0.12), f: EISEN2, p: [-b + 0.24, 1.32, -0.08] },
    { g: rolle(0.05, 0.12, 8), f: MESSING, p: [b - 0.28, 0.84, -0.08] },
  ], stoffEisen));
  const drehen = raeder.map((x) => {
    const halter = modell([{ g: zahnrad(0.225, 14, 0.07), f: '#6f6d7c' }, { g: rolle(0.045, 0.1, 10), f: MESSING, r: [Math.PI / 2, 0, 0] }], stoffEisen);
    halter.position.set(x, 0.5, 0.36);
    g.add(halter);
    return halter;
  });
  const kolben = modell([{ g: kasten(0.34, 0.06, 0.06), f: '#c9c7d6' }, { g: rolle(0.05, 0.08, 8), f: MESSING, r: [Math.PI / 2, 0, 0], p: [0.16, 0, 0] }], stoffEisen);
  kolben.position.set(0, 0.5, 0.45);
  g.add(kolben);
  g.add(standschatten([[0, 0, breite, 0.9]]));
  let w = 0;
  return {
    gruppe: g,
    rauch: new THREE.Vector3(-b + 0.24, 1.4, -0.08),
    zeige(_, laeuft, dt) {
      if (laeuft) w += dt * 5;
      drehen.forEach((d, i) => { d.rotation.z = i ? -w - 0.3 : w; });
      kolben.position.x = Math.sin(w) * 0.12;
    },
  };
}

// Balken in der Welt, der sich immer zur Kamera dreht
const HINTEN = new THREE.MeshBasicMaterial({ color: '#43352e', fog: false }), FUELLUNG = new THREE.MeshBasicMaterial({ color: '#ffb347', fog: false });
export function weltBalken() {
  const g = new THREE.Group(), geo = new THREE.PlaneGeometry(1, 1);
  const hinten = new THREE.Mesh(geo, HINTEN), vorn = new THREE.Mesh(geo, FUELLUNG);
  hinten.scale.set(0.66, 0.11, 1);
  vorn.position.z = 0.01;
  g.add(hinten, vorn);
  g.visible = false;
  return {
    gruppe: g,
    // abhier: Näher als so viele Meter ist er weg, dann steht die Zeit ja unten im Bild
    zeige(w, kamera, abhier = 0) {
      const weit = g.position.distanceTo(kamera.position);
      g.visible = w > 0 && weit > abhier;
      if (!g.visible) return;
      g.scale.setScalar(THREE.MathUtils.clamp(weit / 4, 0.5, 1.4));
      vorn.scale.set(Math.max(0.001, 0.62 * w), 0.07, 1);
      vorn.position.x = -0.31 * (1 - w);
      g.quaternion.copy(kamera.quaternion);
    },
  };
}

export function baueBauten(waren) {
  const gruppe = new THREE.Group(), steht = new Map();
  const NEU = {
    form,
    ruehrmaschine: () => dampfmaschine({ breite: 0.9, kessel: 0.6, farbe: KUPFER, raeder: [0.1] }),
    walzmotor: () => dampfmaschine({ breite: 1.3, kessel: 0.95, farbe: GRUEN, raeder: [-0.2, 0.22] }),
    greifarm: () => greifarm(waren),
  };
  // Umriss: das echte Modell, durchsichtig in Grün oder Rot
  const gut = new THREE.MeshBasicMaterial({ color: '#6fbf4a', transparent: true, opacity: 0.55, depthWrite: false });
  const schlecht = new THREE.MeshBasicMaterial({ color: '#d5452c', transparent: true, opacity: 0.5, depthWrite: false });
  const umrisse = Object.fromEntries(Object.keys(BAUARTEN).map((art) => {
    const o = NEU[art]();
    o.zeige({}, false, 0);
    const huelle = new THREE.Group(), m = BAUARTEN[art];
    const platte = new THREE.Mesh(new THREE.PlaneGeometry(m.b + 0.1, m.t + 0.1).rotateX(-Math.PI / 2), gut);
    platte.position.y = 0.03;
    huelle.add(o.gruppe, platte);
    huelle.visible = false;
    gruppe.add(huelle);
    return [art, huelle];
  }));
  const rauchOrt = new THREE.Vector3();
  // Hilfslinien am Boden: woran sich eine Form beim Hinstellen ausrichtet
  const linien = [0, 1].map(() => { const l = new THREE.Mesh(new THREE.BoxGeometry(1, 0.012, 1), new THREE.MeshBasicMaterial({ color: '#fffdf5' })); l.visible = false; gruppe.add(l); return l; });

  return {
    gruppe,
    // ort: wohin man gerade zielt, oder null. rauch(p): Rauchwolke an dieser Stelle
    zeige(s, dt, { ort, kamera, laeuft, rauch }) {
      for (const [id, m] of steht) if (!s.bauten.includes(m.baute)) { gruppe.remove(m.gruppe, m.balken.gruppe); steht.delete(id); }
      for (const b of s.bauten) {
        let m = steht.get(b.id);
        if (!m || m.baute !== b) {
          if (m) gruppe.remove(m.gruppe, m.balken.gruppe);
          m = { ...NEU[b.art](), baute: b, balken: weltBalken() };
          gruppe.add(m.gruppe, m.balken.gruppe);
          steht.set(b.id, m);
        }
        m.gruppe.position.set(b.x, 0, b.z);
        m.gruppe.rotation.y = b.dreh ? Math.PI / 2 : 0;
        const an = !!laeuft[b.art];
        m.zeige(b, an, dt, b.art === 'greifarm' ? wegeVonArm(s, b) : undefined);
        if (an && m.rauch) rauch(rauchOrt.copy(m.rauch).applyMatrix4(m.gruppe.matrixWorld), b.id);
        m.balken.gruppe.position.set(b.x, 0.62, b.z);
        m.balken.zeige(b.zustand === 'kuehlt' ? 1 - b.rest / (b.dauer ?? ANFANG.abkuehlen) + 0.001 : 0, kamera);
      }
      linien.forEach((l, i) => {
        const linie = ort?.linien?.[i];
        l.visible = !!linie;
        if (!linie) return;
        const [[x1, z1], [x2, z2]] = linie;
        l.position.set((x1 + x2) / 2, 0.035, (z1 + z2) / 2);
        l.scale.set(Math.max(0.06, x2 - x1), 1, Math.max(0.06, z2 - z1));
      });
      for (const [art, o] of Object.entries(umrisse)) {
        o.visible = !!ort && s.bau?.baute.art === art;
        if (!o.visible) continue;
        o.position.set(ort.x, 0, ort.z);
        o.rotation.y = s.bau.dreh ? Math.PI / 2 : 0;
        const stoff = ort.passt ? gut : schlecht;
        o.traverse((k) => { if (k.isInstancedMesh) k.visible = false; else if (k.isMesh) { k.material = stoff; k.castShadow = false; } });
      }
    },
  };
}

