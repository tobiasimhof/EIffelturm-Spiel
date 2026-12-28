// Bäume, Büsche und Gras aus Blättern. Ein Baum besteht aus Stamm und Ästen, einem dunklen Kern und darum vielen kleinen Karten, auf die Blätter gemalt sind.
// Das Bild mit den Blättern malt das Spiel beim Start selbst, es gibt keine Bilddatei dafür.
//
// Beleuchtet wird die Krone als Ganzes und nicht jede Karte für sich, sonst sähe sie aus wie zerknülltes Papier. Steht die Sonne hinter einem Blatt, scheint sie hindurch.
// Alles schwankt leicht im Wind. Bäume gibt es in drei Genauigkeiten: fein ganz in der Nähe, mittel auf der Wiese ringsum, grob für die Stadt.

import * as THREE from 'three';
import { zufallsquelle } from './formen.js';
import { mitSchatten } from './schatten.js';

const wind = { value: 0 };
export const windWeht = (dt) => { wind.value = (wind.value + dt) % 3600; };

// ---------- Das Bild: links oben und rechts oben je ein Büschel, links unten ein Teppich aus Blättern, rechts unten Rinde. Ganz rechts unten in der Ecke Gras ----------

const PX = 1024, H = PX / 2;
function malBild() {
  const b = document.createElement('canvas'), z = zufallsquelle(404);
  b.width = b.height = PX;
  const c = b.getContext('2d', { willReadFrequently: true });
  // Ein Blatt mit Spitze und heller Mittelrippe. hell: 0 dunkel bis 1 hell
  const blatt = (x, y, l, w, hell) => {
    c.save(); c.translate(x, y); c.rotate(w);
    const t = 90 - hell * 8 + z() * 12, h = 20 + hell * 25 + z() * 5;
    c.fillStyle = `hsl(${t} ${33 + z() * 11}% ${h}%)`;
    c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(l * 0.28, -l * 0.42, l * 0.75, -l * 0.3, l, 0); c.bezierCurveTo(l * 0.75, l * 0.3, l * 0.28, l * 0.42, 0, 0); c.fill();
    c.fillStyle = `hsl(${t - 6} 38% ${h + 7}%)`; // die Hälfte zur Sonne
    c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(l * 0.28, -l * 0.42, l * 0.75, -l * 0.3, l, 0); c.closePath(); c.fill();
    c.strokeStyle = `hsl(${t - 16} 36% ${h + 17}%)`; c.lineWidth = Math.max(1, l * 0.035); c.beginPath(); c.moveTo(0, 0); c.lineTo(l * 0.92, 0); c.stroke();
    c.restore();
  };
  // Zwei Büschel: außen hängen die Blätter nach außen, innen liegen sie dicht übereinander
  for (const [ox, n, gross] of [[0, 150, 66], [H, 125, 76]]) {
    c.save(); c.beginPath(); c.rect(ox + 24, 24, H - 48, H - 48); c.clip();
    c.strokeStyle = '#4b3a26'; c.lineWidth = 5;
    for (let i = 0; i < 9; i++) { const w = z() * 7; c.beginPath(); c.moveTo(ox + H / 2, H / 2); c.quadraticCurveTo(ox + H / 2 + Math.cos(w) * 80, H / 2 + Math.sin(w) * 80, ox + H / 2 + Math.cos(w + 0.4) * 180, H / 2 + Math.sin(w + 0.4) * 180); c.stroke(); }
    for (let i = 0; i < n; i++) {
      const f = i / n, w = z() * Math.PI * 2, r = Math.sqrt(z()) * (H * 0.38) * (1.02 - f * 0.25), l = gross * (0.7 + z() * 0.5);
      blatt(ox + H / 2 + Math.cos(w) * r - Math.cos(w) * l * 0.4, H / 2 + Math.sin(w) * r - Math.sin(w) * l * 0.4, l, w + (z() - 0.5) * 1.7, f * 0.75 + z() * 0.25);
    }
    c.restore();
  }
  // Der Teppich für den Kern
  c.save(); c.beginPath(); c.rect(0, H, H, H); c.clip();
  c.fillStyle = '#22361a'; c.fillRect(0, H, H, H);
  for (let i = 0; i < 620; i++) blatt(z() * H - 20, H + z() * H, 44 + z() * 22, z() * 7, (i / 620) * 0.6 + z() * 0.2);
  c.restore();
  // Rinde: senkrechte Risse und Flecken
  c.fillStyle = '#7b6350'; c.fillRect(H, H, H, H);
  for (let i = 0; i < 900; i++) { const x = H + z() * H, y = H + z() * H, d = z(); c.fillStyle = d < 0.55 ? `rgba(48,34,24,${0.12 + z() * 0.3})` : `rgba(178,156,130,${0.08 + z() * 0.2})`; c.beginPath(); c.ellipse(x, y, 1 + z() * 4, 10 + z() * 46, (z() - 0.5) * 0.24, 0, 7); c.fill(); }
  // Gras: ein Büschel Halme, unten rechts
  c.clearRect(H + H / 2, H + H / 2, H / 2, H / 2);
  c.save(); c.beginPath(); c.rect(H * 1.5 + 20, H * 1.5 + 20, H / 2 - 40, H / 2 - 20); c.clip();
  for (let i = 0; i < 60; i++) {
    const f = i / 60, x = H * 1.75 + (z() - 0.5) * H * 0.26, kippt = (z() - 0.5) * 150 * (0.4 + z()), hoch = H * (0.2 + z() * 0.27), b2 = 3.5 + z() * 4;
    c.fillStyle = `hsl(${74 + z() * 18} ${36 + z() * 12}% ${27 + f * 26 + z() * 6}%)`;
    c.beginPath(); c.moveTo(x - b2, PX); c.quadraticCurveTo(x - b2 + kippt * 0.15, PX - hoch * 0.6, x + kippt, PX - hoch); c.quadraticCurveTo(x + b2 + kippt * 0.2, PX - hoch * 0.55, x + b2, PX); c.fill();
  }
  c.restore();
  // Wo nichts ist, steht trotzdem Grün: Sonst bekämen die Blätter aus der Ferne einen dunklen Rand
  const d = c.getImageData(0, 0, PX, PX), daten = new Uint8Array(d.data.buffer.slice(0));
  for (let i = 0; i < daten.length; i += 4) if (daten[i + 3] < 128) { daten[i] = 84; daten[i + 1] = 104; daten[i + 2] = 54; }
  const t = new THREE.DataTexture(daten, PX, PX);
  Object.assign(t, { colorSpace: THREE.SRGBColorSpace, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, anisotropy: 4, needsUpdate: true });
  return t;
}
// Ausschnitte [links, oben, Breite, Höhe] in Anteilen des Bildes, y nach unten
const FELD = { buschel1: [0.016, 0.016, 0.468, 0.468], buschel2: [0.516, 0.016, 0.468, 0.468], teppich: [0.02, 0.52, 0.46, 0.46], rinde: [0.52, 0.52, 0.2, 0.46], gras: [0.765, 0.765, 0.22, 0.228] }; // mit etwas Abstand: Aus der Ferne verschwimmen Nachbarn

