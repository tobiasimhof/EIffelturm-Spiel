// Der Turm: Sockel, eingebaute Träger und die weiße Struktur des aktuellen Abschnitts

import * as THREE from 'three';
import { ABSCHNITTE, SCHAFT_TEILE, SCHRITTE, STUECK, TURMTEILE, SOCKEL_HOEHE, imStueck, pfeilerVon } from '../daten/turm.js';
import { gueteVon } from '../regeln/sorten.js';
import { istGesetzt, offeneTeile } from '../regeln/turmbau.js';
import { SOCKEL } from '../daten/baustelle.js';
import { GUETE, STOFF_GUETE, kasten, modell, stoffEisen, stoffTurm } from './formen.js';
import { standschatten } from './stoffe.js';
import { genauigkeit, hinterDemBoden, teilLage, traegerEinfach, traegerFern, traegerWeit } from './traeger.js';

const LEUCHTET = 2.6; // Sekunden
const SCHEIBE = 3; // Meter
const FRUEHER = 4; // Meter: Träger werden etwas früher einfach gezeichnet als das Gerüst. Oben stehen alle vier Pfeiler dicht beisammen

function sockelSteine(x, z) {
  return [
    { g: kasten(1.7, 0.3, 1.7), f: '#cbbd9f', p: [x, 0.15, z] },
    { g: kasten(1.45, 0.2, 1.45), f: '#d8cbb3', p: [x, 0.38, z] },
    { g: kasten(1.2, SOCKEL_HOEHE - 0.48, 1.2), f: '#e8dec9', p: [x, SOCKEL_HOEHE / 2 + 0.22, z] },
  ];
}

