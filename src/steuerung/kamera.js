// Die Kamera ist das Auge der Figur: Man sieht alles aus der Ich-Perspektive

import * as THREE from 'three';
import { START } from '../daten/baustelle.js';
import { FIGUR } from '../daten/werte.js';
import { bodenpunkt } from '../regeln/blick.js';

const STEIL = 1.45; // fast senkrecht nach oben und unten
const RUHIG = 0.14; // so schaut man am Anfang: ganz leicht nach unten
const klemme = THREE.MathUtils.clamp;

export function baueKamera() {
  const kamera = new THREE.PerspectiveCamera(65, 16 / 9, 0.05, 1000);
  kamera.rotation.order = 'YXZ';
  let drehung = 0, neigung = RUHIG, letzte = null, versatz = 0, nick = 0, liegen = 0, takt = 0, schwung = 0, stoss = 0, zeit = 0;
  const auge = new THREE.Vector3(START.x, FIGUR.auge, START.z), v = new THREE.Vector3();

  const api = {
    kamera,
    // Um die Hochachse. 0 = Blick zum Turm (nach hinten, -z)
    get drehung() { return drehung; },
    // Nach unten ist positiv
    get neigung() { return neigung; },
    // Wie stark der Kopf gerade wippt (0 bis 1) und in welchem Takt. Die Hände wippen mit
    get gang() { return { schwung, takt }; },
    sichtfeld(grad) { kamera.fov = grad; kamera.updateProjectionMatrix(); },
    schaue(w, n = RUHIG) { drehung = w; neigung = n; stoss = 0; },
    drehe(dx, dy) { drehung -= dx; neigung = klemme(neigung + dy, -STEIL, STEIL); },
    // Kleiner Ruck beim Zuschlagen
    ruck(kraft) { stoss = kraft; },

    // Gelandet: Man geht kurz in die Knie
    federe(kraft) { nick = Math.min(0.4, kraft); },

    // figur.x und figur.z ist, wo man steht. hoehe: worauf man steht, zum Beispiel auf einem Förderband.
    // luft: Man springt oder fällt. liegt: wie sehr man nach einem Sturz am Boden liegt (0 bis 1). faehrt: Kabine oder Bühne nimmt einen gerade mit. schnell: Schritte im Vergleich zum normalen Tempo
    folge(figur, dt, { laeuft = false, hoehe = 0, luft = false, liegt = 0, wackeln = true, schnell = 1, faehrt = false } = {}) {
      // Stufen nimmt der Blick weich, beim Springen und Fallen geht er genau mit
      if (letzte !== null && !luft && !faehrt && Math.abs(hoehe - letzte) < 0.5) versatz -= hoehe - letzte;
      letzte = hoehe;
      versatz = THREE.MathUtils.damp(versatz, 0, 14, dt);
      nick = THREE.MathUtils.damp(nick, 0, 9, dt);
      liegen = THREE.MathUtils.damp(liegen, liegt, 9, dt);
      const hoch = hoehe + versatz - nick * 0.5 - liegen * 0.55;
      schwung = THREE.MathUtils.damp(schwung, laeuft && !luft ? 1 : 0, 9, dt);
      if (laeuft && !luft) takt += (dt * Math.PI * schnell) / FIGUR.schritt;
      stoss = THREE.MathUtils.damp(stoss, 0, 16, dt);
      auge.set(figur.x, FIGUR.auge + hoch, figur.z);
      const w = wackeln ? schwung : 0;
      kamera.position.copy(auge);
      kamera.position.y += Math.abs(Math.sin(takt)) * 0.022 * w;
      kamera.position.addScaledVector(v.set(Math.cos(drehung), 0, -Math.sin(drehung)), Math.cos(takt) * 0.009 * w);
      kamera.rotation.set(-neigung - (wackeln ? stoss : 0), drehung, liegen * 0.3);
      kamera.updateMatrixWorld();
    },
    // Fürs Startbild: ein ruhiger Blick über die ganze Baustelle
    ueberblick(dt) {
      zeit += dt;
      const w = 0.35 + Math.sin(zeit * 0.09) * 0.4;
      kamera.position.set(0.5 + Math.sin(w) * 11.5, 3.4, -3 + Math.cos(w) * 11.5);
      kamera.lookAt(1.2, 2.5, -5);
      kamera.updateMatrixWorld();
    },

    // Der Blick durch einen Punkt im Bild (x und y von -1 bis 1), ohne Angabe durch die Mitte. Für blick.js
    strahl(x = 0, y = 0) {
      const t = Math.tan(THREE.MathUtils.degToRad(kamera.fov) / 2);
      v.set(x * t * kamera.aspect, y * t, -1).normalize();
      const sn = Math.sin(-neigung), cn = Math.cos(-neigung), sw = Math.sin(drehung), cw = Math.cos(drehung);
      const ry = v.y * cn - v.z * sn, vz = v.y * sn + v.z * cn;
      return { x: auge.x, y: auge.y, z: auge.z, rx: v.x * cw + vz * sw, ry, rz: -v.x * sw + vz * cw };
    },
    // Auf welche Stelle am Boden zeigt ein Punkt im Bild?
    boden(x, y, weit, hindernisse, hoch) { return bodenpunkt(api.strahl(x, y), weit, hindernisse, hoch); },
    // Wohin läuft man bei „vorwärts“ und „rechts“?
    laufrichtung(vor, rechts) {
      const s = Math.sin(drehung), c = Math.cos(drehung);
      return [-s * vor + c * rechts, -c * vor - s * rechts];
    },
  };
  return api;
}
