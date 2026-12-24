// Die Spielfigur (Kenney, Mini Characters). Im Spiel sieht man durch ihre Augen, deshalb zeigt sie nur
// ihren Schatten. Auf dem Startbild steht sie sichtbar auf der Baustelle.

import * as THREE from 'three';
import { koennen } from '../regeln/ausbau.js';
import { behaelter } from './dinge.js';
import { FARBE_ERZ, FARBE_KOHLE } from './stationen.js';

const ARME = ['arm-left', 'arm-right'];
const istArm = (spur) => ARME.some((a) => spur.name.startsWith(a));
// Wird nicht gezeichnet, wirft aber Schatten
const UNSICHTBAR = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false });

export function baueFigur(gltf, dinge) {
  const gruppe = new THREE.Group();
  gruppe.add(gltf.scene);
  gltf.scene.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = false; o.frustumCulled = false; } });
  const mixer = new THREE.AnimationMixer(gltf.scene);
  // Jede Bewegung in „Körper“ und „Arme“ teilen: So kann die Figur laufen und dabei tragen
  const spiel = {};
  for (const name of ['idle', 'walk', 'holding-both', 'interact-right', 'attack-melee-right']) {
    const clip = gltf.animations.find((a) => a.name === name);
    for (const [teil, filter] of [['arme', istArm], ['koerper', (s) => !istArm(s)]]) {
      const spuren = clip.tracks.filter(filter);
      if (!spuren.length) continue;
      const a = mixer.clipAction(new THREE.AnimationClip(`${name}-${teil}`, clip.duration, spuren));
      a.play(); a.setEffectiveWeight(0);
      (spiel[teil] ??= {})[name] = a;
    }
  }
  const gewicht = { arme: {}, koerper: {} };
  function mische(teil, name, dt) {
    for (const [n, a] of Object.entries(spiel[teil])) {
      const soll = n === name ? 1 : 0;
      gewicht[teil][n] = THREE.MathUtils.damp(gewicht[teil][n] ?? 0, soll, 14, dt);
      a.setEffectiveWeight(gewicht[teil][n]);
    }
  }
  spiel.arme['interact-right'].timeScale = spiel.koerper['interact-right'].timeScale = 1.6;
  const hieb = [spiel.arme['attack-melee-right'], spiel.koerper['attack-melee-right']];
  for (const a of hieb) a.timeScale = 1.25;
  spiel.koerper.walk.timeScale = spiel.arme.walk.timeScale = 1.25;

  const halter = new THREE.Group();
  halter.position.set(0, 0.34, 0.27);
  halter.add(...Object.values(dinge));
  gruppe.add(halter);
  const teile = [];
  gruppe.traverse((o) => { if (o.isMesh) teile.push([o, o.material]); });
  let sichtbar = true;
  function zeigeSie(an) { if (an !== sichtbar) { sichtbar = an; for (const [o, stoff] of teile) o.material = an ? stoff : UNSICHTBAR; } }

  // Die Schubkarre steht beim Losschlagen neben einem am Boden. Alles Kleinere hält die linke Hand
  const boden = new THREE.Group(), karren = { erz: behaelter(5, FARBE_ERZ), kohle: behaelter(5, FARBE_KOHLE) };
  boden.add(...Object.values(karren));
  boden.traverse((o) => { o.castShadow = true; });
  let schlag = 0, geste = 0, hoch = 0, wo = null, rest = 0;

  return {
    gruppe, boden,
    greif() { geste = 0.32; spiel.arme['interact-right'].time = spiel.koerper['interact-right'].time = 0; },
    schlag() { schlag = 0.3; for (const a of hieb) a.time = 0; },
    // ich: Man sieht durch ihre Augen. hoehe: worauf sie steht. haufen: Station, wenn sie dort losschlägt
    zeige(s, dt, { ich, laeuft, arbeitet, hoehe = 0, haufen = null }) {
      const f = s.figur, k = koennen(s);
      zeigeSie(!ich);
      hoch = THREE.MathUtils.damp(hoch, hoehe, 18, dt);
      gruppe.position.set(f.x, hoch, f.z);
      gruppe.rotation.y = f.blick;
      geste -= dt; schlag -= dt;
      const last = s.hand?.art === 'erz' || s.hand?.art === 'kohle';
      // Einmal abgestellt bleibt die Karre stehen, bis man weitergeht
      rest = haufen ? 0.4 : rest - dt;
      if (haufen && k.hol === 5 && (!wo || Math.hypot(wo.x - f.x, wo.z - f.z) > 1.5)) {
        const w = Math.atan2(f.x - haufen.x, f.z - haufen.z);
        wo = { x: f.x - Math.cos(w) * 0.72 - Math.sin(w) * 0.3, z: f.z + Math.sin(w) * 0.72 - Math.cos(w) * 0.3, w: w + 2.5, art: haufen.art };
      }
      if (rest <= 0) wo = null;
      for (const [art, o] of Object.entries(karren)) {
        o.visible = !!wo && wo.art === art;
        if (o.visible) { o.position.set(wo.x, 0, wo.z); o.rotation.y = wo.w; o.userData.menge(last ? s.hand.menge : 0); }
      }
      const menge = wo ? 0 : s.hand?.menge ?? 0;
      const bewegung = laeuft ? 'walk' : schlag > 0 ? 'attack-melee-right' : arbeitet || geste > 0 ? 'interact-right' : 'idle';
      mische('koerper', bewegung, dt);
      mische('arme', menge > 0 || s.uebung ? 'holding-both' : bewegung, dt);
      mixer.update(dt);
      for (const [art, o] of Object.entries(dinge)) {
        o.visible = menge > 0 && s.hand.art === art;
        if (o.visible) o.userData.menge(menge, k);
      }
    },
  };
}
