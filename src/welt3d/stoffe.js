// Woraus die Dinge sind: Holz mit Maserung, Ziegel mit Fugen, Eisen mit Nieten und Rost, Stein, Sand, Leder, Seil.
// Das Muster berechnet die Grafikkarte für jeden Bildpunkt, es gibt dafür keine Bilddateien.
//
// Welches Material ein Teil hat, sagt seine Farbe (ARTEN) oder „m“ am Teil. Farben ohne Eintrag bleiben glatt.

import * as THREE from 'three';
import { mitSchatten } from './schatten.js';

const NUMMER = { glatt: 0, holz: 1, ziegel: 2, eisen: 3, stein: 4, sand: 5, leder: 6, messing: 7, seil: 8, walzeisen: 9 };
const ARTEN = {
  holz: ['#a9764c', '#8a5d3b', '#9a6a38', '#c08a4e', '#dcae6c', '#b8743f', '#a5642f', '#8a5a34', '#b0835a', '#8d6446', '#96694a'],
  ziegel: ['#b8664b', '#a35540', '#c97a5b', '#94503c', '#b0604a'],
  eisen: ['#565467', '#444254', '#4b4a55', '#5d5b68', '#5f7f6a', '#c07a4f', '#8c8a9e', '#8f8da0', '#c9c7d6', '#d5d9e4', '#7c6a5c', '#b5532f', '#8f4027', '#6f6d7c'],
  walzeisen: ['#8a5a48', '#6f4638', '#a87460'],
  messing: ['#d9a441'],
  stein: ['#d8cbb3', '#bfb199', '#cbbd9f', '#e8dec9', '#b5603c', '#9c4f34', '#c97a4d', '#8a4a38', '#2c2b33', '#3a3944', '#23222a', '#474654'],
  sand: ['#c9a873'],
  leder: ['#b07a42', '#94622f', '#7d4f27', '#4a6d92', '#3d5b7c', '#4b4038', '#83523a', '#6b3f2a'],
};
const VON_FARBE = Object.fromEntries(Object.entries(ARTEN).flatMap(([art, farben]) => farben.map((f) => [f, NUMMER[art]])));

let zaehler = 0;
// Merkt sich an jedem Eckpunkt, wo er im einzelnen Teil liegt (ort), wie groß es ist (halb) und woraus es besteht.
// Die längste Seite liegt dabei immer auf x, damit Maserung und Nieten längs laufen.
export function merkeStoff(geo, urform, { f, m, s = 1 }) {
  const art = m ? NUMMER[m] : VON_FARBE[f] ?? 0, mass = Array.isArray(s) ? s : [s, s, s];
  let halb = [0, 0, 0], achse = [0, 1, 2];
  if (urform.type === 'BoxGeometry') {
    const { width, height, depth } = urform.parameters;
    halb = [width, height, depth].map((w, i) => (w / 2) * mass[i]);
    if (art === 1 || art === 3) achse = [0, 1, 2].sort((a, b) => halb[b] - halb[a]);
  } else if (urform.type === 'CylinderGeometry') {
    if (art !== 2) achse = [1, 0, 2];
    halb = [0, 0, 0]; halb[achse[0]] = -urform.parameters.radiusBottom * mass[0]; // minus: rund, dazu der Radius
  }
  const p = geo.attributes.position, ort = new Float32Array(p.count * 4), h = new Float32Array(p.count * 3);
  const saat = (++zaehler * 0.618) % 1;
  for (let i = 0; i < p.count; i++) {
    const v = [p.getX(i) * mass[0], p.getY(i) * mass[1], p.getZ(i) * mass[2]];
    achse.forEach((a, k) => { ort[i * 4 + k] = v[a]; h[i * 3 + k] = halb[a]; });
    ort[i * 4 + 3] = art + 0.05 + saat * 0.9; // etwas Abstand zu ganzen Zahlen, sonst springt es durch Rundung
  }
  geo.setAttribute('ort', new THREE.BufferAttribute(ort, 4));
  geo.setAttribute('halb', new THREE.BufferAttribute(h, 3));
}

