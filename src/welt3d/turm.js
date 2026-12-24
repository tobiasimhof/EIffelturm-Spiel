// Der Turm: Sockel, eingebaute Träger, Umriss des nächsten Teils und der Seilzug, der alles hochzieht

import * as THREE from 'three';
import { ABSCHNITTE, TURMTEILE, SOCKEL_HOEHE, TURM_MITTE } from '../daten/turm.js';
import { abschnittVon } from '../regeln/turmbau.js';
import { STATIONEN, SOCKEL, PFEILER } from '../daten/baustelle.js';
import { kasten, rolle, modell, zahnrad, stoffEisen, stoffTurm } from './formen.js';
import { standschatten } from './stoffe.js';
import { teilLage, traegerEinfach } from './traeger.js';
import { EISEN, EISEN2, HOLZ, HOLZ2, MESSING } from './stationen.js';

const LEUCHTET = 2.6; // Sekunden

function sockelSteine(x, z) {
  return [
    { g: kasten(1.7, 0.3, 1.7), f: '#cbbd9f', p: [x, 0.15, z] },
    { g: kasten(1.45, 0.2, 1.45), f: '#d8cbb3', p: [x, 0.38, z] },
    { g: kasten(1.2, SOCKEL_HOEHE - 0.48, 1.2), f: '#e8dec9', p: [x, SOCKEL_HOEHE / 2 + 0.22, z] },
  ];
}

function seilzug() {
  const st = STATIONEN.seilzug, g = new THREE.Group();
  g.position.set(st.x, 0, st.z);
  const teile = [
    { g: kasten(1.3, 0.1, 0.9), f: HOLZ2, p: [0, 0.05, 0] },
    { g: kasten(1.0, 0.05, 0.3), f: HOLZ, p: [0, 0.5, 0.28] },
    { g: kasten(0.07, 0.38, 0.07), f: HOLZ2, p: [-0.42, 0.29, 0.28] },
    { g: kasten(0.07, 0.38, 0.07), f: HOLZ2, p: [0.42, 0.29, 0.28] },
    { g: kasten(0.94, 0.06, 0.07), f: HOLZ2, p: [0, 0.18, -0.19] },
  ];
  for (const x of [-0.52, 0.52]) {
    // Bock: zwei schräge Balken, oben mit einem Eisenschuh, in dem die Welle liegt
    teile.push({ g: kasten(0.085, 0.92, 0.085), f: HOLZ, p: [x, 0.5, -0.03], r: [0.32, 0, 0] }, { g: kasten(0.08, 0.92, 0.08), f: HOLZ, p: [x, 0.5, -0.35], r: [-0.32, 0, 0] });
    teile.push({ g: kasten(0.1, 0.16, 0.2), f: EISEN2, p: [x, 0.76, -0.19] }, { g: rolle(0.065, 0.13, 12), f: MESSING, r: [0, 0, Math.PI / 2], p: [x, 0.74, -0.19] });
    teile.push({ g: kasten(0.12, 0.06, 0.62), f: EISEN2, p: [x, 0.125, -0.19] });
  }
  teile.push({ g: kasten(0.03, 0.03, 0.2), f: EISEN, p: [-0.415, 0.93, -0.12], r: [0.5, 0, 0] }); // Sperrklinke
  g.add(modell(teile), standschatten([[0, 0, 1.3, 0.9]]));
  const trommel = modell([
    { g: rolle(0.105, 0.72, 16), f: HOLZ, r: [0, 0, Math.PI / 2] },
    { g: rolle(0.152, 0.52, 18), f: '#c9a873', m: 'seil', r: [0, 0, Math.PI / 2], p: [0.05, 0, 0] },
    { g: rolle(0.215, 0.03, 20), f: EISEN2, r: [0, 0, Math.PI / 2], p: [-0.32, 0, 0] },
    { g: rolle(0.215, 0.03, 20), f: EISEN2, r: [0, 0, Math.PI / 2], p: [0.35, 0, 0] },
    { g: zahnrad(0.2, 16, 0.04), f: EISEN, r: [0, Math.PI / 2, 0], p: [-0.415, 0, 0] },
    { g: rolle(0.03, 1.3, 10), f: EISEN, r: [0, 0, Math.PI / 2] },
    { g: kasten(0.035, 0.34, 0.055), f: EISEN, p: [0.635, 0.12, 0] },
    { g: rolle(0.04, 0.05, 10), f: MESSING, r: [0, 0, Math.PI / 2], p: [0.66, 0, 0] },
    { g: rolle(0.028, 0.17, 10), f: HOLZ2, r: [0, 0, Math.PI / 2], p: [0.735, 0.26, 0] },
  ]);
  trommel.position.set(0, 0.74, -0.19);
  g.add(trommel);
  return { gruppe: g, trommel, oben: new THREE.Vector3(st.x, 0.95, st.z - 0.1) };
}

