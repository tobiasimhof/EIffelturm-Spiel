// Haufen, Ofen und Walzwerk: selbst gebaut aus einfachen Körpern, dazu ein Zahnrad von Kenney.

import * as THREE from 'three';
import { STATIONEN } from '../daten/baustelle.js';
import { ZEITEN } from '../daten/werte.js';
import { koennen } from '../regeln/ausbau.js';
import { hatBaute } from '../regeln/bauen.js';
import { kasten, rolle, brocken, modell, glut, stoffEisen, zufallsquelle } from './formen.js';

const ZIEGEL = '#b8664b', ZIEGEL2 = '#a35540', STEIN = '#d8cbb3', STEIN2 = '#bfb199';
export const EISEN = '#565467', EISEN2 = '#444254', HOLZ = '#a9764c', HOLZ2 = '#8a5d3b', MESSING = '#d9a441';
export const FARBE_ERZ = ['#b5603c', '#9c4f34', '#c97a4d', '#8a4a38'];
export const FARBE_KOHLE = ['#2c2b33', '#3a3944', '#23222a', '#474654'];

function haufen(st, farben, saat) {
  const z = zufallsquelle(saat);
  const teile = [];
  for (let i = 0; i < 95; i++) {
    const w = z() * Math.PI * 2, a = Math.sqrt(z()) * st.r;
    const hoehe = (1 - a / st.r) * 0.85;
    teile.push({ g: brocken(0.13 + z() * 0.14), f: farben[Math.floor(z() * 4)], p: [Math.cos(w) * a, hoehe * (0.55 + z() * 0.45), Math.sin(w) * a], r: [z() * 3, z() * 3, z() * 3] });
  }
  teile.push({ g: rolle(st.r * 0.95, 0.7, 9, 0.15), f: farben[1], p: [0, 0.33, 0] });
  // Einfassung aus Balken hinten
  teile.push({ g: kasten(2.2, 0.22, 0.14), f: HOLZ, p: [0, 0.11, -st.r - 0.02] });
  teile.push({ g: kasten(2.2, 0.22, 0.12), f: HOLZ2, p: [0, 0.33, -st.r - 0.02] });
  const o = modell(teile);
  o.position.set(st.x, 0, st.z);
  let wucht = 0, zeit = 0;
  return {
    gruppe: o,
    // Ein Schlag: Der Haufen gibt kurz nach
    stoss(kraft) { wucht = kraft; zeit = 0; },
    zeige(s, dt) {
      if (!wucht) return;
      zeit += dt;
      const w = wucht * Math.exp(-zeit * 11) * Math.cos(zeit * 45);
      if (zeit > 0.6) wucht = 0;
      o.scale.set(1 + w * 0.5, 1 - w, 1 + w * 0.5);
    },
  };
}

