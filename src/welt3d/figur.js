// Die Spielfigur (Kenney, Mini Characters) mit ihren Bewegungen und dem, was sie trägt

import * as THREE from 'three';
import { koennen } from '../regeln/ausbau.js';
import { ANFANG } from '../daten/werte.js';
import { ANGEBOT } from '../daten/angebot.js';
import { behaelter, werkzeug } from './dinge.js';
import { FARBE_ERZ, FARBE_KOHLE } from './stationen.js';

const ARME = ['arm-left', 'arm-right'];
const istArm = (spur) => ARME.some((a) => spur.name.startsWith(a));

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

  const halter = new THREE.Group();
  halter.position.set(0, 0.34, 0.27);
  halter.add(...Object.values(dinge));
  gruppe.add(halter);

  // Werkzeug zum Losschlagen: am Haufen in der Hand, sonst auf dem Rücken. Der Bohrer liegt vor dem Bauch.
  const STUFEN = [ANFANG.schlaege, ...ANGEBOT.filter((w) => w.wirkt?.schlaege).map((w) => w.wirkt.schlaege)], hand = gltf.scene.getObjectByName('arm-right'), ruecken = gltf.scene.getObjectByName('torso');
  const inHand = STUFEN.map((_, i) => { const o = werkzeug(i + 1); if (i === 4) { o.position.set(0, 0.02, 0.1); o.rotation.x = 0.18; gruppe.add(o); o.position.y = 0.36; } else { o.position.set(-0.24, 0, 0); hand.add(o); } return o; });
  const amRuecken = STUFEN.map((_, i) => { const o = werkzeug(i + 1); o.scale.setScalar(0.9); o.position.set(i === 4 ? 0 : 0.1, i === 4 ? 0.1 : 0.02, -0.135); o.rotation.set(-Math.PI / 2 + 0.05, 0, 0); o.rotation.order = 'ZXY'; o.rotation.z = i === 4 ? 0.6 : 0.5; ruecken.add(o); return o; });
  // Beim Schlagen steht der Korb, der Eimer oder die Schubkarre neben ihr am Boden
  const amBoden = Object.fromEntries([['erz', FARBE_ERZ], ['kohle', FARBE_KOHLE]].map(([art, farben]) => [art, Object.fromEntries([2, 3, 5].map((kg) => { const o = behaelter(kg, farben); o.position.set(kg === 5 ? 0.62 : 0.44, 0, kg === 5 ? 0 : 0.12); gruppe.add(o); return [kg, o]; }))]));
  for (const o of [...inHand, ...amRuecken]) o.castShadow = true;
  let zeit = 0, blick = null, geste = 0, hoch = 0, schlag = 0;

  return {
    gruppe,
    // Kurze Handbewegung nach einem Klick
    greif() { geste = 0.32; spiel.arme['interact-right'].time = spiel.koerper['interact-right'].time = 0; },
    schlag() { schlag = 0.3; for (const a of hieb) a.time = 0; },
    // hoehe: worauf sie steht, zum Beispiel auf einem Förderband. haufen: 'erz' oder 'kohle', wenn sie dort losschlägt
    zeige(s, dt, laeuft, arbeitet, hoehe = 0, haufen = null) {
      zeit += dt;
      const f = s.figur;
      hoch = THREE.MathUtils.damp(hoch, hoehe, 18, dt);
      gruppe.position.set(f.x, hoch, f.z);
      if (blick === null) blick = f.blick;
      const d = Math.atan2(Math.sin(f.blick - blick), Math.cos(f.blick - blick));
      blick += d * Math.min(1, dt * 12);
      gruppe.rotation.y = blick;
      geste -= dt; schlag -= dt;
      const k = koennen(s), stufe = STUFEN.indexOf(k.schlaege), steht = !!haufen && !laeuft, bohrt = steht && stufe === 4;
      inHand.forEach((o, i) => { o.visible = steht && i === stufe; });
      amRuecken.forEach((o, i) => { o.visible = !steht && i === stufe; });
      if (bohrt) inHand[4].position.z = 0.24 + (schlag > 0 ? Math.sin(zeit * 90) * 0.02 + 0.04 : 0);
      for (const [art, alle] of Object.entries(amBoden)) for (const [kg, o] of Object.entries(alle)) {
        o.visible = steht && art === haufen && +kg === k.hol;
        if (o.visible) o.userData.menge(s.hand?.menge ?? 0);
      }
      const menge = steht ? 0 : s.hand?.menge ?? 0, traegt = menge > 0;
      const bewegung = laeuft ? 'walk' : schlag > 0 && !bohrt ? 'attack-melee-right' : arbeitet || geste > 0 ? 'interact-right' : 'idle';
      mische('koerper', bewegung, dt);
      mische('arme', traegt || bohrt ? 'holding-both' : geste > 0 && !laeuft ? 'interact-right' : bewegung, dt);
      spiel.koerper.walk.timeScale = spiel.arme.walk.timeScale = 1.25;
      mixer.update(dt);
      for (const [art, o] of Object.entries(dinge)) {
        o.visible = traegt && s.hand.art === art;
        if (o.visible) o.userData.menge(menge, k);
      }
      halter.position.y = 0.34 + (laeuft ? Math.abs(Math.sin(zeit * 9)) * 0.025 : 0);
    },
  };
}
