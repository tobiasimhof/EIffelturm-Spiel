// Die Arbeiter: kleine Leute mit Helm, die an, auf und neben den Maschinen arbeiten.
//
// Alle zusammen sind nur ein paar Körperteile, die für jeden einmal hingestellt werden. So kosten auch dreißig kaum etwas.
// Hemd und Helm haben bei jedem eine eigene Farbe: Welche Flächen das sind, steht in der Farbe des Modells (rot = 2 oder 3).

import * as THREE from 'three';
import { BERUFE, SCHULE, SELTEN } from '../daten/arbeiter.js';
import { ANFANG } from '../daten/werte.js';
import { GROSS, alleOrte, arbeiterNr, freiePlaetze, lehrplaetze, ortVon, streikt, tempoAn } from '../regeln/arbeiter.js';
import { koennen } from '../regeln/ausbau.js';
import { hatSchlauch } from '../regeln/streik.js';
import { inhaltVon } from '../regeln/werke.js';
import { platte, kasten, kugel, modell, rolle, verschmelze, zeigeGuete } from './formen.js';
import { standschatten } from './stoffe.js';
import { schild } from './haendler.js';
import { EISEN, EISEN2, HOLZ, HOLZ2, MESSING } from './stationen.js';

const HAUT = '#e8b48a', BART = '#8a5a34', HOSE = '#4a4038', STIEFEL = '#2f2723', LEDER = '#a9763f', HAAR = '#6b4327';
const block = (b, h, t, fase = 0.012) => platte([[-b / 2, -h / 2], [b / 2, -h / 2], [b / 2, h / 2], [-b / 2, h / 2]], t, [], fase);

// Wie verschmelze, aber 'helm' und 'hemd' werden erst beim Zeichnen gefärbt
function einfaerbbar(teile) {
  const g = verschmelze(teile.map((t) => ({ ...t, f: t.f in TON ? '#ffffff' : t.f }))), farbe = g.attributes.color;
  let i = 0;
  for (const t of teile) {
    const n = t.g.index ? t.g.index.count : t.g.attributes.position.count;
    if (t.f in TON) for (let k = i; k < i + n; k++) farbe.setXYZ(k, TON[t.f], t.hell ?? 1, 0);
    i += n;
  }
  return g;
}
const TON = { helm: 2, hemd: 3 };

