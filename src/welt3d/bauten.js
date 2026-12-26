// Was man selbst hinstellt: Formen und Maschinen. Dazu der Umriss beim Hinstellen.

import * as THREE from 'three';
import { AM_STEG, BAUARTEN, STATIONEN } from '../daten/baustelle.js';
import { ANFANG, GREIFARM } from '../daten/werte.js';
import { GERUEST } from '../daten/geruest.js';
import { koennen } from '../regeln/ausbau.js';
import { hakenVon } from '../regeln/kran.js';
import { schwenktZu } from '../regeln/transport.js';
import { neuerOfen, neuesWalzwerk, poliertSelbst } from '../regeln/werke.js';
import { bodenUnter } from './anlagen.js';
import { greifarm } from './baender.js';
import { kasten, modell } from './formen.js';
import { buehne, kran } from './kran.js';
import { ruehrmaschine, walzmotor } from './maschinen.js';
import { sammelstation } from './lager.js';
import { glut, hof, schein, standschatten } from './stoffe.js';
import { EISEN, EISEN2, HOLZ, HOLZ2, baueOfen, baueWalzwerk } from './stationen.js';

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

// anlagen: die Modelle der Anlagen. Maschinen hängen an ihrer und wandern so mit
export function baueBauten(waren, anlagen, traegerGeo) {
  // Gekaufte Öfen und Walzwerke. leer: So sieht man es beim Hinstellen
  const werk = (modell, leer) => ({ gruppe: modell.gruppe, modell, zeige: (b, an, dt, k = ANFANG) => modell.zeige(b.art ? b : leer, k, dt, { poliert: b.art === 'walzwerk' && !!k.poliert }) });
  const gruppe = new THREE.Group(), steht = new Map();
  const NEU = { form, ruehrmaschine, walzmotor, greifarm: () => greifarm(waren), sammel: () => sammelstation(waren.traeger), kran: () => kran(waren.traeger),
    ofen: () => werk(baueOfen({ eingebaut: true }), neuerOfen()), walzwerk: () => werk(baueWalzwerk(traegerGeo, { eingebaut: true }), neuesWalzwerk()) };
  // Was ein Modell außer der Baute noch wissen muss
  const zusatz = (s, b, sofort) => (b.art === 'greifarm' ? schwenktZu(s, b) : b.art === 'sammel' ? koennen(s).platz : b.art === 'kran' ? { w: hakenVon(s, b), stark: koennen(s).last > ANFANG.last, sofort } : b.art === 'walzwerk' ? { ...koennen(s), poliert: poliertSelbst(s, { art: b.art, baute: b }) } : STATIONEN[b.art] ? koennen(s) : undefined);
  // Am zweiten Platz (rechts vom Ofen) steht die Rührmaschine spiegelverkehrt, damit ihre Stange in die Rinne reicht
  const spiegel = (nr) => (nr ? -1 : 1);
  // Umriss: das echte Modell, durchsichtig in Grün oder Rot
  const gut = new THREE.MeshBasicMaterial({ color: '#6fbf4a', transparent: true, opacity: 0.55, depthWrite: false });
  const schlecht = new THREE.MeshBasicMaterial({ color: '#d5452c', transparent: true, opacity: 0.5, depthWrite: false });
  // Jeder entsteht erst, wenn man ihn zum ersten Mal braucht
  const umrisse = {}, umriss = (art) => {
    const o = NEU[art]();
    o.zeige({}, false, 0);
    const huelle = new THREE.Group(), m = BAUARTEN[art];
    const platte = new THREE.Mesh(new THREE.PlaneGeometry(m.b + 0.1, m.t + 0.1).rotateX(-Math.PI / 2), gut);
    platte.position.y = 0.03;
    const unten = AM_STEG.includes(art) ? buehne(m.b, m.t) : null;
    if (unten) o.gruppe.add(unten);
    huelle.add(o.gruppe, platte);
    huelle.userData = { o, unten };
    huelle.visible = false;
    gruppe.add(huelle);
    return huelle;
  };
  const rauchOrt = new THREE.Vector3();
  let stand = null;
  // Hilfslinien am Boden: woran sich eine Form beim Hinstellen ausrichtet
  const linien = [0, 1].map(() => { const l = new THREE.Mesh(new THREE.BoxGeometry(1, 0.012, 1), new THREE.MeshBasicMaterial({ color: '#fffdf5' })); l.visible = false; gruppe.add(l); return l; });
  // Beim Hinstellen eines Greifarms: So weit reicht er. Was der Kreis berührt, leert er
  const kreis = new THREE.Group();
  for (const [innen, aussen, deckt] of [[GREIFARM.weit - 0.05, GREIFARM.weit, 0.95], [0, GREIFARM.weit - 0.05, 0.16]]) {
    kreis.add(new THREE.Mesh(new THREE.RingGeometry(innen, aussen, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#fffdf5', transparent: true, opacity: deckt, depthWrite: false })));
  }
  kreis.position.y = 0.04;
  kreis.visible = false;
  gruppe.add(kreis);

  return {
    gruppe,
    // Die gekauften Öfen und Walzwerke: { baute, modell }, und das Modell zu einer Baute
    get werke() { return [...steht.values()].filter((m) => m.modell); },
    modell: (baute) => steht.get(baute.id)?.modell ?? null,
    // ort: wohin man gerade zielt, oder null. rauch(p): Rauchwolke an dieser Stelle
    zeige(s, dt, { ort, kamera, laeuft, rauch }) {
      for (const [id, m] of steht) if (!s.bauten.includes(m.baute)) { m.gruppe.removeFromParent(); m.balken.gruppe.removeFromParent(); steht.delete(id); }
      for (const b of s.bauten) {
        let m = steht.get(b.id);
        if (!m || m.baute !== b) {
          if (m) { m.gruppe.removeFromParent(); m.balken.gruppe.removeFromParent(); }
          m = { ...NEU[b.art](), baute: b, balken: weltBalken() };
          (anlagen[BAUARTEN[b.art].an] ?? gruppe).add(m.gruppe);
          if (m.modell) m.gruppe.add(...bodenUnter(b.art));
          gruppe.add(m.balken.gruppe);
          steht.set(b.id, m);
        }
        const { an: fest, plaetze } = BAUARTEN[b.art];
        if (fest) { const [x, z] = plaetze[b.nr ?? 0]; m.gruppe.position.set(x, 0, z); m.gruppe.scale.x = spiegel(b.nr); }
        else { m.gruppe.position.set(b.x, b.boden ? b.y : b.ebene ? GERUEST[b.ebene].y : 0, b.z); m.gruppe.rotation.y = (b.dreh ?? 0) * Math.PI / 2; }
        if (b.ebene && !b.boden && !m.unten) m.gruppe.add(m.unten = buehne(BAUARTEN[b.art].b, BAUARTEN[b.art].t));
        if (m.unten) m.unten.visible = !!b.ebene && !b.boden;
        const an = b.art === 'kran' ? !!b.hub : !!laeuft[b.art];
        m.zeige(b, an, dt, zusatz(s, b, stand !== s));
        if (an && m.rauch && (b.art !== 'kran' || koennen(s).last > ANFANG.last)) rauch(rauchOrt.copy(m.rauch).applyMatrix4(m.gruppe.matrixWorld), b.id);
        if (m.modell) {
          m.gruppe.updateMatrixWorld(); // von hier steigen Rauch und Funken auf
          if (b.art === 'ofen') rauch(m.modell.schornstein, b.id, !!(b.schmilzt || b.fluessig));
          const maschine = m.modell.raucht(b);
          if (maschine) rauch(maschine, `${b.id}-maschine`);
          m.gruppe.localToWorld(m.balken.gruppe.position.set(0, 1.15, 0.95));
          m.balken.zeige(b.schmilzt ? 1 - b.rest / b.dauer + 0.001 : 0, kamera, 2.9);
          continue;
        }
        m.balken.gruppe.position.set(b.x, 0.62, b.z);
        m.balken.zeige(b.zustand === 'kuehlt' ? 1 - b.rest / (b.dauer ?? ANFANG.abkuehlen) + 0.001 : 0, kamera);
      }
      stand = s;
      linien.forEach((l, i) => {
        const linie = ort?.linien?.[i];
        l.visible = !!linie;
        if (!linie) return;
        const [[x1, z1], [x2, z2]] = linie;
        l.position.set((x1 + x2) / 2, 0.035, (z1 + z2) / 2);
        l.scale.set(Math.max(0.06, x2 - x1), 1, Math.max(0.06, z2 - z1));
      });
      kreis.visible = !!ort && s.bau?.baute.art === 'greifarm';
      if (kreis.visible) kreis.position.set(ort.x, 0.04, ort.z);
      const nimmt = ort && s.bau && !s.bau.baute.anlage ? s.bau.baute.art : null; // Anlagen zeigt anlagen.js
      if (nimmt) umrisse[nimmt] ??= umriss(nimmt);
      for (const [art, o] of Object.entries(umrisse)) {
        o.visible = art === nimmt;
        if (!o.visible) continue;
        o.position.set(ort.x, ort.y ?? 0, ort.z);
        o.rotation.y = (ort.dreh ?? 0) * Math.PI / 2;
        if (o.userData.unten) o.userData.unten.visible = !!ort.ebene;
        // Der Kran zeigt schon beim Hinstellen, wie hoch er wird und wohin er reicht
        if (art === 'kran') {
          const w = hakenVon(s, { art, x: ort.x, z: ort.z, dreh: ort.dreh, ebene: ort.ebene }), y = ort.y ?? 0, dreh = o.rotation.y;
          o.userData.o.zeige({}, false, 0, { w: { ...w, oben: w.oben - y, y: w.y - y, winkel: w.winkel - dreh, last: 0 }, sofort: true });
        }
        if (o.userData.o.modell) o.userData.o.zeige({}, false, 0, koennen(s));
        o.scale.x = spiegel(ort.nr);
        const stoff = ort.passt ? gut : schlecht;
        o.traverse((k) => { if (k.isInstancedMesh && !k.userData.umriss) k.visible = false; else if (k.isMesh) { k.material = stoff; k.castShadow = false; } });
      }
    },
  };
}

