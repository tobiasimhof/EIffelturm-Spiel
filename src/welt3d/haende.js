// Was man von sich selbst sieht: Hände, Werkzeug und was man trägt.
//
// Eigene kleine Szene, die über die Welt gezeichnet wird. So steckt nichts in den Stationen.
// Vor dem Auge gilt: z = vorn, y = oben, x = LINKS (wie bei der Figur, die nach +z schaut).

import * as THREE from 'three';
import { koennen } from '../regeln/ausbau.js';
import { ANFANG, FIGUR } from '../daten/werte.js';
import { ANGEBOT } from '../daten/angebot.js';
import { hoechstens, tragkraft } from '../regeln/training.js';
import { arbeiterNr } from '../regeln/arbeiter.js';
import { gueteBei } from '../regeln/sorten.js';
import { baueTruppe } from './arbeiter.js';
import { behaelter, hantel, trageDinge, werkzeug } from './dinge.js';
import { kasten, rolle, brocken, modell, stoff, stoffEisen, STOFF_HAND_GUETE, stoffHand, stoffHandEisen } from './formen.js';
import { glut } from './stoffe.js';
import { FARBE_ERZ, FARBE_KOHLE } from './stationen.js';

const LEDER = '#b07a42', LEDER2 = '#94622f', STULPE = '#7d4f27', HEMD = '#4a6d92', HEMD2 = '#3d5b7c';
const STUFEN = [ANFANG.schlaege, ...ANGEBOT.filter((w) => w.wirkt?.schlaege).map((w) => w.wirkt.schlaege)];
const VIEL = hoechstens('staerke'); // so viele Blöcke oder Träger trägt man höchstens
const V = (x, y, z) => new THREE.Vector3(x, y, z);

// Unterarm mit Hemdsärmel und Lederhandschuh. Der Arm zeigt nach oben (y), der Griff geht quer durch die Faust (x)
const ballen = new THREE.SphereGeometry(1, 20, 14), glied = (r, l) => new THREE.CapsuleGeometry(r, l, 5, 12);
const gedreht = (punkte) => new THREE.LatheGeometry(punkte.map(([r, h]) => new THREE.Vector2(r, h)), 24);
const wulst = (r, dick) => new THREE.TorusGeometry(r, dick, 8, 24).rotateX(Math.PI / 2);
const DUNKEL = '#9c6936'; // Fingerkuppen und Nähte
const ARM = [
  // Der Ärmel wirft Falten, am Ende ist er umgeschlagen
  { g: gedreht([[0.07, -0.57], [0.064, -0.44], [0.0605, -0.36], [0.0625, -0.335], [0.0575, -0.3], [0.0595, -0.272], [0.0545, -0.235], [0.0565, -0.207], [0.052, -0.165]]), f: HEMD, m: 'leder' },
  { g: gedreht([[0.05, -0.188], [0.0575, -0.186], [0.0592, -0.175], [0.0585, -0.146], [0.0565, -0.137], [0.05, -0.136]]), f: HEMD2 },
  { g: gedreht([[0.0535, -0.143], [0.0555, -0.137], [0.0515, -0.1], [0.044, -0.062], [0.041, -0.045]]), f: STULPE },
  { g: wulst(0.0545, 0.0032), f: LEDER2, p: [0, -0.138, 0] }, { g: wulst(0.0435, 0.0042), f: LEDER2, p: [0, -0.06, 0] },
];
const FINGER = [-0.034, -0.0115, 0.0115, 0.034];
const FAUST = [
  { g: ballen, f: LEDER, p: [0, -0.014, -0.013], s: [0.0505, 0.047, 0.033] },
  // Jeder Finger: über den Knöchel nach vorn, dann um den Griff nach unten
  ...FINGER.flatMap((x, i) => {
    const kurz = Math.abs(i - 1.5) * 0.003;
    return [
      { g: glied(0.0132, 0.034), f: LEDER, p: [x, 0.026, 0.004], r: [Math.PI / 2 - 0.25, 0, 0] },
      { g: ballen, f: LEDER, p: [x, 0.0265 + kurz * 0.4, 0.024], s: [0.0136, 0.0136, 0.0142] },
      { g: glied(0.0126, 0.026 - kurz), f: LEDER, p: [x, 0.009 + kurz, 0.032], r: [-0.1, 0, 0] },
      { g: glied(0.0119, 0.012), f: DUNKEL, m: 'leder', p: [x, -0.013 + kurz, 0.022], r: [1.1, 0, 0] },
    ];
  }),
];
const daumen = (seite) => ({ g: glied(0.0152, 0.04), f: LEDER, p: [seite * 0.043, 0.0, 0.022], r: [0.5, 0, seite * -0.75] });
// Offene Hand: Handfläche nach -z
const OFFEN = [
  { g: ballen, f: LEDER, p: [0, -0.002, 0], s: [0.0485, 0.051, 0.0215] },
  ...FINGER.flatMap((x, i) => {
    const kurz = Math.abs(i - 1.5) * 0.004;
    return [
      { g: glied(0.0129, 0.03), f: LEDER, p: [x * 1.02, 0.054 - kurz, -0.004], r: [-0.25, 0, 0] },
      { g: ballen, f: LEDER, p: [x * 1.04, 0.071 - kurz * 1.5, -0.01], s: [0.0131, 0.0131, 0.0131] },
      { g: glied(0.012, 0.024), f: DUNKEL, m: 'leder', p: [x * 1.06, 0.086 - kurz * 2, -0.017], r: [-0.6, 0, 0] },
    ];
  }),
];
// seite: 1 = linke Hand, -1 = rechte
const arm = (seite, offen) => modell([...ARM, ...(offen ? OFFEN : FAUST), daumen(offen ? -seite : seite)]);

