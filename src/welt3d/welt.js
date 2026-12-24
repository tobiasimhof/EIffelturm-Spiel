// Baut die ganze 3D-Welt auf und zeigt darin den Spielstand

import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { STATIONEN } from '../daten/baustelle.js';
import { ZEITEN } from '../daten/werte.js';
import { lohntBesuch } from '../regeln/spiel.js';
import { baueUmgebung, DUNST } from './umgebung.js';
import { baueStationen, FARBE_ERZ, FARBE_KOHLE } from './stationen.js';
import { baueBauten, weltBalken } from './bauten.js';
import { baueHaendler } from './haendler.js';
import { baueBaender } from './baender.js';
import { baueWaren, trageDinge } from './dinge.js';
import { baueTurm } from './turm.js';
import { baueFigur } from './figur.js';
import { baueEffekte } from './effekte.js';
import { traegerForm } from './traeger.js';
import { rolle, kasten, verschmelze } from './formen.js';

// Alle Modelle von Kenney, die das Spiel lädt (siehe assets/README.md)
export const MODELLE = {
  figur: 'mini-characters/character-worker',
  haendler: 'mini-characters/character-male-b',
  ingenieurin: 'mini-characters/character-female-d',
  zahnrad: 'factory-kit/cog-a',
  tree_oak: 'nature-kit/tree_oak',
  tree_default: 'nature-kit/tree_default',
  tree_fat: 'nature-kit/tree_fat',
  plant_bushLarge: 'nature-kit/plant_bushLarge',
  grass_large: 'nature-kit/grass_large',
  fence_planks: 'nature-kit/fence_planks',
  log_stack: 'nature-kit/log_stack',
};

