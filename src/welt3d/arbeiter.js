// Die Arbeiter: kleine Leute mit Helm, die an, auf und neben den Maschinen arbeiten.
//
// Alle zusammen sind nur ein paar Körperteile (leute.js), die für jeden einmal hingestellt werden. So kosten auch dreißig wenig.
// Wer weiter weg ist, wird einfacher gezeichnet. Hemd und Helm haben bei jedem eine eigene Farbe.

import { L } from '../daten/sprache.js';
import * as THREE from 'three';
import { BERUFE, SCHULE, SELTEN } from '../daten/arbeiter.js';
import { ANFANG } from '../daten/werte.js';
import { GROSS, alleOrte, arbeiterNr, freiePlaetze, lehrplaetze, ortVon, streikt, tempoAn } from '../regeln/arbeiter.js';
import { koennen } from '../regeln/ausbau.js';
import { hatSchlauch } from '../regeln/streik.js';
import { inhaltVon } from '../regeln/werke.js';
import { kasten, kugel, modell, rolle, zeigeGuete } from './formen.js';
import { arbeiterTeile, fuege, GELENK, haltung, leuteStoff } from './leute.js';
import { standschatten } from './stoffe.js';
import { schild } from './haendler.js';
import { EISEN, EISEN2, HOLZ, HOLZ2, MESSING } from './stationen.js';

// Was sie tragen oder worauf sie stehen. Die Körper selbst stehen in leute.js
const BEIWERK = {
  kiste: [{ g: kasten(0.3, 0.24, 0.3), f: '#a97c4c', p: [0, -0.13, 0] }, { g: kasten(0.32, 0.03, 0.32), f: '#8a5d3b', p: [0, -0.015, 0] }, { g: kasten(0.32, 0.03, 0.32), f: '#8a5d3b', p: [0, -0.24, 0] }],
  stab: [{ g: rolle(0.009, 0.3, 6), f: '#8a5a34', p: [0, 0.05, 0] }, { g: kasten(0.04, 0.05, 0.075), f: EISEN2, p: [0, 0.2, 0] }],
  // Beim Streik: ein Schild am Stock. Was darauf steht, malt aufschrift()
  schild: [{ g: rolle(0.01, 0.3, 6), f: '#8a5a34', p: [0, 0.1, 0] }, { g: kasten(0.25, 0.13, 0.014), f: '#f4ead5', p: [0, 0.27, 0] }],
};
const JE = { rumpf: 1, bart: 1, zopf: 1, arm: 2, bein: 2, stab: 1, kiste: 1, schild: 1, schrift: 1 };
// Vorder- und Rückseite des Schilds, mit Platz für ein Bild
function schriftFlaeche() {
  const g = new THREE.BufferGeometry(), ecken = [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]], seiten = [1, -1];
  const alle = (f, n) => new THREE.Float32BufferAttribute(seiten.flatMap((s) => ecken.flatMap(([x, y]) => f(x, y, s))), n);
  g.setAttribute('position', alle((x, y, s) => [x * s * 0.12, 0.27 + y * 0.06, s * 0.0085], 3)); g.setAttribute('normal', alle((x, y, s) => [0, 0, s], 3)); g.setAttribute('uv', alle((x, y) => [(x + 1) / 2, (y + 1) / 2], 2));
  return g;
}
let malt = null;
function aufschrift() {
  if (malt) return malt;
  const b = document.createElement('canvas');
  b.width = 256; b.height = 128;
  const c = b.getContext('2d');
  c.fillStyle = '#f4ead5'; c.fillRect(0, 0, 256, 128);
  c.fillStyle = '#b3261e'; c.textAlign = 'center'; c.textBaseline = 'middle';
  c.font = '700 74px "Zilla Slab", Georgia, serif';
  c.fillText('GRÈVE', 128, 68, 232);
  const t = new THREE.CanvasTexture(b);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return malt = new THREE.MeshStandardMaterial({ map: t, roughness: 0.9, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: 0.25 });
}

const V = (x, y, z) => new THREE.Vector3(x, y, z), OBEN = V(0, 1, 0), QUER = V(1, 0, 0), KIPP = V(0, 0, 1);
const FARBEN = new Map();
const farbe = (f) => FARBEN.get(f) ?? FARBEN.set(f, new THREE.Color(f)).get(f);

