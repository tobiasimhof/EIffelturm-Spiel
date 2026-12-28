// So sehen alle Leute im Spiel aus: klein, rundlich, großer Kopf. Hier stehen ihre Körperteile, ihre Kleidung und ihre Bewegungen.
//
// Die Arbeiter (arbeiter.js) sind viele auf einmal und haben Hemd und Helm in eigenen Farben. Händler, Polizist und die Spielfigur sind Einzelstücke (baueMensch).
// Alle hängen an denselben Gelenken und bewegen sich mit denselben Haltungen.

import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { mitSchatten } from './schatten.js';

export const TON = { helm: 2, hemd: 3 }; // Diese beiden Farben bekommt erst jeder einzelne Arbeiter
const HAUT = '#eab58c', HAUT2 = '#dc9c76', WANGE = '#e59a7c', LEDER = '#a9763f', LEDER2 = '#7d5530', HOSE = '#51483f', STIEFEL = '#3a2d25', SOHLE = '#221a16', MESSING = '#d9a441', TUCH = '#b0543f', AUGE = '#33231d', WEISS = '#fbf6ee', CREME = '#f1e8d6';

// ---------- Werkzeug: runde Formen zusammenfügen ----------

// teile: [{ g, f: Farbe, p, r, s wie in formen.js, hell: heller oder dunkler, v: [unten, oben] Verlauf der Helligkeit }]
export function fuege(teile) {
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), c = new THREE.Color();
  return mergeGeometries(teile.map(({ g, f, p = [0, 0, 0], r = [0, 0, 0], s = 1, hell = 1, v = null }) => {
    const o = g.index ? g.toNonIndexed() : g.clone();
    for (const name of Object.keys(o.attributes)) if (name !== 'position' && name !== 'normal') o.deleteAttribute(name);
    o.clearGroups();
    o.applyMatrix4(m.compose(new THREE.Vector3(...p), q.setFromEuler(e.set(...r)), Array.isArray(s) ? new THREE.Vector3(...s) : new THREE.Vector3(s, s, s)));
    o.computeBoundingBox();
    const { min, max } = o.boundingBox, ort = o.attributes.position, farben = new Float32Array(ort.count * 3), ton = TON[f];
    c.set(ton ? '#ffffff' : f);
    for (let i = 0; i < ort.count; i++) {
      const h = hell * (v ? v[0] + (v[1] - v[0]) * ((ort.getY(i) - min.y) / (max.y - min.y || 1)) : 1);
      if (ton) farben.set([ton, h, 0], i * 3); else farben.set([c.r * h, c.g * h, c.b * h], i * 3);
    }
    o.setAttribute('color', new THREE.BufferAttribute(farben, 3));
    return o;
  }));
}

// Weicher Stoff: ein Hauch Gewebe, und am Rand etwas heller. mitTon: Helm und Hemd haben je Arbeiter eine eigene Farbe.
// heller: So viel Licht bekommt jeder dazu, damit man auch im Schatten der Stände die Gesichter sieht
export function leuteStoff(mitTon = false, heller = 0.06) {
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.78 });
  mat.onBeforeCompile = (s) => {
    mitSchatten(s);
    s.vertexShader = `varying vec3 vOrt; varying float vGewebe;\n${mitTon ? 'attribute vec3 helm;\nattribute vec3 hemd;\n' : ''}${s.vertexShader}`
      .replace('#include <begin_vertex>', `#include <begin_vertex>\n  vOrt = position; vGewebe = ${mitTon ? 'color.r > 1.5 && color.r < 2.5 ? 0. : 1.' : '1.'}; // Der Helm ist glatt`)
      .replace('#include <color_vertex>', `#include <color_vertex>${mitTon ? '\n  if (color.r > 2.5) vColor.rgb = hemd * color.g; else if (color.r > 1.5) vColor.rgb = helm * color.g;' : ''}`);
    s.fragmentShader = `varying vec3 vOrt; varying float vGewebe;\n${s.fragmentShader}`
      .replace('#include <color_fragment>', `#include <color_fragment>
  { vec3 q = vOrt * 620.; float nah = clamp(1.4 - length(fwidth(q)) * .5, 0., 1.); diffuseColor.rgb *= 1. + nah * vGewebe * .05 * sin(q.x + sin(q.z)) * sin(q.y * 1.1); }`)
      .replace('#include <opaque_fragment>', `outgoingLight += diffuseColor.rgb * (pow(1. - max(dot(normal, normalize(vViewPosition)), 0.), 3.) * .28 + ${heller.toFixed(2)});\n  #include <opaque_fragment>`);
  };
  return mat;
}

const V = (x, y, z) => new THREE.Vector3(x, y, z);

// ---------- Die Körperteile. fein: Ecken je Rundung ----------

