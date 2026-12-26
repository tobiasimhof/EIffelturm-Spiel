// Haufen, Ofen und Walzwerk: selbst gebaut aus einfachen Körpern, dazu ein Zahnrad von Kenney.

import * as THREE from 'three';
import { STATIONEN } from '../daten/baustelle.js';
import { ANFANG } from '../daten/werte.js';
import { polierbuersten, ruehrwerk, walzmotor } from './maschinen.js';
import { koennen } from '../regeln/ausbau.js';
import { hatBaute } from '../regeln/bauen.js';
import { gueteBei } from '../regeln/sorten.js';
import { kasten, rolle, brocken, bogen, modell, platte, verschmelze, zahnrad, STOFF_GUETE, stoffEisen, zufallsquelle } from './formen.js';
import { feuerStoff, glut, hof, schein, standschatten } from './stoffe.js';

const ZIEGEL = '#b8664b', ZIEGEL2 = '#a35540', STEIN = '#d8cbb3', STEIN2 = '#bfb199';
export const EISEN = '#565467', EISEN2 = '#444254', HOLZ = '#a9764c', HOLZ2 = '#8a5d3b', MESSING = '#d9a441';
export const FARBE_ERZ = ['#b5603c', '#9c4f34', '#c97a4d', '#8a4a38'];
export const FARBE_KOHLE = ['#2c2b33', '#3a3944', '#23222a', '#474654'];

// Eine Stelle an einem Modell, von der Welt aus gesehen
const inWelt = (g, x, y, z) => g.localToWorld(new THREE.Vector3(x, y, z));

