// Weiche Wolken und weicher Rauch. Beides besteht aus vielen runden Tupfern, die immer zur Kamera schauen und an den Rändern ausfransen.
//
// Beleuchtet wird jeder Tupfer wie eine Kugel, in den Wolken dazu der ganze Haufen: zur Sonne hin hell, unten bläulich. So wirkt es dick und rund.
// Die Fransen kommen aus einem kleinen Rauschbild, das beim Start gerechnet wird.

import * as THREE from 'three';
import { zufallsquelle } from './formen.js';

const zeit = { value: 0 };
export const wolkenZiehen = (dt) => { zeit.value = (zeit.value + dt) % 7200; };

// Drei verschiedene Lagen Rauschen (rot, grün, blau). Am Rand passt es nahtlos aneinander
let bild = null;
export function rauschBild() {
  if (bild) return bild;
  const N = 128, daten = new Uint8Array(N * N * 4), z = zufallsquelle(77);
  for (let k = 0; k < 3; k++) {
    const summe = new Float32Array(N * N);
    for (const [je, stark] of [[5, 0.5], [10, 0.27], [20, 0.15], [40, 0.08]]) {
      const w = Float32Array.from({ length: je * je }, () => z()), weich = (t) => t * t * (3 - 2 * t);
      for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
        const u = (x / N) * je, v = (y / N) * je, i = Math.floor(u), j = Math.floor(v), a = weich(u - i), b = weich(v - j), h = (p, q) => w[(q % je) * je + (p % je)];
        summe[y * N + x] += stark * ((h(i, j) * (1 - a) + h(i + 1, j) * a) * (1 - b) + (h(i, j + 1) * (1 - a) + h(i + 1, j + 1) * a) * b);
      }
    }
    for (let i = 0; i < N * N; i++) daten[i * 4 + k] = Math.min(255, Math.max(0, (summe[i] - 0.5) * 1.9 + 0.5) * 255);
  }
  for (let i = 0; i < N * N; i++) daten[i * 4 + 3] = 255;
  bild = new THREE.DataTexture(daten, N, N);
  Object.assign(bild, { wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, needsUpdate: true });
  return bild;
}

// Dreht das Viereck zur Kamera. Der Ort und die Größe kommen aus der Matrix des einzelnen Tupfers
const ZUR_KAMERA = `
  mat4 lage3d = modelMatrix * instanceMatrix;
  vec4 mitte = lage3d * vec4(0., 0., 0., 1.);
  float gross = length(lage3d[0].xyz);
  vWelt = mitte.xyz; vStelle = position.xy;
  vec4 mvPosition = viewMatrix * mitte;
  mvPosition.xy += position.xy * gross;
  gl_Position = projectionMatrix * mvPosition;`;
// Rundung eines Tupfers in der Welt, dazu der ausgefranste Rand
const TUPFER = `
  float r2 = dot(vStelle, vStelle);
  if (r2 >= 1.) discard;
  float w = vSaat * 6.2831853, c = cos(w), s = sin(w);
  vec3 korn = texture2D(rauschen, mat2(c, s, -s, c) * vStelle * feinheit + vec2(vSaat * 7.31, vSaat * 3.77) + zeit * treibt).rgb;
  vec3 rund = normalize(vec3(vStelle + (korn.gb - .5) * .9, sqrt(1. - r2) + .15));
  rund = (vec4(rund, 0.) * viewMatrix).xyz;
  float dicht = smoothstep(1., .28, sqrt(r2) + (korn.r - .5) * .95);`;

// ---------- Wolken ----------