export function formen(fein) {
  const halb = Math.max(4, Math.round(fein * 0.55)), klein = Math.max(5, Math.round(fein * 0.5)), dick2 = Math.max(4, Math.round(fein * 0.32));
  const kugel = new THREE.SphereGeometry(1, fein, halb), perle = new THREE.SphereGeometry(1, klein, Math.max(3, Math.round(klein * 0.6)));
  const o = {
    fein,
    // Ein Ei: halbe Breite, Höhe und Tiefe
    ei: (f, p, s, mehr = {}) => ({ g: kugel, f, p, s, ...mehr }),
    perle: (f, p, s, mehr = {}) => ({ g: perle, f, p, s: Array.isArray(s) ? s : [s, s, s], ...mehr }),
    // Rundum gedreht. punkte: [Radius, Höhe] von unten nach oben. flach: wie tief gegen die Breite. von, weit: nur ein Teil des Kreises
    dreh: (f, punkte, { flach = 1, von = 0, weit = Math.PI * 2, ecken = fein, ...mehr } = {}) => ({ g: new THREE.LatheGeometry(punkte.map(([r, y]) => new THREE.Vector2(r, y)), ecken, von, weit), f, s: [1, 1, flach], ...mehr }),
    ring: (f, r, dick, p, mehr = {}) => ({ g: new THREE.TorusGeometry(r, dick, dick2, fein), f, p, r: [Math.PI / 2, 0, 0], ...mehr }),
    glied: (f, r, l, p, mehr = {}) => ({ g: new THREE.CapsuleGeometry(r, l, fein > 8 ? Math.max(2, dick2 - 2) : 1, klein + 1), f, p, ...mehr }),
    // Ein Band oder Riemen entlang von Punkten
    band: (f, punkte, dick, mehr = {}) => ({ g: new THREE.TubeGeometry(new THREE.CatmullRomCurve3(punkte.map((p) => V(...p))), Math.max(5, Math.round(fein * 0.7)), dick, dick2 > 4 ? 5 : 3), f, ...mehr }),
  };
  return o;
}

const FLACH = 0.82; // Der Bauch ist breiter als tief
const LEIB = [[0, 0.108], [0.066, 0.11], [0.08, 0.135], [0.083, 0.165], [0.078, 0.2], [0.063, 0.229], [0.036, 0.246], [0, 0.25]];
// k: Kleidung { hemd, hose, guertel, traeger, tuch, schuerze, weste, knoepfe, rock }
function rumpf(F, k) {
  const { dreh, ring, perle, band, ei } = F, viel = F.fein > 8, aus = [dreh(k.hemd, LEIB, { flach: FLACH, v: [0.7, 1.06] })];
  if (k.rock) aus.push(dreh(k.rock, [[0.112, 0.004], [0.118, 0.012], [0.1, 0.07], [0.084, 0.125], [0.08, 0.15]], { flach: 0.9, v: [0.72, 1] }));
  else aus.push(dreh(k.hose, [[0, 0.076], [0.045, 0.08], [0.072, 0.095], [0.083, 0.12], [0.0855, 0.143], [0.081, 0.15]], { flach: FLACH, v: [0.75, 1.05] }));
  if (k.guertel && viel) aus.push(ring(k.guertel, 0.083, 0.0075, [0, 0.147, 0], { s: [1, FLACH, 1.25] }), perle(MESSING, [0, 0.147, 0.075], [0.013, 0.01, 0.005]));
  if (k.traeger) for (const x of [-1, 1]) aus.push(band(k.traeger, [[x * 0.034, 0.15, 0.067], [x * 0.043, 0.19, 0.064], [x * 0.045, 0.23, 0.042], [x * 0.043, 0.248, 0], [x * 0.036, 0.222, -0.05], [x * 0.012, 0.15, -0.07]], 0.0068));
  if (k.weste) {
    aus.push(dreh(k.weste, LEIB.slice(1, 7).map(([r, y]) => [r + 0.0035, y]), { flach: FLACH, von: 0.34, weit: Math.PI * 2 - 0.68, v: [0.75, 1.05] }));
    if (viel) for (const y of [0.135, 0.16, 0.185]) aus.push(perle(MESSING, [0.031, y, 0.0685], 0.0042));
  }
  if (k.revers) for (const x of [-1, 1]) aus.push(ei(k.revers, [x * 0.024, 0.205, 0.056], [0.013, 0.035, 0.007], { r: [-0.35, 0, x * 0.42] }));
  if (k.knoepfe) for (const x of [-0.019, 0.019]) for (const y of [0.17, 0.195, 0.219]) aus.push(perle(MESSING, [x, y, y > 0.21 ? 0.0555 : 0.0655], 0.0048));
  if (k.schuerze) {
    aus.push(dreh(k.schuerze, [[0.094, 0.035], [0.093, 0.1], [0.0895, 0.15], [0.087, 0.17], [0.081, 0.205]], { flach: FLACH, von: -0.95, weit: 1.9, v: [0.72, 1.05] }));
    aus.push(band(k.schuerze, [[-0.052, 0.203, 0.05], [-0.043, 0.24, 0.026], [0, 0.256, -0.036], [0.043, 0.24, 0.026], [0.052, 0.203, 0.05]], 0.005, { hell: 0.85 }), ring(k.schuerze, 0.0845, 0.005, [0, 0.15, 0], { s: [1, FLACH, 1], hell: 0.8 }));
  }
  if (k.tuch) aus.push(ring(k.tuch, 0.043, 0.014, [0, 0.241, 0.002], { s: [1.05, 1, 0.85] }));
  if (k.tuch && viel) aus.push(perle(k.tuch, [0, 0.229, 0.05], [0.012, 0.011, 0.009]), ...[-1, 1].map((x) => ei(k.tuch, [x * 0.01, 0.211, 0.058], [0.0075, 0.02, 0.005], { r: [-0.25, 0, x * 0.35], hell: 0.9 })));
  if (k.kragen) aus.push(ring(k.kragen, 0.042, 0.011, [0, 0.242, 0.002], { s: [1.05, 0.95, 0.9] }));
  if (k.fliege) aus.push(perle(k.fliege, [0, 0.233, 0.052], 0.007), ...[-1, 1].map((x) => ei(k.fliege, [x * 0.016, 0.233, 0.05], [0.013, 0.01, 0.006])));
  return aus;
}