const AUGEN = [-0.034, 0.034].map((x) => ({ g: kasten(0.016, 0.022, 0.008), f: '#33262a', p: [x, 0.318, 0.0755] }));
const HELM = [
  { g: new THREE.SphereGeometry(0.099, 12, 5, 0, Math.PI * 2, 0, Math.PI / 2), f: 'helm', p: [0, 0.352, -0.004], s: [1, 0.95, 1] },
  { g: rolle(0.116, 0.014, 14), f: 'helm', hell: 0.86, p: [0, 0.352, 0.01] },
  { g: kasten(0.028, 0.03, 0.17), f: 'helm', hell: 1.15, p: [0, 0.437, -0.004] },
];
const KOPF = [{ g: block(0.14, 0.125, 0.14, 0.018), f: HAUT, p: [0, 0.295, 0] }, ...AUGEN, ...HELM];
const TEILE = {
  rumpf: [
    { g: block(0.155, 0.13, 0.115), f: 'hemd', p: [0, 0.18, 0] }, { g: block(0.16, 0.05, 0.12), f: HOSE, p: [0, 0.122, 0] },
    { g: kasten(0.09, 0.07, 0.008), f: HOSE, p: [0, 0.165, 0.061] }, ...[-0.038, 0.038].map((x) => ({ g: kasten(0.016, 0.1, 0.008), f: LEDER, p: [x, 0.195, 0.062] })),
    { g: kasten(0.165, 0.018, 0.125), f: LEDER, p: [0, 0.145, 0] },
  ],
  bart: [...KOPF, { g: block(0.13, 0.075, 0.05), f: BART, p: [0, 0.262, 0.066] }, { g: block(0.08, 0.05, 0.04), f: BART, p: [0, 0.215, 0.07] }, { g: kasten(0.07, 0.018, 0.02), f: '#77492a', p: [0, 0.292, 0.088] }, { g: kasten(0.028, 0.026, 0.024), f: '#dd9f78', p: [0, 0.306, 0.085] }],
  zopf: [...KOPF, { g: kasten(0.16, 0.05, 0.05), f: HAAR, p: [0, 0.33, -0.062] }, ...[-0.088, 0.088].flatMap((x) => [{ g: kugel(0.03), f: HAAR, p: [x, 0.29, -0.03] }, { g: kugel(0.022), f: HAAR, p: [x * 1.06, 0.25, -0.03] }]), { g: kasten(0.045, 0.01, 0.006), f: '#b0543f', p: [0, 0.272, 0.075] }, { g: kasten(0.024, 0.022, 0.018), f: '#dd9f78', p: [0, 0.302, 0.08] }],
  // Arme hängen von der Schulter, Beine von der Hüfte
  arm: [{ g: block(0.046, 0.085, 0.05, 0.01), f: 'hemd', p: [0, -0.035, 0] }, { g: block(0.05, 0.04, 0.054, 0.01), f: LEDER, p: [0, -0.095, 0] }],
  bein: [{ g: kasten(0.056, 0.06, 0.06), f: HOSE, p: [0, -0.03, 0] }, { g: block(0.062, 0.045, 0.092, 0.01), f: STIEFEL, p: [0, -0.0775, 0.014] }],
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

function eigenerStoff() {
  const stoff = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.82 });
  stoff.onBeforeCompile = (sh) => {
    sh.vertexShader = `attribute vec3 helm;\nattribute vec3 hemd;\n${sh.vertexShader}`
      .replace('#include <color_vertex>', '#include <color_vertex>\n\tif (color.r > 2.5) vColor.rgb = hemd * color.g; else if (color.r > 1.5) vColor.rgb = helm * color.g;');
  };
  return stoff;
}

const V = (x, y, z) => new THREE.Vector3(x, y, z), OBEN = V(0, 1, 0), QUER = V(1, 0, 0), KIPP = V(0, 0, 1);
const FARBEN = new Map();
const farbe = (f) => FARBEN.get(f) ?? FARBEN.set(f, new THREE.Color(f)).get(f);

// Eine Truppe zeichnet bis zu so viele Leute. zeige() bekommt für jeden { a, x, y, z, blick, art, t, gross }
export function baueTruppe(platz) {
  const gruppe = new THREE.Group(), stoff = eigenerStoff(), netze = {};
  for (const name of Object.keys(JE)) {
    const n = platz * JE[name], g = name === 'schrift' ? schriftFlaeche() : einfaerbbar(TEILE[name]), o = netze[name] = new THREE.InstancedMesh(g, name === 'schrift' ? aufschrift() : stoff, n);
    for (const was of ['helm', 'hemd']) g.setAttribute(was, new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3));
    o.castShadow = ['rumpf', 'kiste'].includes(name); o.receiveShadow = true; // Helm, Arme und Beine gehen im Schatten unter
    o.frustumCulled = false;
    gruppe.add(o);
  }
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
        glied('bein', a, -0.042, 0.1, 0, -h.beine[0]); glied('bein', a, 0.042, 0.1, 0, -h.beine[1]);
        lage.compose(p.set(0, 0.11, 0), q.setFromAxisAngle(QUER, h.neigt).multiply(q2.setFromAxisAngle(OBEN, h.dreht ?? 0)), eins).premultiply(ganz).multiply(teil.makeTranslation(0, -0.11, 0));
        glied('rumpf', a, 0, 0, 0, 0);
        glied(a.bart ? 'bart' : 'zopf', a, 0, 0.24 * (1 - Math.cos(h.nickt)), -0.24 * Math.sin(h.nickt), h.nickt);
        glied('arm', a, -0.1, 0.232, 0, -h.arme[0], -0.12); glied('arm', a, 0.1, 0.232, 0, -h.arme[1], 0.12);
        if (h.schild) for (const n of ['schild', 'schrift']) glied(n, a, 0.112 + sin(h.arme[1]) * 0.02, 0.232 - Math.cos(h.arme[1]) * 0.095, sin(h.arme[1]) * 0.095, h.schild, h.wankt);
        if (h.stab) glied('stab', a, 0.1, 0.232 - Math.cos(h.arme[1]) * 0.095, Math.sin(h.arme[1]) * 0.095, h.stab - h.arme[1]);
      }
      for (const o of Object.values(netze)) { o.visible = o.count > 0; o.instanceMatrix.needsUpdate = true; o.geometry.attributes.helm.needsUpdate = o.geometry.attributes.hemd.needsUpdate = true; }
    },
  };
}

