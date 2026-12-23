// Kamera hinter der Figur: dreht sich mit der Maus, weicht Hindernissen aus

import * as THREE from 'three';
import { START } from '../daten/baustelle.js';

const AUGENHOEHE = 0.78, TIEF = -0.08; // flacher geht die Kamera nicht, sie schaut dann nach oben
const klemme = THREE.MathUtils.clamp;

export function baueKamera() {
  const kamera = new THREE.PerspectiveCamera(50, 16 / 9, 0.1, 320);
  let drehung = START.blick + Math.PI, neigung = 0.4, abstand = 5.4, ist = 5.4;
  const mitte = new THREE.Vector3(START.x, AUGENHOEHE, START.z), richtung = new THREE.Vector3(), soll = new THREE.Vector3(), strahl = new THREE.Vector3();

  // Wie weit kommt die Kamera nach hinten, bevor sie in einer Station steckt?
  function platz(max, hindernisse) {
    let frei = max;
    for (const o of hindernisse) {
      if (o.h < 1) continue;
      const hb = (o.r ?? o.b / 2) + 0.18, ht = (o.r ?? o.t / 2) + 0.18;
      let t0 = 0, t1 = max;
      for (const [p, d, a, b] of [
        [mitte.x, richtung.x, o.x - hb, o.x + hb], [mitte.y, richtung.y, -1, o.h + 0.1], [mitte.z, richtung.z, o.z - ht, o.z + ht],
      ]) {
        if (Math.abs(d) < 1e-6) { if (p < a || p > b) t1 = -1; continue; }
        t0 = Math.max(t0, Math.min((a - p) / d, (b - p) / d)); t1 = Math.min(t1, Math.max((a - p) / d, (b - p) / d));
      }
      if (t1 > t0) frei = Math.min(frei, Math.max(0.9, t0));
    }
    return frei;
  }

  return {
    kamera,
    get drehung() { return drehung; },
    get abstand() { return abstand; },
    get neigung() { return neigung; },
    drehe(dx, dy, rad) {
      drehung -= dx;
      neigung = klemme(neigung + dy, -0.85, 1.35);
      abstand = klemme(abstand * Math.exp(rad * 0.14), 2, 22);
    },
    folge(figur, dt, hindernisse) {
      soll.set(figur.x, AUGENHOEHE, figur.z);
      mitte.lerp(soll, 1 - Math.exp(-dt * 16));
      const n = Math.max(TIEF, neigung);
      richtung.set(Math.sin(drehung) * Math.cos(n), Math.sin(n), Math.cos(drehung) * Math.cos(n));
      const p = platz(abstand, hindernisse);
      // Schnell heran, langsam wieder zurück
      ist = p < ist ? p : THREE.MathUtils.damp(ist, p, 6, dt);
      kamera.position.copy(mitte).addScaledVector(richtung, ist);
      kamera.position.y = Math.max(0.18, kamera.position.y);
      // Weiter nach oben schauen: So sieht man den ganzen Pfeiler
      kamera.lookAt(mitte.x, mitte.y + 0.12 + Math.tan(n - neigung) * ist, mitte.z);
    },
    // Auf welche Stelle am Boden zeigt ein Punkt im Bild (x und y von -1 bis 1)? null: in den Himmel
    boden(x, y) {
      strahl.set(x, y, 0.5).unproject(kamera).sub(kamera.position).normalize();
      if (strahl.y > -0.02) return null;
      const w = -kamera.position.y / strahl.y;
      return [kamera.position.x + strahl.x * w, kamera.position.z + strahl.z * w];
    },
    // Und umgekehrt: Wo im Bild liegt diese Stelle am Boden?
    imBild(x, z) { strahl.set(x, 0, z).project(kamera); return [strahl.x, strahl.y]; },
    // Welche Richtung ist „vorwärts“, vom Bild aus gesehen?
    laufrichtung(vor, rechts) {
      const s = Math.sin(drehung), c = Math.cos(drehung);
      return [-s * vor + c * rechts, -c * vor - s * rechts];
    },
  };
}