// Kopf und Gesicht. k: { haar, bart: 'voll' | 'schnauz' | null, brille, zopf, dutt, glatze, hut }
function kopf(F, k) {
  const { ei, perle, ring, dreh, glied, band } = F, viel = F.fein > 8, haar = k.haar, rund = viel ? 22 : 9;
  const aus = [ei(k.haut ?? HAUT, [0, 0.312, 0], [0.083, 0.081, 0.079], { v: [0.86, 1.04] })];
  for (const x of [-1, 1]) {
    aus.push(perle(HAUT2, [x * 0.083, 0.306, -0.002], [0.01, 0.019, 0.014]));
    aus.push(perle(WEISS, [x * 0.03, 0.317, 0.0685], [0.0135, 0.0165, 0.0085]), perle(AUGE, [x * 0.0285, 0.3165, 0.0745], [0.0085, 0.0115, 0.0055]));
    if (viel) aus.push(perle('#ffffff', [x * 0.0285 + 0.0028, 0.3215, 0.0795], 0.0024), perle(WANGE, [x * 0.05, 0.2965, 0.0575], [0.0155, 0.0105, 0.0045], { r: [0.12, x * 0.72, 0] }));
    const braue = { r: [0, x * 0.4, x * (k.boese ? 0.3 : -0.16)] };
    aus.push(viel ? glied(haar, 0.0052, 0.017, [x * 0.031, 0.3405, 0.0715], { r: [0, x * 0.4, Math.PI / 2 + braue.r[2]] }) : perle(haar, [x * 0.031, 0.3405, 0.0715], [0.0137, 0.0052, 0.0052], braue));
  }
  aus.push(perle(HAUT2, [0, 0.303, 0.082], [0.0135, 0.0125, 0.0135]));
  if (k.bart === 'voll') aus.push(ei(haar, [0, 0.27, 0.021], [0.081, 0.052, 0.066], { v: [0.72, 1.06] }), ei(haar, [0, 0.238, 0.05], [0.046, 0.04, 0.031], { v: [0.72, 1] }), ...[-1, 1].map((x) => ei(haar, [x * 0.021, 0.2885, 0.081], [0.026, 0.0115, 0.0125], { r: [0, x * 0.3, x * -0.32], hell: 1.14 })), perle('#7d3b31', [0, 0.2725, 0.084], [0.014, 0.0045, 0.004]));
  else {
    aus.push({ g: new THREE.TorusGeometry(0.0205, 0.0028, 4, Math.max(6, F.fein >> 1), Math.PI * 0.72), f: '#8e4034', p: [0, 0.2935, 0.0715], r: [0.28, 0, Math.PI * 1.14] });
    if (k.bart === 'schnauz') aus.push(...[-1, 1].flatMap((x) => [ei(haar, [x * 0.017, 0.291, 0.0815], [0.021, 0.0088, 0.009], { r: [0, x * 0.35, x * -0.18] }), band(haar, [[x * 0.03, 0.288, 0.077], [x * 0.044, 0.287, 0.071], [x * 0.05, 0.296, 0.067]], 0.0044)]));
    else if (viel) aus.push(perle(HAUT2, [0, 0.2535, 0.0555], [0.017, 0.011, 0.012]));
  }
  if (k.glatze) aus.push(...[-1, 1].map((x) => ei(haar, [x * 0.071, 0.3, -0.022], [0.017, 0.032, 0.036])), ei(haar, [0, 0.297, -0.058], [0.064, 0.035, 0.029]));
  else aus.push(ei(haar, [0, 0.322, -0.014], [0.0895, 0.0845, 0.0785], { v: [0.8, 1.06] }));
  if (k.pony) aus.push(...[-1, 1].map((x) => ei(haar, [x * 0.032, 0.369, 0.043], [0.047, 0.024, 0.03], { r: [0.55, 0, x * -0.42], hell: 1.08 })));
  if (k.dutt) aus.push(ei(haar, [0, 0.424, -0.02], [0.037, 0.033, 0.037], { v: [0.8, 1.12] }), ring(TUCH, 0.029, 0.0065, [0, 0.4, -0.018]));
  if (k.zopf) for (const x of [-1, 1]) aus.push(perle(haar, [x * 0.09, 0.277, -0.004], 0.0215), perle(haar, [x * 0.096, 0.249, 0.002], 0.019), ring(TUCH, 0.012, 0.0055, [x * 0.098, 0.234, 0.004]), perle(haar, [x * 0.1, 0.22, 0.006], [0.0135, 0.0165, 0.0135]));
  if (k.brille) aus.push(...[-1, 1].flatMap((x) => [{ g: new THREE.TorusGeometry(0.0205, 0.0026, 6, F.fein), f: MESSING, p: [x * 0.03, 0.317, 0.0835], r: [0, x * 0.22, 0] }, band(MESSING, [[x * 0.05, 0.32, 0.077], [x * 0.076, 0.32, 0.045], [x * 0.085, 0.317, 0.004]], 0.002)]), glied(MESSING, 0.0022, 0.012, [0, 0.321, 0.087], { r: [0, 0, Math.PI / 2] }));
  if (k.hut === 'helm') aus.push(
    { g: new THREE.SphereGeometry(0.099, rund, Math.max(3, rund >> 2), 0, Math.PI * 2, 0, Math.PI / 2), f: 'helm', p: [0, 0.345, -0.003], s: [1, 0.94, 1], v: [0.88, 1.08] },
    dreh('helm', [[0.095, 0], [0.117, -0.004], [0.122, 0.001], [0.118, 0.007], [0.096, 0.011]], { p: [0, 0.343, 0.005], hell: 0.88, ecken: rund }),
    { g: new THREE.TorusGeometry(0.0965, 0.0115, viel ? 6 : 3, viel ? 14 : 6, Math.PI * 0.86), f: 'helm', p: [0, 0.343, -0.003], r: [Math.PI * 0.07, Math.PI / 2, 0], s: [0.96, 1, 1.1], hell: 1.16 });
  if (k.hut === 'zylinder') aus.push(dreh('#2c2a2e', [[0.079, 0], [0.0765, 0.03], [0.079, 0.095], [0.087, 0.135], [0.084, 0.141], [0, 0.143]], { p: [0, 0.362, -0.006], r: [-0.06, 0, 0], v: [0.85, 1.3] }), dreh('#2c2a2e', [[0.07, 0.004], [0.107, -0.002], [0.119, 0.008], [0.113, 0.0135], [0.078, 0.01]], { p: [0, 0.362, -0.006], r: [-0.06, 0, 0], flach: 1.05 }), dreh(k.band ?? '#a63a30', [[0.0795, 0.009], [0.0785, 0.022], [0.0785, 0.034]], { p: [0, 0.362, -0.006], r: [-0.06, 0, 0], s: [1.02, 1, 1.02] }));
  if (k.hut === 'kepi') aus.push(dreh('#2b3a68', [[0.086, 0], [0.083, 0.03], [0.0765, 0.062], [0.072, 0.066], [0, 0.068]], { p: [0, 0.352, -0.004], r: [0.04, 0, 0], v: [0.85, 1.15] }), dreh('#b23a2e', [[0.0875, 0.004], [0.0865, 0.014]], { p: [0, 0.352, -0.004], r: [0.04, 0, 0], s: [1.01, 1, 1.01] }), dreh(MESSING, [[0.0872, 0.014], [0.0862, 0.019]], { p: [0, 0.352, -0.004], r: [0.04, 0, 0], s: [1.01, 1, 1.01] }), ei('#1c1b20', [0, 0.35, 0.077], [0.057, 0.0055, 0.033], { r: [0.2, 0, 0] }), perle(MESSING, [0, 0.39, 0.077], [0.01, 0.012, 0.005]));
  const F1 = k.hutfarbe ?? '#6f5d49', F2 = k.hutfarbe2 ?? '#5d4d3c';
  if (k.hut === 'muetze') aus.push(ei(F1, [0, 0.376, -0.006], [0.103, 0.035, 0.1], { r: [0.13, 0, 0], v: [0.78, 1.15] }), dreh(F2, [[0.0875, 0], [0.0895, 0.022]], { p: [0, 0.347, -0.005] }), ei(F2, [0, 0.352, 0.083], [0.056, 0.0065, 0.035], { r: [0.22, 0, 0] }), perle(F2, [0, 0.411, -0.008], [0.009, 0.005, 0.009]));
  // Hüte mit Krempe: Melone, Strohhut, Filzhut mit Feder und Damenhut mit Blüten
  const krempe = (f, r, hoch = 0.012) => dreh(f, [[0.07, 0.004], [r * 0.9, 0], [r, hoch], [r * 0.95, hoch + 0.005], [0.078, 0.01]], { p: [0, 0.356, -0.006], r: [-0.07, 0, 0], flach: 1.05, v: [0.85, 1.1] });
  const hutband = (f, hoch = 0.022) => dreh(f, [[0.0868, 0.007], [0.0865, hoch * 0.6], [0.0855, hoch]], { p: [0, 0.356, -0.006], r: [-0.07, 0, 0], s: [1.015, 1, 1.015] });
  if (k.hut === 'melone') aus.push(krempe(F1, 0.116, 0.016), dreh(F1, [[0.085, 0], [0.086, 0.03], [0.078, 0.058], [0.056, 0.078], [0.025, 0.087], [0, 0.088]], { p: [0, 0.356, -0.006], r: [-0.07, 0, 0], v: [0.85, 1.25] }), hutband(F2));
  if (k.hut === 'stroh') aus.push(krempe(F1, 0.132, 0.004), dreh(F1, [[0.085, 0], [0.084, 0.044], [0.079, 0.048], [0, 0.049]], { p: [0, 0.356, -0.006], r: [-0.07, 0, 0], v: [0.9, 1.1] }), hutband(F2, 0.026));
  if (k.hut === 'filz') aus.push(krempe(F1, 0.124, 0.006), dreh(F1, [[0.085, 0], [0.076, 0.04], [0.052, 0.076], [0.02, 0.084], [0, 0.078]], { p: [0, 0.356, -0.006], r: [-0.07, 0, 0], v: [0.85, 1.2] }), hutband(F2, 0.018), ei('#f4ead5', [0.088, 0.41, -0.022], [0.006, 0.045, 0.014], { r: [-0.5, 0, -0.25] }));
  if (k.hut === 'cowboy') aus.push(krempe(F1, 0.156, 0.022), dreh(F1, [[0.085, 0], [0.083, 0.045], [0.07, 0.082], [0.04, 0.09], [0, 0.076]], { p: [0, 0.356, -0.006], r: [-0.07, 0, 0], v: [0.85, 1.2] }), hutband(F2));
  if (k.hut === 'koch') aus.push(dreh('#fbf7ee', [[0.084, 0], [0.086, 0.052], [0.112, 0.085], [0.113, 0.12], [0.075, 0.148], [0, 0.152]], { p: [0, 0.35, -0.006], r: [-0.08, 0, 0], v: [0.86, 1.04] }));
  if (k.hut === 'dame') aus.push(krempe(F1, 0.134, 0.014), dreh(F1, [[0.085, 0], [0.08, 0.03], [0.055, 0.046], [0, 0.05]], { p: [0, 0.356, -0.006], r: [-0.07, 0, 0], v: [0.85, 1.15] }), hutband(F2), ...[[0.078, 0.385, 0.045, F2], [0.093, 0.383, 0.012, '#f4ead5'], [0.075, 0.402, 0.02, '#e8a0a0']].map(([x, y, z, f]) => perle(f, [x, y, z], viel ? 0.018 : 0.02)));
  return aus;
}

