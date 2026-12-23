// Was man selbst hinstellt: Formen und Maschinen. Dazu der Umriss beim Hinstellen.

import * as THREE from 'three';
import { BAUARTEN } from '../daten/baustelle.js';
import { ANFANG } from '../daten/werte.js';
import { wegeVonArm } from '../regeln/transport.js';
import { greifarm } from './baender.js';
import { kasten, rolle, modell, glut, stoffEisen } from './formen.js';
import { EISEN, EISEN2, HOLZ, HOLZ2, MESSING } from './stationen.js';

const KUPFER = '#c07a4f', GRUEN = '#5f7f6a';

function form() {
  const g = new THREE.Group();
  g.add(modell([
    { g: kasten(1.5, 0.1, 0.7), f: HOLZ2, p: [0, 0.05, 0] },
    { g: kasten(1.5, 0.24, 0.12), f: HOLZ, p: [0, 0.18, 0.29] },
    { g: kasten(1.5, 0.24, 0.12), f: HOLZ, p: [0, 0.18, -0.29] },
    { g: kasten(0.2, 0.24, 0.5), f: HOLZ, p: [-0.65, 0.18, 0] },
    { g: kasten(0.2, 0.24, 0.5), f: HOLZ, p: [0.65, 0.18, 0] },
    { g: kasten(1.1, 0.06, 0.46), f: '#c9a873', p: [0, 0.12, 0] },
    { g: kasten(0.06, 0.28, 0.76), f: EISEN, p: [-0.42, 0.17, 0] },
    { g: kasten(0.06, 0.28, 0.76), f: EISEN, p: [0.42, 0.17, 0] },
  ]));
  const stoffHeiss = glut();
  const eisen = new THREE.Mesh(kasten(0.76, 0.15, 0.4), stoffHeiss);
  eisen.position.y = 0.225;
  eisen.castShadow = true;
  g.add(eisen);
  return {
    gruppe: g,
    zeige(b) {
      eisen.visible = b.zustand !== undefined && b.zustand !== 'leer';
      stoffHeiss.userData.heiss(b.zustand === 'kuehlt' ? 0.18 + 0.82 * Math.min(1, b.rest / (b.dauer ?? ANFANG.abkuehlen)) : 0.12);
    },
  };
}

// Kleine Dampfmaschine: Kessel, Schornstein, Schwungrad. Beide Maschinen sind so gebaut.
function dampfmaschine({ breite, kessel, farbe, raeder, zahnrad }) {
  const g = new THREE.Group(), b = breite / 2;
  g.add(modell([
    { g: kasten(breite, 0.12, 0.9), f: HOLZ2, p: [0, 0.06, 0] },
    { g: kasten(breite - 0.1, 0.1, 0.12), f: EISEN2, p: [0, 0.17, 0.3] },
    { g: kasten(breite - 0.1, 0.1, 0.12), f: EISEN2, p: [0, 0.17, -0.3] },
    { g: rolle(0.27, kessel, 10), f: farbe, r: [0, 0, Math.PI / 2], p: [0, 0.52, -0.08] },
    { g: rolle(0.285, 0.05, 10), f: MESSING, r: [0, 0, Math.PI / 2], p: [-kessel * 0.32, 0.52, -0.08] },
    { g: rolle(0.285, 0.05, 10), f: MESSING, r: [0, 0, Math.PI / 2], p: [kessel * 0.32, 0.52, -0.08] },
    { g: rolle(0.075, 0.6, 8), f: EISEN, p: [-b + 0.24, 1.0, -0.08] },
    { g: rolle(0.09, 0.08, 8, 0.12), f: EISEN2, p: [-b + 0.24, 1.32, -0.08] },
    { g: rolle(0.05, 0.12, 8), f: MESSING, p: [b - 0.28, 0.84, -0.08] },
  ], stoffEisen));
  const drehen = raeder.map((x) => {
    const halter = new THREE.Group(), o = zahnrad.clone();
    o.scale.setScalar(0.5);
    o.rotation.x = Math.PI / 2;
    halter.add(o);
    halter.position.set(x, 0.5, 0.36);
    g.add(halter);
    return halter;
  });
  const kolben = modell([{ g: kasten(0.34, 0.06, 0.06), f: '#c9c7d6' }, { g: rolle(0.05, 0.08, 8), f: MESSING, r: [Math.PI / 2, 0, 0], p: [0.16, 0, 0] }], stoffEisen);
  kolben.position.set(0, 0.5, 0.45);
  g.add(kolben);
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
    zeige(w, kamera) {
      g.visible = w > 0;
      if (!g.visible) return;
      vorn.scale.set(Math.max(0.001, 0.62 * w), 0.07, 1);
      vorn.position.x = -0.31 * (1 - w);
      g.quaternion.copy(kamera.quaternion);
    },
  };
}

export function baueBauten(zahnrad, waren) {
  const gruppe = new THREE.Group(), steht = new Map();
  const NEU = {
    form,
    ruehrmaschine: () => dampfmaschine({ breite: 0.9, kessel: 0.6, farbe: KUPFER, raeder: [0.1], zahnrad }),
    walzmotor: () => dampfmaschine({ breite: 1.3, kessel: 0.95, farbe: GRUEN, raeder: [-0.2, 0.22], zahnrad }),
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
      for (const [art, o] of Object.entries(umrisse)) {
        o.visible = !!ort && s.bau?.baute.art === art;
        if (!o.visible) continue;
        o.position.set(ort.x, 0, ort.z);
        o.rotation.y = s.bau.dreh ? Math.PI / 2 : 0;
        const stoff = ort.passt ? gut : schlecht;
        o.traverse((k) => { if (k.isMesh) { k.material = stoff; k.castShadow = false; } });
      }
    },
  };
}