// Die drei anderen Fundamente: Hier geht es später weiter
function andereFundamente() {
  const steine = [], dx = TURM_MITTE.x - PFEILER.x, dz = TURM_MITTE.z - PFEILER.z;
  for (const [a, b] of [[1, -1], [1, 1], [-1, 1]]) {
    const x = TURM_MITTE.x + a * dx, z = TURM_MITTE.z + b * dz;
    steine.push({ g: kasten(9.4, 0.04, 9.4), f: '#d3bb8e', p: [x, 0.0, z] });
    for (const s of SOCKEL) steine.push(...sockelSteine(x + s.x - PFEILER.x, z + s.z - PFEILER.z));
  }
  const o = modell(steine);
  o.castShadow = false;
  return o;
}

export function baueTurm(traegerGeo) {
  const gruppe = new THREE.Group(), winde = seilzug(), einfach = traegerEinfach();
  gruppe.add(modell(SOCKEL.flatMap((s) => sockelSteine(s.x, s.z))), andereFundamente(), winde.gruppe, standschatten(SOCKEL.map((s) => [s.x, s.z, 1.7, 1.7])));

  const alle = new THREE.InstancedMesh(einfach, stoffTurm, TURMTEILE.length);
  alle.castShadow = alle.receiveShadow = true;
  const m = new THREE.Matrix4();
  TURMTEILE.forEach((t, i) => alle.setMatrixAt(i, teilLage(t, m)));
  alle.computeBoundingSphere();
  gruppe.add(alle);

  const umrissStoff = new THREE.MeshBasicMaterial({ color: '#ff9b2f', transparent: true, opacity: 0.5, depthWrite: false });
  const umriss = new THREE.Mesh(einfach, umrissStoff);
  umriss.matrixAutoUpdate = false;
  // Der ganze Rest des Bauabschnitts, blass: So sieht man, was noch fehlt
  const groesster = Math.max(...ABSCHNITTE.map((a) => a.bis - a.von));
  const vorschau = new THREE.InstancedMesh(einfach, new THREE.MeshBasicMaterial({ color: '#fff3d6', transparent: true, opacity: 0.2, depthWrite: false }), groesster);
  // Ein fertiger Abschnitt leuchtet kurz golden auf
  const glanzStoff = new THREE.MeshBasicMaterial({ color: '#ffc44d', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
  const glanz = new THREE.InstancedMesh(einfach, glanzStoff, groesster);
  vorschau.frustumCulled = glanz.frustumCulled = false;
  glanz.visible = false;
  gruppe.add(vorschau, glanz);
  // Von hinten nach vorn eingetragen: Mit jedem Träger fällt einfach der letzte weg
  const fuelle = (netz, a, mehr) => { for (let i = a.von; i < a.bis; i++) netz.setMatrixAt(a.bis - 1 - i, teilLage(TURMTEILE[i], m, mehr)); netz.count = a.bis - a.von; netz.instanceMatrix.needsUpdate = true; };
  let gefuellt = null, leuchtet = 0;
  const fliegt = new THREE.Mesh(traegerGeo, stoffEisen);
  fliegt.castShadow = true;
  const seil = new THREE.Mesh(rolle(0.018, 1, 5), new THREE.MeshBasicMaterial({ color: '#5a4636' }));
  gruppe.add(umriss, fliegt, seil);

  // Lage des fliegenden Trägers: vom Seilzug im Bogen an seinen Platz
  const vonP = new THREE.Vector3(STATIONEN.seilzug.x - 0.6, 0.95, STATIONEN.seilzug.z), vonQ = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI / 2), vonS = new THREE.Vector3(1, 1, 1.25);
  const p = new THREE.Vector3(), q = new THREE.Quaternion(), g = new THREE.Vector3(), haken = new THREE.Vector3(), rolleOben = new THREE.Vector3(), weg = new THREE.Vector3(), hoch = new THREE.Vector3(0, 1, 0);
  let zeit = 0, gezeigt = null, flug = 0;

  function lege(von, bis) {
    weg.copy(bis).sub(von);
    const l = weg.length();
    seil.position.copy(von).addScaledVector(weg, 0.5);
    seil.quaternion.setFromUnitVectors(hoch, weg.normalize());
    seil.scale.set(1, l, 1);
  }

  function feiere(geschafft) {
    const a = ABSCHNITTE.find((x) => x.bis === gezeigt);
    if (!a) return;
    fuelle(glanz, a, 1.25);
    leuchtet = LEUCHTET;
    const orte = [];
    for (let i = 0; i < 16; i++) orte.push(new THREE.Vector3(...TURMTEILE[a.von + Math.floor(((i + 0.5) / 16) * (a.bis - a.von))].bis));
    geschafft(orte);
  }

  return {
    gruppe,
    get leuchtet() { return leuchtet > 0; },
    ziel(nr) {
      const t = TURMTEILE[Math.min(nr, TURMTEILE.length - 1)];
      return new THREE.Vector3(...t.von).lerp(p.set(...t.bis), 0.5);
    },
    // gelandet(ort): wird für jeden Träger aufgerufen, der oben ankommt.
    // geschafft(orte): wenn damit ein Bauabschnitt fertig ist
    zeige(s, dt, gelandet, geschafft) {
      zeit += dt;
      if (gezeigt === null || s.platziert < gezeigt || s.platziert - gezeigt > 15) { gezeigt = s.platziert; flug = 0; }
      const rueckstand = s.platziert - gezeigt;
      fliegt.visible = seil.visible = rueckstand > 0;
      if (rueckstand > 0) {
        flug += (dt / 1.5) * Math.min(6, rueckstand);
        winde.trommel.rotation.x -= dt * 9;
        if (flug >= 1) { gelandet(this.ziel(gezeigt)); gezeigt++; flug = 0; feiere(geschafft); if (gezeigt === s.platziert) fliegt.visible = seil.visible = false; }
        if (fliegt.visible) {
          const w = flug * flug * (3 - 2 * flug), zum = Math.max(0, (w - 0.75) * 4);
          teilLage(TURMTEILE[gezeigt], m).decompose(p, q, g);
          rolleOben.copy(p); rolleOben.y += 1.6;
          fliegt.position.lerpVectors(vonP, p, w);
          fliegt.position.y = vonP.y + (p.y - vonP.y) * Math.min(1, w * 1.25) + Math.sin(w * Math.PI) * 0.7;
          fliegt.quaternion.slerpQuaternions(vonQ, q, zum);
          fliegt.scale.lerpVectors(vonS, g, zum);
          haken.set(0, 0, 0.5).multiply(fliegt.scale).applyQuaternion(fliegt.quaternion).add(fliegt.position);
          lege(w < 0.5 ? winde.oben : rolleOben, haken);
        }
      }
      alle.count = gezeigt;
      leuchtet -= dt;
      glanz.visible = leuchtet > 0;
      glanzStoff.opacity = Math.max(0, leuchtet / LEUCHTET) ** 1.5 * 0.9;
      const a = abschnittVon(s);
      vorschau.visible = !!a && a.bis - s.platziert > 1;
      if (a && gefuellt !== a.nr) { gefuellt = a.nr; fuelle(vorschau, a, 0.9); }
      if (a) vorschau.count = a.bis - s.platziert - 1;
      const teil = TURMTEILE[s.platziert];
      umriss.visible = !!teil;
      if (!teil) return;
      const dran = s.hand?.art === 'traeger';
      umrissStoff.opacity = (dran ? 0.6 : 0.35) + Math.sin(zeit * 4) * (dran ? 0.2 : 0.1);
      teilLage(teil, umriss.matrix, 1.15);
      umriss.matrixWorldNeedsUpdate = true;
    },
  };
}