// Eine Truppe zeichnet bis zu so viele Leute. fein: Ecken je Rundung. zeige() bekommt für jeden { a, x, y, z, blick, art, t, gross }
export function baueTruppe(platz, fein = 12) {
  const gruppe = new THREE.Group(), stoff = leuteStoff(true), netze = {}, teile = { ...arbeiterTeile(fein), ...BEIWERK };
  for (const name of Object.keys(JE)) {
    const n = platz * JE[name], g = name === 'schrift' ? schriftFlaeche() : fuege(teile[name]), o = netze[name] = new THREE.InstancedMesh(g, name === 'schrift' ? aufschrift() : stoff, n);
    for (const was of ['helm', 'hemd']) g.setAttribute(was, new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3));
    o.castShadow = ['rumpf', 'kiste', ...(fein > 8 ? ['bart', 'zopf'] : [])].includes(name); o.receiveShadow = true; // Arme und Beine gehen im Schatten unter
    o.frustumCulled = false;
    gruppe.add(o);
  }
  const [BX, BY] = GELENK.bein, [SX, SY] = GELENK.schulter, sin = Math.sin;
  const ganz = new THREE.Matrix4(), lage = new THREE.Matrix4(), teil = new THREE.Matrix4(), q = new THREE.Quaternion(), q2 = new THREE.Quaternion(), p = V(0, 0, 0), g = V(1, 1, 1), eins = V(1, 1, 1);
  const setze = (name, a) => {
    const o = netze[name], i = o.count++;
    o.setMatrixAt(i, teil);
    const { attributes } = o.geometry;
    farbe(SELTEN[a.selten].farbe).toArray(attributes.helm.array, i * 3); farbe(BERUFE[a.beruf].hemd).toArray(attributes.hemd.array, i * 3);
  };
  // Ein Teil, das an einem Punkt hängt und sich dort um x (vor, zurück) und z (zur Seite) dreht
  const glied = (name, a, x, y, z, vor, seite = 0) => { teil.compose(p.set(x, y, z), q.setFromAxisAngle(QUER, vor).multiply(q2.setFromAxisAngle(KIPP, seite)), eins).premultiply(lage); setze(name, a); };
  return {
    gruppe,
    zeige(leute) {
      for (const o of Object.values(netze)) o.count = 0;
      for (const { a, x, y, z, blick, art, t, gross = 1, kiste } of leute.slice(0, platz)) {
        const h = haltung(art, t);
        ganz.compose(p.set(x, y + h.hoch * gross, z), q.setFromAxisAngle(OBEN, blick), g.setScalar(gross));
        if (kiste) { teil.compose(p.set(x, y, z), q, eins); setze('kiste', a); }
        // Der Oberkörper neigt sich aus der Hüfte, die Beine bleiben stehen
        lage.copy(ganz);
        glied('bein', a, -BX, BY, 0, -h.beine[0]); glied('bein', a, BX, BY, 0, -h.beine[1]);
        lage.compose(p.set(0, 0.11, 0), q.setFromAxisAngle(QUER, h.neigt).multiply(q2.setFromAxisAngle(OBEN, h.dreht ?? 0)), eins).premultiply(ganz).multiply(teil.makeTranslation(0, -0.11, 0));
        glied('rumpf', a, 0, 0, 0, 0);
        glied(a.bart ? 'bart' : 'zopf', a, 0, 0.24 * (1 - Math.cos(h.nickt)), -0.24 * Math.sin(h.nickt), h.nickt);
        glied('arm', a, -SX, SY, 0, -h.arme[0], -GELENK.ab); glied('arm', a, SX, SY, 0, -h.arme[1], GELENK.ab);
        if (h.schild) for (const n of ['schild', 'schrift']) glied(n, a, SX + 0.012 + sin(h.arme[1]) * 0.02, SY - Math.cos(h.arme[1]) * 0.095, sin(h.arme[1]) * 0.095, h.schild, h.wankt);
        if (h.stab) glied('stab', a, SX + 0.018, SY - Math.cos(h.arme[1]) * 0.095, Math.sin(h.arme[1]) * 0.097, h.stab - h.arme[1]);
      }
      for (const o of Object.values(netze)) { o.visible = o.count > 0; o.instanceMatrix.needsUpdate = true; o.geometry.attributes.helm.needsUpdate = o.geometry.attributes.hemd.needsUpdate = true; }
    },
  };
}


