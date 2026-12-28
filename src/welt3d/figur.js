// Die Spielfigur (leute.js). Im Spiel sieht man durch ihre Augen, deshalb zeigt sie nur
// ihren Schatten. Auf dem Startbild steht sie sichtbar auf der Baustelle.

import * as THREE from 'three';
import { koennen } from '../regeln/ausbau.js';
import { behaelter } from './dinge.js';
import { baueMensch, haltung } from './leute.js';
import { FARBE_ERZ, FARBE_KOHLE } from './stationen.js';

const SCHLAG = 0.3; // Sekunden
// Wird nicht gezeichnet, wirft aber Schatten
const UNSICHTBAR = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false });

export function baueFigur(dinge) {
  const gruppe = new THREE.Group();
  const mensch = baueMensch('spieler');
  gruppe.add(mensch.gruppe);
  mensch.gruppe.traverse((o) => { if (o.isMesh) { o.receiveShadow = false; o.frustumCulled = false; } });

  const halter = new THREE.Group();
  halter.position.set(0, 0.34, 0.27);
  halter.add(...Object.values(dinge));
  gruppe.add(halter);
  const teile = [];
  gruppe.traverse((o) => { if (o.isMesh) teile.push([o, o.material]); });
  let sichtbar = true;
  function zeigeSie(an) { if (an !== sichtbar) { sichtbar = an; mensch.genau(an); for (const [o, stoff] of teile) o.material = an ? stoff : UNSICHTBAR; } }

  // Die Schubkarre steht beim Losschlagen neben einem am Boden. Alles Kleinere hält die linke Hand
  const boden = new THREE.Group(), karren = { erz: behaelter(5, FARBE_ERZ), kohle: behaelter(5, FARBE_KOHLE) };
  boden.add(...Object.values(karren));
  boden.traverse((o) => { o.castShadow = true; });
  let schlag = 0, geste = 0, hoch = 0, wo = null, rest = 0, zeit = 0;

  return {
    gruppe, boden,
    greif() { geste = 0.32; },
    schlag() { schlag = SCHLAG; },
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
      zeit += dt;
      // Die Arme machen etwas Eigenes: So kann sie laufen und dabei tragen
      const wie = laeuft ? haltung('laeuft', zeit) : schlag > 0 ? haltung('schlaegt', 1 - schlag / SCHLAG) : haltung(arbeitet || geste > 0 ? 'greift' : 'wartet', zeit);
      mensch.nimm(menge > 0 || s.uebung ? { ...wie, arme: haltung('traegtVorn', 0).arme } : wie, dt);
      for (const [art, o] of Object.entries(dinge)) {
        o.visible = menge > 0 && s.hand.art === art;
        if (o.visible) o.userData.menge(menge, k);
      }
    },
  };
}
