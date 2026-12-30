// Die Kamera ist das Auge der Figur. Für ein Spiel mit anderer Perspektive nur diese Datei ersetzen.

import * as THREE from 'three';
import { FIGUR } from '../daten/werte.js';

const STEIL = 1.45; // fast senkrecht nach oben und unten

export function baueKamera(sichtfeld) {
  const kamera = new THREE.PerspectiveCamera(sichtfeld, 16 / 9, 0.05, 200);
  kamera.rotation.order = 'YXZ';
  let drehung = 0, neigung = 0.2;
  const v = new THREE.Vector3();
  return {
    kamera,
    sichtfeld(grad) { kamera.fov = grad; kamera.updateProjectionMatrix(); },
    schaue(w, n) { drehung = w; neigung = n; },
    drehe(dx, dy) { drehung -= dx; neigung = THREE.MathUtils.clamp(neigung + dy, -STEIL, STEIL); },
    folge(x, z) { kamera.position.set(x, FIGUR.auge, z); kamera.rotation.set(-neigung, drehung, 0); kamera.updateMatrixWorld(); },
    // Der Blick durch einen Punkt im Bild (x und y von -1 bis 1), ohne Angabe durch die Mitte
    strahl(x = 0, y = 0) {
      v.set(x, y, 0.5).unproject(kamera).sub(kamera.position).normalize();
      return { x: kamera.position.x, y: kamera.position.y, z: kamera.position.z, rx: v.x, ry: v.y, rz: v.z };
    },
    // Wohin läuft man bei „vorwärts“ und „rechts“?
    laufrichtung(vor, rechts) {
      const s = Math.sin(drehung), c = Math.cos(drehung);
      return [-s * vor + c * rechts, -c * vor - s * rechts];
    },
  };
}
