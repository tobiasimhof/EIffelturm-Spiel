// Lichtstrahlen im Dunst: Wo die Sonne durch das Gerüst fällt, leuchtet die Luft, im Schatten nicht. Am stärksten sieht man das beim Blick zur Sonne.
//
// Für jeden zweiten Bildpunkt geht es vom Auge aus in Schritten bis zu dem, was man dort sieht. Bei jedem Schritt sagt eine der beiden Schattenkarten
// (schatten.js), ob die Sonne dort hinkommt. Danach wird es weichgezeichnet, aber nicht über Kanten hinweg, und auf die Welt addiert, noch bevor die Hände davor kommen.
// Es braucht deshalb die weichen Schatten und das Leuchten (leuchten.js).

import * as THREE from 'three';

const SCHRITTE = 30, WEIT = 120; // so viele, und so weit reicht es höchstens
const STARK = 0.0025; // wie dicht der Dunst ist. Es bleibt ein klarer Tag

const ECKEN = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }';
const TIEFE = `
varying vec2 vUv; uniform sampler2D tiefe; uniform mat4 vonBild;
// Wie weit weg ist, was man hier sieht? xyz: wo im Raum der Kamera
vec3 ort(vec2 u) { vec4 p = vonBild * vec4(vec3(u, texture2D(tiefe, u).r) * 2. - 1., 1.); return p.xyz / p.w; }`;

