// Der Turm: Sockel, eingebaute Träger, die weiße Struktur des aktuellen Abschnitts und der Seilzug für die Förderbänder

import * as THREE from 'three';
import { ABSCHNITTE, TURMTEILE, SOCKEL_HOEHE, TURM_MITTE } from '../daten/turm.js';
import { istGesetzt, offeneTeile } from '../regeln/turmbau.js';
import { SOCKEL, PFEILER } from '../daten/baustelle.js';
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
  const g = new THREE.Group();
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
  return { gruppe: g, trommel };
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
  // Zum Messen einmal alle eintragen. Danach bekommt jedes Teil den nächsten freien Platz, sobald es sitzt
  TURMTEILE.forEach((t, i) => alle.setMatrixAt(i, teilLage(t, m)));
  alle.computeBoundingSphere();
  alle.count = 0;
  gruppe.add(alle);

  const umrissStoff = new THREE.MeshBasicMaterial({ color: '#ff9b2f', transparent: true, opacity: 0.5, depthWrite: false });
  const umriss = new THREE.Mesh(einfach, umrissStoff);
  umriss.matrixAutoUpdate = false;
  // Der ganze Rest des Bauabschnitts, weiß: So sieht man, was noch fehlt
  const groesster = Math.max(...ABSCHNITTE.map((a) => a.bis - a.von));
  const vorschauStoff = new THREE.MeshBasicMaterial({ color: '#fff8e8', transparent: true, opacity: 0.2, depthWrite: false });
  const vorschau = new THREE.InstancedMesh(einfach, vorschauStoff, groesster);
  // Ein fertiger Abschnitt leuchtet kurz golden auf
  const glanzStoff = new THREE.MeshBasicMaterial({ color: '#ffc44d', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
  const glanz = new THREE.InstancedMesh(einfach, glanzStoff, groesster);
  vorschau.frustumCulled = glanz.frustumCulled = false;
  glanz.visible = false;
  gruppe.add(vorschau, glanz);
  const fuelle = (netz, teile, mehr) => { teile.forEach((nr, i) => netz.setMatrixAt(i, teilLage(TURMTEILE[nr], m, mehr))); netz.count = teile.length; netz.instanceMatrix.needsUpdate = true; };
  let gefuellt = null, leuchtet = 0;
  // Bis zu sechs Träger gleiten zugleich aus den Händen an ihren Platz, am Seilzug hängt immer nur einer
  const neuerTraeger = () => { const o = new THREE.Mesh(traegerGeo, stoffEisen); o.castShadow = true; o.visible = false; gruppe.add(o); return o; };
  const haende = Array.from({ length: 6 }, neuerTraeger), fliegt = neuerTraeger();
  const seil = new THREE.Mesh(rolle(0.018, 1, 5), new THREE.MeshBasicMaterial({ color: '#5a4636' }));
  gruppe.add(umriss, seil);

  // Lage des Trägers am Seilzug: im Bogen an seinen Platz
  const vonP = new THREE.Vector3(), vonQ = new THREE.Quaternion(), quer = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI / 2), oben = new THREE.Vector3(), vonS = new THREE.Vector3(1, 1, 1.25);
  const p = new THREE.Vector3(), q = new THREE.Quaternion(), g = new THREE.Vector3(), haken = new THREE.Vector3(), rolleOben = new THREE.Vector3(), weg = new THREE.Vector3(), hoch = new THREE.Vector3(0, 1, 0);
  let zeit = 0, stand = null, flug = 0, feier = null;
  let fluege = []; // aus den Händen: { teil, o, t, p, q, s }
  let warten = []; // am Seilzug: Nummern der Teile

  function lege(von, bis) {
    weg.copy(bis).sub(von);
    const l = weg.length();
    seil.position.copy(von).addScaledVector(weg, 0.5);
    seil.quaternion.setFromUnitVectors(hoch, weg.normalize());
    seil.scale.set(1, l, 1);
  }
  const mitte = (nr) => new THREE.Vector3(...TURMTEILE[nr].von).lerp(p.set(...TURMTEILE[nr].bis), 0.5);
  function sitzt(nr) {
    alle.setMatrixAt(alle.count, teilLage(TURMTEILE[nr], m));
    alle.instanceMatrix.addUpdateRange(alle.count * 16, 16);
    alle.instanceMatrix.needsUpdate = true;
    alle.count++;
  }
  // Geladen oder von außen geändert: alles auf einmal hinstellen
  function allesNeu(s) {
    for (const f of fluege) f.o.visible = false;
    fluege = []; warten = []; flug = 0; feier = null;
    alle.count = 0;
    for (let i = 0; i < TURMTEILE.length && alle.count < s.platziert; i++) if (istGesetzt(s, i)) { alle.setMatrixAt(alle.count, teilLage(TURMTEILE[i], m)); alle.count++; }
    alle.instanceMatrix.clearUpdateRanges();
    alle.instanceMatrix.needsUpdate = true;
  }
  function feiere(a, geschafft) {
    fuelle(glanz, Array.from({ length: a.bis - a.von }, (_, i) => a.von + i), 1.25);
    leuchtet = LEUCHTET;
    const orte = [];
    for (let i = 0; i < 16; i++) orte.push(new THREE.Vector3(...TURMTEILE[a.von + Math.floor(((i + 0.5) / 16) * (a.bis - a.von))].bis));
    geschafft(orte);
  }

  return {
    gruppe, seilzug: winde.gruppe,
    get leuchtet() { return leuchtet > 0; },
    // Ein Träger ist eingesetzt. kamera: Aus ihren Händen gleitet er los
    ereignis(e, kamera) {
      if (e.typ === 'abschnitt') feier = e.abschnitt;
      if (e.typ !== 'platziert') return;
      if (e.seilzug || !kamera) { warten.push(e.teil); return; }
      const o = haende.find((x) => !x.visible);
      if (!o) { sitzt(e.teil); return; }
      o.visible = true;
      fluege.push({ teil: e.teil, o, t: 0, p: new THREE.Vector3(0.22, -0.2, -0.45).applyMatrix4(kamera.matrixWorld), q: kamera.quaternion.clone(), s: new THREE.Vector3(0.6, 0.6, 1) });
    },
    // stelle: der Platz, auf den man gerade schaut. am: dorthin führt der Pfeil (beides Nummern oder null).
    // gelandet(ort, eigen): wird für jeden Träger aufgerufen, der ankommt. geschafft(orte): wenn ein Bauabschnitt fertig ist
    zeige(s, dt, { stelle = null, am = null, gelandet, geschafft }) {
      zeit += dt;
      if (stand !== s || alle.count + fluege.length + warten.length !== s.platziert) allesNeu(s);
      stand = s;
      for (const f of fluege) {
        f.t += dt / 0.3;
        if (f.t >= 1) { f.o.visible = false; sitzt(f.teil); gelandet(mitte(f.teil), true); continue; }
        const w = f.t * f.t * (3 - 2 * f.t);
        teilLage(TURMTEILE[f.teil], m).decompose(p, q, g);
        f.o.position.lerpVectors(f.p, p, w);
        f.o.quaternion.slerpQuaternions(f.q, q, w);
        f.o.scale.lerpVectors(f.s, g, w);
      }
      fluege = fluege.filter((f) => f.t < 1);
      if (warten.length) {
        flug += (dt / 1.5) * Math.min(6, warten.length);
        winde.trommel.rotation.x -= dt * 9;
        if (flug >= 1) { const nr = warten.shift(); sitzt(nr); gelandet(mitte(nr), false); flug = 0; }
      }
      fliegt.visible = seil.visible = warten.length > 0;
      if (warten.length) {
        const w = flug * flug * (3 - 2 * flug), zum = Math.max(0, (w - 0.75) * 4);
        teilLage(TURMTEILE[warten[0]], m).decompose(p, q, g);
        rolleOben.copy(p); rolleOben.y += 1.6;
        winde.gruppe.localToWorld(vonP.set(-0.6, 0.95, 0)); winde.gruppe.localToWorld(oben.set(0, 0.95, -0.1));
        vonQ.copy(winde.gruppe.quaternion).multiply(quer);
        fliegt.position.lerpVectors(vonP, p, w);
        fliegt.position.y = vonP.y + (p.y - vonP.y) * Math.min(1, w * 1.25) + Math.sin(w * Math.PI) * 0.7;
        fliegt.quaternion.slerpQuaternions(vonQ, q, zum);
        fliegt.scale.lerpVectors(vonS, g, zum);
        haken.set(0, 0, 0.5).multiply(fliegt.scale).applyQuaternion(fliegt.quaternion).add(fliegt.position);
        lege(w < 0.5 ? oben : rolleOben, haken);
      }
      if (feier && !fluege.some((f) => f.teil < feier.bis) && !warten.some((nr) => nr < feier.bis)) { feiere(feier, geschafft); feier = null; }
      leuchtet -= dt;
      glanz.visible = leuchtet > 0;
      glanzStoff.opacity = Math.max(0, leuchtet / LEUCHTET) ** 1.5 * 0.9;
      const traegt = s.hand?.art === 'traeger', gezeigt = traegt ? stelle ?? am : null, id = `${s.platziert}|${gezeigt}`;
      if (gefuellt !== id || stand !== s) { gefuellt = id; fuelle(vorschau, offeneTeile(s).filter((nr) => nr !== gezeigt), 0.9); }
      vorschau.visible = vorschau.count > 0;
      vorschauStoff.opacity = traegt ? 0.42 : 0.2;
      // Orange: Hier kommt der nächste hin. Kräftig, wenn man heranreicht
      umriss.visible = gezeigt !== null;
      if (gezeigt === null) return;
      umrissStoff.opacity = (stelle !== null ? 0.72 : 0.4) + Math.sin(zeit * (stelle !== null ? 7 : 4)) * 0.18;
      teilLage(TURMTEILE[gezeigt], umriss.matrix, 1.2);
      umriss.matrixWorldNeedsUpdate = true;
    },
  };
}