// ---------- Der Stoff ----------

let stoff = null;
function holeStoff() {
  if (stoff) return stoff;
  stoff = new THREE.MeshLambertMaterial({ map: malBild(), vertexColors: true, side: THREE.DoubleSide, alphaTest: 0.42, alphaToCoverage: true });
  stoff.defines = { EINE_KARTE: '' };
  stoff.onBeforeCompile = (s) => {
    mitSchatten(s);
    s.uniforms.wind = wind;
    // laub.x: wie sehr es schwankt, laub.y: 1 für Blätter, 0 für Holz, 2 für Gras (wird in der Ferne kleiner)
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 laub; varying float vBlatt, vKarte, vFein; uniform float wind;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
  vBlatt = min(laub.y, 1.); vKarte = laub.x > .9 && laub.y == 1. ? 1. : 0.;
  #ifdef USE_INSTANCING
    vec3 ort = instanceMatrix[3].xyz; float mal = length(instanceMatrix[0].xyz);
  #else
    vec3 ort = vec3(0.); float mal = 1.;
  #endif
  // Liegt die ganze Pflanze auf der feinen Schattenkarte?
  vFein = 0.;
  #if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0
    vec4 karte = directionalShadowMatrix[0] * modelMatrix * vec4(ort + vec3(0., mal * .8, 0.), 1.);
    vFein = step(.055, min(min(karte.x, 1. - karte.x), min(karte.y, 1. - karte.y)));
  #endif
  if (laub.x > 0.) {
    float p = dot(ort.xz, vec2(.35, .22)), boe = .6 + .4 * sin(wind * .55 + p * .4);
    vec3 q = position * 9. + p * 5.;
    transformed.xz += laub.x * boe * (vec2(sin(wind * 1.3 + p), cos(wind * 1.1 + p * 1.3)) * .024 + vec2(sin(wind * 3.7 + q.x + q.y), sin(wind * 4.3 + q.z)) * .008);
    transformed.y += laub.x * boe * sin(wind * 3.1 + q.x) * .006;
  }
  if (laub.y > 1.5) transformed *= 1. - smoothstep(20., 34., distance(cameraPosition, (modelMatrix * vec4(ort, 1.)).xyz));`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vBlatt, vKarte, vFein;')
      // In der Ferne werden die Blätter im Bild durchsichtiger, als sie sind. Das gleicht sich hier aus
      .replace('#include <map_fragment>', `#include <map_fragment>
  { vec2 a = dFdx(vMapUv) * ${PX}., b = dFdy(vMapUv) * ${PX}.; diffuseColor.a *= 1. + max(0., .5 * log2(max(dot(a, a), dot(b, b)))) * .3; }
  // Eine Karte genau von der Seite wäre nur ein Strich. Sie verschwindet
  { vec3 f = cross(dFdx(vViewPosition), dFdy(vViewPosition)); float l = length(f); if (vKarte > .5 && l > 1e-9) diffuseColor.a *= smoothstep(.1, .34, abs(dot(f / l, normalize(vViewPosition)))); }`)
      .replace('#include <normal_fragment_begin>', `
  vec3 normal = vNormal / max(length(vNormal), 1e-5), nonPerturbedNormal = normal, echt = normal, sonne = normalize((viewMatrix * vec4(-.415, .805, .424, 0.)).xyz);
  // Zum Rechnen zeigt die Fläche immer ein wenig zur Sonne: So lässt sich danach ablesen, wie viel davon hier ankommt
  normal = normalize(normal + sonne * 1.35);`)
      .replace('#include <opaque_fragment>', `
  {
    float kommt = dot(normal, sonne), an = clamp(reflectedLight.directDiffuse.r / max(diffuseColor.r * kommt * 1.0823, 1e-4), 0., 1.);
    vec3 blick = normalize(-vViewPosition);
    float vorn = max(dot(echt, sonne) * .8 + .2, 0.), durch = max(-dot(echt, sonne) * .7 + .3, 0.) * .55 + pow(max(dot(blick, sonne), 0.), 5.) * 1.6;
    vec3 licht = vec3(3.4, 2.63, 1.55) * RECIPROCAL_PI * an;
    outgoingLight = reflectedLight.indirectDiffuse + diffuseColor.rgb * licht * mix(max(dot(echt, sonne), 0.), vorn, vBlatt) + vBlatt * diffuseColor.rgb * vec3(1.25, 1.2, .35) * licht * durch;
  }
  #include <opaque_fragment>`);
  };
  return stoff;
}