const RAUSCH = `
float zufall(vec3 p) { p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
float rausch(vec3 p) {
  vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(mix(zufall(i), zufall(i + vec3(1, 0, 0)), f.x), mix(zufall(i + vec3(0, 1, 0)), zufall(i + vec3(1, 1, 0)), f.x), f.y),
    mix(mix(zufall(i + vec3(0, 0, 1)), zufall(i + vec3(1, 0, 1)), f.x), mix(zufall(i + vec3(0, 1, 1)), zufall(i + vec3(1, 1, 1)), f.x), f.y), f.z);
}`;
// Kippt die Fläche nach einer gedachten Höhe: So wirken Fugen vertieft und Kanten rund
const KIPPE = `
vec3 kippe(vec3 p, vec3 n, float h) {
  vec3 a = dFdx(p), b = dFdy(p), r1 = cross(b, n), r2 = cross(n, a);
  float d = dot(a, r1);
  vec3 k = abs(d) * n - sign(d) * (dFdx(h) * r1 + dFdy(h) * r2);
  return dot(k, k) > 1e-28 ? normalize(k) : n; // ist die Fläche kleiner als ein Bildpunkt, bleibt nichts zum Rechnen übrig
}`;

const MUSTER = `
#ifdef FEIN
{
  float art = floor(vOrt.w), saat = fract(vOrt.w) * 40.;
  bool blank = diffuseColor.b > diffuseColor.r * .8;
  vec3 o = vOrt.xyz, seite = abs(normalize(cross(dFdx(o), dFdy(o)) + 1e-9));
  vec3 pixel = fwidth(o); // so groß ist ein Bildpunkt hier
  float weit = length(vViewPosition), nah = smoothstep(15., 4., weit), farbig = smoothstep(30., 6., weit);
  if (weit < 30.) {
  if (art == 1.) { // Holz. Breite Teile bestehen aus mehreren Brettern
    float brett = 0., fuge = 1.;
    if (vHalb.y > .12 && seite.y < .6) {
      float n = floor(vHalb.y * 2. / .17 + .5), je = vHalb.y * 2. / n, q = clamp((o.y + vHalb.y) / je, 0., n - .001);
      float naht = clamp(floor(q + .5), 1., n - 1.);
      brett = floor(q);
      fuge = smoothstep(.002, .008 + pixel.y, abs(q - naht) * je);
    }
    float zug = saat + brett * 7.3;
    float m = rausch(vec3(o.x * 2.4 + zug, o.yz * 27. + zug)), g = rausch(vec3(o.x * 9. + zug, o.yz * 98.));
    float ast = smoothstep(.8, .92, rausch(vec3(o.x * 5., o.yz * 10.) + zug * 3.));
    float ton = .9 + .2 * zufall(vec3(brett, saat, 3.));
    diffuseColor.rgb *= mix(1., ton * (.72 + .42 * m + .16 * g) * (1. - .38 * ast) * (.45 + .55 * fuge), farbig);
    hoch += (m * .005 + g * .002 + fuge * .008) * nah;
  } else if (art == 2.) { // Ziegel
    vec2 q = seite.y > .6 ? o.xz : vec2(seite.x > seite.z ? o.z : o.x, o.y);
    vec2 breit = vec2(max(pixel.x, pixel.z) / .2, pixel.y / .088);
    if (vHalb.y < 0. && seite.y < .6) q = vec2(atan(o.z, o.x) * -vHalb.y, o.y);
    q /= vec2(.2, .088);
    q.x += .5 * mod(floor(q.y), 2.);
    vec2 z = floor(q), f = fract(q);
    float fuge = smoothstep(.02, .1 + breit.x * .5, min(f.x, 1. - f.x) * 2.2) * smoothstep(.02, .12 + breit.y * .7, min(f.y, 1. - f.y));
    float ton = zufall(vec3(z, floor(saat)));
    vec3 stein = diffuseColor.rgb * (.68 + .5 * ton) * (.88 + .24 * rausch(o * 38.));
    float russ = smoothstep(.45, .8, rausch(o * 3. + 5.)) * .22;
    diffuseColor.rgb = mix(vec3(.30, .25, .20), stein, mix(1., fuge, (.35 + .65 * nah) * farbig)) * (1. - russ);
    hoch += (fuge * .010 + rausch(o * 44.) * .002) * nah;
  } else if (art == 3. || art == 7.) { // Eisen und Messing
    float m = rausch(o * 7. + saat), g = rausch(o * vec3(30., 90., 90.) + saat);
    diffuseColor.rgb *= mix(1., .8 + .28 * m + .12 * g, farbig);
    if (art == 3.) {
      float rost = smoothstep(.62, .86, rausch(o * 5.5 + saat * 2.) * .8 + .2 * rausch(o * 31.));
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.27, .11, .05), rost * .5 * farbig);
      rauh += rost * .3;
      if (vHalb.x > .16 && vHalb.y > .024 && vHalb.y < .11 && seite.z > .6) {
        float r = min(.017, vHalb.y * .36), d = length(vec2(mod(o.x + .075, .15) - .075, o.y));
        float niete = smoothstep(r, r * .55, d);
        diffuseColor.rgb *= 1. + (.3 * niete - .28 * smoothstep(r * 1.5, r, d) * (1. - niete)) * nah;
        hoch += niete * .009 * nah;
      }
    }
    rauh += .22 * m - (art == 7. ? .3 : .16);
    hoch += g * .0012 * nah;
  } else if (art == 4.) { // Stein, Erz und Kohle
    float m = rausch(o * 9. + saat), g = rausch(o * 52. + saat);
    diffuseColor.rgb *= mix(1., .76 + .34 * m + .16 * g, farbig);
    hoch += (m * .008 + g * .003) * nah;
  } else if (art == 5.) { // Sand
    float g = rausch(o * 90.), m = rausch(o * 14. + saat);
    diffuseColor.rgb *= .78 + .2 * m + .28 * g * nah;
    hoch += (g * .003 + m * .006) * nah;
  } else if (art == 6.) { // Leder und Stoff
    float m = rausch(o * 22. + saat), g = rausch(o * 130.);
    diffuseColor.rgb *= .82 + .24 * m + .14 * g;
    hoch += (g * .0008 + m * .0015) * nah;
  } else if (art == 8.) { // Seil: Windungen um die Trommel
    float w = fract(o.x / .034), l = sin(atan(o.z, o.y) * 9. + o.x * 180.);
    float rund = 1. - abs(w - .5) * 2.;
    diffuseColor.rgb *= mix(1., (.55 + .55 * sqrt(rund)) * (.92 + .1 * l), farbig);
    hoch += sqrt(rund) * .012 * nah;
  } else if (art == 9.) { // Träger: gewalztes Eisen mit rotbraunem Anstrich
    #ifdef IN_WELT
      vec3 t = vWelt; // am Turm sieht so jeder Träger anders aus
    #else
      vec3 t = o + saat;
    #endif
    float m = rausch(t * 5.), g = rausch(t * 46.);
    diffuseColor.rgb *= mix(1., .82 + .24 * m + .14 * g, farbig);
    rauh += .2 * m - .1;
    if (blank) rauh -= .32; // poliert glänzt er
  }
  // Kanten: abgerundet und etwas abgewetzt
  if (art > 0. && vHalb.x > 0.) {
    vec3 r = vHalb - abs(o) + step(.6, seite) * 9.;
    float kante = min(r.x, min(r.y, r.z)), rund = min(.02, min(vHalb.x, min(vHalb.y, vHalb.z)) * .5);
    float k = 1. - clamp(kante / max(rund, max(pixel.x, max(pixel.y, pixel.z)) * 1.5), 0., 1.);
    hoch -= k * k * rund * .75 * nah;
    diffuseColor.rgb *= 1. + .3 * k * nah * (.3 + rausch(o * 30.));
  }
  }
}
#endif
#ifdef AM_BODEN
diffuseColor.rgb *= mix(.66, 1., smoothstep(-.02, .4, vWelt.y)); // unten kommt weniger Licht hin
#endif
`;

