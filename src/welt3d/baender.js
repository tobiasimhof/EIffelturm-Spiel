// Förderbänder und Gießrinnen: die Stücke, die wandernden Pfeile, alles was darauf fährt und die Vorschau beim Verlegen.
// Gleiche Teile werden zusammen gezeichnet, so bleiben auch viele Bänder flüssig.

import * as THREE from 'three';
import { BAND, GREIFARM } from '../daten/werte.js';
import { koennen } from '../regeln/ausbau.js';
import { teil } from '../regeln/bruecke.js';
import { bodenVon } from '../regeln/raster.js';
import { besteGuete } from '../regeln/sorten.js';
import { anschlussVon, rinneVon } from '../regeln/transport.js';
import { wareVon } from './dinge.js';
import { kasten, rolle, verschmelze, stoff, stoffEisen } from './formen.js';
import { glut, standschatten } from './stoffe.js';
import { EISEN, EISEN2, HOLZ, HOLZ2, MESSING } from './stationen.js';

const Z = BAND.zelle, HOCH = 0.13, GUMMI = '#4b4038';
const rand = (b, t, x, z) => ({ g: kasten(b, 0.13, t), f: HOLZ, p: [x, 0.075, z] });
// Alle Stücke laufen nach rechts (+x). Ecken biegen nach vorn (+z) oder hinten (-z) ab.
const gerade = (...raender) => [

    { g: kasten(Z, 0.05, 0.38), f: GUMMI, p: [0, 0.095, 0] }, { g: kasten(Z, 0.06, 0.3), f: HOLZ2, p: [0, 0.035, 0] },
    ...raender.map((z) => rand(Z, 0.055, 0, z)),
    { g: rolle(0.03, 0.47, 6), f: MESSING, r: [Math.PI / 2, 0, 0], p: [Z / 2 - 0.03, 0.085, 0] },
];
const STUECKE = {
  gerade: () => gerade(0.215, -0.215),
  // Hier zweigt ein Band ab oder mündet von der Seite ein: vier Eckpfosten, dazu ein Rand an jeder Seite, an der nichts weitergeht
  offen: () => [
    { g: kasten(Z, 0.05, Z), f: GUMMI, p: [0, 0.095, 0] }, { g: kasten(Z, 0.06, 0.3), f: HOLZ2, p: [0, 0.035, 0] }, { g: kasten(0.3, 0.06, Z), f: HOLZ2, p: [0, 0.035, 0] },
    ...[-0.215, 0.215].flatMap((x) => [-0.215, 0.215].map((z) => rand(0.07, 0.07, x, z))),
  ],
  bandrand: () => [{ g: kasten(0.055, 0.13, 0.36), f: HOLZ, p: [0.215, 0.075, 0] }],
  // Die Drehscheibe in der Mitte einer Weiche
  scheibe: () => [{ g: rolle(0.2, 0.012, 16), f: MESSING, p: [0, 0.123, 0] }, { g: rolle(0.175, 0.014, 16), f: EISEN2, p: [0, 0.124, 0] }],
  vorn: () => ecke(1),
  hinten: () => ecke(-1),
  // Brücke: das Stück oben und die Auffahrt, umgedreht ist sie die Abfahrt. Unten passt alles durch, was auf einem Band oder in einer Rinne fährt
  bruecke: () => [
    { g: kasten(Z, 0.05, 0.38), f: GUMMI, p: [0, 0.095, 0] }, { g: kasten(Z, 0.025, 0.42), f: HOLZ2, p: [0, 0.058, 0] }, rand(Z, 0.055, 0, 0.215), rand(Z, 0.055, 0, -0.215),
    { g: rolle(0.03, 0.47, 6), f: MESSING, r: [Math.PI / 2, 0, 0], p: [Z / 2 - 0.03, 0.085, 0] },
  ],
  auffahrt: () => {
    const w = Math.atan2(BRUECKE_HOCH, Z), lang = Math.hypot(BRUECKE_HOCH, Z) + 0.03, y = 0.1 + BRUECKE_HOCH / 2;
    return [
      { g: kasten(lang, 0.04, 0.38), f: GUMMI, r: [0, 0, w], p: [0, y, 0] }, { g: kasten(0.05, 0.05, 0.42), f: HOLZ2, p: [Z / 2 - 0.04, BRUECKE_HOCH * 0.45, 0] },
      ...[-0.215, 0.215].flatMap((z) => [
        { g: kasten(lang + 0.02, 0.12, 0.055), f: HOLZ, r: [0, 0, w], p: [0, y - 0.01, z] },
        { g: kasten(0.055, BRUECKE_HOCH, 0.055), f: HOLZ2, p: [Z / 2 - 0.04, BRUECKE_HOCH / 2, z * 0.9] }, { g: kasten(0.045, BRUECKE_HOCH / 2, 0.045), f: HOLZ2, p: [-0.02, BRUECKE_HOCH / 4, z * 0.9] },
      ]),
    ];
  },
  rampe: () => rampe(-Z / 2),
  steil: () => rampe(Z / 2),
  rinne: () => trog(-0.17, 0.17),
  rinneEnde: () => [...trog(-0.17, 0.17), { g: kasten(0.1, 0.18, 0.3), f: '#cdbfa6', p: [0.205, 0.225, 0] }],
  rinneVorn: () => trogEcke(1),
  rinneHinten: () => trogEcke(-1),
  // Hier zweigt eine Rinne ab: Boden mit vier Ecksteinen, dazu eine Wand an jeder Seite, an der nichts weitergeht
  kreuzung: () => [
    { g: kasten(Z - 0.03, 0.2, Z - 0.03), f: STEIN2, p: [0, 0.1, 0] }, ...[0, Math.PI / 2].map((w) => ({ g: kasten(Z, 0.03, 0.26), f: SCHLACKE, r: [0, w, 0], p: [0, 0.205, 0] })),
    ...[-0.19, 0.19].flatMap((x) => [-0.19, 0.19].map((z) => ({ g: kasten(0.12, 0.17, 0.12), f: ZIEGEL, p: [x, 0.225, z] }))),
  ],
  wand: () => [{ g: kasten(0.12, 0.17, 0.26), f: ZIEGEL2, p: [0.19, 0.225, 0] }],
  ablauf: () => [ // eiserner Auslauf über den Rand zur Form
    { g: kasten(0.46, 0.03, 0.22), f: EISEN, r: [0, 0, -0.1], p: [0.35, 0.315, 0] },
    ...[-0.11, 0.11].map((z) => ({ g: kasten(0.46, 0.07, 0.03), f: EISEN2, r: [0, 0, -0.1], p: [0.35, 0.33, z] })),
  ],
  trichter: () => [ // vorn am Ofen: fängt das Eisen auf und leitet es in die Rinnen
    { g: kasten(0.3, 0.2, 1.06), f: STEIN2, p: [0, 0.1, 0] }, { g: kasten(0.28, 0.03, 0.9), f: SCHLACKE, p: [0, 0.205, 0] },
    ...[-0.49, 0.49].map((z) => ({ g: kasten(0.32, 0.17, 0.1), f: ZIEGEL, p: [0, 0.225, z] })),
  ],
};
const NUR_UNTEN = new Set(['rinne', 'rinneEnde', 'rinneVorn', 'rinneHinten', 'kreuzung', 'wand', 'ablauf', 'trichter']); // Gießrinnen gibt es nur am Boden
// Gießrinne: ein gemauerter Trog, innen schwarz von der Schlacke
const STEIN2 = '#bfb199', ZIEGEL = '#a35540', ZIEGEL2 = '#b0604a', SCHLACKE = '#352c2c', RINNE_HOCH = 0.235;
const trog = (...waende) => [
  { g: kasten(Z, 0.2, 0.44), f: STEIN2, p: [0, 0.1, 0] }, { g: kasten(Z, 0.03, 0.26), f: SCHLACKE, p: [0, 0.205, 0] },
  ...waende.flatMap((z) => [{ g: kasten(Z / 2 - 0.01, 0.17, 0.12), f: ZIEGEL, p: [-Z / 4, 0.225, z] }, { g: kasten(Z / 2 - 0.01, 0.17, 0.12), f: ZIEGEL2, p: [Z / 4, 0.225, z] }]),
];
const trogEcke = (i) => [
  { g: kasten(Z - 0.03, 0.2, Z - 0.03), f: STEIN2, p: [0, 0.1, 0] }, { g: kasten(0.42, 0.03, 0.42), f: SCHLACKE, p: [-0.04, 0.205, 0.04 * i] },
  { g: kasten(Z, 0.17, 0.12), f: ZIEGEL, p: [0, 0.225, -0.19 * i] }, { g: kasten(0.12, 0.17, 0.38), f: ZIEGEL2, p: [0.19, 0.225, 0.06 * i] }, { g: kasten(0.12, 0.17, 0.12), f: ZIEGEL, p: [-0.19, 0.225, 0.19 * i] },
];
// Am Eingang von Ofen und Walzwerk steigt das Band zum Tisch hinauf. Kommt es dort um die Ecke, ist die Rampe kurz und steil.
// Sie reicht von „ab“ bis RAND, gemessen ab der Mitte des letzten Stücks
const RAND = 0.39, HINAUF = 0.44;
const rampenHoehe = (u, ab) => HINAUF * Math.min(1, Math.max(0, (u - ab) / (RAND - ab)));
const rampe = (ab) => {
  const l = RAND - ab, w = Math.atan2(HINAUF, l), lang = Math.hypot(HINAUF, l) + 0.04, x = (ab + RAND) / 2, y = 0.1 + HINAUF / 2;
  return [
    { g: kasten(lang, 0.04, 0.38), f: GUMMI, r: [0, 0, w], p: [x, y, 0] },
    ...[-0.215, 0.215].flatMap((z) => [
      { g: kasten(lang + 0.02, 0.12, 0.055), f: HOLZ, r: [0, 0, w], p: [x, y - 0.01, z] },
      { g: kasten(0.05, HINAUF, 0.05), f: HOLZ2, p: [RAND - 0.06, HINAUF / 2, z * 0.88] }, { g: kasten(0.05, HINAUF / 2, 0.05), f: HOLZ2, p: [x, HINAUF / 4, z * 0.88] },
    ]),
  ];
};
const ecke = (i) => [
  { g: kasten(0.44, 0.05, 0.44), f: GUMMI, p: [-0.03, 0.095, 0.03 * i] }, { g: kasten(0.36, 0.06, 0.36), f: HOLZ2, p: [0, 0.035, 0] },
  rand(0.055, Z, 0.215, 0), rand(Z, 0.055, 0, -0.215 * i), rand(0.055, 0.055, -0.215, 0.215 * i),
  { g: rolle(0.05, 0.15, 6), f: EISEN2, p: [0.215, 0.08, -0.215 * i] },
];
const pfeilForm = () => verschmelze([-1, 1].map((i) => ({ g: kasten(0.15, 0.012, 0.045), f: '#d9b061', r: [0, i * 0.75, 0], p: [0, 0, i * 0.05] })));