function ofen() {
  const st = STATIONEN.ofen;
  const g = new THREE.Group();
  g.position.set(st.x, 0, st.z);
  const teile = [
    { g: kasten(1.9, 0.18, 1.6), f: STEIN2, p: [0, 0.09, 0] },
    { g: kasten(1.7, 1.0, 1.05), f: ZIEGEL, p: [0, 0.68, -0.2] },
    // Seiten der Ofenöffnung
    { g: kasten(0.42, 0.75, 0.3), f: ZIEGEL2, p: [-0.64, 0.55, 0.45] },
    { g: kasten(0.42, 0.75, 0.3), f: ZIEGEL2, p: [0.64, 0.55, 0.45] },
    { g: kasten(1.7, 0.26, 0.3), f: ZIEGEL, p: [0, 1.05, 0.45] },
    { g: kasten(0.9, 0.1, 0.34), f: STEIN, p: [0, 0.94, 0.46] },
    { g: kasten(1.86, 0.12, 1.5), f: STEIN, p: [0, 1.24, -0.04] },
    // Eisenbänder
    { g: kasten(1.76, 0.07, 1.1), f: EISEN, p: [0, 0.42, -0.2] },
    { g: kasten(1.76, 0.07, 1.1), f: EISEN, p: [0, 0.98, -0.2] },
    // Schornstein
    { g: kasten(0.72, 0.3, 0.72), f: ZIEGEL2, p: [-0.35, 1.44, -0.28] },
    { g: rolle(0.33, 1.7, 8, 0.24), f: ZIEGEL, p: [-0.35, 2.4, -0.28] },
    { g: rolle(0.3, 0.12, 8), f: STEIN, p: [-0.35, 3.24, -0.28] },
    { g: rolle(0.32, 0.08, 8), f: EISEN, p: [-0.35, 2.3, -0.28] },
    // Mulde vor der Öffnung
    { g: kasten(1.0, 0.16, 0.5), f: EISEN2, p: [0, 0.26, 0.52] },
    // Kästen für den Vorrat
    { g: kasten(0.62, 0.34, 0.1), f: HOLZ, p: [0.5, 1.47, 0.44] },
    { g: kasten(0.62, 0.34, 0.1), f: HOLZ, p: [0.5, 1.47, -0.14] },
    { g: kasten(0.08, 0.34, 0.5), f: HOLZ2, p: [0.2, 1.47, 0.15] },
    { g: kasten(0.08, 0.34, 0.5), f: HOLZ2, p: [0.8, 1.47, 0.15] },
  ];
  // Einzelne hellere und dunklere Ziegel
  const z = zufallsquelle(5);
  for (let i = 0; i < 26; i++) {
    const seite = z() < 0.5 ? -1 : 1;
    teile.push({ g: kasten(0.03, 0.09, 0.2), f: z() < 0.5 ? '#c97a5b' : '#94503c', p: [seite * 0.855, 0.3 + Math.floor(z() * 7) * 0.12, -0.6 + z() * 0.8] });
  }
  g.add(modell(teile));

  // Feuerraum und flüssiges Eisen
  const feuer = new THREE.Mesh(new THREE.PlaneGeometry(0.88, 0.62), new THREE.MeshBasicMaterial({ color: '#ff7a1f' }));
  feuer.position.set(0, 0.6, 0.335);
  const badStoff = glut();
  const bad = new THREE.Mesh(kasten(0.86, 0.05, 0.4), badStoff);
  bad.position.set(0, 0.34, 0.53);
  const licht = new THREE.PointLight('#ff8a3a', 3, 5, 1.6);
  licht.position.set(0, 0.8, 1.1);
  g.add(feuer, bad, licht);

  // Rührstange: liegt an, bewegt sich beim Rühren
  const stange = modell([
    { g: rolle(0.022, 1.3, 6), f: EISEN, r: [Math.PI / 2, 0, 0], p: [0, 0, 0.45] },
    { g: kasten(0.16, 0.05, 0.05), f: EISEN2, p: [0, 0, -0.2] },
    { g: rolle(0.034, 0.3, 6), f: HOLZ, r: [Math.PI / 2, 0, 0], p: [0, 0, 1.0] },
  ], stoffEisen);
  g.add(stange);

  // Zweiter Schornstein, sobald man ihn gekauft hat
  const zweiter = modell([
    { g: rolle(0.26, 1.2, 8, 0.2), f: ZIEGEL2, p: [0.42, 1.9, -0.42] },
    { g: rolle(0.25, 0.1, 8), f: STEIN, p: [0.42, 2.52, -0.42] },
    { g: rolle(0.27, 0.07, 8), f: MESSING, p: [0.42, 1.8, -0.42] },
  ]);
  g.add(zweiter);
  // Jede weitere Stufe sieht man: Anbau, Blasebalg, dritter Schornstein
  const anbau = modell([
    { g: kasten(0.26, 0.86, 0.5), f: ZIEGEL2, p: [-0.76, 0.61, 0.5] }, { g: kasten(0.26, 0.86, 0.5), f: ZIEGEL2, p: [0.76, 0.61, 0.5] },
    { g: kasten(0.32, 0.09, 0.58), f: STEIN, p: [-0.76, 1.07, 0.5] }, { g: kasten(0.32, 0.09, 0.58), f: STEIN, p: [0.76, 1.07, 0.5] },
    { g: kasten(0.28, 0.06, 0.53), f: EISEN, p: [-0.76, 0.42, 0.5] }, { g: kasten(0.28, 0.06, 0.53), f: EISEN, p: [0.76, 0.42, 0.5] },
  ]);
  const balg = new THREE.Group(), balgDeckel = modell([
    { g: kasten(0.4, 0.04, 0.34), f: HOLZ, p: [0, 0, 0] }, { g: kasten(0.05, 0.05, 0.34), f: HOLZ2, p: [-0.3, 0.01, 0], r: [0, Math.PI / 2, 0] }, { g: rolle(0.03, 0.05, 6), f: MESSING, p: [0.08, 0.04, 0] },
  ]), balgFalten = modell([0, 1, 2].map((i) => ({ g: kasten(0.36 - (i % 2) * 0.05, 0.07, 0.3 - (i % 2) * 0.05), f: i % 2 ? '#6b3f2a' : '#83523a', p: [0, 0.035 + i * 0.07, 0] })));
  balg.add(balgFalten, balgDeckel, modell([{ g: kasten(0.42, 0.04, 0.36), f: HOLZ, p: [0, -0.02, 0] }, { g: rolle(0.05, 0.22, 6, 0.03), f: EISEN2, p: [0.28, 0.05, 0], r: [0, 0, -Math.PI / 2] }]));
  balg.position.set(-0.66, 1.34, 0.32);
  const dritter = modell([
    { g: kasten(0.5, 0.2, 0.5), f: ZIEGEL2, p: [0.42, 1.4, -0.4] },
    { g: rolle(0.36, 2.3, 8, 0.27), f: ZIEGEL, p: [0.42, 2.6, -0.42] }, { g: rolle(0.33, 0.13, 8), f: STEIN, p: [0.42, 3.78, -0.42] },
    { g: rolle(0.37, 0.08, 8), f: MESSING, p: [0.42, 2.1, -0.42] }, { g: rolle(0.34, 0.08, 8), f: MESSING, p: [0.42, 3.1, -0.42] },
  ]);
  g.add(anbau, balg, dritter);

  // Vorrat an Erz und Kohle, damit man sieht, was schon drin ist
  const vorrat = [];
  for (let i = 0; i < 12; i++) {
    const erz = i < 6;
    const o = modell([{ g: brocken(0.11), f: (erz ? FARBE_ERZ : FARBE_KOHLE)[i % 4] }]);
    o.position.set(erz ? 0.37 : 0.63, 1.48 + Math.floor((i % 6) / 3) * 0.12, 0 + ((i % 6) % 3) * 0.15);
    o.rotation.set(i, i * 2, 0);
    vorrat.push(o);
    g.add(o);
  }

  let zeit = 0;
  return {
    gruppe: g,
    schornstein: new THREE.Vector3(st.x - 0.35, 3.35, st.z - 0.28),
    maul: new THREE.Vector3(st.x, 0.5, st.z + 0.6),
    zeige(s, dt) {
      zeit += dt;
      const schmilzt = s.ofen.schmilzt ? 1 - s.ofen.rest / ZEITEN.schmelzen : 0;
      const ruehrt = s.ofen.schmilzt && hatBaute(s, 'ruehrmaschine');
      const voll = s.ofen.fluessig || s.ofen.schmilzt;
      const stufe = koennen(s).ofen;
      anbau.visible = stufe >= 2; zweiter.visible = stufe === 3 || stufe === 4; balg.visible = stufe >= 4; dritter.visible = stufe >= 5;
      const druck = 0.75 + (s.ofen.schmilzt ? Math.sin(zeit * 6) * 0.25 : 0);
      balgFalten.scale.y = druck; balgDeckel.position.y = 0.21 * druck + 0.02; balgDeckel.rotation.z = (1 - druck) * 0.25;
      const flackern = 0.85 + Math.sin(zeit * 11) * 0.08 + Math.sin(zeit * 23.7) * 0.07;
      const hitze = s.ofen.fluessig ? 1 : 0.35 + schmilzt * 0.65;
      feuer.material.color.setRGB(1 * flackern, (0.3 + hitze * 0.28) * flackern, 0.06 + hitze * 0.1);
      licht.intensity = (0.9 + hitze * 1.1) * flackern;
      bad.visible = !!voll;
      badStoff.userData.heiss(0.35 + hitze * 0.6);
      if (ruehrt) {
        // Kürzer gezeichnet: Der Rest steckt im Eisen
        stange.scale.z = 0.55;
        stange.position.set(Math.sin(zeit * 5) * 0.2, 0.41, 0.58 + Math.cos(zeit * 5) * 0.08);
        stange.rotation.set(-0.06, Math.sin(zeit * 5) * -0.25, 0);
      } else {
        stange.scale.z = 1;
        stange.position.set(0.98, 0.62, 0.3);
        stange.rotation.set(Math.PI / 2 - 0.12, 0, 0);
      }
      vorrat.forEach((o, i) => { o.visible = i % 6 < (i < 6 ? s.ofen.erz : s.ofen.kohle); });
    },
  };
}