export function baueStrahlen(richtung) {
  const eigene = { tiefe: { value: null }, vonBild: { value: new THREE.Matrix4() } }, stoff = (fragmentShader, uniforms, mehr) => new THREE.ShaderMaterial({ vertexShader: ECKEN, fragmentShader, uniforms: { ...eigene, ...uniforms }, depthTest: false, depthWrite: false, ...mehr });
  const sonne = richtung.clone().normalize();
  const geh = stoff(`${TIEFE}
uniform highp sampler2D nah, weit; uniform mat4 zurWelt, inNah, inWeit; uniform vec3 sonne, sonneBild; uniform float breit;
float hell(vec3 p) {
  vec3 k = (inNah * vec4(p, 1.)).xyz;
  if (all(greaterThan(k, vec3(.01))) && all(lessThan(k, vec3(.99)))) return step(k.z - .0006, textureLod(nah, k.xy, 0.).r);
  k = (inWeit * vec4(p, 1.)).xyz;
  return all(greaterThan(k, vec3(0.))) && all(lessThan(k, vec3(1.))) ? step(k.z - .001, textureLod(weit, k.xy, 0.).r) : 1.;
}
void main() {
  vec3 v = ort(vUv), auge = zurWelt[3].xyz, blick = normalize(mat3(zurWelt) * v);
  float l = min(length(v), ${WEIT.toFixed(1)}), korn = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))), summe = 0., vorher = 0.;
  // Der Himmel samt Wolken ist schon so hell, wie die Luft in der Sonne leuchtet: Dort zählt nur, was der Schatten wegnimmt
  float himmel = smoothstep(240., 330., length(v));
  for (int i = 0; i < ${SCHRITTE}; i++) {
    float bis = l * pow(float(i + 1) / ${SCHRITTE}.0, 1.5), t = mix(vorher, bis, korn);
    vec3 p = auge + blick * t;
    // Unten staubt es, weiter oben ist die Luft klar
    summe += (bis - vorher) * (hell(p) - himmel) * (.35 + .65 * exp(-max(p.y, 0.) / 26.));
    vorher = bis;
  }
  // Dunst streut das Licht vor allem nach vorn
  float c = dot(blick, sonne), streut = .06 + .518 / pow(1.482 - 1.388 * c, 1.5) * mix(.2, 1., smoothstep(.1, .95, c));
  vec3 licht = mix(vec3(1., .87, .64), vec3(.22, .34, .42), himmel) * summe * min(streut, 7.) * ${STARK.toFixed(4)};
  // Ist die Sonne im Bild, blitzt sie durch jede Lücke: Wie viel Himmel liegt auf dem Weg von hier zu ihr frei?
  if (sonneBild.z > 0.) {
    vec2 hin = sonneBild.xy - vUv; hin.x *= breit;
    float nah2 = max(0., 1. - length(hin) / .85), frei = 0., w = 1., alles = 0.;
    if (nah2 > 0.) {
      for (int i = 0; i < 22; i++) { frei += w * step(.99998, texture2D(tiefe, mix(vUv, sonneBild.xy, (float(i) + korn) / 22.)).r); alles += w; w *= 1.06; }
      licht += vec3(1., .86, .6) * frei / alles * nah2 * nah2 * nah2 * sonneBild.z * (.5 - .32 * himmel);
    }
  }
  gl_FragColor = vec4(licht, -v.z);
}`, { nah: { value: null }, weit: { value: null }, zurWelt: { value: new THREE.Matrix4() }, inNah: { value: new THREE.Matrix4() }, inWeit: { value: new THREE.Matrix4() }, sonne: { value: sonne }, sonneBild: { value: new THREE.Vector3() }, breit: { value: 1 } }), dort = new THREE.Vector3();
  // Weichzeichnen und dazuzählen. Was viel näher oder weiter weg ist als dieser Bildpunkt, bleibt außen vor
  const dazu = stoff(`${TIEFE}
uniform sampler2D bild; uniform vec2 px;
void main() {
  float hier = -ort(vUv).z, n = 0.;
  vec3 summe = vec3(0.);
  for (int x = -2; x <= 2; x++) for (int y = -2; y <= 2; y++) {
    vec4 c = texture2D(bild, vUv + vec2(x, y) * px);
    float w = exp(-float(x * x + y * y) * .22) / (1. + abs(c.a - hier) / (.05 + hier * .04));
    summe += c.rgb * w; n += w;
  }
  gl_FragColor = vec4(summe / n, 1.);
}`, { bild: { value: null }, px: { value: new THREE.Vector2() } }, { transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor });
  let halb = null;
  return {
    raeumeAuf() { halb?.dispose(); halb = null; },
    // welt: das Zwischenbild mit seiner Tiefe. karten: siehe schatten.js. male(stoff, ziel): zeichnet einen Stoff über das ganze Ziel
    zeichne(welt, kamera, karten, male) {
      const b = Math.max(1, welt.width >> 1), h = Math.max(1, welt.height >> 1);
      if (halb?.width !== b || halb.height !== h) { halb?.dispose(); halb = new THREE.WebGLRenderTarget(b, h, { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }); }
      eigene.tiefe.value = welt.depthTexture;
      eigene.vonBild.value.copy(kamera.projectionMatrixInverse);
      const u = geh.uniforms;
      u.nah.value = karten.nah; u.weit.value = karten.weit; u.inNah.value.copy(karten.inNah); u.inWeit.value.copy(karten.inWeit); u.zurWelt.value.copy(kamera.matrixWorld);
      // Wo steht die Sonne im Bild? z: 0, wenn sie hinter einem ist oder weit außerhalb
      const s = u.sonneBild.value, vorn = kamera.getWorldDirection(dort).dot(sonne);
      s.copy(sonne).multiplyScalar(500).add(dort.setFromMatrixPosition(kamera.matrixWorld)).project(kamera);
      s.set(s.x / 2 + 0.5, s.y / 2 + 0.5, vorn > 0.1 ? Math.min(1, Math.max(0, (1.7 - Math.max(Math.abs(s.x), Math.abs(s.y))) / 0.6)) : 0);
      u.breit.value = welt.width / welt.height;
      male(geh, halb);
      dazu.uniforms.bild.value = halb.texture;
      dazu.uniforms.px.value.set(1 / b, 1 / h);
      male(dazu, welt);
    },
  };
}