// So viel höher als am Boden liegt ein Band auf der Brücke. Darunter passt der größte Brocken durch, der auf einem Band fährt
const BRUECKE_HOCH = 0.36;
// Höhe und Neigung auf einer Brücke. ort: wie viele Stücke weit es gefahren ist
function bergauf(band, ort) {
  if (!band.hoch?.length) return [0, 0];
  const i = Math.round(ort), t = teil(band, i), f = ort - i + 0.5, w = Math.atan2(BRUECKE_HOCH, Z);
  return t === 'oben' ? [BRUECKE_HOCH, 0] : t === 'hinauf' ? [BRUECKE_HOCH * f, w] : t === 'hinunter' ? [BRUECKE_HOCH * (1 - f), -w] : [0, 0];
}

const winkel = (dx, dz) => Math.atan2(-dz, dx);
const mische = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];

// Das Bandstück, das man sich in der Station hinter dem letzten denkt
const dahinter = (c, n) => [c[0] - n[0] * Z, c[1] - n[1] * Z];

// Wo liegt etwas, das „ort“ Bandstücke weit gefahren ist? In Ecken dreht es sich weich mit.
export function lageAuf(zellen, ort) {
  const n = zellen.length, i = Math.max(0, Math.min(n - 2, Math.floor(ort))), f = Math.min(1, ort - i);
  const richtung = (k) => { const a = zellen[Math.max(0, Math.min(n - 2, k))], b = zellen[Math.max(0, Math.min(n - 2, k)) + 1]; return [b[0] - a[0], b[1] - a[1]]; };
  let r = richtung(i);
  if (f < 0.35) r = mische(richtung(i - 1), r, 0.5 + f / 0.7);
  else if (f > 0.65) r = mische(r, richtung(i + 1), (f - 0.65) / 0.7);
  const [x, z] = mische(zellen[i], zellen[i + 1], f);
  return { x, z, w: winkel(...r) };
}