function walzwerk(zahnradVorlage, traegerGeo) {
  const st = STATIONEN.walzwerk;
  const g = new THREE.Group();
  g.position.set(st.x, 0, st.z);
  const teile = [
    { g: kasten(1.7, 0.16, 1.1), f: HOLZ2, p: [0, 0.08, 0] },
    { g: kasten(1.7, 0.1, 0.16), f: EISEN2, p: [0, 0.21, 0.4] },
    { g: kasten(1.7, 0.1, 0.16), f: EISEN2, p: [0, 0.21, -0.4] },
    // Tische links und rechts
    { g: kasten(0.62, 0.07, 0.5), f: EISEN, p: [-0.56, 0.58, 0] },
    { g: kasten(0.62, 0.07, 0.5), f: EISEN, p: [0.56, 0.58, 0] },
  ];
  for (const x of [-0.8, 0.8]) for (const z of [-0.2, 0.2]) teile.push({ g: kasten(0.07, 0.34, 0.07), f: EISEN2, p: [x, 0.4, z] });
  for (const z of [-0.4, 0.4]) {
    for (const x of [-0.2, 0.2]) teile.push({ g: kasten(0.12, 1.05, 0.14), f: EISEN, p: [x, 0.76, z] });
    teile.push({ g: kasten(0.56, 0.14, 0.18), f: EISEN2, p: [0, 1.3, z] });
    teile.push({ g: rolle(0.05, 0.2, 8), f: MESSING, p: [0, 1.44, z] });
  }
  g.add(modell(teile, stoffEisen));

  const walzen = [0.43, 0.8].map((y) => {
    const o = modell([
      { g: rolle(0.16, 0.64, 10), f: '#8c8a9e', r: [Math.PI / 2, 0, 0] },
      { g: rolle(0.06, 1.0, 8), f: EISEN2, r: [Math.PI / 2, 0, 0] },
    ], stoffEisen);
    o.position.y = y;
    g.add(o);
    return o;
  });
  const raeder = [0.43, 0.8].map((y, i) => {
    const o = zahnradVorlage.clone();
    o.scale.setScalar(0.42);
    o.rotation.x = Math.PI / 2;
    const halter = new THREE.Group();
    halter.add(o);
    halter.position.set(0, y, 0.52);
    halter.rotation.z = i * 0.35;
    g.add(halter);
    return halter;
  });
  // Handkurbel
  const kurbel = new THREE.Group();
  kurbel.add(modell([
    { g: kasten(0.07, 0.42, 0.05), f: EISEN, p: [0, 0.17, 0] },
    { g: rolle(0.035, 0.22, 8), f: HOLZ, r: [Math.PI / 2, 0, 0], p: [0, 0.36, 0.1] },
  ], stoffEisen));
  kurbel.position.set(0, 0.8, 0.62);
  g.add(kurbel);
  // Jede Stufe sieht man: Messingringe, stärkeres Gestell, Schwungrad, ein zweites hinten
  const schwung = () => modell([
    { g: new THREE.TorusGeometry(0.4, 0.045, 6, 20), f: '#b5532f' }, { g: rolle(0.08, 0.1, 10), f: MESSING, r: [Math.PI / 2, 0, 0] },
    ...[0, 1, 2].map((i) => ({ g: kasten(0.05, 0.78, 0.035), f: '#8f4027', r: [0, 0, (i * Math.PI) / 3] })),
  ], stoffEisen);
  const ringe = modell([-0.4, 0.4].flatMap((z) => [{ g: kasten(0.62, 0.05, 0.22), f: MESSING, p: [0, 1.2, z] }, { g: rolle(0.085, 0.1, 8), f: MESSING, p: [0, 1.5, z] }]), stoffEisen);
  const gestell = modell([-0.4, 0.4].flatMap((z) => [-0.32, 0.32].map((x) => ({ g: kasten(0.09, 1.12, 0.12), f: '#5f7f6a', p: [x, 0.74, z], r: [0, 0, x * 0.55] })).concat({ g: kasten(0.9, 0.1, 0.2), f: '#5f7f6a', p: [0, 0.3, z] }, { g: kasten(0.66, 0.1, 0.2), f: '#5f7f6a', p: [0, 1.38, z] })), stoffEisen);
  const rad1 = schwung(), rad2 = schwung();
  rad1.position.set(0, 0.8, 0.6); rad2.position.set(0, 0.8, -0.56);
  g.add(ringe, gestell, rad1, rad2);

  const blockStoff = glut();
  // Was gerade durch die Walze läuft: bis zu fünf Blöcke nebeneinander
  const laufen = [0, 1, 2, 3, 4].map(() => { const o = new THREE.Mesh(kasten(1, 0.13, 0.2), blockStoff); g.add(o); return o; });
  // Blöcke, die auf dem Tisch warten
  const wartet = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => {
    const o = new THREE.Mesh(kasten(0.42, 0.13, 0.2), blockStoff);
    o.position.set(-0.6, 0.69 + Math.floor(i / 2) * 0.14, i % 2 ? 0.13 : -0.13);
    g.add(o);
    return o;
  });
  const stapel = [];
  for (let i = 0; i < 8; i++) {
    const o = new THREE.Mesh(traegerGeo, stoffEisen);
    o.castShadow = true;
    o.scale.set(1, 1, 0.75);
    o.rotation.y = Math.PI / 2;
    o.position.set(0.22, 0.7 + Math.floor(i / 2) * 0.17, i % 2 ? 0.1 : -0.1);
    stapel.push(o);
    g.add(o);
  }
  let winkel = 0;
  return {
    gruppe: g,
    spalt: new THREE.Vector3(st.x, 0.65, st.z),
    zeige(s, dt, haelt) {
      const motor = s.walzwerk.bloecke > 0 && hatBaute(s, 'walzmotor'), k = koennen(s);
      const w = motor ? Math.max(0.01, s.walzwerk.lauf / k.walzen) : s.arbeit?.id === 'walzen' ? s.arbeit.fortschritt : 0;
      if (w > 0 && (haelt || motor)) winkel += dt * 4;
      walzen[0].rotation.z = -winkel; walzen[1].rotation.z = winkel;
      raeder[0].rotation.z = -winkel; raeder[1].rotation.z = winkel + 0.35;
      kurbel.rotation.z = winkel;
      kurbel.visible = !haelt; // dreht man selbst, hat man sie in den Händen (haende.js)
      ringe.visible = k.walze >= 2; gestell.visible = k.walze >= 3; rad1.visible = k.walze >= 4; rad2.visible = k.walze >= 5;
      rad1.rotation.z = rad2.rotation.z = winkel;
      const n = w > 0 ? Math.min(motor ? k.walze : k.walze - s.walzwerk.traeger, s.walzwerk.bloecke) : 0, breit = Math.min(0.2, 0.6 / n);
      laufen.forEach((o, i) => {
        o.visible = i < n;
        o.scale.set(0.42 + w * 0.5, 1.2 - w * 0.4, (1 - w * 0.25) * breit * 4.6);
        o.position.set(-0.55 + w * 1.05, 0.68, (i - (n - 1) / 2) * breit * 1.05);
      });
      blockStoff.userData.heiss(0.75 - w * 0.35);
      stapel.forEach((o, i) => { o.visible = i < s.walzwerk.traeger; });
      wartet.forEach((o, i) => { o.visible = i < s.walzwerk.bloecke - n; });
    },
  };
}

export function baueStationen(zahnrad, traegerGeo) {
  const teile = { erz: haufen(STATIONEN.erz, FARBE_ERZ, 3), kohle: haufen(STATIONEN.kohle, FARBE_KOHLE, 11), ofen: ofen(), walzwerk: walzwerk(zahnrad, traegerGeo) };
  const gruppe = new THREE.Group();
  gruppe.add(...Object.values(teile).map((t) => t.gruppe));
  return {
    gruppe,
    ...teile,
    zeige(s, dt, haelt) { for (const t of Object.values(teile)) t.zeige(s, dt, haelt); },
  };
}