// Der Arm hängt an der Schulter nach unten. hand: Farbe der Handschuhe, sonst Haut
function arm(F, k) {
  const { ei, perle, glied, ring: r2 } = F, viel = F.fein > 8, ring = (...a) => (viel ? [r2(...a)] : []), lang = k.langarm, hand = k.handschuh ?? HAUT;
  return [
    ei(k.hemd, [0, -0.004, 0], [0.029, 0.028, 0.032]), glied(k.hemd, 0.026, lang ? 0.048 : 0.026, [0, lang ? -0.038 : -0.028, 0], { v: [0.8, 1] }),
    ...(lang ? ring(k.aufschlag ?? k.hemd, 0.0235, 0.0065, [0, -0.074, 0], { hell: 0.85 }) : [...ring(k.hemd, 0.0245, 0.0075, [0, -0.05, 0], { hell: 0.84 }), glied(HAUT, 0.0195, 0.022, [0, -0.067, 0])]),
    ...(k.handschuh ? ring(k.handschuh, 0.0215, 0.0065, [0, -0.0815, 0], { hell: 0.8 }) : []),
    ei(hand, [0, -0.099, 0.002], [0.0235, 0.026, 0.0255]), perle(hand, [0, -0.091, 0.025], [0.0095, 0.0125, 0.01], { hell: 0.93 }),
  ];
}
function bein(F, k) {
  const { ei, glied, dreh } = F;
  return [glied(k.hose, 0.0345, 0.03, [0, -0.023, 0], { v: [0.78, 1] }), dreh(STIEFEL, [[0.031, -0.084], [0.034, -0.062], [0.0365, -0.051], [0.031, -0.047]], { v: [0.85, 1.25] }), ei(STIEFEL, [0, -0.082, 0.016], [0.035, 0.02, 0.052], { v: [0.8, 1.3] }), ...(F.fein > 8 ? [ei(SOHLE, [0, -0.093, 0.016], [0.0365, 0.0075, 0.0535])] : [])];
}