// Teile, die es oft gibt: wächst bei Bedarf mit
// reihe: Durchsichtiges kommt so nach den Wegen und Flecken am Boden dran, sonst wäre es darunter verschwunden
function schar(geo, stoff, gruppe, reihe = 0) {
  let netz = null, n = 0;
  const m = new THREE.Matrix4(), p = new THREE.Vector3(), q = new THREE.Quaternion(), s = new THREE.Vector3(1, 1, 1), oben = new THREE.Vector3(0, 1, 0), laengs = new THREE.Vector3(0, 0, 1), kipp = new THREE.Quaternion();
  const sorge = (anzahl) => {
    if (netz && netz.instanceMatrix.count >= anzahl) return;
    const neu = new THREE.InstancedMesh(geo, stoff, Math.max(32, anzahl * 2));
    neu.frustumCulled = false;
    neu.receiveShadow = true;
    neu.renderOrder = reihe;
    if (netz) { neu.instanceMatrix.array.set(netz.instanceMatrix.array); neu.castShadow = netz.castShadow; gruppe.remove(netz); netz.dispose(); }
    netz = neu;
    gruppe.add(netz);
  };
  sorge(1);
  return {
    beginne() { n = 0; },
    // w: Richtung, neigung: So steil geht es dabei nach oben
    setze(x, y, z, w, neigung = 0) { sorge(n + 1); q.setFromAxisAngle(oben, w); if (neigung) q.multiply(kipp.setFromAxisAngle(laengs, neigung)); netz.setMatrixAt(n++, m.compose(p.set(x, y, z), q, s)); },
    fertig() { netz.count = n; netz.instanceMatrix.needsUpdate = true; },
    set schatten(an) { netz.castShadow = an; },
    set stoff(neu) { netz.material = neu; },
  };
}