// ---------- Die Formen ----------

function netzbau() {
  const ort = [], normale = [], uv = [], farbe = [], laub = [], idx = [];
  const punkt = (p, n, [u, v], f, l) => { ort.push(...p); normale.push(...n); uv.push(u, v); farbe.push(f, f, f); laub.push(...l); return ort.length / 3 - 1; };
  const im = ([x, y, b, h], u, v) => [x + u * b, y + v * h];
  return {
    im, punkt,
    dreieck: (...i) => idx.push(...i),
    viereck(p, n, feld, f, l) { const [a, b, c, d] = [[0, 1], [1, 1], [1, 0], [0, 0]].map((q, i) => punkt(p[i], n[i] ?? n[0], im(feld, ...q), Array.isArray(f) ? f[i] : f, l[i] ?? l[0])); idx.push(a, b, c, a, c, d); },
    fertig() {
      const g = new THREE.BufferGeometry();
      for (const [name, w, n] of [['position', ort, 3], ['normal', normale, 3], ['uv', uv, 2], ['color', farbe, 3], ['laub', laub, 2]]) g.setAttribute(name, new THREE.Float32BufferAttribute(w, n));
      g.setIndex(idx); g.computeBoundingSphere();
      return g;
    },
  };
}
const v3 = (...a) => new THREE.Vector3(...a);

