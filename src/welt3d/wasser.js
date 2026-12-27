// Fließendes Wasser für die Seine und die Becken. Die Wellen berechnet die Grafikkarte für jeden Bildpunkt, es gibt dafür keine Bilddateien.
//
// Aus vier Lagen kleiner Wellen, die verschieden schnell treiben, wird die Neigung der Oberfläche. Daraus folgt, wie viel Himmel sich spiegelt:
// Flach von der Seite viel, von oben kaum, dort sieht man in die dunkle Tiefe. Wellen, die kleiner sind als ein Bildpunkt, fallen weg, sonst flimmert es.
// Mit „Feine Oberflächen“ aus bleiben nur die beiden großen Lagen.

import * as THREE from 'three';
import { mitSchatten } from './schatten.js';
import { merke } from './stoffe.js';

const zeit = { value: 0 };
// Was sich im Fluss spiegelt (spiegel.js). lage: von der Welt ins Bild. da: 0, wenn es gerade keins gibt. Dann spiegelt sich nur ein gerechneter Himmel
export const FLUSS = { bild: { value: null }, lage: { value: new THREE.Matrix4() }, da: { value: 0 } };
export const wasserLaeuft = (dt) => { zeit.value = (zeit.value + dt) % 3600; };

const WELLEN = `
varying vec3 vWelt; uniform float zeit, welle; uniform vec2 fluss, ufer; uniform vec3 tief, seicht;
float wuerfel(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
// Weiches Rauschen mit seiner Steigung: x ist die Höhe, yz die Neigung
vec3 neigung(vec2 p) {
  vec2 i = floor(p), f = p - i, u = f * f * f * (f * (f * 6. - 15.) + 10.), du = 30. * f * f * (f * (f - 2.) + 1.);
  float a = wuerfel(i), b = wuerfel(i + vec2(1., 0.)), c = wuerfel(i + vec2(0., 1.)), d = wuerfel(i + vec2(1., 1.)), k = a - b - c + d;
  return vec3(a + (b - a) * u.x + (c - a) * u.y + k * u.x * u.y, du * (vec2(b - a, c - a) + k * u.yx));
}
// Eine Lage Wellen: je kleiner ein Bildpunkt gegen sie ist, desto mehr zählt sie
vec2 lage(vec2 p, vec2 zug, float je, float stark, float pixel) {
  float da = 1. - smoothstep(.28, .8, pixel * je);
  return da > 0. ? neigung((p - zug * zeit) * je).yz * stark * da : vec2(0.);
}
vec3 himmel(vec3 r) { return mix(vec3(.79, .86, .87), vec3(.115, .39, .745), min(1., pow(max(r.y, 0.), .65) * 1.25)); }`;