// boden: für die Bänder oben im Turm (regeln/oben.js). Die Gruppe hebt welt.js dann auf die richtige Höhe
export function baueBaender(waren, boden = undefined) {
  const gruppe = new THREE.Group();
  const stuecke = Object.fromEntries(Object.entries(STUECKE).filter(([art]) => !boden || !NUR_UNTEN.has(art)).map(([art, f]) => [art, schar(verschmelze(f()), stoff, gruppe)]));
  const pfeile = schar(pfeilForm(), stoff, gruppe);
  const fracht = Object.fromEntries(Object.entries(waren).map(([art, w]) => [art, schar(w.geo, w.stoff, gruppe)]));
  for (const f of [...Object.values(fracht), stuecke.bruecke, stuecke.auffahrt]) f.schatten = true;
  // Wo gerade Eisen fließt, glüht der Trog durchgehend
  const strom = glut();
  strom.userData.heiss(0.62);
  const faden = schar(kasten(Z, 0.02, 0.17), strom, gruppe), becken = schar(kasten(0.3, 0.02, 0.88), strom, gruppe);

  const gut = new THREE.MeshBasicMaterial({ color: '#6fbf4a', transparent: true, opacity: 0.6, depthWrite: false });
  const schlecht = new THREE.MeshBasicMaterial({ color: '#d5452c', transparent: true, opacity: 0.55, depthWrite: false });
  const vorschau = schar(kasten(0.46, 0.1, 0.46), gut, gruppe, 4);
  const vorPfeile = schar(pfeilForm(), new THREE.MeshBasicMaterial({ color: '#ffffff' }), gruppe);

  let gebaut = null, umbau = -1, zeit = 0, meine = [];
  const bahn = new Map(); // je Band der ganze Weg, mit den Nachbarn davor und danach. ab: So viele Stücke kommen vorher
  function lege(s) {
    for (const st of Object.values(stuecke)) st.beginne();
    bahn.clear();
    meine = s.baender.filter((b) => bodenVon(b) === boden);
    const offen = new Map(), weichen = new Set(), auf = (c, zu) => offen.set(`${c}`, [...(offen.get(`${c}`) ?? []), zu]); // Stelle -> dorthin ist sie außerdem offen
    for (const b of meine) {
      if (b.rinne) { legeRinne(s, b); continue; }
      const { vor, ast, nach, seitlich, rein } = anschlussVon(s, b), danach = rein ? dahinter(b.zellen.at(-1), rein.n) : nach;
      const zellen = [...(vor ? [vor] : []), ...b.zellen, ...(danach ? [danach] : [])];
      // Ein einzelnes Stück hat noch keine Richtung
      if (zellen.length === 1) zellen.push([zellen[0][0] + Z, zellen[0][1]]);
      bahn.set(b, { zellen, ab: vor ? 1 : 0, mehr: danach ? 1 : 0, ast, steigt: null, rampe: !!rein?.st.rampe });
      if (seitlich) auf(nach, b.zellen.at(-1));
      if (ast) { auf(vor, b.zellen[0]); weichen.add(`${vor}`); }
    }
    for (const b of meine) {
      if (b.rinne) continue;
      const weg = bahn.get(b), { zellen, ab } = weg;
      for (let i = ab; i < ab + b.zellen.length; i++) {
        const c = zellen[i], a = zellen[i - 1] ?? [2 * c[0] - zellen[i + 1][0], 2 * c[1] - zellen[i + 1][1]], n = zellen[i + 1] ?? [2 * c[0] - a[0], 2 * c[1] - a[1]];
        const dx = c[0] - a[0], dz = c[1] - a[1], eck = -dz * (n[0] - c[0]) + dx * (n[1] - c[1]), mehr = offen.get(`${c}`);
        const art = eck > 1e-6 ? 'vorn' : eck < -1e-6 ? 'hinten' : 'gerade', t = teil(b, i - ab);
        if (t) {
          if (t === 'oben') stuecke.bruecke.setze(c[0], BRUECKE_HOCH, c[1], winkel(dx, dz)); else stuecke.auffahrt.setze(c[0], 0, c[1], t === 'hinauf' ? winkel(dx, dz) : winkel(-dx, -dz));
          continue;
        }
        if (mehr && !(weg.rampe && i === ab + b.zellen.length - 1)) {
          const seiten = [...mehr, zellen[i - 1], zellen[i + 1]].filter(Boolean);
          stuecke.offen.setze(c[0], 0, c[1], 0);
          for (const [rx, rz] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) if (!seiten.some((o) => Math.hypot(o[0] - c[0] - rx * Z, o[1] - c[1] - rz * Z) < 1e-6)) stuecke.bandrand.setze(c[0], 0, c[1], winkel(rx, rz));
          if (weichen.has(`${c}`)) stuecke.scheibe.setze(c[0], 0, c[1], 0);
        } else if (weg.rampe && i === ab + b.zellen.length - 1) {
          const um = art === 'vorn' || art === 'hinten';
          weg.steigt = um ? Z / 2 : -Z / 2;
          if (um) stuecke[art].setze(c[0], 0, c[1], winkel(dx, dz));
          stuecke[um ? 'steil' : 'rampe'].setze(c[0], 0, c[1], winkel(n[0] - c[0], n[1] - c[1]));
        } else stuecke[art].setze(c[0], 0, c[1], winkel(dx, dz));
      }
    }
    for (const st of Object.values(stuecke)) st.fertig();
  }

  // Eine Rinne ist auch zu sehen, wenn sie nicht am Ofen anfängt. Dann fließt nur nichts
  function legeRinne(s, b) {
    const { am, vor, formen, kinder } = rinneVon(s, b), eins = b.zellen.length === 1, [x, z] = b.zellen[0], woher = vor?.rinne.band.zellen[vor.i];
    const n = am?.raus[0].n ?? (woher && [(x - woher[0]) / Z, (z - woher[1]) / Z]) ?? (eins ? [-1, 0] : [b.zellen[1][0] > x ? 1 : b.zellen[1][0] < x ? -1 : 0, b.zellen[1][1] > z ? 1 : b.zellen[1][1] < z ? -1 : 0]);
    const zellen = [[x - n[0] * Z, z - n[1] * Z], ...b.zellen];
    bahn.set(b, { zellen, ab: 1, mehr: 0, steigt: null, am, vor, kinder });
    b.zellen.forEach((c, k) => {
      const a = zellen[k], danach = zellen[k + 2], dx = c[0] - a[0], dz = c[1] - a[1], eck = danach ? -dz * (danach[0] - c[0]) + dx * (danach[1] - c[1]) : 0;
      const aeste = kinder.filter((o) => o.i === k).map((o) => o.ast.band.zellen[0]);
      if (aeste.length) {
        const offen = [a, danach, ...aeste].filter(Boolean);
        stuecke.kreuzung.setze(c[0], 0, c[1], 0);
        for (const [rx, rz] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) if (!offen.some((o) => Math.hypot(o[0] - c[0] - rx * Z, o[1] - c[1] - rz * Z) < 1e-6)) stuecke.wand.setze(c[0], 0, c[1], winkel(rx, rz));
        return;
      }
      stuecke[eck > 1e-6 ? 'rinneVorn' : eck < -1e-6 ? 'rinneHinten' : danach ? 'rinne' : 'rinneEnde'].setze(c[0], 0, c[1], winkel(dx, dz));
    });
    for (const f of formen) stuecke.ablauf.setze(b.zellen[f.i][0], 0, b.zellen[f.i][1], winkel(...f.n));
    if (am) { const m = beckenOrt(am); stuecke.trichter.setze(m.x, 0, m.z, m.w); }
  }
  // Das Becken liegt mittig zwischen Ofen und den ersten Stücken, für beide Rinnen gemeinsam
  function beckenOrt(ofen) {
    const [{ ort, n }] = ofen.raus;
    return { x: ort[0] + n[0] * 0.37, z: ort[1] + n[1] * 0.37, w: winkel(...n) };
  }

  return {
    gruppe,
    // zug: beim Verlegen { zellen, geht }, sonst null
    zeige(s, dt, zug) {
      if (gebaut !== s || umbau !== s.umbau) { lege(s); gebaut = s; umbau = s.umbau; }
      if (zug && zug.zellen[0]?.[2] !== boden) zug = null;
      if (boden) gruppe.visible = !!zug || !!meine.length;
      if (!gruppe.visible) return;
      zeit = (zeit + dt * koennen(s).band) % 1;
      const weiter = zeit;
      faden.beginne(); becken.beginne();
      const laeuftAus = new Set();
      pfeile.beginne();
      for (const f of Object.values(fracht)) f.beginne();
      for (const b of meine) {
        if (!b.rinne || !b.ware.length) continue;
        // Fließt es weiter in einen Ast, reißt der Faden an der Verzweigung nicht ab
        const { zellen, ab, am, vor, kinder } = bahn.get(b), abzweig = Math.max(0, ...kinder.filter((o) => o.ast.band.ware.length).map((o) => o.i));
        const von = vor?.rinne.band.ware.length ? -1 : Math.max(vor ? -1 : 0, Math.floor(b.ware.at(-1).ort)), bis = Math.min(b.zellen.length - 1, Math.max(abzweig, Math.round(b.ware[0].ort)));
        for (let i = von; i < bis; i++) { const l = lageAuf(zellen, ab + i + 0.5), [c, d] = [zellen[ab + i], zellen[ab + i + 1]]; faden.setze(l.x, RINNE_HOCH - 0.005, l.z, winkel(d[0] - c[0], d[1] - c[1])); }
        for (const w of b.ware) { const l = lageAuf(zellen, ab + w.ort); fracht.eisen.setze(l.x, RINNE_HOCH, l.z, l.w); }
        if (am && b.ware.at(-1).ort < 0.6) laeuftAus.add(am);
      }
      for (const ofen of laeuftAus) { const m = beckenOrt(ofen); becken.setze(m.x, RINNE_HOCH - 0.003, m.z, m.w); }
      faden.fertig(); becken.fertig();
      for (const b of meine) {
        if (b.rinne) continue;
        const { zellen, ab, mehr, steigt, ast } = bahn.get(b), letztes = ab + b.zellen.length - 1;
        // Höhe und Neigung auf der Rampe am Ende
        const auf = (ort) => { if (steigt === null || ort < letztes - 0.5) return bergauf(b, ort - ab); const u = (ort - letztes) * Z, h = rampenHoehe(u, steigt); return [h, h > 0 && h < HINAUF ? Math.atan2(HINAUF, RAND - steigt) : 0]; };
        for (let i = ast ? -1 : 0; i < b.zellen.length - 1 + mehr; i++) { // auf einem Ast fangen die Pfeile schon auf der Weiche an
          const ort = ab + i + weiter, l = lageAuf(zellen, ort), [h, n] = auf(ort);
          if ((ort - letztes) * Z < RAND - 0.04) pfeile.setze(l.x, HOCH - 0.006 + h, l.z, l.w, n);
        }
        for (const w of b.ware) {
          const l = lageAuf(zellen, ab + w.ort), f = w.her ? w.ort - w.ab : 1;
          if (f < 1) [l.x, l.z] = mische(w.her, [l.x, l.z], f); // kommt gerade von einem anderen Band herüber
          const [h, n] = auf(ab + w.ort);
          fracht[wareVon(w.art, w.guete)].setze(l.x, HOCH + h, l.z, l.w, n * 0.8);
        }
      }
      pfeile.fertig();
      for (const f of Object.values(fracht)) f.fertig();
      vorschau.beginne(); vorPfeile.beginne();
      if (zug) {
        vorschau.stoff = zug.geht ? gut : schlecht;
        // Zweigt man ab, liegt die Vorschau oben auf der Rinne oder dem Band
        const auf = meine.find((b) => b.zellen.some((c) => `${c}` === `${zug.zellen[0]}`)), hoch = !auf ? 0.07 : auf.rinne ? 0.29 : 0.13;
        // Hebt sich ein Band über die Rinne, liegt die Vorschau obenauf, sonst sähe man sie dort nicht
        const gehoben = new Set((zug.heben ?? []).map(({ band, i }) => `${band.zellen[i]}`));
        zug.zellen.forEach((c, i) => vorschau.setze(c[0], (i ? (gehoben.has(`${c}`) ? 0.14 : 0.07) : hoch) + bergauf(zug, i)[0], c[1], 0));
        const weg = zug.rein ? [...zug.zellen, dahinter(zug.zellen.at(-1), zug.rein)] : zug.zellen;
        for (let i = 0; i < weg.length - 1; i++) { const l = lageAuf(weg, i + weiter); const [h, n] = bergauf(zug, i + weiter); vorPfeile.setze(l.x, 0.14 + h + (zug.rein && i === weg.length - 2 ? weiter * 0.35 : 0), l.z, l.w, n); }
      }
      vorschau.fertig(); vorPfeile.fertig();
    },
    // So hoch steht die Figur hier: Über Bänder kann man laufen
    hoehe(s, x, z) {
      let hoch = 0;
      for (const b of meine) b.zellen.forEach((c, i) => {
        if (Math.abs(c[0] - x) >= 0.36 || Math.abs(c[1] - z) >= 0.36) return;
        const t = teil(b, i), n = t === 'hinauf' ? b.zellen[i + 1] : b.zellen[i - 1], naeher = t && t !== 'oben' ? Math.min(0.5, Math.max(-0.5, ((x - c[0]) * (n[0] - c[0]) + (z - c[1]) * (n[1] - c[1])) / Z / Z)) : 0;
        hoch = Math.max(hoch, b.rinne ? RINNE_HOCH : HOCH + (t === 'oben' ? BRUECKE_HOCH : t ? BRUECKE_HOCH * (naeher + 0.5) : 0));
      });
      return hoch;
    },
  };
}