// ---------- Die Arbeiter ----------

const ARBEIT = { hemd: 'hemd', hose: HOSE, guertel: LEDER2, traeger: LEDER, tuch: TUCH, handschuh: LEDER };
// Alle Teile für eine Truppe, je Teil ein Netz
export function arbeiterTeile(fein) {
  const F = formen(fein);
  return {
    rumpf: rumpf(F, ARBEIT), arm: arm(F, ARBEIT), bein: bein(F, ARBEIT),
    bart: kopf(F, { haar: '#8a5630', bart: 'voll', hut: 'helm' }), zopf: kopf(F, { haar: '#7a4a28', zopf: true, hut: 'helm' }),
  };
}

// ---------- Einzelne Leute ----------

export const GELENK = { bein: [0.042, 0.1], huefte: 0.11, hals: 0.24, schulter: [0.09, 0.23], ab: 0.2 };
const LEUTE = {
  werkzeuge: { haar: '#b5562b', bart: 'voll', glatze: true, hemd: '#a83f2f', hose: '#4a4038', schuerze: '#8a5f38' },
  ingenieurin: { haar: '#b9542a', dutt: true, pony: true, brille: true, hemd: '#5d4a80', langarm: true, aufschlag: CREME, kragen: CREME, revers: '#6f5a95', rock: '#3f3654', guertel: LEDER2, fliege: TUCH },
  werber: { haar: '#3a2a22', bart: 'schnauz', hut: 'zylinder', hemd: '#46583f', langarm: true, aufschlag: CREME, hose: '#3c3a3a', weste: '#38482f', revers: '#54684b', kragen: CREME, fliege: '#a63a30' },
  polizist: { haar: '#2e2320', bart: 'schnauz', hut: 'kepi', boese: true, hemd: '#33467c', langarm: true, aufschlag: '#b23a2e', hose: '#2a3763', guertel: '#1f1d22', knoepfe: true, kragen: '#b23a2e', handschuh: '#f1ede2' },
  spieler: { haar: '#6b4327', hut: 'muetze', hemd: '#4a6d92', hose: HOSE, guertel: LEDER2, traeger: LEDER2, tuch: TUCH, handschuh: '#b07a42' },
  // Nur in den Filmen am Anfang und am Ende (film.js)
  angereist: { haar: '#6b4327', hut: 'muetze', hemd: '#4a6d92', hose: HOSE, guertel: LEDER2, traeger: LEDER2, tuch: TUCH },
  vorarbeiter: { haar: '#2e2320', bart: 'schnauz', hut: 'melone', hutfarbe: '#3a322e', hutfarbe2: '#1f1b1a', hemd: '#efe4cc', langarm: true, aufschlag: CREME, hose: '#4a4038', guertel: '#2b2320', weste: '#7a4a32', kragen: CREME, fliege: '#2c2a2e' },
  lord: { haar: '#8d8178', bart: 'schnauz', hut: 'zylinder', band: '#8d8178', hemd: '#4c4a55', langarm: true, aufschlag: CREME, hose: '#5f5a60', weste: '#8a7f6a', revers: '#5d5b68', kragen: CREME, fliege: '#2f4f7f' },
  lady: { haar: '#b9542a', dutt: true, pony: true, hut: 'dame', hutfarbe: '#31564e', hutfarbe2: '#d9a441', hemd: '#3f6f63', langarm: true, aufschlag: CREME, kragen: CREME, revers: '#5a8c7e', rock: '#2f564d', guertel: '#d9a441' },
  hirtin: { haar: '#c99a4a', zopf: true, hut: 'filz', hutfarbe: '#5a7048', hutfarbe2: '#3a4a30', hemd: '#f1e8d6', rock: '#9c3f34', schuerze: '#e9dbbd', tuch: '#4a7a5a' },
  fotograf: { haar: '#3a2a22', bart: 'voll', hut: 'muetze', hutfarbe: '#7a2f3a', hutfarbe2: '#5c2029', hemd: '#e9dbbd', hose: '#54483c', guertel: LEDER2, weste: '#4a5a6a', kragen: CREME },
  urlauber: { haar: '#4a3524', bart: 'schnauz', hut: 'stroh', hutfarbe: '#ecd9a0', hutfarbe2: '#b0432f', hemd: '#f4ead5', langarm: true, aufschlag: CREME, hose: '#b8a684', guertel: LEDER2, weste: '#d8c49a', kragen: CREME, fliege: '#b0432f' },
  junge: { haar: '#c0652f', pony: true, hut: 'muetze', hutfarbe: '#8a7a55', hutfarbe2: '#6d6044', hemd: '#c9b48a', hose: '#5c5346', guertel: LEDER2, traeger: '#6b3f2a' },
  dame: { haar: '#2b2322', dutt: true, pony: true, hut: 'dame', hutfarbe: '#7d3b5a', hutfarbe2: '#f4ead5', hemd: '#9c4a6c', langarm: true, aufschlag: CREME, kragen: CREME, revers: '#b86a8a', rock: '#6e3150', guertel: '#f4ead5' },
  // Was man durch die Fernrohre entdeckt (funde.js)
  maler: { haar: '#5a4030', bart: 'schnauz', hut: 'muetze', hutfarbe: '#2f3a5a', hutfarbe2: '#232c46', hemd: '#ece6d8', langarm: true, hose: '#5a5f6b', tuch: '#b0432f' },
  schriftsteller: { haar: '#4a3524', bart: 'schnauz', hemd: '#3d4454', langarm: true, aufschlag: CREME, hose: '#33363f', kragen: CREME, revers: '#4c5466', fliege: '#7a2f3a' },
  buffalo: { haar: '#a5814f', bart: 'voll', hut: 'cowboy', hutfarbe: '#d2b98a', hutfarbe2: '#7d5530', hemd: '#b98a4e', langarm: true, aufschlag: '#8a5f34', hose: '#94703f', guertel: LEDER2, tuch: '#b0432f' },
  edison: { haar: '#a39a90', hut: 'melone', hutfarbe: '#4b4a55', hutfarbe2: '#2c2b33', hemd: '#6a6872', langarm: true, aufschlag: CREME, hose: '#56545e', weste: '#4f4d57', kragen: CREME, fliege: '#2c2a2e' },
  betrueger: { haar: '#1f1a1a', bart: 'schnauz', hut: 'zylinder', band: '#c9a24a', hemd: '#33283f', langarm: true, aufschlag: CREME, hose: '#2b2432', weste: '#8a2f3a', kragen: CREME, fliege: '#c9a24a' },
  koch: { haar: '#2e2320', bart: 'schnauz', boese: true, hut: 'koch', hemd: '#fbf6ee', langarm: true, hose: '#6d7f94', schuerze: '#ffffff', tuch: '#b0432f' },
  pantomime: { haut: '#fbf7f2', haar: '#2b2322', hut: 'melone', hutfarbe: '#2c2a2e', hutfarbe2: '#b0432f', hemd: '#f7f3ea', langarm: true, hose: '#2c2a2e', traeger: '#2c2a2e' },
  wartend1: { haar: '#8a5630', bart: 'voll', hut: 'muetze', hutfarbe: '#565467', hutfarbe2: '#3d3b4a', hemd: '#7d8a5a', hose: HOSE, guertel: LEDER2, traeger: LEDER },
  wartend2: { haar: '#2e2320', bart: 'schnauz', hut: 'filz', hutfarbe: '#6b4f3a', hutfarbe2: '#3a2d25', hemd: '#a8553a', hose: '#4b4b55', guertel: LEDER2, tuch: '#d9c08f' },
  wartend3: { haar: '#7a4a28', zopf: true, hut: 'muetze', hutfarbe: '#8a5a48', hutfarbe2: '#6f4638', hemd: '#c9a05a', hose: HOSE, guertel: LEDER2, traeger: LEDER2, tuch: '#4f7690' },
  wartend4: { haar: '#b5562b', bart: 'voll', glatze: true, hemd: '#5d6f8a', hose: '#5a4a3c', guertel: LEDER2, traeger: LEDER2 },
};
let stoffEinzeln = null;
// Eine Person zum Bewegen. gross: So hoch ist sie ungefähr, vom Fuß bis zum Scheitel
export function baueMensch(wer, gross = 0.78) {
  const k = LEUTE[wer], FEIN = formen(15), GROB = formen(7), gruppe = new THREE.Group(), leib = new THREE.Group(), oben = new THREE.Group(), haupt = new THREE.Group(), stoff = (stoffEinzeln ??= leuteStoff(false, 0.2));
  const netze = [], netz = (baue) => { const fein = fuege(baue(FEIN, k)), grob = fuege(baue(GROB, k)), o = new THREE.Mesh(fein, stoff); o.castShadow = o.receiveShadow = true; netze.push({ o, fein, grob }); return o; };
  const an = (vater, baue, x, y) => { const g = new THREE.Group(), o = netz(baue); g.position.set(x, y, 0); g.add(o); vater.add(g); return g; };
  leib.scale.setScalar(gross / 0.395);
  gruppe.add(leib); leib.add(oben);
  const beine = k.rock ? [] : [-1, 1].map((s) => an(leib, bein, s * GELENK.bein[0], GELENK.bein[1]));
  oben.position.y = GELENK.huefte;
  const r = netz(rumpf); r.position.y = -GELENK.huefte;
  oben.add(r, haupt);
  haupt.position.y = GELENK.hals - GELENK.huefte;
  const gesicht = netz(kopf); gesicht.position.y = -GELENK.hals;
  haupt.add(gesicht);
  const arme = [-1, 1].map((s) => an(oben, arm, s * GELENK.schulter[0], GELENK.schulter[1] - GELENK.huefte));
  // Von einer Haltung zur nächsten geht es weich
  const jetzt = { hoch: 0, neigt: 0, nickt: 0, dreht: 0, arm0: 0, arm1: 0, bein0: 0, bein1: 0 };
  return {
    gruppe,
    // Etwas in die Hand geben: 0 links, 1 rechts. Es hängt dort, wo die Faust ist
    halte(o, seite = 1) { const g = new THREE.Group(); g.position.set(0, -0.105, 0.004); g.scale.setScalar(1 / leib.scale.x); g.add(o); arme[seite].add(g); return g; },
    // Weit weg reicht es einfacher
    genau(an) { for (const n of netze) n.o.geometry = an ? n.fein : n.grob; },
    // h: siehe HALTUNG. dt = 0: sofort
    nimm(h, dt = 0) {
      const soll = { hoch: h.hoch, neigt: h.neigt, nickt: h.nickt, dreht: h.dreht ?? 0, arm0: h.arme[0], arm1: h.arme[1], bein0: h.beine[0], bein1: h.beine[1] };
      for (const n of Object.keys(jetzt)) jetzt[n] = dt ? THREE.MathUtils.damp(jetzt[n], soll[n], 22, dt) : soll[n];
      leib.position.y = jetzt.hoch * leib.scale.y;
      oben.rotation.set(jetzt.neigt, jetzt.dreht, 0);
      haupt.rotation.x = jetzt.nickt;
      arme.forEach((o, i) => o.rotation.set(-jetzt[`arm${i}`], 0, (i ? 1 : -1) * GELENK.ab));
      beine.forEach((o, i) => { o.rotation.x = -jetzt[`bein${i}`]; });
    },
  };
}