const PLATZ = 80, NAH = [8, 4]; // so viele Leute zeichnen wir höchstens, davon so viele fein, wenn sie näher als so viele Einheiten sind
export function baueArbeiter(traegerGeo, traegerStoff) {
  const gruppe = new THREE.Group(), nahe = baueTruppe(NAH[0]), ferne = baueTruppe(PLATZ, 6), uhren = new Map();
  // Was die Monteure tragen
  const last = new THREE.InstancedMesh(traegerGeo, traegerStoff, 40);
  last.castShadow = true; last.frustumCulled = false;
  // Über jedem freien Platz, an den einer aus der Hand passt, hüpft ein kleiner Pfeil
  const zeichen = new THREE.InstancedMesh(rolle(0.085, 0.16, 4, 0).rotateX(Math.PI), new THREE.MeshBasicMaterial({ color: '#ffc02e' }), PLATZ);
  zeichen.frustumCulled = false;
  gruppe.add(nahe.gruppe, ferne.gruppe, last, zeichen);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), q2 = new THREE.Quaternion(), p = V(0, 0, 0), g = V(1, 1, 1);
  let zeit = 0;

  // Was tut er gerade?
  function taetigkeit(s, { a, st, wo }) {
    if (wo === 'lehre') return 'haemmert';
    if (wo === 'bank') return 'sitzt';
    if (streikt(a)) return 'streikt';
    if (a.beruf === 'monteur') return !a.gang ? 'wartet' : a.gang.phase === 'nimmt' || a.gang.phase === 'setzt' ? 'hebt' : a.gang.traegt ? 'traegt' : 'laeuft';
    const b = st.baute;
    if (a.beruf === 'ofen') return inhaltVon(s, st).schmilzt ? 'schuert' : 'wartet';
    if (a.beruf === 'kuehlen') return b.zustand === 'kuehlt' ? 'pustet' : 'wartet';
    if (a.beruf === 'walzwerk') return inhaltVon(s, st).lauf > 0 || (!b && s.arbeit?.id === 'walzen') ? 'kurbelt' : 'wartet';
    if (a.beruf === 'greifarm') return b.rest > 0 ? 'hebel' : 'wartet';
    return b.hub ? 'kurbelt' : 'wartet';
  }
  return {
    gruppe,
    // pusten(ort, blick): Jetzt kommt ein Hauch aus dem Mund. tropfen(ort): Er ist nass. auge: von wo man schaut
    zeige(s, dt, { pusten, tropfen, auge }) {
      zeit += dt;
      const leute = [];
      last.count = 0; const gueten = [];
      for (const o of alleOrte(s)) {
        const { a, ort, wo } = o, u = uhren.get(a.id) ?? uhren.set(a.id, { t: a.id * 1.37, nass: 0, trifft: 0 }).get(a.id), vorher = u.t;
        // Trifft ihn gerade das Wasser?
        u.trifft = (a.nass ?? 0) > u.nass || (u.nass && a.eifer) ? 0.35 : Math.max(0, u.trifft - dt); u.nass = a.nass ?? 0;
        const art = u.trifft ? 'nass' : taetigkeit(s, o);
        if ((u.trifft || a.eifer > 18) && Math.random() < dt * (u.trifft ? 30 : 9)) tropfen(p.set(ort.x, ort.y + 0.1 + Math.random() * 0.3, ort.z));
        u.t += dt * (art === 'wartet' || art === 'sitzt' || art === 'haemmert' ? 1 : Math.sqrt(tempoAn(s, a.platz)));
        // Weich drehen, damit niemand beim Umkehren umspringt
        // Wer streikt, wendet sich dem zu, der mit dem Schlauch kommt
        const soll = art === 'streikt' && hatSchlauch(s) && Math.hypot(s.figur.x - ort.x, s.figur.z - ort.z) < 7 ? Math.atan2(s.figur.x - ort.x, s.figur.z - ort.z) : ort.blick, d = Math.atan2(Math.sin(soll - (u.blick ?? soll)), Math.cos(soll - (u.blick ?? soll)));
        u.blick = (u.blick ?? soll) + d * Math.min(1, dt * 12);
        if (art === 'pustet') { const jetzt = (u.t * 0.55) % 1; if (jetzt > 0.5 && jetzt < 0.86 && Math.floor(u.t * 9) !== Math.floor(vorher * 9)) pusten(p.set(ort.x + Math.sin(u.blick) * 0.14, ort.y + 0.27, ort.z + Math.cos(u.blick) * 0.14), u.blick); }
        leute.push({ a, x: ort.x, y: ort.y, z: ort.z, blick: u.blick, art, t: u.t, kiste: wo === 'arbeit' && BERUFE[a.beruf].kiste });
        if (a.gang?.traegt && last.count <= 35) {
          const hebt = a.gang.phase === 'nimmt' ? Math.min(1, (a.gang.t / a.gang.dauer) * 1.4) : 1;
          last.setMatrixAt(last.count++, m.compose(p.set(ort.x, ort.y + 0.12 + hebt * 0.41, ort.z), q.setFromAxisAngle(OBEN, u.blick), g.set(0.8, 0.8, 0.72)).multiply(LIEGT));
          gueten.push(a.gang.guete ?? 0);
        }
      }
      for (const id of uhren.keys()) if (!arbeiterNr(s, id)) uhren.delete(id);
      last.visible = last.count > 0; last.instanceMatrix.needsUpdate = true; zeigeGuete(last, (i) => gueten[i]);
      const dicht = leute.filter((l) => Math.hypot(l.x - auge.x, l.y - auge.y, l.z - auge.z) < NAH[1]).slice(0, NAH[0]);
      nahe.zeige(dicht); ferne.zeige(leute.filter((l) => !dicht.includes(l)));

      zeichen.count = 0;
      // Mit dem Schlauch in der Hand hüpft er über allen, die streiken
      if (hatSchlauch(s)) {
        for (const { a, ort } of alleOrte(s)) if (streikt(a) && zeichen.count < PLATZ) zeichen.setMatrixAt(zeichen.count++, m.compose(p.set(ort.x, ort.y + GROSS + 0.32 + Math.sin(zeit * 5 + ort.x) * 0.05, ort.z), q2.setFromAxisAngle(OBEN, zeit * 2), g.setScalar(1)));
        zeichen.instanceMatrix.needsUpdate = true;
      }
      if (s.hand?.art === 'arbeiter') {
        for (const beruf of new Set(s.hand.wer.map((id) => arbeiterNr(s, id).beruf))) for (const st of freiePlaetze(s, beruf)) {
          if (zeichen.count >= PLATZ) break;
          const o = ortVon(s, { beruf, platz: st.schluessel }, st);
          zeichen.setMatrixAt(zeichen.count++, m.compose(p.set(o.x, o.y + 0.5 + Math.sin(zeit * 5 + o.x) * 0.05, o.z), q2.setFromAxisAngle(OBEN, zeit * 2), g.setScalar(1)));
        }
        zeichen.instanceMatrix.needsUpdate = true;
      }
      zeichen.visible = zeichen.count > 0;
    },
  };
}
const LIEGT = new THREE.Matrix4().makeTranslation(0, 0, -0.5); // Der Träger ist 1 lang und beginnt bei 0