// Ein Ast oder Stamm von a nach b, unten r1 dick und oben r2
function ast(n, a, b, r1, r2, ecken, hell = 1) {
  const l = b.clone().sub(a), q = v3(0.3, 0, 1).cross(l).normalize(), w = l.clone().normalize().cross(q), reihe = [[], []];
  for (let i = 0; i <= ecken; i++) {
    const t = (i / ecken) * Math.PI * 2, d = q.clone().multiplyScalar(Math.cos(t)).addScaledVector(w, Math.sin(t));
    [[a, r1, 1], [b, r2, 0]].forEach(([p, r, v], k) => reihe[k].push(n.punkt(p.clone().addScaledVector(d, r).toArray(), d.toArray(), n.im(FELD.rinde, i / ecken, v), hell * (k ? 0.72 : 1), [k ? 0.25 : 0, 0])));
  }
  for (let i = 0; i < ecken; i++) n.dreieck(reihe[0][i], reihe[1][i], reihe[1][i + 1], reihe[0][i], reihe[1][i + 1], reihe[0][i + 1]);
}
// Der dunkle Kern eines Ballens. Jede Fläche zeigt ein eigenes Stück vom Teppich. blatt: So groß ist er, damit seine Blätter zu denen auf den Karten passen
function kern(n, [x, y, z, r], genau, mitte, blatt, zufall) {
  const g = new THREE.IcosahedronGeometry(1, genau), p = g.attributes.position, d = v3(), ab = [];
  const ecken = [v3(), v3(), v3()], quer = v3(), hoch = v3(), m = v3();
  for (let i = 0; i < p.count; i++) {
    const k = i % 3;
    if (!k) {
      ecken.forEach((e, j) => e.fromBufferAttribute(p, i + j));
      m.copy(ecken[0]).add(ecken[1]).add(ecken[2]).divideScalar(3);
      quer.set(zufall() - 0.5, zufall() - 0.5, zufall() - 0.5).cross(m).normalize(); hoch.copy(m).normalize().cross(quer);
    }
    d.copy(ecken[k]);
    const o = v3(x, y, z).addScaledVector(d, r * 0.84), nn = o.clone().sub(mitte).normalize().lerp(d, 0.4).normalize(), weit = Math.min((r * 0.84) / blatt, genau ? 0.95 : 0.78), e = d.clone().sub(m);
    ab.push(n.punkt(o.toArray(), nn.toArray(), n.im(FELD.teppich, 0.5 + e.dot(quer) * weit, 0.5 - e.dot(hoch) * weit), 0.5 + 0.24 * Math.max(0, nn.y), [0.6, 1]));
  }
  for (let i = 0; i < p.count; i += 3) n.dreieck(ab[i], ab[i + 1], ab[i + 2]);
}
// Karten rund um die Ballen. gross: halbe Kantenlänge
function blaetter(n, ballen, zahl, gross, mitte, z) {
  const summe = ballen.reduce((s, b) => s + b[3] ** 2, 0);
  let da = 0;
  for (let versuch = 0; da < zahl && versuch < zahl * 8; versuch++) {
    let w = z() * summe, b = ballen[0];
    for (const x of ballen) { b = x; if ((w -= x[3] ** 2) < 0) break; }
    const h = z() * 1.8 - 0.8, t = z() * Math.PI * 2, s = Math.sqrt(Math.max(0, 1 - Math.min(1, h) ** 2)), d = v3(Math.cos(t) * s, h, Math.sin(t) * s).normalize();
    const o = v3(b[0], b[1], b[2]).addScaledVector(d, b[3] * (0.86 + z() * 0.2));
    if (ballen.some((x) => x !== b && Math.hypot(o.x - x[0], o.y - x[1], o.z - x[2]) < x[3] * 0.8)) continue; // steckt in einem anderen
    da++;
    // Sie liegen wie Schuppen, nur wild durcheinander. So sieht auch der Rand der Krone nach Blättern aus
    const nn = o.clone().sub(mitte).normalize().lerp(d, 0.45).normalize(), kippt = d.clone().add(v3(z() - 0.5, z() - 0.5, z() - 0.5).multiplyScalar(1.7)).normalize();
    const u = v3(z() - 0.5, z() - 0.5, z() - 0.5).cross(kippt).normalize(), v = kippt.clone().cross(u), g = gross * (0.75 + z() * 0.5), hell = (0.78 + 0.3 * z()) * (0.8 + 0.22 * d.y);
    n.viereck([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => o.clone().addScaledVector(u, i * g).addScaledVector(v, j * g).toArray()), [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => nn.clone().addScaledVector(u, i * 0.3).addScaledVector(v, j * 0.3).normalize().toArray()), z() < 0.5 ? FELD.buschel1 : FELD.buschel2, hell, [[1, 1]]);
  }
}