const x = V(0, 0, 0), y = V(0, 0, 0), z = V(0, 0, 0), m = new THREE.Matrix4();
// Setzt eine Hand: wo sie greift, wo der Ellbogen ist (außerhalb des Bildes) und wohin der Griff zeigt
function setze(o, hand, ellbogen, griff) {
  y.subVectors(hand, ellbogen).normalize();
  x.copy(griff).addScaledVector(y, -griff.dot(y)).normalize();
  z.crossVectors(x, y);
  if (z.z < 0) { x.negate(); z.negate(); }
  o.quaternion.setFromRotationMatrix(m.makeBasis(x, y, z));
  o.position.copy(hand);
}
// Dreht ein Ding so, dass sein Stiel (z) in eine Richtung zeigt und seine Breite (x) ungefähr in eine andere
function richte(o, stiel, breit) {
  z.copy(stiel).normalize();
  x.copy(breit).addScaledVector(z, -breit.dot(z)).normalize();
  y.crossVectors(z, x);
  o.quaternion.setFromRotationMatrix(m.makeBasis(x, y, z));
}

const LINKS = V(0.44, -0.62, 0.02), RECHTS = V(-0.44, -0.62, 0.02); // Ellbogen
const VOR = V(0, 0, 1), QUER = V(1, 0, 0);