const alle = [];
let fein = true;
export function merke(mat) {
  alle.push(mat);
  if (fein) mat.defines = { ...mat.defines, FEIN: '' };
  return mat;
}
// Schalter „Feine Oberflächen“ im Menü
export function stelleFein(an) {
  if (an === fein) return;
  fein = an;
  for (const mat of alle) {
    if (an) mat.defines.FEIN = ''; else delete mat.defines.FEIN;
    mat.needsUpdate = true;
  }
}

// Glanzstücke spiegeln Himmel, Boden und Sonne, golden getönt. Das wird gerechnet, ein Bild der Umgebung braucht es nicht.
// Ein ganzes Teil bekommt dafür { gold: true }. In einem Stapel gilt: Wessen Farbe so viel Grün hat, der ist ein Glanzstück (formen.js, GOLD)
export const GOLD_AB = 5.6;
// Am Ende blitzt der ganze Turm golden auf (film.js): Höhe und Breite des Lichtbands, das hinaufläuft, wie hell es ist und wie golden er danach noch schimmert
export const TURMBLITZ = { value: new THREE.Vector4(0, 1, 0, 0) };
const BLITZT = `
#ifdef IN_WELT
if (turmBlitz.z + turmBlitz.w > 0.) {
  float h = (vWelt.y - turmBlitz.x) / turmBlitz.y;
  outgoingLight += vec3(1.5, 1.02, .36) * turmBlitz.z * exp(-h * h);
  outgoingLight = mix(outgoingLight, outgoingLight * vec3(1.9, 1.5, .8) + vec3(.16, .1, .02), turmBlitz.w);
}
#endif`;
const SPIEGELT = `
if (vGold > .5) {
  vec3 r = inverseTransformDirection(reflect(-normalize(vViewPosition), normal), viewMatrix);
  // Der Himmel ist hier grau: Blau mal Gold ergäbe Oliv
  vec3 h = mix(vec3(1.02, .98, .9), r.y > 0. ? vec3(.5, .47, .44) : vec3(.4, .27, .17), r.y > 0. ? pow(r.y, .55) : min(1., -r.y * 2.2));
  float licht = pow(max(dot(r, vec3(-.415, .805, .424)), 0.), 24.); // die Sonne (welt.js)
  const vec3 gold = vec3(1.2, .74, .17);
  outgoingLight = mix(outgoingLight, h * gold, .8) + licht * vec3(2.6, 1.8, .7);
}`;