// ballen: [x, y, z, Radius] der Krone. Wie groß ein Baum wird, sagt „s“ an seinem Ort
const ARTEN = {
  platane: { stamm: 0.72, dick: 0.05, ballen: [[0, 1.12, 0, 0.36], [0.2, 0.98, 0.1, 0.25], [-0.2, 1.02, 0.06, 0.26], [0.03, 0.96, -0.22, 0.25], [-0.03, 1.4, 0.02, 0.27], [0.14, 1.27, -0.12, 0.23]] },
  linde: { stamm: 0.45, dick: 0.042, ballen: [[0, 0.68, 0, 0.31], [0.13, 0.6, 0.12, 0.23], [-0.15, 0.62, 0.04, 0.23], [0.02, 0.62, -0.16, 0.22], [0, 0.94, 0, 0.25], [0.02, 1.12, 0.02, 0.16]] },
  kastanie: { stamm: 0.42, dick: 0.05, ballen: [[0, 0.76, 0, 0.33], [0.23, 0.68, 0.1, 0.24], [-0.23, 0.7, 0.06, 0.25], [0.04, 0.68, -0.24, 0.24], [-0.04, 0.68, 0.24, 0.22], [0.02, 0.95, -0.02, 0.23]] },
  busch: { ballen: [[0, 0.1, 0, 0.13], [0.09, 0.08, 0.04, 0.1], [-0.08, 0.09, -0.03, 0.1], [0.01, 0.17, -0.02, 0.09]] },
};
// genau: 2 fein, 1 mittel, 0 grob
function baueBaum(art, genau) {
  const fein = genau === 2, { stamm, dick, ballen } = ARTEN[art], n = netzbau(), z = zufallsquelle(art.length * 31 + 5 + genau), klein = art === 'busch', mitte = v3(0, ballen[0][1] - ballen[0][3] * 0.35, 0);
  if (stamm) {
    const oben = v3(0.012, stamm, -0.008);
    if (fein) {
      ast(n, v3(0, -0.04, 0), v3(0, 0.05, 0), dick * 1.75, dick * 1.12, 8); ast(n, v3(0, 0.05, 0), oben, dick * 1.12, dick * 0.72, 8);
      for (const [x, y, zz] of ballen.slice(0, 5)) ast(n, oben.clone().lerp(v3(0, 0.1, 0), z() * 0.28), v3(x * 0.8, y, zz * 0.8), dick * 0.5, dick * 0.16, 5, 0.8);
    } else ast(n, v3(0, -0.04, 0), oben, dick * 1.3, dick * 0.8, 4 + genau * 2);
  }
  ballen.forEach((b, i) => { if (genau || i < 5) kern(n, b, fein && !klein ? 1 : 0, mitte, klein ? 0.15 : 0.28, z); });
  if (fein) blaetter(n, ballen, klein ? 26 : 150, klein ? 0.062 : 0.115, mitte, z); else blaetter(n, ballen, genau ? 80 : 26, genau ? 0.145 : 0.19, mitte, z);
  return n.fertig();
}
// Ein Grasbüschel: drei gekreuzte Karten. Beleuchtet wird es wie der Boden, so passt es zur Wiese
function baueGras() {
  const n = netzbau(), oben = [[0, 1, 0]];
  for (let i = 0; i < 3; i++) { const w = (i / 3) * Math.PI + 0.2, x = Math.cos(w) * 0.14, z = Math.sin(w) * 0.14; n.viereck([[-x, -0.01, -z], [x, -0.01, z], [x, 0.24, z], [-x, 0.24, -z]], oben, FELD.gras, [0.62, 0.62, 1.1, 1.1], [[0, 2], [0, 2], [1.5, 2], [1.5, 2]]); }
  return n.fertig();
}
const formen = new Map();
function pflanzenForm(art, genau) {
  const id = `${art}-${genau}`;
  if (!formen.has(id)) formen.set(id, art === 'gras' ? baueGras() : baueBaum(art, genau));
  return formen.get(id);
}