// arme und beine: links und rechts, Winkel nach vorn. neigt und nickt: Oberkörper und Kopf nach vorn. t: Zeit, bei Schub läuft sie schneller
const sin = Math.sin, atmet = (t) => ({ hoch: 0, neigt: 0, nickt: sin(t * 1.3) * 0.05, arme: [0.08 + sin(t * 1.7) * 0.04, 0.08 + sin(t * 1.7) * 0.04], beine: [0, 0] });
const HALTUNG = {
  wartet: (t) => ({ ...atmet(t), dreht: sin(t * 0.45) * 0.35 }),
  // Kurbeln: Beide Hände laufen im Kreis
  kurbelt: (t) => { const w = t * 5; return { hoch: 0, neigt: 0.2 + sin(w) * 0.14, nickt: -0.1, arme: [1.45 + sin(w) * 0.42, 1.45 + sin(w) * 0.42], beine: [0.12, -0.12] }; },
  // Am Hebel: abwechselnd ziehen und drücken
  hebel: (t) => { const w = sin(t * 3.2); return { hoch: 0, neigt: 0.1 + w * 0.1, nickt: -0.12 + w * 0.05, arme: [1.25 - w * 0.4, 1.25 + w * 0.4], beine: [0, 0], dreht: w * 0.18 }; },
  // Mit dem Haken in der Glut stochern
  schuert: (t) => { const w = sin(t * 4.4); return { hoch: 0, neigt: 0.28 + w * 0.12, nickt: 0.1, arme: [1.0 + w * 0.32, 1.0 + w * 0.32], beine: [0.18, -0.12], stab: 2.3 }; },
  // Tief einatmen, dann vorbeugen und pusten
  pustet: (t) => { const u = (t * 0.55) % 1, holt = u < 0.45 ? u / 0.45 : 0, blaest = u >= 0.45 ? sin(((u - 0.45) / 0.55) * Math.PI) : 0; return { hoch: 0, neigt: -0.24 * holt + 0.42 * blaest, nickt: -0.18 * holt + 0.1 * blaest, arme: [0.2 - blaest * 0.75, 0.2 - blaest * 0.75], beine: [0, 0] }; },
  // Am Amboss: ausholen und zuschlagen
  haemmert: (t) => { const u = (t * 1.5) % 1, w = u < 0.65 ? sin((u / 0.65) * Math.PI / 2) : 1 - (u - 0.65) / 0.12; const o = Math.max(0, w); return { hoch: 0, neigt: 0.24 - o * 0.2, nickt: 0.18, arme: [0.9, 1 + o * 1.5], beine: [0.1, -0.1], stab: 1.75 }; },
  // Streik: Das Schild auf und ab, die Faust dazu, und ab und zu ein kleiner Hopser
  streikt: (t) => { const w = t * 5.2, hopst = Math.max(0, sin(w)); return { hoch: hopst * 0.035, neigt: -0.05, nickt: -0.1 + sin(w) * 0.08, arme: [2.3 + sin(w + 1) * 0.5, 2.45 + sin(w) * 0.16], beine: [hopst * 0.2, -hopst * 0.2], schild: 0.12, wankt: sin(w / 2) * 0.16, dreht: sin(t * 0.7) * 0.35 }; },
  // Kalt! Beide Arme vors Gesicht
  nass: (t) => ({ hoch: Math.abs(sin(t * 16)) * 0.02, neigt: -0.24, nickt: 0.3, arme: [2.2 + sin(t * 23) * 0.22, 2.2 - sin(t * 23) * 0.22], beine: [sin(t * 16) * 0.3, -sin(t * 16) * 0.3], dreht: sin(t * 11) * 0.3 }),
  sitzt: (t) => ({ ...atmet(t), hoch: -0.1, beine: [1.45, 1.45], arme: [0.7, 0.7], dreht: sin(t * 0.5) * 0.3 }),
  laeuft: (t) => { const w = t * 9; return { hoch: Math.abs(sin(w)) * 0.016, neigt: 0.08, nickt: 0, arme: [sin(w) * 0.7, -sin(w) * 0.7], beine: [-sin(w) * 0.75, sin(w) * 0.75] }; },
  // Mit dem Träger über dem Kopf
  traegt: (t) => { const w = t * 9; return { hoch: Math.abs(sin(w)) * 0.016, neigt: 0.03, nickt: -0.05, arme: [2.9, 2.9], beine: [-sin(w) * 0.75, sin(w) * 0.75] }; },
  hebt: (t) => ({ hoch: 0, neigt: 0.06, nickt: -0.2, arme: [2.6 + sin(t * 14) * 0.2, 2.6 + sin(t * 14) * 0.2], beine: [0, 0] }),
  haengt: (t) => ({ hoch: 0, neigt: 0, nickt: sin(t * 2) * 0.08, arme: [2.5 + sin(t * 5) * 0.25, 2.5 - sin(t * 5) * 0.25], beine: [sin(t * 6) * 0.25, -sin(t * 6) * 0.25] }),
};
const haltung = (art, t) => HALTUNG[art](t);