function haufen(st, farben, saat) {
  const z = zufallsquelle(saat);
  const teile = [];
  for (let i = 0; i < 95; i++) {
    const w = z() * Math.PI * 2, a = Math.sqrt(z()) * st.r;
    const hoehe = (1 - a / st.r) * 0.85;
    teile.push({ g: brocken(0.13 + z() * 0.14), f: farben[Math.floor(z() * 4)], p: [Math.cos(w) * a, hoehe * (0.55 + z() * 0.45), Math.sin(w) * a], r: [z() * 3, z() * 3, z() * 3] });
  }
  teile.push({ g: rolle(st.r * 0.95, 0.7, 9, 0.15), f: farben[1], p: [0, 0.33, 0] });
  // Kleinere Stücke obenauf und rundherum heruntergerollt
  for (let i = 0; i < 110; i++) {
    const w = z() * Math.PI * 2, a = i % 2 ? st.r * (0.8 + z() * 0.42) : Math.sqrt(z()) * st.r * 0.9, r = 0.03 + z() * 0.05;
    teile.push({ g: brocken(r), f: farben[Math.floor(z() * 4)], p: [Math.cos(w) * a, i % 2 ? r * 0.6 : (1 - a / st.r) * 0.85 + 0.1, Math.sin(w) * a], r: [z() * 3, z() * 3, z() * 3] });
  }
  // Einfassung aus Balken hinten, von Pfosten gehalten
  for (const [y, f] of [[0.11, HOLZ], [0.325, HOLZ2]]) teile.push({ g: kasten(2.2, 0.21, 0.1), f, p: [0, y, -st.r - 0.03] });
  for (const x of [-0.95, 0, 0.95]) teile.push({ g: kasten(0.09, 0.56, 0.08), f: HOLZ2, p: [x, 0.28, -st.r - 0.12] });
  const o = modell(teile), g = new THREE.Group();
  g.add(o);
  let wucht = 0, zeit = 0;
  return {
    gruppe: g,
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

// eingebaut: ein gekaufter Ofen. Er hat ein Rührwerk an der Seite statt der Rührstange, und sein Feuer beleuchtet die Umgebung nicht (das kostet viel)
export function baueOfen({ eingebaut = false } = {}) {
  const g = new THREE.Group();
  const teile = [
    { g: kasten(1.9, 0.18, 1.6), f: STEIN2, p: [0, 0.09, 0] },
    { g: kasten(1.7, 1.0, 1.05), f: ZIEGEL, p: [0, 0.68, -0.2] },
    // Vorderwand mit gewölbter Öffnung
    { g: platte([[-0.85, 0.18], [0.85, 0.18], [0.85, 1.18], [-0.85, 1.18]], 0.3, [[[0.42, 0.24], [-0.42, 0.24], ...bogen(0.51, Math.PI - 0.6, 0.6, 10, 0, 0.42)]], 0), f: ZIEGEL, p: [0, 0, 0.45] },
    { g: kasten(1.86, 0.1, 1.5), f: STEIN, p: [0, 1.23, -0.04] },
    { g: kasten(1.76, 0.05, 1.4), f: ZIEGEL2, p: [0, 1.3, -0.04] },
    // Eisenbänder und Winkel an den Ecken
    { g: kasten(1.74, 0.07, 1.08), f: EISEN, p: [0, 0.42, -0.2] },
    { g: kasten(1.74, 0.07, 1.08), f: EISEN, p: [0, 1.06, -0.2] },
    { g: kasten(0.07, 0.98, 0.07), f: EISEN2, p: [-0.84, 0.68, 0.59] }, { g: kasten(0.07, 0.98, 0.07), f: EISEN2, p: [0.84, 0.68, 0.59] },
    { g: kasten(1.62, 0.055, 0.03), f: EISEN2, p: [0, 1.12, 0.61] },
    // Schornstein mit Krone
    { g: kasten(0.72, 0.28, 0.72), f: ZIEGEL2, p: [-0.35, 1.45, -0.28] },
    { g: kasten(0.78, 0.06, 0.78), f: STEIN, p: [-0.35, 1.6, -0.28] },
    { g: rolle(0.33, 1.6, 14, 0.24), f: ZIEGEL, p: [-0.35, 2.42, -0.28] },
    { g: rolle(0.27, 0.08, 14, 0.3), f: STEIN, p: [-0.35, 3.18, -0.28] },
    { g: rolle(0.27, 0.12, 14), f: ZIEGEL2, p: [-0.35, 3.28, -0.28] },
    { g: rolle(0.318, 0.06, 14), f: EISEN, p: [-0.35, 2.05, -0.28] }, { g: rolle(0.285, 0.06, 14), f: EISEN, p: [-0.35, 2.75, -0.28] },
    // Rinne vor der Öffnung, mit Ausguss
    { g: kasten(1.0, 0.13, 0.5), f: EISEN2, p: [0, 0.245, 0.53] },
    { g: kasten(0.05, 0.09, 0.44), f: EISEN, p: [-0.475, 0.355, 0.56] }, { g: kasten(0.05, 0.09, 0.44), f: EISEN, p: [0.475, 0.355, 0.56] },
    { g: kasten(0.38, 0.09, 0.045), f: EISEN, p: [-0.31, 0.355, 0.762] }, { g: kasten(0.38, 0.09, 0.045), f: EISEN, p: [0.31, 0.355, 0.762] },
  ];
  // Bogensteine und Laibung um die Öffnung, in der Mitte der Schlussstein
  for (let i = 0; i <= 8; i++) {
    const w = Math.PI / 2 + (4 - i) * 0.255, mitte = i === 4;
    teile.push({ g: kasten(mitte ? 0.16 : 0.147, mitte ? 0.24 : 0.17, 0.1), f: mitte ? STEIN : i % 2 ? '#c97a5b' : ZIEGEL2, m: 'stein', p: [Math.cos(w) * 0.6, 0.42 + Math.sin(w) * 0.6 + (mitte ? 0.02 : 0), 0.585], r: [0, 0, w - Math.PI / 2] });
  }
  for (const x of [-1, 1]) for (let i = 0; i < 3; i++) teile.push({ g: kasten(i % 2 ? 0.17 : 0.24, 0.145, 0.09), f: i % 2 ? STEIN2 : STEIN, p: [x * (0.42 + (i % 2 ? 0.085 : 0.12)), 0.255 + i * 0.15, 0.585] });
  // Zwei Klappen für die Förderbänder, links und hinten: Rahmen aus Eisen, darin glüht es
  const klappe = (x, z, dreh) => {
    const o = new THREE.Group(), loch = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.34), feuerStoff());
    loch.position.set(0, 0.72, 0.012);
    o.add(modell([
      { g: kasten(0.56, 0.07, 0.1), f: EISEN2, p: [0, 0.925, 0.02] }, { g: kasten(0.6, 0.06, 0.16), f: EISEN2, p: [0, 0.525, 0.05] },
      { g: kasten(0.07, 0.36, 0.1), f: EISEN2, p: [-0.245, 0.72, 0.02] }, { g: kasten(0.07, 0.36, 0.1), f: EISEN2, p: [0.245, 0.72, 0.02] },
      { g: kasten(0.46, 0.02, 0.3), f: EISEN, p: [0, 1.06, 0.12], r: [0.75, 0, 0] }, { g: rolle(0.022, 0.5, 8), f: MESSING, r: [0, 0, Math.PI / 2], p: [0, 0.965, 0.03] },
    ], stoffEisen), loch);
    o.position.set(x, 0, z);
    o.rotation.y = dreh;
    g.add(o);
    return loch.material.uniforms;
  };
  const klappen = [klappe(-0.86, -0.25, -Math.PI / 2), klappe(0.25, -0.735, Math.PI)];
  g.add(modell(teile), standschatten([[0, 0, 1.9, 1.6]]));

  // Feuerraum, Glutbett und flüssiges Eisen
  const feuer = new THREE.Mesh(new THREE.PlaneGeometry(0.86, 0.7), feuerStoff());
  feuer.position.set(0, 0.6, 0.332);
  const badStoff = glut(), bettStoff = glut(), z = zufallsquelle(5);
  const bad = new THREE.Mesh(kasten(0.9, 0.05, 0.4), badStoff);
  bad.position.set(0, 0.335, 0.535);
  const bett = new THREE.Mesh(verschmelze(Array.from({ length: 16 }, () => ({ g: brocken(0.045 + z() * 0.045), p: [(z() - 0.5) * 0.76, 0.33 + z() * 0.05, 0.36 + z() * 0.12], r: [z() * 3, z() * 3, 0] }))), bettStoff);
  const licht = eingebaut ? null : new THREE.PointLight('#ff8a3a', 3, 5, 1.6), boden = schein(3.4, 2.4), dunst = hof(1.9);
  licht?.position.set(0, 0.7, 1.05);
  boden.position.z = 1.15;
  dunst.position.set(0, 0.62, 0.72);
  g.add(feuer, bad, bett, boden, dunst);
  if (licht) g.add(licht);

  // Rührstange: lehnt am Ofen, bis man sie selbst in die Hand nimmt (haende.js)
  const werk = eingebaut ? ruehrwerk() : null;
  if (werk) g.add(werk.gruppe);
  const stange = modell([
    { g: rolle(0.022, 1.3, 10), f: EISEN, r: [Math.PI / 2, 0, 0], p: [0, 0, 0.45] },
    { g: kasten(0.16, 0.05, 0.05), f: EISEN2, p: [0, 0, -0.2] },
    { g: rolle(0.034, 0.3, 10), f: HOLZ, r: [Math.PI / 2, 0, 0], p: [0, 0, 1.0] },
  ], stoffEisen);
  stange.position.set(0.98, 0.62, 0.3);
  stange.rotation.set(Math.PI / 2 - 0.12, 0, 0);
  if (!eingebaut) g.add(stange);

  // Zweiter Schornstein, sobald man ihn gekauft hat
  const zweiter = modell([
    { g: rolle(0.26, 1.2, 14, 0.2), f: ZIEGEL2, p: [0.42, 1.9, -0.42] },
    { g: rolle(0.25, 0.1, 14), f: STEIN, p: [0.42, 2.52, -0.42] },
    { g: rolle(0.27, 0.07, 14), f: MESSING, p: [0.42, 1.8, -0.42] },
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
    { g: rolle(0.36, 2.3, 14, 0.27), f: ZIEGEL, p: [0.42, 2.6, -0.42] }, { g: rolle(0.33, 0.13, 14), f: STEIN, p: [0.42, 3.78, -0.42] },
    { g: rolle(0.37, 0.08, 14), f: MESSING, p: [0.42, 2.1, -0.42] }, { g: rolle(0.34, 0.08, 14), f: MESSING, p: [0.42, 3.1, -0.42] },
  ]);
  g.add(anbau, balg, dritter);

  // Hochofen: ein gemauerter Kegel um den Schornstein, oben schlagen Flammen heraus
  const kegel = modell([
    { g: rolle(0.56, 0.95, 16, 0.36), f: ZIEGEL2, p: [-0.35, 1.78, -0.28] }, { g: rolle(0.53, 0.07, 16), f: EISEN, p: [-0.35, 1.62, -0.28] }, { g: rolle(0.44, 0.07, 16), f: EISEN, p: [-0.35, 2.05, -0.28] },
  ]);
  const flamme = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.6, 10), glut());
  flamme.position.set(-0.35, 3.6, -0.28);
  flamme.material.userData.heiss(0.95);
  g.add(kegel, flamme);

  // Kasten für Erz und Kohle: Je größer das Lager, desto höher ist er. Man sieht, wie voll er ist
  const HOEHEN = [0.3, 0.52, 0.8], kaesten = HOEHEN.map((h, i) => {
    const holz = i === 2 ? '#7d7b8c' : HOLZ, holz2 = i === 2 ? '#6a6878' : HOLZ2, y = 1.32 + h / 2;
    return modell([
      { g: kasten(0.68, h, 0.05), f: holz, p: [0.5, y, 0.42] }, { g: kasten(0.68, h, 0.05), f: holz, p: [0.5, y, -0.12] },
      { g: kasten(0.05, h, 0.49), f: holz2, p: [0.185, y, 0.15] }, { g: kasten(0.05, h, 0.49), f: holz2, p: [0.815, y, 0.15] }, { g: kasten(0.03, h - 0.04, 0.49), f: holz2, p: [0.5, y - 0.01, 0.15] },
      ...(i ? [0.12, h - 0.1].map((d) => ({ g: kasten(0.71, 0.05, 0.6), f: i === 2 ? MESSING : EISEN, p: [0.5, 1.32 + d, 0.15] })) : []),
    ]);
  });
  const haufen2 = [FARBE_ERZ, FARBE_KOHLE].map((farben, nr) => {
    const zz = zufallsquelle(20 + nr), o = new THREE.Group(), sockel = modell([{ g: kasten(0.28, 1, 0.46), f: farben[1], p: [0, -0.5, 0] }]);
    o.add(sockel, modell([
      ...Array.from({ length: 14 }, (_, i) => ({ g: brocken(0.07 + zz() * 0.03), f: farben[i % 4], p: [(zz() - 0.5) * 0.2, 0, (zz() - 0.5) * 0.36], r: [i, i * 2, 0] })),
    ]));
    o.userData.sockel = sockel;
    o.position.set(nr ? 0.655 : 0.345, 0, 0.15);
    return o;
  });
  g.add(...kaesten, ...haufen2);
  // Die ersten Stücke liegen noch einzeln darin
  const vorrat = [];
  for (let i = 0; i < 12; i++) {
    const erz = i < 6;
    const o = modell([{ g: brocken(0.11), f: (erz ? FARBE_ERZ : FARBE_KOHLE)[i % 4] }]);
    o.position.set(erz ? 0.37 : 0.63, 1.48 + Math.floor((i % 6) / 3) * 0.12, 0 + ((i % 6) % 3) * 0.15);
    o.rotation.set(i, i * 2, 0);
    vorrat.push(o);
    g.add(o);
  }
  // Was im Kasten liegt oder klein ist, wirft keinen eigenen Schatten: Man sieht ihn nicht, und bei vier Öfen kostet es viel
  for (const teil of [...haufen2, ...vorrat, balg, ...(werk ? [werk.gruppe] : [])]) teil.traverse((o) => { o.castShadow = false; });

  let zeit = 0;
  // Beim Hinstellen bekommt das Modell andere Farben (bauten.js). Darum merkt es sich seine eigenen
  const feuerWerte = feuer.material.uniforms, bodenStoff = boden.material, dunstStoff = dunst.material;
  return {
    gruppe: g,
    // Stellen in der Welt, die mit dem Ofen mitwandern
    get schornstein() { return inWelt(g, -0.35, 3.45, -0.28); },
    get maul() { return inWelt(g, 0, 0.5, 0.6); },
    // Die eingebaute Maschine raucht, solange sie arbeitet. null: Sie steht gerade
    raucht: (o) => (werk && o.schmilzt ? inWelt(g, ...werk.rauch) : null),
    // o: was darin liegt. k: was man kann (koennen in ausbau.js)
    zeige(o, k, dt) {
      zeit += dt;
      const schmilzt = o.schmilzt ? 1 - o.rest / o.dauer : 0;
      const voll = o.fluessig || o.schmilzt;
      const { ofen: stufe, lager } = k;
      werk?.zeige(o, !!o.schmilzt, dt);
      kegel.visible = flamme.visible = stufe > 5;
      if (stufe > 5) flamme.scale.set(1 + Math.sin(zeit * 17) * 0.12, 0.8 + Math.sin(zeit * 11) * 0.2 + (o.schmilzt ? 0.4 : 0), 1);
      const kiste = lager > 50 ? 2 : lager > ANFANG.lager ? 1 : 0;
      kaesten.forEach((h, i) => { h.visible = i === kiste; });
      haufen2.forEach((h, nr) => {
        const menge = nr ? o.kohle : o.erz, hoch = Math.min(1, menge / lager) * (HOEHEN[kiste] - 0.1);
        h.visible = menge > 6;
        h.position.y = 1.36 + hoch;
        h.userData.sockel.scale.y = hoch + 0.03;
      });
      anbau.visible = stufe >= 2; zweiter.visible = stufe === 3 || stufe === 4; balg.visible = stufe >= 4; dritter.visible = stufe >= 5;
      const druck = 0.75 + (o.schmilzt ? Math.sin(zeit * 6) * 0.25 : 0);
      balgFalten.scale.y = druck; balgDeckel.position.y = 0.21 * druck + 0.02; balgDeckel.rotation.z = (1 - druck) * 0.25;
      const flackern = 0.85 + Math.sin(zeit * 11) * 0.08 + Math.sin(zeit * 23.7) * 0.07;
      const hitze = o.fluessig ? 1 : 0.35 + schmilzt * 0.65;
      feuerWerte.zeit.value = zeit; feuerWerte.hitze.value = hitze;
      for (const u of klappen) { u.zeit.value = zeit; u.hitze.value = hitze * 0.6; }
      if (licht) licht.intensity = (0.7 + hitze * 1.3) * flackern;
      bodenStoff.opacity = (0.08 + hitze * 0.27) * flackern;
      dunstStoff.opacity = (0.1 + hitze * 0.26) * flackern;
      bettStoff.userData.heiss((0.42 + hitze * 0.4) * flackern);
      bad.visible = !!voll;
      badStoff.userData.heiss(0.35 + hitze * 0.6);
      vorrat.forEach((h, i) => { const menge = i < 6 ? o.erz : o.kohle; h.visible = i % 6 < menge && menge <= 6; });
    },
  };
}