// Die Ausbildung: drei Plätze am Amboss und daneben die Bank. Vorn ist +z
export function baueSchule() {
  const gruppe = new THREE.Group(), [bx] = SCHULE.bank[1];
  const teile = [
    { g: kasten(3.4, 0.08, 1.4), f: HOLZ2, p: [0, 0.04, 0] },
    ...Array.from({ length: 11 }, (_, i) => ({ g: kasten(0.29, 0.012, 1.34), f: i % 2 ? HOLZ : '#9c7146', p: [-1.52 + i * 0.304, 0.084, 0] })),
    // Rückwand mit Werkzeugen
    { g: kasten(3.3, 0.56, 0.06), f: HOLZ, p: [0, 0.4, -0.65] }, { g: kasten(3.4, 0.05, 0.1), f: HOLZ2, p: [0, 0.7, -0.65] },
    ...[-1.62, -0.02, 1.62].map((x) => ({ g: kasten(0.09, 1.2, 0.09), f: HOLZ2, p: [x, 0.6, -0.65] })),
    ...[-1.35, -1.1, -0.65, -0.4].flatMap((x, i) => [{ g: rolle(0.011, 0.26, 6), f: '#8a5a34', p: [x, 0.48, -0.605], r: [0, 0, 0.12] }, { g: i % 2 ? kasten(0.12, 0.05, 0.045) : rolle(0.045, 0.02, 10), f: EISEN2, p: [x + (i % 2 ? -0.015 : -0.015), 0.6, -0.6], r: i % 2 ? [0, 0, 0.12] : [Math.PI / 2, 0, 0] }]),
    // Zwei Reihen Bank
    { g: kasten(1.06, 0.04, 0.24), f: '#b98a55', p: [bx, 0.26, 0.1] }, { g: kasten(1.06, 0.04, 0.26), f: '#b98a55', p: [bx, 0.44, -0.42] }, { g: kasten(1.06, 0.36, 0.05), f: HOLZ2, p: [bx, 0.26, -0.3] },
    ...[-0.46, 0.46].map((x) => ({ g: kasten(0.05, 0.18, 0.2), f: HOLZ2, p: [bx + x, 0.17, 0.1] })),
  ];
  const brett = schild(L('Ausbildung'));
  brett.position.set(-0.55, 1.06, -0.6);
  gruppe.add(modell(teile), modell([{ g: kasten(1.8, 0.44, 0.05), f: HOLZ2, p: [-0.55, 1.06, -0.64] }]), brett, standschatten([[0, 0, 3.4, 1.4]]));
  // Ein Amboss je Lehrplatz. Die übrigen Plätze sind noch mit Kisten zugestellt
  const plaetze = SCHULE.lehre.map(([x, z]) => {
    const amboss = modell([
      { g: rolle(0.13, 0.15, 10), f: '#7f5a38', p: [x, 0.165, z + 0.26] }, { g: kasten(0.11, 0.06, 0.09), f: EISEN2, p: [x, 0.265, z + 0.26] },
      { g: kasten(0.22, 0.05, 0.11), f: EISEN, p: [x, 0.31, z + 0.26] }, { g: rolle(0.045, 0.11, 8, 0.008), f: EISEN, p: [x + 0.16, 0.31, z + 0.26], r: [0, 0, -Math.PI / 2] }, { g: kasten(0.1, 0.016, 0.03), f: '#ff8a1f', p: [x - 0.02, 0.343, z + 0.26] },
    ]);
    const kiste = modell([{ g: kasten(0.34, 0.26, 0.3), f: '#a97c4c', p: [x, 0.21, z + 0.1], r: [0, 0.15, 0] }, { g: kasten(0.36, 0.03, 0.32), f: HOLZ2, p: [x, 0.24, z + 0.1], r: [0, 0.15, 0] }]);
    gruppe.add(amboss, kiste);
    return { amboss, kiste };
  });
  // Die Kantine: ein Brett über der Bank mit Suppentopf, Brot und Flaschen
  const kx = 0.92, kantine = new THREE.Group(), essen = schild(L('Kantine'));
  essen.scale.setScalar(0.7); essen.position.set(kx + 0.06, 1.24, -0.6);
  kantine.add(essen, modell([
    { g: kasten(1.27, 0.31, 0.04), f: HOLZ2, p: [kx + 0.06, 1.24, -0.635] }, { g: kasten(1.42, 0.05, 0.34), f: '#c39a66', p: [kx, 0.755, -0.58] },
    { g: rolle(0.13, 0.17, 16, 0.14), f: EISEN2, p: [kx - 0.1, 0.865, -0.57] }, { g: rolle(0.145, 0.025, 16), f: EISEN, p: [kx - 0.1, 0.955, -0.57] }, { g: rolle(0.12, 0.012, 14), f: '#d9853b', p: [kx - 0.1, 0.966, -0.57] },
    { g: rolle(0.012, 0.18, 6), f: MESSING, p: [kx - 0.06, 0.99, -0.52], r: [0, 0, -0.8] },
    ...[[-0.56, 0.2], [-0.44, -0.3]].map(([x, w]) => ({ g: kugel(1), f: '#c98a45', p: [kx + x, 0.815, -0.56], s: [0.1, 0.045, 0.05], r: [0, w, 0] })),
    ...[0.2, 0.3, 0.41].flatMap((x, i) => [{ g: rolle(0.034, 0.15, 10), f: i % 2 ? '#7b2f33' : '#476b3f', p: [kx + x, 0.855, -0.6] }, { g: rolle(0.014, 0.08, 8), f: i % 2 ? '#7b2f33' : '#476b3f', p: [kx + x, 0.965, -0.6] }]),
    ...[0.53, 0.62].map((x) => ({ g: rolle(0.04, 0.035, 12, 0.055), f: '#f4ead5', p: [kx + x, 0.8, -0.52] })),
  ]));
  gruppe.add(kantine);
  return { gruppe, zeige(s) { kantine.visible = koennen(s).ruhe > ANFANG.ruhe; const n = lehrplaetze(s); plaetze.forEach((o, i) => { o.amboss.visible = i < n; o.kiste.visible = i >= n; }); } };
}