const PLATZ = 80; // so viele Leute zeichnen wir höchstens
export function baueArbeiter(traegerGeo, traegerStoff) {
  const gruppe = new THREE.Group(), truppe = baueTruppe(PLATZ), uhren = new Map();
  // Was die Monteure tragen
  const last = new THREE.InstancedMesh(traegerGeo, traegerStoff, 40);
  last.castShadow = true; last.frustumCulled = false;
  // Über jedem freien Platz, an den einer aus der Hand passt, hüpft ein kleiner Pfeil
  const zeichen = new THREE.InstancedMesh(rolle(0.085, 0.16, 4, 0).rotateX(Math.PI), new THREE.MeshBasicMaterial({ color: '#ffc02e' }), PLATZ);
  zeichen.frustumCulled = false;
  gruppe.add(truppe.gruppe, last, zeichen);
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
    // pusten(ort, blick): Jetzt kommt ein Hauch aus dem Mund. tropfen(ort): Er ist nass
    zeige(s, dt, { pusten, tropfen }) {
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
          // Im Schaft ein Stück aus fünf Trägern: drei nebeneinander, zwei darüber
          (a.gang.stueck ?? [a.gang.guete ?? 0]).forEach((guete, i, alle) => {
            const quer = alle.length < 2 ? 0 : (i < 3 ? i - 1 : i - 3.5) * 0.11, hoch = i < 3 ? 0 : 0.12;
            last.setMatrixAt(last.count++, m.compose(p.set(ort.x + Math.cos(u.blick) * quer, ort.y + 0.12 + hebt * 0.41 + hoch, ort.z - Math.sin(u.blick) * quer), q.setFromAxisAngle(OBEN, u.blick), g.set(0.8, 0.8, 0.72)).multiply(LIEGT));
            gueten.push(guete);
          });
        }
      }
      for (const id of uhren.keys()) if (!arbeiterNr(s, id)) uhren.delete(id);
      last.visible = last.count > 0; last.instanceMatrix.needsUpdate = true; zeigeGuete(last, (i) => gueten[i]);
      truppe.zeige(leute);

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
  const brett = schild('Ausbildung');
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
  const kx = 0.92, kantine = new THREE.Group(), essen = schild('Kantine');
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