export function baueTurm(traegerGeo) {
  const gruppe = new THREE.Group(), einfach = traegerEinfach(), formen = [einfach, traegerFern(), traegerWeit()];
  // Alle vier Fundamente liegen von Anfang an da. Hinten geht es später weiter
  gruppe.add(modell(SOCKEL.flatMap((s) => sockelSteine(s.x, s.z))), standschatten(SOCKEL.map((s) => [s.x, s.z, 1.7, 1.7])));

  // In Scheiben übereinander: Was darunter oder darüber aus dem Bild ist, wird nicht gezeichnet
  const m = new THREE.Matrix4(), lage = TURMTEILE.map((t) => Math.max(0, Math.floor((t.von[1] + t.bis[1]) / 2 / SCHEIBE))), anzahl = Math.max(...lage) + 1;
  // Jeder Pfeiler für sich, und die Etage auch. Im Schaft sind die vier Ecken so dicht beisammen, dass eine Scheibe für alle reicht
  const scheibeNr = lage.map((l, nr) => l + ((nr < SCHAFT_TEILE ? pfeilerVon(nr) : 0) + SCHRITTE.findLastIndex((x) => nr >= x.ab) * 4) * anzahl), belegt = [...new Set(scheibeNr)];
  const scheibeVon = scheibeNr.map((nr) => belegt.indexOf(nr));
  const scheiben = belegt.map((_, i) => {
    const teile = TURMTEILE.filter((_t, nr) => scheibeVon[nr] === i), o = new THREE.InstancedMesh(einfach, stoffTurm, teile.length);
    o.castShadow = o.receiveShadow = true;
    // Zum Messen einmal alle eintragen. Danach bekommt jedes Teil den nächsten freien Platz, sobald es sitzt
    // Eine Farbe je Teil haben alle Scheiben von Anfang an. Hätten sie nur manche, müsste die Grafikkarte ständig umschalten
    teile.forEach((t, j) => { o.setMatrixAt(j, teilLage(t, m)); o.setColorAt(j, GUETE[0]); });
    o.computeBoundingSphere();
    o.count = 0;
    gruppe.add(o);
    return o;
  });
  let drin = 0; // so viele Teile stehen schon

  const umrissStoff = new THREE.MeshBasicMaterial({ color: '#ff9b2f', transparent: true, opacity: 0.5, depthWrite: false });
  const umriss = new THREE.InstancedMesh(einfach, umrissStoff, STUECK); // im Schaft ein ganzes Stück
  umriss.frustumCulled = false;
  // Der ganze Rest des Bauabschnitts, weiß: So sieht man, was noch fehlt. Oben baut man an vier Pfeilern zugleich
  const groesster = 4 * Math.max(...ABSCHNITTE.map((a) => a.bis - a.von));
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
  // So viele Träger gleiten höchstens zugleich aus den Händen an ihren Platz
  const neuerTraeger = () => { const o = new THREE.Mesh(traegerGeo, stoffEisen); o.castShadow = true; o.visible = false; gruppe.add(o); return o; };
  const haende = Array.from({ length: 12 }, neuerTraeger);
  gruppe.add(umriss);

  const p = new THREE.Vector3(), q = new THREE.Quaternion(), g = new THREE.Vector3();
  let zeit = 0, stand = null, feiern = [];
  let fluege = []; // aus den Händen: { teil, guete, o, t, p, q, s }
  const mitte = (nr) => new THREE.Vector3(...TURMTEILE[nr].von).lerp(p.set(...TURMTEILE[nr].bis), 0.5);
  function sitzt(nr, guete) {
    const o = scheiben[scheibeVon[nr]];
    o.setMatrixAt(o.count, teilLage(TURMTEILE[nr], m));
    o.instanceMatrix.addUpdateRange(o.count * 16, 16);
    o.setColorAt(o.count, GUETE[guete]);
    o.instanceColor.addUpdateRange(o.count * 3, 3);
    o.instanceMatrix.needsUpdate = o.instanceColor.needsUpdate = true;
    o.count++; drin++;
  }
  // Geladen oder von außen geändert: alles auf einmal hinstellen
  function allesNeu(s) {
    for (const f of fluege) f.o.visible = false;
    fluege = []; feiern = [];
    drin = 0;
    for (const o of scheiben) o.count = 0;
    for (let i = 0; i < TURMTEILE.length && drin < s.platziert; i++) if (istGesetzt(s, i)) sitzt(i, gueteVon(s, i));
    for (const o of scheiben) for (const x of [o.instanceMatrix, o.instanceColor]) { x.clearUpdateRanges(); x.needsUpdate = true; }
  }
  // Meistens ist es ein Abschnitt, es können aber auch mehrere auf einmal sein
  function feiere(fertige, geschafft) {
    fuelle(glanz, fertige.slice(0, 4).flatMap((a) => Array.from({ length: a.bis - a.von }, (_, i) => a.von + i)), 1.25);
    leuchtet = LEUCHTET;
    for (const a of fertige) geschafft(Array.from({ length: 16 }, (_, i) => new THREE.Vector3(...TURMTEILE[a.von + Math.floor(((i + 0.5) / 16) * (a.bis - a.von))].bis)));
  }

  return {
    gruppe,
    get leuchtet() { return leuchtet > 0; },
    // Ein Träger ist eingesetzt. kamera: Aus ihren Händen gleitet er los, oder aus denen eines Monteurs (e.von)
    ereignis(e, kamera) {
      if (e.typ === 'abschnitt') feiern.push(e.abschnitt);
      if (e.typ !== 'platziert') return;
      const o = kamera && haende.find((x) => !x.visible);
      const { guete = 0 } = e;
      if (!o) { sitzt(e.teil, guete); return; }
      o.visible = true;
      o.material = STOFF_GUETE[guete];
      fluege.push({ teil: e.teil, guete, geld: e.geld, mit: !!e.mit, o, t: 0, von: e.von, ...(e.von ? { p: new THREE.Vector3(e.von.x, e.von.y + 0.53, e.von.z), q: new THREE.Quaternion(), s: new THREE.Vector3(0.8, 0.8, 0.72) } : { p: new THREE.Vector3(0.22, -0.2, -0.45).applyMatrix4(kamera.matrixWorld), q: kamera.quaternion.clone(), s: new THREE.Vector3(0.6, 0.6, 1) }) });
    },
    // stelle: der Platz, auf den man gerade schaut. am: dorthin führt der Pfeil (beides Nummern oder null).
    // gelandet(ort, von): wird für jeden Träger aufgerufen, der ankommt, bei einem ganzen Stück nur einmal. geschafft(orte): wenn ein Bauabschnitt fertig ist
    zeige(s, dt, { stelle = null, am = null, gelandet, geschafft }) {
      zeit += dt;
      if (stand !== s || drin + fluege.length !== s.platziert) allesNeu(s);
      stand = s;
      for (const o of scheiben) {
        const { center, radius } = o.boundingSphere;
        o.geometry = formen[genauigkeit(center.distanceTo(p.copy(s.figur)) - radius + FRUEHER + hinterDemBoden(s, center.y), formen.indexOf(o.geometry))];
      }
      for (const f of fluege) {
        f.t += dt / 0.3;
        if (f.t >= 1) { f.o.visible = false; sitzt(f.teil, f.guete); if (!f.mit) gelandet(mitte(f.teil), f.von, f.geld); continue; }
        const w = f.t * f.t * (3 - 2 * f.t);
        teilLage(TURMTEILE[f.teil], m).decompose(p, q, g);
        f.o.position.lerpVectors(f.p, p, w);
        f.o.quaternion.slerpQuaternions(f.q, q, w);
        f.o.scale.lerpVectors(f.s, g, w);
      }
      fluege = fluege.filter((f) => f.t < 1);
      const bereit = feiern.filter((a) => !fluege.some((f) => f.teil >= a.von && f.teil < a.bis));
      if (bereit.length) { feiern = feiern.filter((a) => !bereit.includes(a)); feiere(bereit, geschafft); }
      leuchtet -= dt;
      glanz.visible = leuchtet > 0;
      glanzStoff.opacity = Math.max(0, leuchtet / LEUCHTET) ** 1.5 * 0.9;
      const traegt = s.hand?.art === 'traeger', gezeigt = traegt ? stelle ?? am : null, id = `${s.platziert}|${gezeigt}`;
      if (gefuellt !== id || stand !== s) { gefuellt = id; const dort = gezeigt === null ? [] : imStueck(gezeigt); fuelle(vorschau, offeneTeile(s).filter((nr) => !dort.includes(nr)), 0.9); fuelle(umriss, dort, 1.2); }
      vorschau.visible = vorschau.count > 0;
      // An der Spitze baut man allein: Dort sieht man auch mit leeren Händen gut, wo es weitergeht
      vorschauStoff.opacity = traegt ? 0.42 : s.aufzug.abgebaut ? 0.4 + Math.sin(zeit * 3) * 0.12 : 0.2;
      // Orange: Hier kommt der nächste hin. Kräftig, wenn man heranreicht
      umriss.visible = gezeigt !== null;
      if (gezeigt === null) return;
      umrissStoff.opacity = (stelle !== null ? 0.72 : 0.4) + Math.sin(zeit * (stelle !== null ? 7 : 4)) * 0.18;
    },
  };
}
