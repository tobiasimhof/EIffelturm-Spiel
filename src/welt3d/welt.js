// Baut die ganze 3D-Welt auf und zeigt darin den Spielstand

import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { STATIONEN } from '../daten/baustelle.js';
import { baueUmgebung, DUNST } from './umgebung.js';
import { baueStationen, trageDinge } from './stationen.js';
import { baueTurm } from './turm.js';
import { baueFigur } from './figur.js';
import { baueEffekte } from './effekte.js';
import { traegerForm } from './traeger.js';
import { rolle, kasten, verschmelze } from './formen.js';

// Alle Modelle von Kenney, die das Spiel lädt (siehe assets/README.md)
export const MODELLE = {
  figur: 'mini-characters/character-worker',
  zahnrad: 'factory-kit/cog-a',
  tree_oak: 'nature-kit/tree_oak',
  tree_default: 'nature-kit/tree_default',
  tree_fat: 'nature-kit/tree_fat',
  plant_bushLarge: 'nature-kit/plant_bushLarge',
  grass_large: 'nature-kit/grass_large',
  fence_planks: 'nature-kit/fence_planks',
  log_stack: 'nature-kit/log_stack',
};

export async function baueWelt(leinwand, { fortschritt = () => {} } = {}) {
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
  szene.fog = new THREE.Fog(DUNST, 34, 105);
  szene.add(new THREE.HemisphereLight('#dcecff', '#c9a878', 1.7));
  const sonne = new THREE.DirectionalLight('#fff0d4', 2.6);
  sonne.position.set(-9, 17, 9);
  sonne.target.position.set(-1, 0, -2.5);
  sonne.castShadow = true;
  sonne.shadow.mapSize.set(2048, 2048);
  Object.assign(sonne.shadow.camera, { left: -14, right: 14, top: 13, bottom: -13, near: 1, far: 45 });
  sonne.shadow.bias = -0.0006;
  sonne.shadow.normalBias = 0.025;
  szene.add(sonne, sonne.target);

  const traegerGeo = traegerForm();
  const umgebung = baueUmgebung(szene, szenen);
  const stationen = baueStationen(szenen.zahnrad, traegerGeo);
  const turm = baueTurm(traegerGeo);
  const figur = baueFigur(geladen.figur, trageDinge(traegerGeo));
  const effekte = baueEffekte();
  szene.add(stationen.gruppe, turm.gruppe, figur.gruppe, effekte.gruppe);

  // Pfeil über dem nächsten Ziel
  const pfeil = new THREE.Mesh(verschmelze([
    { g: rolle(0.17, 0.26, 4, 0), p: [0, 0.13, 0], r: [Math.PI, 0, 0] },
    { g: kasten(0.12, 0.22, 0.12), p: [0, 0.36, 0], r: [0, Math.PI / 4, 0] },
  ]), new THREE.MeshBasicMaterial({ color: '#ff8a1f' }));
  szene.add(pfeil);

  let zeit = 0, funkenZeit = 0;
  const punkt = new THREE.Vector3();
  return {
    szene, zeichner,
    schatten(an) { sonne.castShadow = an; },
    // Einmalige Effekte zu Ereignissen aus den Regeln
    ereignis(e, s) {
      if (e.id === 'einwerfen') effekte.funkenBei(stationen.ofen.maul, 10);
      if (e.id === 'giessen' || e.typ === 'abgekuehlt') effekte.dampfBei(punkt.set(STATIONEN.form1.x, 0.4, STATIONEN.form1.z), 7);
      if (e.id === 'platzieren') effekte.funkenBei(turm.stelle(s.platziert - 1), 26, 1.3);
    },
    zeige(s, dt, { laeuft, arbeitet, ziel }) {
      zeit += dt;
      umgebung.zeige(dt);
      stationen.zeige(s, dt, arbeitet);
      turm.zeige(s, dt);
      figur.zeige(s, dt, laeuft, arbeitet);
      const was = arbeitet ? s.arbeit?.id : null;
      effekte.schornstein(stationen.ofen.schornstein, dt, was === 'ruehren' || s.ofen.fluessig);
      funkenZeit -= dt;
      if (funkenZeit <= 0) {
        funkenZeit = 0.12;
        if (was === 'ruehren') effekte.funkenBei(stationen.ofen.maul, 2, 0.8);
        if (was === 'walzen') effekte.funkenBei(stationen.walzwerk.spalt, 2, 0.8);
        if (was === 'giessen') effekte.funkenBei(punkt.set(STATIONEN.form1.x, 0.35, STATIONEN.form1.z), 2, 0.6);
      }
      effekte.zeige(dt);
      const st = STATIONEN[ziel];
      pfeil.visible = !!st;
      if (st) {
        const hoch = st.art === 'turm' ? turm.stelle(s.platziert).y + 0.75 : st.h + 0.45;
        pfeil.position.set(st.art === 'ofen' ? st.x + 0.5 : st.x, hoch + Math.sin(zeit * 4) * 0.08, st.z);
        if (st.art === 'turm') { const p = turm.stelle(s.platziert); pfeil.position.x = p.x; pfeil.position.z = p.z; }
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
    niete(s) { effekte.funkenBei(turm.stelle(s.platziert), 7, 0.9); },
  };
}
