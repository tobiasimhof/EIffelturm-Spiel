// Der letzte Schritt vor dem Bildschirm: Glühendes strahlt über seinen Rand hinaus (Bloom), Helles läuft weich aus,
// und die Farben werden etwas satter und wärmer. Im Menü abschaltbar, dann zeichnet die Grafikkarte direkt auf den Bildschirm.
//
// Welt und Hände kommen zuerst in ein Zwischenbild, das auch Farben heller als Weiß kennt. Was dort heller ist als AB, strahlt:
// Es wird Stufe für Stufe halb so groß gerechnet und beim Zurückvergrößern aufaddiert. So kostet auch ein breiter Schein wenig.

import * as THREE from 'three';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';

const AB = 1.12; // Weißes Papier und Wolken in der Sonne bleiben darunter
const SCHEIN = 2.1; // wie kräftig es strahlt
const BILD = { satt: 1.12, kontrast: 1.043, rand: 0.14, warm: 0.85, tief: 0.23, knick: 0.63, bis: 1.08 };

const ECKEN = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }';
const stoff = (fragmentShader, uniforms, mehr = {}) => new THREE.ShaderMaterial({ vertexShader: ECKEN, fragmentShader, uniforms, depthTest: false, depthWrite: false, ...mehr });

export function baueLeuchten(zeichner) {
  const punkt = () => ({ value: new THREE.Vector2() });
  // Halb so groß: 13 Punkte, sonst flimmern kleine Funken. ab: Nur beim ersten Mal bleibt allein das Helle übrig
  const kleiner = stoff(`varying vec2 vUv; uniform sampler2D bild; uniform vec2 px; uniform float ab;
vec3 t(float x, float y) { return texture2D(bild, vUv + vec2(x, y) * px).rgb; }
void main() {
  vec3 c = t(0., 0.) * .125 + (t(-1., -1.) + t(1., -1.) + t(-1., 1.) + t(1., 1.)) * .125
    + (t(-2., 0.) + t(2., 0.) + t(0., -2.) + t(0., 2.)) * .0625 + (t(-2., -2.) + t(2., -2.) + t(-2., 2.) + t(2., 2.)) * .03125;
  if (ab > 0.) { if (!(dot(c, c) < 1e8)) c = vec3(0.); c = min(c, vec3(8.)); // ein einzelner kaputter Bildpunkt darf nicht strahlen
    c *= smoothstep(ab, ab + .12, dot(c, vec3(.2126, .7152, .0722))); }
  gl_FragColor = vec4(c, 1.);
}`, { bild: { value: null }, px: punkt(), ab: { value: 0 } });
  const groesser = stoff(`varying vec2 vUv; uniform sampler2D bild; uniform vec2 px;
vec3 t(float x, float y) { return texture2D(bild, vUv + vec2(x, y) * px).rgb; }
void main() {
  gl_FragColor = vec4(t(0., 0.) * .25 + (t(-1., 0.) + t(1., 0.) + t(0., -1.) + t(0., 1.)) * .125 + (t(-1., -1.) + t(1., -1.) + t(-1., 1.) + t(1., 1.)) * .0625, 1.);
}`, { bild: { value: null }, px: punkt() }, { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, transparent: true });
  const fertig = stoff(`varying vec2 vUv; uniform sampler2D bild, schein; uniform float anteil;
void main() {
  vec3 x = texture2D(bild, vUv).rgb + texture2D(schein, vUv).rgb * anteil;
  // Bis zum Knick bleibt alles, darüber wird es immer flacher statt bei Weiß hart abzuschneiden. Jede Farbe für sich: So wird Glühendes gelb und nicht rosa
  x = mix(x, x * x * (3. - 2. * min(x, 1.)) * .55 + x * .45, ${BILD.tief.toFixed(3)});
  const float knick = ${BILD.knick.toFixed(3)}, weit = ${(BILD.bis - BILD.knick).toFixed(3)};
  x = mix(x, knick + weit * (1. - exp(-(x - knick) / weit)), step(knick, x));
  gl_FragColor = vec4(x, 1.);
  #include <colorspace_fragment>
  vec3 c = clamp(gl_FragColor.rgb, 0., 1.);
  float h = dot(c, vec3(.2126, .7152, .0722));
  c = (mix(vec3(h), c, ${BILD.satt.toFixed(3)}) - .5) * ${BILD.kontrast.toFixed(3)} + .5;
  c += ${BILD.warm.toFixed(3)} * mix(vec3(-.012, 0., .028), vec3(.022, .008, -.02), smoothstep(.15, .85, h)); // Schatten kühler, Sonne wärmer
  vec2 v = vUv - .5;
  c *= 1. - ${BILD.rand.toFixed(3)} * smoothstep(.12, .62, dot(v, v) * 1.6);
  c += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - .5) / 255.; // sonst sieht man im Himmel Stufen
  gl_FragColor = vec4(c, 1.);
}`, { bild: { value: null }, schein: { value: null }, anteil: { value: 0 } });

  const flaeche = new FullScreenQuad(fertig), g = new THREE.Vector2();
  let ziel = null, stufen = [];
  function groesse() {
    zeichner.getDrawingBufferSize(g);
    if (ziel?.width === g.x && ziel.height === g.y) return;
    raeumeAuf();
    ziel = new THREE.WebGLRenderTarget(g.x, g.y, { type: THREE.HalfFloatType, samples: 4, depthTexture: new THREE.DepthTexture(g.x, g.y, THREE.UnsignedIntType) });
    // Je höher das Bild, desto mehr Stufen: Der Schein ist dann überall gleich breit
    const zahl = Math.max(3, Math.floor(Math.log2(g.y)) - 2);
    stufen = Array.from({ length: zahl }, (_, i) => new THREE.WebGLRenderTarget(Math.max(1, g.x >> (i + 1)), Math.max(1, g.y >> (i + 1)), { type: THREE.HalfFloatType, depthBuffer: false }));
  }
  function raeumeAuf() { ziel?.depthTexture.dispose(); ziel?.dispose(); for (const t of stufen) t.dispose(); ziel = null; stufen = []; }
  function male(mat, von, nach) {
    mat.uniforms.bild.value = von.texture;
    mat.uniforms.px.value.set(1 / von.width, 1 / von.height);
    flaeche.material = mat;
    zeichner.setRenderTarget(nach);
    flaeche.render(zeichner);
  }
  return {
    raeumeAuf,
    // maleWelt und maleHaende zeichnen, was sie sagen. dazwischen(ziel, fuelle): was noch auf die Welt kommt, bevor die Hände davor sind (strahlen.js)
    zeichne(maleWelt, maleHaende, dazwischen = null) {
      groesse();
      zeichner.setRenderTarget(ziel);
      maleWelt();
      const auto = zeichner.autoClear;
      zeichner.autoClear = false;
      if (dazwischen) {
        dazwischen(ziel, (material, wohin) => { flaeche.material = material; zeichner.setRenderTarget(wohin); flaeche.render(zeichner); });
        zeichner.setRenderTarget(ziel);
      }
      maleHaende();
      zeichner.autoClear = false;
      stufen.forEach((t, i) => { kleiner.uniforms.ab.value = i ? 0 : AB; male(kleiner, i ? stufen[i - 1] : ziel, t); });
      for (let i = stufen.length - 1; i > 0; i--) male(groesser, stufen[i], stufen[i - 1]);
      Object.assign(fertig.uniforms.anteil, { value: SCHEIN / stufen.length });
      fertig.uniforms.bild.value = ziel.texture;
      fertig.uniforms.schein.value = stufen[0].texture;
      flaeche.material = fertig;
      zeichner.setRenderTarget(null);
      flaeche.render(zeichner);
      zeichner.autoClear = auto;
    },
  };
}