// fluss: wohin und wie schnell es treibt. welle: wie groß die Wellen sind. ufer: Mitte und halbe Breite in z, dort wird es seichter (Breite 0: kein Ufer)
export function wasserStoff({ fluss = [0, 0], welle = 1, ufer = [0, 0], tief = '#275459', seicht = '#5b948c', spiegelt = false } = {}) {
  const mat = new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0 });
  if (spiegelt) mat.defines.SPIEGELT = '';
  const farbe = (f) => ({ value: new THREE.Color(f) });
  const werte = { zeit, welle: { value: welle }, fluss: { value: new THREE.Vector2(...fluss) }, ufer: { value: new THREE.Vector2(...ufer) }, tief: farbe(tief), seicht: farbe(seicht) };
  mat.onBeforeCompile = (s) => {
    mitSchatten(s);
    Object.assign(s.uniforms, werte, spiegelt ? { spiegelBild: FLUSS.bild, spiegelLage: FLUSS.lage, spiegelDa: FLUSS.da } : {});
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWelt;').replace('#include <project_vertex>', '#include <project_vertex>\nvWelt = (modelMatrix * vec4(transformed, 1.)).xyz;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>\n#ifdef SPIEGELT\nuniform sampler2D spiegelBild; uniform mat4 spiegelLage; uniform float spiegelDa;\n#endif\n${WELLEN}`)
      .replace('#include <map_fragment>', `
  vec2 p = vWelt.xz / welle;
  float pixel = max(length(dFdx(p)), length(dFdy(p)));
  // Böen: Stellenweise ist es glatter, stellenweise rauer
  float boe = .55 + .9 * neigung(p * vec2(.045, .11) - vec2(zeit * .03, 0.)).x;
  vec2 kippt = lage(p, fluss + vec2(.10, .07), .62, .085, pixel) + lage(p.yx, fluss.yx + vec2(-.16, .12), 1.45, .075, pixel).yx;
#ifdef FEIN
  kippt += lage(p + 7.3, fluss + vec2(.21, -.17), 3.4, .062, pixel) + lage(p.yx - 3.1, fluss.yx + vec2(.26, .3), 8.2, .04, pixel).yx;
#endif
  kippt *= boe;
  vec3 oben = normalize(vec3(-kippt.x, 1., -kippt.y));
  float nahAmUfer = ufer.y > 0. ? smoothstep(.45, 1., abs(vWelt.z - ufer.x) / ufer.y) : 0.;
  float truebe = neigung(p * .16 + vec2(-zeit * .02, 4.)).x;
  diffuseColor.rgb = mix(tief, seicht, clamp(nahAmUfer * .55 + truebe * .5 - .1 + (kippt.x + kippt.y) * .6, 0., 1.));`)
      .replace('#include <normal_fragment_maps>', 'normal = normalize((viewMatrix * vec4(oben, 0.)).xyz);')
      .replace('#include <opaque_fragment>', `
  vec3 blick = normalize(vWelt - cameraPosition), wohin = reflect(blick, oben);
  wohin.y = abs(wohin.y);
  float schraeg = 1. - max(dot(-blick, oben), 0.), spiegelt = .02 + .98 * schraeg * schraeg * schraeg * schraeg * schraeg;
  // Wie viel Sonne hier ankommt, sagt der gewöhnliche Anteil: Im Schatten des Turms glitzert nichts
  float sonnig = clamp(dot(reflectedLight.directDiffuse, vec3(1.)) / max(dot(diffuseColor.rgb, vec3(1.)) * .8, 1e-4), 0., 1.);
  vec3 oberflaeche = himmel(wohin);
#ifdef SPIEGELT
  if (spiegelDa > .5) {
    vec4 l = spiegelLage * vec4(vWelt, 1.);
    // Wellen verzerren das Bild, und je weiter weg, desto länger zieht es sich nach unten. Fünf Proben untereinander machen daraus Streifen
    float fern = length(vWelt - cameraPosition), zieht = .004 + .10 / (1. + fern * .05);
    vec2 u = l.xy / l.w + vec2(kippt.x * .5, kippt.y) * zieht * 2.2;
    vec3 summe = vec3(0.); float n = 0.;
    for (int i = -2; i <= 2; i++) { vec2 v = u + vec2(0., float(i) * zieht * .11); float w = exp(-float(i * i) * .35); summe += texture2D(spiegelBild, clamp(v, .002, .998)).rgb * w; n += w; }
    // Am Bildrand gibt es nichts mehr zu holen
    vec2 rand = smoothstep(vec2(0.), vec2(.04), u) * smoothstep(vec2(0.), vec2(.04), 1. - u);
    oberflaeche = mix(oberflaeche, summe / n, rand.x * rand.y * .92);
  }
#endif
  // Glitzern: einzelne Wellen blitzen kurz auf, je näher am Spiegelbild der Sonne, desto mehr. Vom Turm aus schaut man von der Sonne weg und
  // sähe dort gar keins, deshalb gibt es auf der anderen Seite noch ein zweites, schwächeres
  const vec3 SONNE = vec3(-.415, .805, .424), GEGENUEBER = vec3(-.30, .62, -.72);
  vec3 glatt = reflect(blick, vec3(0., 1., 0.));
  float korn = max(.05, exp2(ceil(log2(pixel * 2.2)))), wer = wuerfel(floor(p / korn) + 17.);
  float blitz = step(.8, wuerfel(floor(p / korn) + 3.1)) * pow(.5 + .5 * sin(zeit * (1.4 + 2.6 * wer) + wer * 60.), 14.) * smoothstep(.5, .12, length(fract(p / korn) - .5));
  float dort = pow(max(dot(glatt, SONNE), 0.), 9.) + .75 * pow(max(dot(glatt, GEGENUEBER), 0.), 5.);
  vec3 funkeln = vec3(1., .93, .78) * sonnig * (pow(max(dot(wohin, SONNE), 0.), 300.) * 6. + pow(max(dot(wohin, GEGENUEBER), 0.), 360.) * .8 + blitz * dort * mix(1.1, 2.6, smoothstep(.012, .05, pixel)));
  outgoingLight = mix(reflectedLight.directDiffuse + reflectedLight.indirectDiffuse, oberflaeche, min(.92, spiegelt * 1.15)) + funkeln;
  // Am Ufer schwappt es
  float saum = ufer.y > 0. ? smoothstep(.955, .99, abs(vWelt.z - ufer.x) / ufer.y + (neigung(p * 2.3 + vec2(zeit * .25, 0.)).x - .5) * .03) : 0.;
  outgoingLight = mix(outgoingLight, vec3(.62, .68, .64), saum * .45);
  #include <opaque_fragment>`);
  };
  return merke(mat);
}