export function baueHaende(traegerGeo) {
  const szene = new THREE.Scene(), kamera = new THREE.PerspectiveCamera(58, 16 / 9, 0.02, 6);
  const wurzel = new THREE.Group();
  szene.add(wurzel);
  const alle = {}; // alles, was man in den Händen haben kann: { gruppe, folgt }
  // folgt: wie stark es beim Hoch- und Runterschauen mitgeht (1 = ganz, 0 = bleibt waagerecht)
  const neu = (name, folgt = 1) => { const g = new THREE.Group(); g.visible = false; wurzel.add(g); alle[name] = { gruppe: g, folgt }; return g; };
  const dinge = trageDinge(traegerGeo);

  // Rechts das Werkzeug, links Korb, Eimer oder ein Brocken
  const rechts = neu('werkzeug'), links = neu('behaelter');
  const dreher = new THREE.Group(), schulter = V(-0.4, -0.58, 0.05); // darum schwingt der Arm
  dreher.position.copy(schulter);
  rechts.add(dreher);
  const GRIFF = V(-0.215, -0.2, 0.43), STIEL = V(0.3, 0.8, 0.52), BREIT = V(0.75, -0.35, 0.75);
  const werkzeuge = STUFEN.map((_, i) => {
    const g = new THREE.Group(), o = werkzeug(i + 1);
    if (i < 4) {
      const hand = arm(-1);
      o.scale.setScalar(0.86);
      o.position.copy(GRIFF).addScaledVector(y.copy(STIEL).normalize(), -0.03);
      richte(o, STIEL, BREIT);
      setze(hand, GRIFF, RECHTS, STIEL);
      g.add(o, hand);
    } else {
      // Den Druckluftbohrer hält man waagerecht vor sich, die linke Hand stützt vorn
      const hand = arm(-1), stuetze = arm(1);
      o.scale.setScalar(0.8);
      o.position.set(-0.13, -0.2, 0.47);
      richte(o, V(0.14, -0.02, 1), QUER);
      setze(hand, V(-0.24, -0.165, 0.31), RECHTS, V(1, 0.1, 0.2));
      setze(stuetze, V(-0.03, -0.255, 0.5), LINKS, V(0.5, 0.2, 1));
      g.add(o, hand, stuetze);
      g.userData.stuetze = stuetze;
    }
    g.position.sub(schulter);
    dreher.add(g);
    return g;
  });
  const lasten = {};
  for (const [art, farben] of [['erz', FARBE_ERZ], ['kohle', FARBE_KOHLE]]) {
    // Mit bloßen Händen: ein Brocken auf der offenen Hand
    const klumpen = new THREE.Group(), hand = arm(1, true);
    setze(hand, V(0.23, -0.245, 0.45), LINKS, QUER);
    hand.rotateX(-0.75);
    const steine = modell([[0.07, 0, 0, 0], [0.055, -0.07, -0.01, 0.03], [0.05, 0.045, 0.02, 0.05], [0.045, -0.01, 0.06, 0.03]].map(([r, a, b, c], i) => ({ g: brocken(r), f: farben[i % 4], p: [a, b, c], r: [i, i * 2, 0] })));
    steine.position.set(0.2, -0.155, 0.49);
    klumpen.add(hand, steine);
    klumpen.userData.menge = (n) => { klumpen.visible = n > 0; };
    lasten[art] = { 1: klumpen };
    for (const kg of [2, 3]) {
      const g = new THREE.Group(), o = behaelter(kg, farben), h = arm(1), gross = kg === 2 ? 0.86 : 0.76, hoch = (kg === 2 ? 0.17 : 0.29) * gross;
      o.scale.setScalar(gross);
      o.position.set(0.22, -0.225 - hoch, 0.53);
      setze(h, V(0.22 + 0.2 * gross, -0.225, 0.51), V(0.62, -0.62, 0.05), V(0.1, 0, 1));
      g.add(o, h);
      g.rotation.x = -0.1;
      g.userData.menge = o.userData.menge;
      lasten[art][kg] = g;
    }
    links.add(...Object.values(lasten[art]));
  }

  // Die Schubkarre schiebt man vor sich her. Sie bleibt am Boden
  const karre = neu('karre', 0), karren = { erz: behaelter(5, FARBE_ERZ), kohle: behaelter(5, FARBE_KOHLE) };
  const kipp = new THREE.Group(), l = arm(1), r = arm(-1);
  setze(l, V(0.17, 0.27, -0.6), V(0.32, 0.3, -1.1), VOR); setze(r, V(-0.17, 0.27, -0.6), V(-0.32, 0.3, -1.1), VOR);
  kipp.add(...Object.values(karren), l, r);
  kipp.position.set(0, -FIGUR.auge, 1.12);
  kipp.rotation.x = 0.2;
  karre.add(kipp);

  // Kelle: der lange Stiel zeigt nach rechts unten zu den Händen
  const kelle = neu('kelle'), kl = arm(1), kr = arm(-1), topf = new THREE.Group();
  dinge.kelle.scale.setScalar(1);
  topf.add(dinge.kelle);
  topf.position.set(0.0, -0.3, 0.62); topf.scale.setScalar(0.72); topf.rotation.set(0, 0.62, 0);
  setze(kl, V(-0.115, -0.22, 0.47), V(0.3, -0.62, 0.05), V(-0.55, 0.3, -0.8)); setze(kr, V(-0.2, -0.175, 0.36), RECHTS, V(-0.55, 0.3, -0.8));
  kelle.add(topf, kl, kr);

  // Eisenblöcke trägt man vor dem Bauch, immer drei nebeneinander und darauf die nächsten, ab zehn sind es vier. So kann man sie zählen
  const block = neu('block'), bl = arm(1), br = arm(-1);
  const heiss = glut(), bloecke = Array.from({ length: VIEL }, () => { const o = new THREE.Mesh(kasten(0.112, 0.07, 0.25), heiss); block.add(o); return o; });
  heiss.userData.heiss(0.3);
  block.add(bl, br);

  // Träger liegen auf der rechten Schulter. Schaut man nach oben, verdecken sie den Turm nicht
  const traeger = neu('traeger', 0.3), tr = arm(-1);
  // Der wievielte liegt wo? [Platz, Lage]: unten bis zu sechs, darüber immer auf Lücke
  const PLATZ = [[0, 0], [1, 0], [0.5, 1], [2, 0], [1.5, 1], [1, 2], [3, 0], [2.5, 1], [2, 2], [1.5, 3], [4, 0], [3.5, 1], [3, 2], [2.5, 3], [5, 0], [4.5, 1]];
  const lang = PLATZ.slice(0, VIEL).map(([a, b]) => { const o = new THREE.Mesh(traegerGeo, stoffEisen); o.scale.set(0.58, 0.58, 1.5); o.position.set(a * -0.085, b * 0.097, -0.5); return o; });
  const buendel = new THREE.Group();
  buendel.add(...lang);
  buendel.position.set(-0.24, -0.17, 0); buendel.rotation.set(-0.03, -0.17, 0);
  setze(tr, V(-0.32, -0.225, 0.44), V(-0.5, -0.7, 0.1), V(-0.17, 0, 1));
  traeger.add(buendel, tr);

  // Arbeiter trägt man vor sich her. Sie schauen einen an und strampeln
  const leute = neu('arbeiter'), al = arm(1), ar = arm(-1), truppe = baueTruppe(VIEL);
  leute.add(truppe.gruppe, al, ar);

  // Beim Walzen drehen beide Hände an der Kurbel. Sie sieht von jeder Seite der Walze gleich aus
  const kurbel = neu('kurbel'), ul = arm(1), ur = arm(-1), griff = modell([{ g: rolle(0.021, 0.34, 8), f: '#8a5a34', r: [0, 0, Math.PI / 2] }, { g: rolle(0.027, 0.03, 8), f: '#4b4a55', r: [0, 0, Math.PI / 2], p: [0.17, 0, 0] }, { g: rolle(0.027, 0.03, 8), f: '#4b4a55', r: [0, 0, Math.PI / 2], p: [-0.17, 0, 0] }], stoffEisen);
  const hebel = modell([{ g: kasten(0.036, 0.2, 0.026), f: '#4b4a55', p: [0, -0.085, 0] }, { g: rolle(0.034, 0.05, 8), f: '#5d5b68', r: [0, 0, Math.PI / 2], p: [0, -0.18, 0] }], stoffEisen);
  hebel.position.x = -0.2;
  kurbel.add(ul, ur, griff, hebel);

  // Die Kugelhantel aus dem Trainingspark, mit beiden Händen vor der Brust
  const hanteln = neu('hantel'), hl = arm(1), hr = arm(-1), stange = hantel();
  stange.scale.setScalar(0.8);
  hanteln.add(hl, hr, stange);

  // Leere Fäuste: Auf dem Laufband schwingen sie mit, an der Sprungglocke holt man damit Schwung
  const faeuste = neu('faeuste'), fl = arm(1), fr = arm(-1);
  faeuste.add(fl, fr);

  // Der Schlauch: vorn das Strahlrohr aus Messing, dahinter hängt er nach unten weg
  const schlauch = neu('schlauch'), sl = arm(1), sr = arm(-1), rohr = new THREE.Group(), hinten = V(-0.33, -0.23, 0.2), vorn = V(-0.19, -0.1, 0.62);
  const bogen = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(0, 0, 0), V(0, -0.004, -0.09), V(-0.03, -0.05, -0.2), V(-0.08, -0.2, -0.28), V(-0.12, -0.5, -0.3)]), 16, 0.036, 10);
  rohr.add(modell([{ g: rolle(0.021, 0.2, 14, 0.036), f: '#d9a441', p: [0, 0, 0.36], r: [Math.PI / 2, 0, 0] }, { g: rolle(0.026, 0.03, 14), f: '#b98328', p: [0, 0, 0.455], r: [Math.PI / 2, 0, 0] }, { g: rolle(0.041, 0.035, 14), f: '#d9a441', p: [0, 0, 0.25], r: [Math.PI / 2, 0, 0] }, { g: rolle(0.041, 0.035, 14), f: '#d9a441', p: [0, 0, 0.02], r: [Math.PI / 2, 0, 0] }], stoffEisen),
    modell([{ g: rolle(0.036, 0.24, 14), f: '#8d3b2c', p: [0, 0, 0.135], r: [Math.PI / 2, 0, 0] }, { g: bogen, f: '#d9c79c' }]));
  richte(rohr, y.subVectors(vorn, hinten).clone(), QUER);
  schlauch.add(rohr, sl, sr);

  // Eigene Stoffe: Dieselben in zwei Szenen mit verschiedenem Licht müsste die Grafikkarte jedes Mal umrechnen
  const eigene = new Map([[stoff, stoffHand], [stoffEisen, stoffHandEisen]]);
  szene.traverse((o) => { if (o.isMesh) { o.material = eigene.get(o.material) ?? o.material; o.castShadow = o.receiveShadow = false; o.frustumCulled = false; } });

  let druck = 0; // steigt, solange Wasser aus dem Schlauch kommt
  let kraft = 0, faustHoch = 0; // wie weit man zum Sprung ausholt, und wie hoch die Faust beim Sprung ist
  let hub = 9, geschafft = false, hoch = 0; // seit wann die Hantel hochgeht, ob ganz, und wie hoch sie gerade ist
  let zeigt = null, tief = 1, schlag = 9, greif = 9, ruhe = 0, zeit = 0, dreh = 0, amHaufen = 0, haufenRest = 0;
  const wechsel = (name) => { for (const [n, a] of Object.entries(alle)) a.gruppe.visible = n === name || (name === 'werkzeug' && n === 'behaelter'); zeigt = name; };

  return {
    szene, kamera,
    licht(...lichter) { szene.add(...lichter); },
    // Kurze Bewegung nach einem Klick, und ein Schlag mit dem Werkzeug
    greif() { greif = 0; },
    schlag() { schlag = 0; },
    // Hantel stemmen: ganz hoch oder nur ein Stück, dann sackt sie ab
    stemme(ganz) { hub = 0; geschafft = ganz; },
    // auge: die Kamera der Welt
    zeige(s, dt, { auge, arbeitet, haufen, gang, wackeln, spritzt }) {
      const k = koennen(s), stufe = STUFEN.indexOf(k.schlaege), menge = s.hand?.menge ?? 0, art = s.hand?.art;
      zeit += dt; schlag += dt; greif += dt; hub += dt;
      // Kurz woanders hinschauen heißt noch nicht, dass man mit dem Losschlagen aufhört
      haufenRest = haufen ? 0.4 : haufenRest - dt;
      const schlaegt = haufenRest > 0, last = art === 'erz' || art === 'kohle';
      const soll = arbeitet ? 'kurbel' : s.uebung ? (s.uebung.uebt === 'staerke' ? 'hantel' : 'faeuste') : art && !last ? art : last && k.hol === 5 && !schlaegt ? 'karre' : 'werkzeug';
      // Wechseln: Hände kurz nach unten aus dem Bild, dann mit dem Neuen wieder hoch
      if (zeigt === null) wechsel(soll);
      tief = zeigt === soll ? Math.max(0, tief - dt * 6.5) : Math.min(1, tief + dt * 9);
      if (tief >= 1 && zeigt !== soll) wechsel(soll);

      kamera.aspect = auge.aspect; kamera.updateProjectionMatrix();
      kamera.position.set(0, 0, 0); kamera.quaternion.copy(auge.quaternion); kamera.updateMatrixWorld();
      const w = auge.rotation.y, n = auge.rotation.x, folgt = alle[zeigt].folgt;
      wurzel.rotation.set(-n * folgt, w + Math.PI, 0, 'YXZ');
      ruhe = Math.sin(zeit * 1.7) * 0.003;
      const g = wackeln ? gang.schwung : 0, geste = greif < 0.3 ? Math.sin((greif / 0.3) * Math.PI) : 0;
      wurzel.position.set(Math.cos(gang.takt) * -0.012 * g, ruhe - Math.abs(Math.sin(gang.takt)) * 0.012 * g - tief * tief * 0.42, 0).applyEuler(wurzel.rotation);
      for (const a of Object.values(alle)) a.gruppe.position.set(0, -0.04 * geste, 0.09 * geste);

      if (zeigt === 'werkzeug') {
        // Am Haufen hebt man das Werkzeug an, unterwegs hängt es tiefer
        amHaufen = THREE.MathUtils.damp(amHaufen, schlaegt ? 1 : 0, 12, dt);
        werkzeuge.forEach((o, i) => { o.visible = i === stufe; });
        const bohrt = stufe === 4, stuetze = werkzeuge[4].userData.stuetze;
        stuetze.visible = !(last && menge && k.hol < 5) && !(k.hol > 1 && k.hol < 5);
        // Der Schlag trifft sofort, das Ausholen kommt danach
        const hin = schlag < 0.06 ? schlag / 0.06 : schlag < 0.1 ? 1 : Math.max(0, 1 - (schlag - 0.1) / 0.17), hieb = hin * hin * (3 - 2 * hin);
        dreher.rotation.set(bohrt ? 0 : hieb * 0.72 - (1 - amHaufen) * 0.1, bohrt ? 0 : hieb * -0.12, 0);
        dreher.position.copy(schulter);
        dreher.position.y -= (1 - amHaufen) * (bohrt ? 0.05 : 0.075);
        if (bohrt) { const zittert = schlag < 0.2 ? Math.sin(zeit * 95) * 0.006 : 0; dreher.position.z += hieb * 0.1 + zittert; dreher.position.y += zittert; }
        const was = last ? art : haufen ?? 'erz';
        for (const [a, je] of Object.entries(lasten)) for (const [kg, o] of Object.entries(je)) {
          o.visible = a === was && +kg === k.hol;
          if (o.visible) o.userData.menge(last ? menge : 0);
        }
      } else if (zeigt === 'karre') {
        for (const [a, o] of Object.entries(karren)) { o.visible = a === (last ? art : 'erz'); if (o.visible && last) o.userData.menge(menge); }
        kipp.rotation.z = Math.sin(gang.takt) * 0.02 * g;
      } else if (zeigt === 'kelle') { if (menge) dinge.kelle.userData.menge(menge); }
      else if (zeigt === 'block') {
        const reihe = menge > 9 ? 4 : 3, klein = menge > 9 ? 0.74 : 1, unten = Math.min(reihe, menge), breit = unten * 0.06 * klein + 0.035; // viele sind kleiner, damit man darüber hinwegsieht
        if (menge) bloecke.forEach((o, i) => {
          const lage = Math.floor(i / reihe), dort = Math.min(reihe, menge - lage * reihe);
          o.visible = i < menge;
          o.scale.setScalar(klein);
          o.position.set((i % reihe - (dort - 1) / 2) * 0.12 * klein, (klein < 1 ? -0.29 : -0.265) + lage * 0.073 * klein, 0.54);
        });
        if (menge) { setze(bl, y.set(breit, -0.285, 0.5).clone(), LINKS, VOR); setze(br, y.set(-breit, -0.285, 0.5).clone(), RECHTS, VOR); }
      } else if (zeigt === 'arbeiter') {
        const n = art === 'arbeiter' ? menge : 0, vorn = Math.min(4, n), breit = vorn * 0.076 + 0.02;
        if (n) {
          truppe.zeige(s.hand.wer.map((id, i) => { const reihe = Math.floor(i / 4), dort = Math.min(4, n - reihe * 4); return { a: arbeiterNr(s, id), gross: 0.7, x: (i % 4 - (dort - 1) / 2) * 0.152, y: -0.41 + reihe * 0.06, z: 0.6 + reihe * 0.13, blick: Math.PI + (i % 2 ? 0.25 : -0.25), art: 'haengt', t: zeit + i * 0.7 }; }));
          setze(al, y.set(breit, -0.31, 0.58).clone(), LINKS, VOR); setze(ar, y.set(-breit, -0.31, 0.58).clone(), RECHTS, VOR);
        }
      } else if (zeigt === 'schlauch') {
        // Der Druck rüttelt am Rohr
        druck = THREE.MathUtils.damp(druck, spritzt ? 1 : 0, 14, dt);
        const wackelt = Math.sin(zeit * 71) * 0.0035 * druck, zurueck = druck * -0.03;
        rohr.position.set(hinten.x + wackelt, hinten.y + Math.sin(zeit * 53) * 0.0035 * druck, hinten.z + zurueck);
        const auf = (w) => y.lerpVectors(hinten, vorn, w).add(x.set(wackelt, 0, zurueck)).clone();
        setze(sr, auf(0.14), RECHTS, V(1, 0.25, 0.1)); setze(sl, auf(0.5), LINKS, V(1, -0.25, -0.1));
      } else if (zeigt === 'hantel') {
        const u = Math.min(1, hub / (geschafft ? 0.55 : 0.5)), weich = (w) => w * w * (3 - 2 * w);
        const soweit = geschafft ? weich(Math.min(1, u / 0.3)) * (1 - weich(Math.max(0, (u - 0.5) / 0.5))) * 0.24 : Math.sin(Math.PI * u) * 0.07;
        hoch += (soweit - hoch) * (1 - Math.exp(-dt * 24)); // Beim nächsten Treffer kann sie noch oben sein: nie springen
        const kippt = geschafft ? 0 : Math.sin(u * 14) * (1 - u) * 0.12, hy = -0.085 + hoch, hz = 0.5 - hoch * 0.12;
        stange.position.set(0, hy, hz); stange.rotation.z = kippt;
        stange.userData.stufe(tragkraft(s));
        for (const [o, seite, ellbogen] of [[hl, 1, LINKS], [hr, -1, RECHTS]]) setze(o, y.set(seite * 0.104, hy + seite * kippt * 0.104, hz).clone(), z.copy(ellbogen).add(x.set(0, hoch * 0.6, 0)).clone(), QUER);
      } else if (zeigt === 'faeuste') {
        const u = s.uebung, rennt = u?.uebt === 'tempo' ? Math.min(1, 0.45 + u.serie * 0.08) : 0, takt = (u?.ort ?? 0) * Math.PI;
        kraft = THREE.MathUtils.damp(kraft, u?.kraft ?? 0, u?.kraft == null ? 16 : 30, dt);
        faustHoch = THREE.MathUtils.damp(faustHoch, u?.uebt === 'sprung' && u.erfolg && s.figur.luft ? 1 : 0, 11, dt);
        for (const [o, seite, ellbogen] of [[fl, 1, LINKS], [fr, -1, RECHTS]]) {
          const vor = Math.cos(takt) * seite * rennt, faust = seite < 0 ? faustHoch : 0;
          y.set(seite * (0.31 - Math.max(0, vor) * 0.05 - faust * 0.2), -0.185 + vor * 0.075 - kraft * 0.13 + faust * 0.33, 0.43 + vor * 0.07 - kraft * 0.12 + faust * 0.1);
          setze(o, y.clone(), z.copy(ellbogen).add(x.set(0, faust * 0.3, 0)).clone(), QUER);
        }
      } else if (zeigt === 'traeger') {
        if (menge) lang.forEach((o, i) => { o.visible = i < menge; o.material = STOFF_HAND_GUETE[gueteBei(s.hand, i, menge)]; });
        // Mehr als fünf sind ein dickes Bündel: etwas kleiner und tiefer, damit man daran vorbeisieht
        if (menge) { const viele = Math.min(3, Math.max(0, menge - 5)) / 3, mehr = Math.max(0, menge - 8) / 8; buendel.scale.setScalar(1 - viele * 0.2 - mehr * 0.18); buendel.position.y = -0.17 - viele * 0.05 - mehr * 0.03; }
      }
      else {
        dreh += dt * 4;
        const o = Math.cos(dreh) * 0.085, v = Math.sin(dreh) * 0.085;
        griff.position.set(0, -0.18 + o, 0.5 + v);
        hebel.position.set(-0.2, -0.18 + o, 0.5 + v); hebel.rotation.x = dreh;
        setze(ur, y.set(-0.09, -0.18 + o, 0.5 + v).clone(), RECHTS, QUER);
        setze(ul, y.set(0.09, -0.18 + o, 0.5 + v).clone(), LINKS, QUER);
      }
    },
  };
}