export async function baueWelt(leinwand, { fortschritt = () => {}, gelandet = () => {} } = {}) {
  const lader = new GLTFLoader(), geladen = {};
  let n = 0;
  await Promise.all(Object.entries(MODELLE).map(async ([name, pfad]) => {
    geladen[name] = await lader.loadAsync(`assets/modelle/${pfad}.glb`);
    fortschritt(++n / Object.keys(MODELLE).length);
  }));
  const szenen = Object.fromEntries(Object.entries(geladen).map(([k, g]) => [k, g.scene]));

  const zeichner = new THREE.WebGLRenderer({ canvas: leinwand, antialias: true, powerPreference: 'high-performance' });
  zeichner.shadowMap.enabled = true;
  zeichner.shadowMap.type = THREE.PCFShadowMap;
  const szene = new THREE.Scene();
  szene.fog = new THREE.Fog(DUNST, 50, 190);
  szene.add(new THREE.HemisphereLight('#dcecff', '#c9a878', 1.7));
  const sonne = new THREE.DirectionalLight('#fff0d4', 2.6);
  sonne.position.set(-19, 38, 15);
  sonne.target.position.set(0.6, 0, -5);
  sonne.castShadow = true;
  sonne.shadow.mapSize.set(2048, 2048);
  // Reicht über die Baustelle und bis zur Spitze des Pfeilers
  Object.assign(sonne.shadow.camera, { left: -17, right: 17, top: 24, bottom: -14, near: 1, far: 75 });
  sonne.shadow.bias = -0.0006;
  sonne.shadow.normalBias = 0.03;
  szene.add(sonne, sonne.target);

  const traegerGeo = traegerForm();
  const umgebung = baueUmgebung(szene, szenen);
  const stationen = baueStationen(szenen.zahnrad, traegerGeo);
  const waren = baueWaren(traegerGeo);
  const bauten = baueBauten(szenen.zahnrad, waren);
  const baender = baueBaender(waren);
  const haendler = baueHaendler({ werkzeuge: geladen.haendler, upgrades: geladen.ingenieurin });
  const turm = baueTurm(traegerGeo);
  const figur = baueFigur(geladen.figur, trageDinge(traegerGeo));
  const effekte = baueEffekte();
  const ofenBalken = weltBalken();
  ofenBalken.gruppe.position.set(STATIONEN.ofen.x, 1.15, STATIONEN.ofen.z + 0.95);
  szene.add(stationen.gruppe, bauten.gruppe, baender.gruppe, haendler.gruppe, turm.gruppe, figur.gruppe, effekte.gruppe, ofenBalken.gruppe);

  // Pfeil über dem nächsten Ziel
  const pfeil = new THREE.Mesh(verschmelze([
    { g: rolle(0.17, 0.26, 4, 0), p: [0, 0.13, 0], r: [Math.PI, 0, 0] },
    { g: kasten(0.12, 0.22, 0.12), p: [0, 0.36, 0], r: [0, Math.PI / 4, 0] },
  ]), new THREE.MeshBasicMaterial({ color: '#ff8a1f' }));
  szene.add(pfeil);

  const FARBEN = Object.fromEntries([['erz', FARBE_ERZ], ['kohle', FARBE_KOHLE]].map(([k, f]) => [k, f.map((c) => new THREE.Color(c))]));
  let zeit = 0, funkenZeit = 0, richtung = [0, 0]; // richtung: vom Haufen zur Figur
  const punkt = new THREE.Vector3();
  return {
    szene, zeichner,
    schatten(an) { sonne.castShadow = an; },
    // Einmalige Effekte zu Ereignissen aus den Regeln
    ereignis(e) {
      if (e.typ === 'geschlagen') {
        // Je besser das Werkzeug, desto mehr und größere Brocken
        const st = e.station, k = e.anteil, dx = e.x - st.x, dz = e.z - st.z, l = Math.hypot(dx, dz) || 1;
        figur.schlag();
        stationen[e.art].stoss(0.03 + k * 0.05);
        punkt.set(st.x + (dx / l) * st.r * 0.72, 0.42, st.z + (dz / l) * st.r * 0.72);
        richtung = [dx / l, dz / l];
        effekte.brockenBei(punkt, richtung, FARBEN[e.art], 5 + Math.round(k * 8), 0.05 + k * 0.05);
        effekte.staubBei(punkt, 1 + Math.round(k * 3));
      } else if (e.typ === 'losgebrochen') {
        // Das Kilo selbst: zwei dicke Brocken
        effekte.brockenBei(punkt, richtung, FARBEN[e.art], 2, 0.13);
      } else if (e.typ === 'erledigt') figur.greif();
      if (['einwerfen', 'schmelzen', 'herauslassen'].includes(e.id) || e.typ === 'geschmolzen' || e.typ === 'ruehrt') effekte.funkenBei(stationen.ofen.maul, 10);
      if (e.typ === 'angekommen' && e.station.art === 'ofen') effekte.funkenBei(stationen.ofen.maul, 3, 0.7);
      const form = e.id === 'giessen' ? e.station : e.typ === 'abgekuehlt' ? e.baute : null;
      if (form) effekte.dampfBei(punkt.set(form.x, 0.4, form.z), 7);
    },
    // ort: wohin man gerade eine Baute stellen will. zug: das Band, das man gerade zieht. ziel: Station mit dem Pfeil
    // haufen: 'erz' oder 'kohle', wenn man dort gerade losschlägt
    zeige(s, dt, { laeuft, arbeitet, ziel, ort = null, zug = null, haufen = null, kamera }) {
      zeit += dt;
      umgebung.zeige(dt);
      stationen.zeige(s, dt, arbeitet);
      bauten.zeige(s, dt, {
        ort, kamera, laeuft: { ruehrmaschine: s.ofen.schmilzt > 0, walzmotor: s.walzwerk.bloecke > 0 },
        rauch: (p, id) => effekte.schornstein(p, dt, false, id),
      });
      baender.zeige(s, dt, zug);
      haendler.zeige(dt, s.figur, lohntBesuch(s), kamera);
      turm.zeige(s, dt, (p) => { effekte.funkenBei(p, 26, 1.3); gelandet(p); });
      figur.zeige(s, dt, laeuft, arbeitet, baender.hoehe(s, s.figur.x, s.figur.z), haufen);
      ofenBalken.zeige(s.ofen.schmilzt ? 1 - s.ofen.rest / ZEITEN.schmelzen + 0.001 : 0, kamera);
      const was = arbeitet ? s.arbeit?.id : null;
      effekte.schornstein(stationen.ofen.schornstein, dt, s.ofen.schmilzt || s.ofen.fluessig);
      funkenZeit -= dt;
      if (funkenZeit <= 0) {
        funkenZeit = 0.12;
        if (s.ofen.schmilzt) effekte.funkenBei(stationen.ofen.maul, 1, 0.8);
        if (was === 'walzen' || (s.walzwerk.lauf > 0)) effekte.funkenBei(stationen.walzwerk.spalt, 2, 0.8);
      }
      effekte.zeige(dt);
      pfeil.visible = !!ziel;
      if (ziel) {
        // Über den Balken und Schildern bleibt genug Platz
        const hoch = { form: 0.85, seilzug: 1.15, haendler: 2.85 }[ziel.art] ?? ziel.h + 0.45;
        pfeil.position.set(ziel.art === 'ofen' ? ziel.x + 0.5 : ziel.x, hoch + Math.sin(zeit * 4) * 0.08, ziel.art === 'haendler' ? ziel.z + 0.2 : ziel.z);
        pfeil.rotation.y = zeit * 1.5;
      }
    },
    // Wo das nächste Ziel im Bild liegt: -1 bis 1, hinten = hinter der Kamera
    zielImBild(kamera) {
      if (!pfeil.visible) return null;
      punkt.copy(pfeil.position).applyMatrix4(kamera.matrixWorldInverse);
      const hinten = punkt.z > 0;
      const seite = punkt.x, hoch = punkt.y;
      punkt.applyMatrix4(kamera.projectionMatrix);
      return { x: punkt.x, y: punkt.y, hinten, seite, hoch };
    },
  };
}