export function baueWolken(sonne, dunst) {
  const z = zufallsquelle(21), tupfer = [];
  // Ein Haufen: unten flach, oben mehrere Kuppen. w: Richtung, a: Abstand, h: Höhe der Unterseite, b und t: halbe Breite und Dicke, n: Tupfer
  const haufen = (w, a, h, b, t, n) => {
    const kuppen = Array.from({ length: 2 + Math.floor(z() * 2) }, (_, i) => [(z() - 0.5) * 1.3, 0.65 + z() * 0.35, 0.3 + z() * 0.25 + (i ? 0 : 0.1)]);
    const mitte = new THREE.Vector3(Math.cos(w) * a, h, Math.sin(w) * a), quer = new THREE.Vector3(-Math.sin(w), 0, Math.cos(w)), hin = new THREE.Vector3(Math.cos(w), 0, Math.sin(w));
    for (let i = 0; i < n; i++) {
      const x = (z() + z() + z()) / 1.5 - 1, kuppe = Math.max(0.12, ...kuppen.map(([o, hoch, breit]) => hoch * Math.exp(-(((x - o) / breit) ** 2)))) * Math.sqrt(Math.max(0, 1 - x * x));
      const y = z() ** 0.8 * kuppe, q = (z() - 0.5) * (1 - Math.abs(x) * 0.6), r = t * (0.34 + 0.34 * (1 - Math.abs(x))) * (0.75 + z() * 0.45);
      const richtung = new THREE.Vector3().addScaledVector(quer, x * 0.9).addScaledVector(hin, q * 0.9); richtung.y = y * 1.5 - 0.42;
      tupfer.push({ p: mitte.clone().addScaledVector(quer, x * b).addScaledVector(hin, q * b * 0.5).setY(h + r * 0.55 + y * t * 1.7), r, richtung, saat: z() });
    }
  };
  // Große Haufen rundum, dazwischen kleine. Ganz hinten eine Bank, halb im Dunst
  for (let i = 0; i < 9; i++) haufen(((i + z() * 0.6) / 9) * Math.PI * 2, 400 + z() * 130, 150 + z() * 70, 58 + z() * 56, 21 + z() * 14, 54);
  for (let i = 0; i < 9; i++) haufen(((i + 0.5 + z() * 0.5) / 9) * Math.PI * 2, 430 + z() * 130, 200 + z() * 90, 18 + z() * 16, 8 + z() * 5, 18);
  for (let i = 0; i < 8; i++) haufen(((i + z() * 0.7) / 8) * Math.PI * 2, 690 + z() * 40, 112 + z() * 22, 90 + z() * 60, 20 + z() * 9, 34);
  // Was weiter hinten liegt, zuerst: Man steht ja immer ungefähr in der Mitte
  tupfer.sort((a, b) => b.p.length() - a.p.length());
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, fog: false,
    uniforms: { rauschen: { value: rauschBild() }, zeit, treibt: { value: new THREE.Vector2(0.0011, 0.0004) }, feinheit: { value: 0.3 }, sonne: { value: sonne.clone().normalize() }, dunst: { value: new THREE.Color(dunst) } },
    vertexShader: `attribute vec4 haufen; varying vec2 vStelle; varying vec3 vWelt, vHaufen; varying float vSaat;
void main() { ${ZUR_KAMERA}
  vHaufen = mat3(modelMatrix) * haufen.xyz; vSaat = haufen.w; }`,
    fragmentShader: `uniform sampler2D rauschen; uniform float zeit, feinheit; uniform vec2 treibt; uniform vec3 sonne, dunst; varying vec2 vStelle; varying vec3 vWelt, vHaufen; varying float vSaat;
void main() { ${TUPFER}
  vec3 blick = normalize(vWelt - cameraPosition), n = normalize(rund * .8 + vHaufen * 1.35);
  float hin = dot(n, sonne), hell = smoothstep(-.35, .85, hin + n.y * .25 + (korn.g - .5) * .5);
  vec3 farbe = mix(vec3(.50, .60, .74), vec3(1.10, 1.06, .99), hell);
  // Vor der Sonne leuchtet der Rand
  farbe += vec3(1., .9, .7) * pow(max(dot(blick, sonne), 0.), 24.) * (1. - dicht) * .5;
  float tief = smoothstep(.36, .08, blick.y);
  gl_FragColor = vec4(mix(farbe, dunst * 1.04, tief * .8), dicht * .93 * mix(1., .6, tief));
  #include <colorspace_fragment>
}`,
  });
  const geo = new THREE.PlaneGeometry(2, 2), netz = new THREE.InstancedMesh(geo, mat, tupfer.length), m = new THREE.Matrix4();
  geo.setAttribute('haufen', new THREE.InstancedBufferAttribute(new Float32Array(tupfer.flatMap(({ richtung: r, saat }) => [r.x, r.y, r.z, saat])), 4));
  tupfer.forEach(({ p, r }, i) => netz.setMatrixAt(i, m.makeScale(r, r, r).setPosition(p)));
  netz.frustumCulled = false; netz.renderOrder = -20; // vor allem anderen, was durchsichtig ist
  return netz;
}

// Feine Schleier hoch oben, als Teil des Himmels (umgebung.js). d: Blickrichtung
export const SCHLEIER = `
vec3 schleier(vec3 himmel, vec3 d) {
  if (d.y < .04) return himmel;
  vec2 p = d.xz / (d.y + .16);
  float zug = texture2D(rauschen, p * vec2(.05, .16) + vec2(zeit * .00035, .3)).r, fein = texture2D(rauschen, p * vec2(.17, .62) + zug * .22).g, wo = texture2D(rauschen, p * .035 + .6).b;
  float da = smoothstep(.42, .95, zug * .55 + fein * .5) * smoothstep(.3, .75, wo) * smoothstep(.05, .4, d.y);
  return mix(himmel, vec3(.93, .97, 1.), da * .5);
}`;
export const schleierWerte = () => ({ rauschen: { value: rauschBild() }, zeit });

// ---------- Rauch ----------

// Wie viel vom Leben eines Tupfers noch übrig ist (1 bis 0) und sein Zufall stehen in „leben“ (effekte.js)
export function rauchStoff(sonne) {
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, fog: true,
    uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), rauschen: { value: rauschBild() }, zeit, treibt: { value: new THREE.Vector2(0.02, 0.05) }, feinheit: { value: 0.22 }, sonne: { value: sonne.clone().normalize() } },
    vertexShader: `attribute vec2 leben; varying vec2 vStelle; varying vec3 vWelt, vFarbe; varying float vSaat, vRest;
#include <fog_pars_vertex>
void main() { ${ZUR_KAMERA}
  vSaat = leben.y; vRest = leben.x; vFarbe = vec3(1.);
  #ifdef USE_INSTANCING_COLOR
    vFarbe = instanceColor;
  #endif
  #include <fog_vertex>
}`,
    fragmentShader: `uniform sampler2D rauschen; uniform float zeit, feinheit; uniform vec2 treibt; uniform vec3 sonne; varying vec2 vStelle; varying vec3 vWelt, vFarbe; varying float vSaat, vRest;
#include <fog_pars_fragment>
void main() { ${TUPFER}
  float hell = smoothstep(-.7, .9, dot(rund, sonne));
  // Zuerst wird er dichter, dann löst er sich auf
  float da = smoothstep(0., .55, vRest) * smoothstep(1., .9, vRest);
  gl_FragColor = vec4(vFarbe * mix(vec3(.46, .50, .60), vec3(1.08, 1.03, .95), hell), dicht * da * .62);
  #include <fog_fragment>
  #include <colorspace_fragment>
}`,
  });
  return mat;
}
