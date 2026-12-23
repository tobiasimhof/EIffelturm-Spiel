// Die Spielfigur (Kenney, Mini Characters) mit ihren Bewegungen und dem, was sie trägt

import * as THREE from 'three';

const ARME = ['arm-left', 'arm-right'];
const istArm = (spur) => ARME.some((a) => spur.name.startsWith(a));

export function baueFigur(gltf, dinge) {
  const gruppe = new THREE.Group();
  gruppe.add(gltf.scene);
  gltf.scene.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = false; o.frustumCulled = false; } });
  const mixer = new THREE.AnimationMixer(gltf.scene);
  // Jede Bewegung in „Körper“ und „Arme“ teilen: So kann die Figur laufen und dabei tragen
  const spiel = {};
  for (const name of ['idle', 'walk', 'holding-both', 'interact-right']) {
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

  const halter = new THREE.Group();
  halter.position.set(0, 0.34, 0.27);
  halter.add(...Object.values(dinge));
  gruppe.add(halter);
  let zeit = 0, blick = null, geste = 0;

  return {
    gruppe,
    // Kurze Handbewegung nach einem Klick
    greif() { geste = 0.32; spiel.arme['interact-right'].time = spiel.koerper['interact-right'].time = 0; },
    zeige(s, dt, laeuft, arbeitet) {
      zeit += dt;
      const f = s.figur;
      gruppe.position.set(f.x, 0, f.z);
      if (blick === null) blick = f.blick;
      const d = Math.atan2(Math.sin(f.blick - blick), Math.cos(f.blick - blick));
      blick += d * Math.min(1, dt * 12);
      gruppe.rotation.y = blick;
      geste -= dt;
      const walzt = arbeitet && s.arbeit?.id === 'walzen' && s.arbeit.fortschritt > 0.04;
      // Beim Walzen liegt ein Block schon auf dem Tisch
      const menge = (s.hand?.menge ?? 0) - (walzt && s.hand ? 1 : 0), traegt = menge > 0;
      const bewegung = laeuft ? 'walk' : arbeitet || geste > 0 ? 'interact-right' : 'idle';
      mische('koerper', bewegung, dt);
      mische('arme', traegt ? 'holding-both' : geste > 0 ? 'interact-right' : bewegung, dt);
      spiel.koerper.walk.timeScale = spiel.arme.walk.timeScale = 1.25;
      mixer.update(dt);
      for (const [art, o] of Object.entries(dinge)) {
        o.visible = traegt && s.hand.art === art;
        if (o.visible) o.userData.menge(menge);
      }
      halter.position.y = 0.34 + (laeuft ? Math.abs(Math.sin(zeit * 9)) * 0.025 : 0);
    },
  };
}