// eingebaut: ein gekauftes Walzwerk, der Walzmotor steht schon darauf
export function baueWalzwerk(traegerGeo, { eingebaut = false } = {}) {
  const g = new THREE.Group();
  const teile = [
    { g: kasten(1.7, 0.14, 1.1), f: HOLZ2, p: [0, 0.07, 0] },
    { g: kasten(1.7, 0.1, 0.16), f: EISEN2, p: [0, 0.19, 0.4] },
    { g: kasten(1.7, 0.1, 0.16), f: EISEN2, p: [0, 0.19, -0.4] },
  ];
  // Rollgang links und rechts: Darauf liegt das Eisen
  for (const seite of [-1, 1]) {
    for (const z of [-0.25, 0.25]) {
      teile.push({ g: kasten(0.6, 0.09, 0.045), f: EISEN, p: [seite * 0.57, 0.57, z] });
      for (const x of [0.33, 0.8]) teile.push({ g: kasten(0.06, 0.32, 0.05), f: EISEN2, p: [seite * x, 0.38, z] });
    }
    for (let i = 0; i < 5; i++) teile.push({ g: rolle(0.034, 0.46, 10), f: '#8c8a9e', r: [Math.PI / 2, 0, 0], p: [seite * (0.33 + i * 0.12), 0.584, 0] });
    teile.push({ g: kasten(0.56, 0.03, 0.46), f: EISEN2, p: [seite * 0.57, 0.52, 0] });
  }
  // Zwei gegossene Ständer mit Lagern aus Messing, oben die Spindeln zum Nachstellen
  for (const z of [-0.4, 0.4]) {
    teile.push({ g: platte([[-0.3, 0.24], [0.3, 0.24], [0.27, 0.36], [0.25, 1.2], [0.17, 1.32], [-0.17, 1.32], [-0.25, 1.2], [-0.27, 0.36]], 0.14, [[[-0.13, 0.32], [-0.13, 1.1], [-0.08, 1.16], [0.08, 1.16], [0.13, 1.1], [0.13, 0.32]]], 0.014), f: EISEN, p: [0, 0, z] });
    for (const y of [0.43, 0.8]) teile.push({ g: kasten(0.25, 0.17, 0.11), f: EISEN2, p: [0, y, z] }, { g: rolle(0.082, 0.15, 14), f: MESSING, r: [Math.PI / 2, 0, 0], p: [0, y, z] });
    teile.push({ g: rolle(0.034, 0.5, 10), f: '#8c8a9e', p: [0, 1.14, z] }, { g: rolle(0.06, 0.05, 6), f: MESSING, p: [0, 1.345, z] });
    teile.push({ g: new THREE.TorusGeometry(0.095, 0.014, 6, 16), f: EISEN2, r: [Math.PI / 2, 0, 0], p: [0, 1.4, z] }, { g: kasten(0.18, 0.016, 0.022), f: EISEN2, p: [0, 1.4, z] }, { g: kasten(0.022, 0.016, 0.18), f: EISEN2, p: [0, 1.4, z] });
  }
  for (const x of [-0.2, 0.2]) teile.push({ g: rolle(0.022, 0.94, 8), f: EISEN2, r: [Math.PI / 2, 0, 0], p: [x, 1.22, 0] });
  g.add(modell(teile, stoffEisen), standschatten([[0, 0, 1.7, 1.1]]));

  const walzen = [0.43, 0.8].map((y) => {
    const o = modell([
      { g: rolle(0.165, 0.62, 20), f: '#8c8a9e', r: [Math.PI / 2, 0, 0] },
      ...[-0.29, -0.1, 0.1, 0.29].map((z) => ({ g: rolle(0.181, 0.035, 20), f: '#c9c7d6', r: [Math.PI / 2, 0, 0], p: [0, 0, z] })),
      { g: rolle(0.055, 1.06, 12), f: EISEN2, r: [Math.PI / 2, 0, 0] },
    ], stoffEisen);
    o.position.y = y;
    g.add(o);
    return o;
  });
  const raeder = [0.43, 0.8].map((y, i) => {
    const o = modell([{ g: zahnrad(0.2, 12, 0.07), f: '#6f6d7c' }, { g: rolle(0.05, 0.1, 10), f: MESSING, r: [Math.PI / 2, 0, 0] }], stoffEisen);
    o.position.set(0, y, 0.52);
    o.rotation.z = i * (Math.PI / 12);
    g.add(o);
    return o;
  });
  // Handkurbel
  const kurbel = new THREE.Group();
  kurbel.add(modell([
    { g: rolle(0.055, 0.05, 12), f: EISEN2, r: [Math.PI / 2, 0, 0], p: [0, 0, 0] },
    { g: kasten(0.055, 0.42, 0.035), f: EISEN, p: [0, 0.19, 0] },
    { g: rolle(0.018, 0.24, 8), f: EISEN2, r: [Math.PI / 2, 0, 0], p: [0, 0.37, 0.1] },
    { g: rolle(0.033, 0.18, 10), f: HOLZ, r: [Math.PI / 2, 0, 0], p: [0, 0.37, 0.13] },
  ], stoffEisen));
  kurbel.position.set(0, 0.8, 0.62);
  g.add(kurbel);
  // Jede Stufe sieht man: Messingringe, stärkeres Gestell, Schwungrad, ein zweites hinten
  const schwung = () => modell([
    { g: new THREE.TorusGeometry(0.4, 0.045, 10, 40), f: '#b5532f' }, { g: rolle(0.08, 0.1, 20), f: MESSING, r: [Math.PI / 2, 0, 0] },
    ...[0, 1, 2].map((i) => ({ g: kasten(0.05, 0.78, 0.035), f: '#8f4027', r: [0, 0, (i * Math.PI) / 3] })),
  ], stoffEisen);
  const ringe = modell([-0.4, 0.4].flatMap((z) => [{ g: kasten(0.62, 0.05, 0.22), f: MESSING, p: [0, 1.2, z] }, { g: rolle(0.085, 0.1, 8), f: MESSING, p: [0, 1.5, z] }]), stoffEisen);
  const gestell = modell([-0.4, 0.4].flatMap((z) => [-0.32, 0.32].map((x) => ({ g: kasten(0.09, 1.12, 0.12), f: '#5f7f6a', p: [x, 0.74, z], r: [0, 0, x * 0.55] })).concat({ g: kasten(0.9, 0.1, 0.2), f: '#5f7f6a', p: [0, 0.3, z] }, { g: kasten(0.66, 0.1, 0.2), f: '#5f7f6a', p: [0, 1.38, z] })), stoffEisen);
  const rad1 = schwung(), rad2 = schwung();
  rad1.position.set(0, 0.8, 0.6); rad2.position.set(0, 0.8, -0.56);
  g.add(ringe, gestell, rad1, rad2);

  const blockStoff = glut(), dunst = hof(1.2), boden = schein(2.2, 2.4);
  dunst.position.set(0, 0.68, 0.1);
  boden.position.z = 0.5;
  g.add(dunst, boden);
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
  const buersten = polierbuersten();
  g.add(buersten.gruppe);
  const motorTeil = eingebaut ? walzmotor() : null;
  if (motorTeil) { motorTeil.gruppe.position.set(0.66, 0, -0.4); motorTeil.gruppe.traverse((o) => { o.castShadow = false; }); g.add(motorTeil.gruppe); }
  let winkel = 0;
  const bodenStoff = boden.material, dunstStoff = dunst.material;
  return {
    gruppe: g,
    get spalt() { return inWelt(g, 0, 0.65, 0); },
    get ausgang() { return inWelt(g, 0.85, 0.85, 0); }, // über den fertigen Trägern
    raucht: (t) => (motorTeil && t.bloecke > 0 ? inWelt(g, ...motorTeil.rauch.clone().add(motorTeil.gruppe.position)) : null),
    // t: was darauf liegt. selbst: Der Walzmotor zieht. arbeit: was man gerade selbst macht, und ob man die Taste hält. poliert: Hier sitzt eine Poliermaschine
    zeige(t, k, dt, { selbst = eingebaut, arbeit = null, haelt = false, poliert = false } = {}) {
      const motor = t.bloecke > 0 && selbst;
      const w = motor ? Math.max(0.01, t.lauf / k.walzen) : arbeit?.id === 'walzen' ? arbeit.fortschritt : 0;
      motorTeil?.zeige(t, motor, dt);
      if (w > 0 && (haelt || motor)) winkel += dt * 4;
      walzen[0].rotation.z = -winkel; walzen[1].rotation.z = winkel;
      raeder[0].rotation.z = -winkel; raeder[1].rotation.z = winkel + Math.PI / 12;
      kurbel.rotation.z = winkel;
      buersten.gruppe.visible = poliert; buersten.dreh(winkel);
      kurbel.visible = !haelt; // dreht man selbst, hat man sie in den Händen (haende.js)
      ringe.visible = k.walze >= 2; gestell.visible = k.walze >= 3; rad1.visible = k.walze >= 4; rad2.visible = k.walze >= 5;
      rad1.rotation.z = rad2.rotation.z = winkel;
      const n = w > 0 ? Math.min(motor ? k.walze : k.walze - t.traeger, t.bloecke) : 0, breit = Math.min(0.2, 0.6 / n);
      laufen.forEach((o, i) => {
        o.visible = i < n;
        o.scale.set(0.42 + w * 0.5, 1.2 - w * 0.4, (1 - w * 0.25) * breit * 4.6);
        o.position.set(-0.55 + w * 1.05, 0.68, (i - (n - 1) / 2) * breit * 1.05);
      });
      blockStoff.userData.heiss(0.75 - w * 0.35);
      dunst.visible = boden.visible = n > 0;
      dunst.position.x = -0.5 + w * 0.9;
      dunstStoff.opacity = 0.34 - w * 0.14; bodenStoff.opacity = 0.22 - w * 0.1;
      stapel.forEach((o, i) => { o.visible = i < t.traeger; o.material = STOFF_GUETE[gueteBei(t, i)]; });
      wartet.forEach((o, i) => { o.visible = i < t.bloecke - n; });
    },
  };
}

export function baueStationen(traegerGeo) {
  const teile = { erz: haufen(STATIONEN.erz, FARBE_ERZ, 3), kohle: haufen(STATIONEN.kohle, FARBE_KOHLE, 11), ofen: baueOfen(), walzwerk: baueWalzwerk(traegerGeo) };
  const gruppe = new THREE.Group();
  gruppe.add(...Object.values(teile).map((t) => t.gruppe));
  return {
    gruppe,
    ...teile,
    zeige(s, dt, haelt) {
      const k = koennen(s);
      teile.erz.zeige(s, dt); teile.kohle.zeige(s, dt);
      teile.ofen.zeige(s.ofen, k, dt);
      teile.walzwerk.zeige(s.walzwerk, k, dt, { selbst: hatBaute(s, 'walzmotor'), arbeit: s.arbeit, haelt, poliert: s.polierer > 0 });
    },
  };
}