// Viele auf einmal. orte: [{ x, y, z, w: gedreht, s: wie groß }]. In Kacheln geteilt, damit nur gezeichnet wird, was im Blick liegt
const KACHEL = 16;
function pflanze(art, orte, { genau = 2, kachel = KACHEL } = {}) {
  const teile = new Map(), m = new THREE.Matrix4(), q = new THREE.Quaternion(), oben = v3(0, 1, 0), f = new THREE.Color();
  for (const o of orte) { const id = `${Math.floor(o.x / kachel)}|${Math.floor(o.z / kachel)}`; if (!teile.has(id)) teile.set(id, []); teile.get(id).push(o); }
  return [...teile.values()].map((hier) => {
    const netz = new THREE.InstancedMesh(pflanzenForm(art, genau), holeStoff(), hier.length);
    hier.forEach(({ x, y = 0, z, w = 0, s = 1 }, i) => {
      netz.setMatrixAt(i, m.compose(v3(x, y, z), q.setFromAxisAngle(oben, w), v3(s, s, s)));
      // Jeder in einem etwas anderen Grün, aber immer im selben
      const a = Math.abs(Math.sin(x * 12.9 + z * 78.2) * 43758.5) % 1, b = Math.abs(Math.sin(x * 39.3 + z * 11.1) * 24634.6) % 1;
      netz.setColorAt(i, f.setRGB(0.92 + a * 0.4, 0.94 + b * 0.24, 0.85 + a * 0.2));
    });
    netz.computeBoundingSphere();
    netz.receiveShadow = netz.castShadow = netz.userData.nurWeich = netz.userData.wirftWeit = true;
    return netz;
  });
}

// Merkt sich, was wo wächst. Gebaut wird es erst, wenn man es zum ersten Mal sieht.
// Feine Bäume gibt es nur in der Nähe, weiter weg stehen dieselben einfacher da. Gras ist in der Ferne ganz weg.
// Ohne „Dichtes Laub und Gras“ gibt es keine feinen Bäume, und es wächst kein Gras
const FEIN = 24, GRAS = 35, SPIEL = 2;
export function gruenzeug() {
  const wartet = [], da = []; // da: { fein, sonst } je Kachel, eins von beiden kann fehlen. bis: So weit weg sieht man es fein
  let dicht = null;
  return {
    // stadt: weit weg, dort sind Bäume immer grob
    pflanze(g, art, orte, { stadt = false, kachel } = {}) {
      const baue = (genau) => { const neu = pflanze(art, orte, { genau, kachel }); g.add(...neu); return neu; };
      if (art === 'gras') { wartet.push({ dicht: true, baue: () => da.push(...baue(2).map((o) => ({ fein: o, bis: GRAS }))) }); return; }
      let kacheln = null;
      wartet.push({ baue: () => da.push(...kacheln = baue(stadt ? 0 : art === 'busch' ? 2 : 1).map((sonst) => ({ sonst }))) });
      if (!stadt && art !== 'busch') wartet.push({ dicht: true, baue: () => baue(2).forEach((o, i) => Object.assign(kacheln[i], { fein: o, bis: FEIN })) });
    },
    zeige(an) {
      dicht = !!an;
      for (let i = 0; i < wartet.length; i++) if (dicht || !wartet[i].dicht) { wartet[i].baue(); wartet.splice(i--, 1); }
      for (const { fein, sonst } of da) { if (fein) fein.visible = dicht; if (sonst) sonst.visible = !(fein && dicht); }
    },
    // Jede Kachel so genau, wie man sie von hier aus sieht
    naehe(auge) {
      if (dicht) for (const { fein, sonst, bis } of da) {
        if (!fein) continue;
        const { center: c, radius: r } = fein.boundingSphere, d = Math.hypot(c.x - auge.x, c.y - auge.y, c.z - auge.z) - r;
        const nah = d < bis + (fein.visible ? SPIEL : 0);
        if (nah !== fein.visible || sonst?.visible === nah) { fein.visible = nah; if (sonst) sonst.visible = !nah; }
      }
    },
  };
}