// Wo greift er zu? Am Ausgang einer Anlage, sonst ein Stück innerhalb des Rands, der ihm am nächsten ist
function griffAn(st, b) {
  if (st.raus?.length) return st.raus[0].ort;
  if (st.r) { const w = Math.atan2(b.x - st.x, b.z - st.z), r = Math.max(0, st.r - 0.2); return [st.x + Math.sin(w) * r, st.z + Math.cos(w) * r]; }
  const innen = (p, m, lang) => Math.min(m + Math.max(0, lang / 2 - 0.25), Math.max(m - Math.max(0, lang / 2 - 0.25), p));
  return [innen(b.x, st.x, st.b), innen(b.z, st.z, st.t)];
}
// Der Greifarm: ein kleiner Schwenkkran mit Haken, wie er damals auf Baustellen stand
export function greifarm(waren) {
  const g = new THREE.Group(), dreht = new THREE.Group(), haken = new THREE.Group();
  const fuss = new THREE.Mesh(verschmelze([
    { g: kasten(0.48, 0.08, 0.48), f: HOLZ2, p: [0, 0.04, 0] }, { g: kasten(0.3, 0.1, 0.3), f: EISEN2, p: [0, 0.12, 0] },
    { g: rolle(0.05, 0.75, 8), f: HOLZ, p: [0, 0.52, 0] }, { g: rolle(0.075, 0.06, 8), f: MESSING, p: [0, 0.92, 0] },
  ]), stoff);
  // Der Balken fährt aus, wenn er weiter weg greift
  const balken = new THREE.Mesh(verschmelze([{ g: kasten(0.07, 0.07, 1), f: HOLZ, p: [0, 0.86, 0.5] }]), stoff);
  balken.position.z = -0.165;
  const ausleger = new THREE.Mesh(verschmelze([
    { g: kasten(0.045, 0.045, 0.62), f: EISEN2, p: [0, 0.65, 0.27], r: [-0.72, 0, 0] },
    { g: kasten(0.17, 0.14, 0.17), f: EISEN2, p: [0, 0.79, -0.2] },
  ]), stoff);
  const seil = new THREE.Mesh(kasten(0.022, 1, 0.022), stoffEisen);
  const greifer = new THREE.Mesh(verschmelze([
    { g: rolle(0.04, 0.07, 8), f: MESSING }, { g: kasten(0.2, 0.03, 0.05), f: EISEN2, p: [0, -0.04, 0] },
    { g: kasten(0.03, 0.09, 0.05), f: EISEN2, p: [-0.09, -0.08, 0] }, { g: kasten(0.03, 0.09, 0.05), f: EISEN2, p: [0.09, -0.08, 0] },
  ]), stoff);
  for (const o of [fuss, balken, ausleger, greifer]) o.castShadow = o.receiveShadow = true;
  const last = Object.fromEntries(Object.entries(waren).map(([art, w]) => { const o = new THREE.Mesh(w.geo, w.stoff); o.castShadow = true; o.position.set(0, -0.24, 0); return [art, o]; }));
  haken.add(greifer, ...Object.values(last));
  dreht.add(balken, ausleger, seil, haken);
  g.add(fuss, dreht, standschatten([[0, 0, 0.5, 0.5]]));
  let ist = null;
  const weich = (t) => t * t * (3 - 2 * t);
  return {
    gruppe: g,
    // weg: woher er gerade etwas holt und auf welches seiner Bänder er es bringt (schwenktZu)
    zeige(b, _, dt, weg) {
      const wo = (ziel) => (ziel ? { w: Math.atan2(ziel[0] - b.x, ziel[1] - b.z), r: Math.min(GREIFARM.weit + 0.1, Math.max(0.42, Math.hypot(ziel[0] - b.x, ziel[1] - b.z))) } : { w: 0.6, r: 0.6 });
      const von = wo(weg?.von && griffAn(weg.von.von, b)), nach = wo(weg?.nach?.nach);
      // Hinweg mit Last, Rückweg leer. Dazwischen wartet er über der Quelle.
      const t = b.rest > 0 && b.dauer ? weich(1 - Math.min(1, b.rest / b.dauer)) : 1, f = b.hand ? t : 1 - t;
      const d = Math.atan2(Math.sin(nach.w - von.w), Math.cos(nach.w - von.w));
      const soll = { w: von.w + d * f, r: von.r + (nach.r - von.r) * f, h: 0.42 + Math.sin(f * Math.PI) * 0.18 };
      if (!ist || !dt) ist = { ...soll };
      else for (const k of ['r', 'h']) ist[k] = THREE.MathUtils.damp(ist[k], soll[k], 14, dt);
      ist.w += Math.atan2(Math.sin(soll.w - ist.w), Math.cos(soll.w - ist.w)) * (dt ? 1 - Math.exp(-dt * 20) : 1);
      dreht.rotation.y = ist.w;
      haken.position.set(0, ist.h, ist.r);
      seil.position.set(0, (0.86 + ist.h) / 2, ist.r);
      seil.scale.y = Math.max(0.01, 0.86 - ist.h);
      balken.scale.z = Math.max(1.05, ist.r + 0.23);
      for (const [art, o] of Object.entries(last)) o.visible = !!b.hand && wareVon(b.hand, besteGuete(b)) === art;
    },
  };
}