// ---------- Haltungen ----------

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
  // Hinter der Theke: Er schaut sich um und hat die Hände vor sich
  steht: (t) => ({ ...atmet(t), dreht: sin(t * 0.4) * 0.12, nickt: sin(t * 0.9) * 0.05, arme: [0.62 + sin(t * 1.1) * 0.05, 0.62 + sin(t * 1.1 + 0.8) * 0.05] }),
  faehrt: (t) => ({ hoch: -0.1, neigt: 0, nickt: sin(t * 26) * 0.02, arme: [1.2 + sin(t * 3) * 0.16, 1.2 - sin(t * 3) * 0.16], beine: [1.3, 1.3] }),
  // Für die Filme (film.js): in der Schlange stehen, reden, schreiben, zeigen, in die Ferne schauen
  redet: (t) => ({ ...atmet(t), nickt: sin(t * 5.2) * 0.07, neigt: 0.04, arme: [0.35 + Math.max(0, sin(t * 2.1)) * 0.7, 0.5 + Math.max(0, sin(t * 2.6 + 1)) * 0.8], dreht: sin(t * 1.1) * 0.12 }),
  schreibt: (t) => ({ hoch: 0, neigt: 0.12, nickt: 0.3 + sin(t * 1.7) * 0.03, arme: [1.25, 1.35 + sin(t * 17) * 0.09], beine: [0, 0], dreht: sin(t * 9) * 0.02 }),
  zeigt: (t) => ({ ...atmet(t), neigt: 0.1, arme: [0.3, 1.82 + sin(t * 6) * 0.07], nickt: sin(t * 4) * 0.05, dreht: 0.2 }),
  staunt: (t) => ({ ...atmet(t), nickt: -0.16, neigt: 0.06, arme: [0.12, 2.5 + sin(t * 1.5) * 0.02] }),
  zuckt: (t) => ({ ...atmet(t), hoch: 0.008 + sin(t * 2.4) * 0.004, nickt: 0.05, arme: [1.0, 1.0], dreht: sin(t * 1.6) * 0.1 }),
  stuetzt: (t) => ({ hoch: 0, neigt: 0.1 + sin(t * 1.2) * 0.015, nickt: -0.05, arme: [1.62, 1.62 + sin(t * 1.2) * 0.03], beine: [0.28, -0.24] }),
  ruft: (t) => { const w = Math.abs(sin(t * 4.6)); return { hoch: w * 0.012, neigt: -0.06, nickt: -0.15, arme: [0.4, 2.55 + w * 0.3], beine: [0, 0], dreht: sin(t * 1.3) * 0.25 }; },
  mitKoffer: (t) => ({ ...atmet(t), arme: [0.08 + sin(t * 1.7) * 0.04, 0.02] }),
  laeuftMitKoffer: (t) => { const w = t * 10; return { hoch: Math.abs(sin(w)) * 0.018, neigt: 0.14, nickt: -0.06, arme: [sin(w) * 0.8, 0.1 + sin(w) * 0.12], beine: [-sin(w) * 0.8, sin(w) * 0.8] }; },
  reitet: (t) => { const w = t * 9; return { hoch: Math.abs(sin(w)) * 0.03, neigt: 0.1 + sin(w) * 0.05, nickt: -0.05, arme: [1.05 + sin(w) * 0.1, 2.5 + sin(t * 3) * 0.35], beine: [0.5, 0.5] }; },
  angelt: (t) => ({ ...atmet(t), beine: [1.35 + sin(t * 1.4) * 0.12, 1.35 - sin(t * 1.4) * 0.12], arme: [1.1, 1.15 + sin(t * 0.9) * 0.05], nickt: 0.12 }),
  jagt: (t) => { const w = t * 12; return { hoch: Math.abs(sin(w)) * 0.02, neigt: 0.24, nickt: -0.15, arme: [1.5 + sin(w) * 0.2, 2.6 + sin(t * 8) * 0.4], beine: [-sin(w) * 0.9, sin(w) * 0.9] }; },
  tastet: (t) => ({ hoch: 0, neigt: 0.02, nickt: 0, arme: [1.55 + Math.round(sin(t * 1.7)) * 0.4, 1.55 + Math.round(sin(t * 1.7 + 1.9)) * 0.4], beine: [0, 0] }),
  malt: (t) => ({ ...atmet(t), arme: [0.75, 1.45 + sin(t * 5) * 0.16], nickt: 0.05, dreht: 0 }),
  // Die Spielfigur: Last vor dem Bauch, mit einer Hand zugreifen, mit dem Werkzeug ausholen (t: 0 bis 1)
  traegtVorn: () => ({ hoch: 0, neigt: -0.06, nickt: 0, arme: [1.12, 1.12], beine: [0, 0] }),
  greift: (t) => { const w = sin(t * 9); return { hoch: 0, neigt: 0.16 + w * 0.05, nickt: 0.05, arme: [0.25, 1.25 + w * 0.3], beine: [0.1, -0.1] }; },
  schlaegt: (t) => { const o = t < 0.35 ? 1 - t / 0.35 : 0; return { hoch: 0, neigt: 0.32 - o * 0.4, nickt: 0.1, arme: [0.9 + o * 1.2, 1 + o * 1.7], beine: [0.18, -0.16], dreht: -0.2 + o * 0.35 }; },
};
export const haltung = (art, t) => HALTUNG[art](t);