const VERTEX = [['#include <common>', '#include <common>\nattribute vec4 ort; attribute vec3 halb; varying vec4 vOrt; varying vec3 vHalb, vWelt; varying float vGold;'],
  ['#include <project_vertex>', `#include <project_vertex>
  vOrt = ort; vHalb = halb;
  // Muss hier geschehen: Die Farbe im Stapel kennt nur dieser Teil der Rechnung, nicht der für die Bildpunkte
  #if defined(GOLD)
    vGold = 1.;
  #elif defined(USE_INSTANCING_COLOR)
    vGold = step(${GOLD_AB.toFixed(1)}, instanceColor.g);
  #else
    vGold = 0.;
  #endif
  vec4 inWelt = vec4(transformed, 1.);
  #ifdef USE_INSTANCING
    inWelt = instanceMatrix * inWelt;
  #endif
  vWelt = (modelMatrix * inWelt).xyz;`]];
const ersetze = (text, paare) => paare.reduce((t, [a, b]) => t.replace(a, b), text);

// Für alles, was mit verschmelze() gebaut ist. amBoden: nach unten hin dunkler (nicht für die Hände).
// inWelt: Das Muster liegt fest in der Welt statt am Teil (nur für den Turm). gold: ein Glanzstück
export function materialStoff(werte, { amBoden = true, inWelt = false, gold = false } = {}) {
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, ...werte });
  if (amBoden) mat.defines.AM_BODEN = '';
  if (inWelt) mat.defines.IN_WELT = '';
  if (gold) mat.defines.GOLD = '';
  mat.onBeforeCompile = (s) => {
    mitSchatten(s);
    if (inWelt) s.uniforms.turmBlitz = TURMBLITZ;
    s.vertexShader = ersetze(s.vertexShader, VERTEX);
    s.fragmentShader = ersetze(s.fragmentShader, [
      ['#include <common>', `#include <common>\nvarying vec4 vOrt; varying vec3 vHalb, vWelt; varying float vGold; float hoch = 0., rauh = 0.;\n#ifdef IN_WELT\nuniform vec4 turmBlitz;\n#endif\n${RAUSCH}${KIPPE}`],
      ['#include <color_fragment>', `#include <color_fragment>\n${MUSTER}`],
      ['#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = clamp(roughnessFactor + rauh, .22, 1.);'],
      ['#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n#ifdef FEIN\nnormal = kippe(-vViewPosition, normal, hoch);\n#endif'],
      ['#include <opaque_fragment>', `${SPIEGELT}${BLITZT}\n#include <opaque_fragment>`],
    ]);
  };
  return merke(mat);
}

// Der Boden: ein grobes Bild für alles und ein feines für die Baustelle, dazu aus der Nähe Körner und kleine Mulden.
// feld: { x, z, l }: linke hintere Ecke und Kantenlänge des feinen Bildes. Ohne die beiden zählt nur das eine Bild
export function bodenStoff(bild, feines = null, feld = null) {
  const mat = new THREE.MeshStandardMaterial({ map: bild, roughness: 1 });
  mat.onBeforeCompile = (s) => {
    mitSchatten(s);
    if (feines) { s.uniforms.feines = { value: feines }; s.uniforms.feld = { value: new THREE.Vector3(feld.x, feld.z, feld.l) }; }
    s.vertexShader = ersetze(s.vertexShader, [['#include <common>', '#include <common>\nvarying vec3 vWelt;'], ['#include <project_vertex>', '#include <project_vertex>\nvWelt = (modelMatrix * vec4(transformed, 1.)).xyz;']]);
    s.fragmentShader = ersetze(s.fragmentShader, [
      ['#include <common>', `#include <common>\nvarying vec3 vWelt; uniform sampler2D feines; uniform vec3 feld; float hoch = 0.;${RAUSCH}${KIPPE}`],
      ['#include <map_fragment>', `#include <map_fragment>
{
#ifdef FEINES_BILD
  vec2 u = (vWelt.xz - feld.xy) / feld.z;
  vec3 f = texture2D(feines, vec2(u.x, 1. - u.y)).rgb;
  float rand = min(min(u.x, 1. - u.x), min(u.y, 1. - u.y));
  diffuseColor.rgb = mix(diffuseColor.rgb, f, smoothstep(0., .03, rand));
#endif
#ifdef FEIN
  vec3 w = vec3(vWelt.x, 0., vWelt.z);
  float weit = length(vViewPosition), nah = smoothstep(16., 3., weit);
  if (nah > 0.) {
    float b = rausch(w * 4.3), c = rausch(w * 19.), d = rausch(w * 61.);
    diffuseColor.rgb *= 1. + (.12 * b + .13 * c + .19 * d - .22) * nah;
    hoch = (b * .03 + c * .01 + d * .0035) * nah;
  }
#endif
}`],
      ['#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n#ifdef FEIN\nnormal = kippe(-vViewPosition, normal, hoch);\n#endif'],
    ]);
  };
  mat.defines = { ...mat.defines, ...(feines ? { FEINES_BILD: '' } : {}) };
  return merke(mat);
}

// So viel heller als sonst ist Glühendes, damit es strahlt (leuchten.js). 0: Das Leuchten ist abgeschaltet
const GLIMMEN = { value: 0 };
export function stelleGlut(an) { GLIMMEN.value = an ? 1.6 : 0; }

// Glühendes Eisen: Die Leuchtfarbe lässt sich ändern (heiss von 0 bis 1), dunkle Schuppen bilden sich beim Abkühlen
const KALT = new THREE.Color('#5d4a45'), ROT = new THREE.Color('#d8401c'), HELL = new THREE.Color('#ffb347');
export function glut() {
  const mat = new THREE.MeshStandardMaterial({ flatShading: true, roughness: 0.6 }), hitze = { value: 1 };
  mat.onBeforeCompile = (s) => {
    mitSchatten(s);
    s.uniforms.hitze = hitze; s.uniforms.glimmen = GLIMMEN;
    s.vertexShader = ersetze(s.vertexShader, [['#include <common>', '#include <common>\nvarying vec3 vLok;'], ['#include <begin_vertex>', '#include <begin_vertex>\nvLok = position;']]);
    s.fragmentShader = ersetze(s.fragmentShader, [
      ['#include <common>', `#include <common>\nvarying vec3 vLok; uniform float hitze, glimmen;${RAUSCH}`],
      ['#include <emissivemap_fragment>', `#include <emissivemap_fragment>
totalEmissiveRadiance *= 1. + glimmen * hitze * hitze;
#ifdef FEIN
{
  float schuppe = smoothstep(.42, .72, rausch(vLok * 17.) * .7 + rausch(vLok * 55.) * .3) * (1. - .75 * hitze);
  float hell = .82 + .36 * rausch(vLok * 9. + 4.);
  totalEmissiveRadiance *= hell * (1. - .78 * schuppe);
  diffuseColor.rgb *= 1. - .6 * schuppe;
}
#endif`],
    ]);
  };
  mat.defines = { ...mat.defines };
  mat.userData.heiss = (h) => {
    const f = h > 0.5 ? ROT.clone().lerp(HELL, (h - 0.5) * 2) : KALT.clone().lerp(ROT, h * 2);
    hitze.value = h;
    mat.color.copy(f);
    mat.emissive.copy(f).multiplyScalar(Math.min(1, h * 1.4));
  };
  mat.userData.heiss(1);
  return merke(mat);
}

// Züngelnde Flammen für den Feuerraum
export function feuerStoff() {
  return new THREE.ShaderMaterial({
    uniforms: { zeit: { value: 0 }, hitze: { value: 0.4 }, glimmen: GLIMMEN },
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `varying vec2 vUv; uniform float zeit, hitze, glimmen;${RAUSCH}
void main() {
  vec2 u = vUv;
  float n = rausch(vec3(u.x * 5., u.y * 3.2 - zeit * 1.9, zeit * .5)) * .65 + rausch(vec3(u.x * 12., u.y * 7. - zeit * 3.4, 3.)) * .35;
  float flamme = clamp((1.15 - u.y) * (.55 + .75 * hitze) + (n - .5) * 1.15, 0., 1.);
  vec3 f = mix(vec3(.10, .015, .005), vec3(.95, .16, .02), smoothstep(.12, .5, flamme));
  f = mix(f, vec3(1., .52, .09), smoothstep(.45, .8, flamme));
  f = mix(f, vec3(1., .86, .42), smoothstep(.8, 1., flamme));
  gl_FragColor = vec4(f * (1. + .55 * glimmen * smoothstep(.45, 1., flamme)), 1.);
  #include <colorspace_fragment>
}`,
  });
}

function verlauf(n, deckt) {
  const b = document.createElement('canvas');
  b.width = b.height = n;
  const c = b.getContext('2d'), d = c.createImageData(n, n);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const i = (y * n + x) * 4;
    d.data[i] = d.data[i + 1] = d.data[i + 2] = 255;
    d.data[i + 3] = 255 * deckt(((x + 0.5) / n) * 2 - 1, ((y + 0.5) / n) * 2 - 1);
  }
  c.putImageData(d, 0, 0);
  return new THREE.CanvasTexture(b);
}
const flach = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);

// Lichtschein auf dem Boden vor etwas Heißem und ein Hof darum herum. Die Stärke stellt man über material.opacity ein
let scheinBild = null;
const holeSchein = () => { scheinBild ??= verlauf(128, (x, y) => Math.max(0, 1 - Math.hypot(x, y)) ** 1.8); return scheinBild; };
export function schein(breite, tiefe = breite) {
  const o = new THREE.Mesh(flach, new THREE.MeshBasicMaterial({ map: holeSchein(), color: '#ff6a14', transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }));
  o.scale.set(breite, 1, tiefe);
  o.position.y = 0.012;
  o.renderOrder = 2;
  return o;
}
export function hof(breite) {
  const o = new THREE.Sprite(new THREE.SpriteMaterial({ map: holeSchein(), color: '#ff7a1e', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  o.scale.setScalar(breite);
  o.renderOrder = 3;
  return o;
}

// Weiche Schatten direkt unter allem, was auf dem Boden steht. Ohne sie scheinen Dinge zu schweben.
// plaetze: [x, z, Breite, Tiefe, dreh]
let schattenBild = null, schattenStoff = null;
export function standschatten(plaetze) {
  const R = 0.42; // so breit ist der weiche Rand
  schattenBild ??= verlauf(96, (x, y) => { const g = (w) => Math.min(1, Math.max(0, (1 - Math.abs(w)) / R)); const w = g(x) * g(y); return w * w * (3 - 2 * w); });
  schattenStoff ??= new THREE.MeshBasicMaterial({ map: schattenBild, color: '#2a180c', transparent: true, opacity: 0.5, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const o = new THREE.InstancedMesh(flach, schattenStoff, plaetze.length), m = new THREE.Matrix4(), q = new THREE.Quaternion(), oben = new THREE.Vector3(0, 1, 0);
  plaetze.forEach(([x, z, b, t, dreh = 0], i) => o.setMatrixAt(i, m.compose(new THREE.Vector3(x, 0.008, z), q.setFromAxisAngle(oben, dreh), new THREE.Vector3(b * 1.36 + 0.1, 1, t * 1.36 + 0.1))));
  o.frustumCulled = false;
  o.renderOrder = 1;
  return o;
}
