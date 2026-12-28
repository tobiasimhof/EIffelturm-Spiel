// Die Filme am Anfang und am Ende: wohin die Kamera fährt und wer dabei was tut. Texte und Zeiten stehen in daten/geschichte.js.
//
// Gespielt wird in der echten Welt. Nur die vier Orte in der Ferne sind eigene kleine Bühnen (orte.js), solange einer davon zu sehen ist, ist Paris aus.

import * as THREE from 'three';
import { START, STATIONEN, TURM_MITTE as M } from '../daten/baustelle.js';
import { SPITZE, TURMTEILE } from '../daten/turm.js';
import { FIGUR } from '../daten/werte.js';
import { zufallsquelle } from './formen.js';
import { baueMensch, haltung } from './leute.js';
import { FRIES } from './namen.js';
import { FERN, baueOrte, baueZiege, plattenkamera } from './orte.js';
import { CHEF, PLATZ, baueSchlange, koffer } from './schlange.js';
import { windWeht } from './pflanzen.js';
import { TURMBLITZ } from './stoffe.js';
import { wasserLaeuft } from './wasser.js';
import { wolkenZiehen } from './wolken.js';

const klemme = THREE.MathUtils.clamp, weich = (t, a = 0, b = 1) => { const u = klemme((t - a) / (b - a), 0, 1); return u * u * (3 - 2 * u); };
const { mast, y: Y3 } = SPITZE, OBEN = Y3 + mast;

// ---------- Leute, die nach Plan spielen ----------

// plan: [[ab wann, x, z, Blickrichtung, Haltung], …]. Ändert sich der Ort bis zum nächsten Eintrag, laufen sie dorthin
const TRAEGT = { wartet: 'mitKoffer', laeuft: 'laeuftMitKoffer' };
function darsteller(wer, { gross = 0.78, gepaeck = null, takt = Math.random() * 9 } = {}) {
  const mensch = baueMensch(wer, gross), g = new THREE.Group();
  g.add(mensch.gruppe);
  let inHand = null, amBoden = null, w = 0, neu = true;
  if (gepaeck) { inHand = mensch.halte(koffer(gepaeck)); amBoden = koffer(gepaeck); amBoden.position.y = 0.215; amBoden.rotation.y = Math.PI / 2; }
  return {
    g, mensch, amBoden,
    los() { neu = true; },
    // steht: Bis zu dieser Sekunde steht der Koffer neben ihnen. dazu(t): eine Höhe, falls der Boden nicht flach ist
    spiele(plan, t, dt, { steht = -1, dazu = null } = {}) {
      const i = Math.max(0, plan.findLastIndex((k) => k[0] <= t)), a = plan[i], b = plan[i + 1], geht = b && (a[1] !== b[1] || a[2] !== b[2]);
      let [, x, z, soll, art] = a;
      const traegt = gepaeck && t >= steht;
      if (geht) { const u = klemme((t - a[0]) / (b[0] - a[0]), 0, 1); soll = Math.atan2(b[1] - x, b[2] - z); x += (b[1] - x) * u; z += (b[2] - z) * u; art = 'laeuft'; }
      if (neu) { w = soll; neu = false; } else { const d = Math.atan2(Math.sin(soll - w), Math.cos(soll - w)); w += d * Math.min(1, dt * 7); }
      g.position.set(x, dazu ? dazu(x, z) : 0, z); g.rotation.y = w;
      mensch.nimm(haltung(traegt ? TRAEGT[art] ?? art : art, t + takt), dt);
      if (inHand) { inHand.visible = traegt; amBoden.visible = !traegt; if (!traegt) amBoden.position.set(a[1] + 0.27, 0.215, a[2] + 0.04); }
    },
  };
}

// Kamerafahrt: durch alle Stellen hindurch, am Anfang und am Ende sanft. [[wo], [wohin sie schaut]]
function fahrt(stellen, { sanft = true } = {}) {
  const v = (p) => new THREE.Vector3(...p), wo = new THREE.CatmullRomCurve3(stellen.map(([p]) => v(p)), false, 'centripetal'), hin = new THREE.CatmullRomCurve3(stellen.map(([, p]) => v(p)), false, 'centripetal'), a = new THREE.Vector3(), b = new THREE.Vector3();
  return (kamera, u, fov) => {
    const k = klemme(sanft ? u * u * (3 - 2 * u) : u, 0, 1);
    kamera.position.copy(wo.getPoint(k, a)); kamera.fov = fov; kamera.updateProjectionMatrix();
    kamera.lookAt(hin.getPoint(k, b)); kamera.updateMatrixWorld();
  };
}

// Ein Stern, so hell, dass er strahlt: der Turm, von ganz weit weg gesehen
function stern() {
  const n = 256, b = document.createElement('canvas'), c = b.getContext('2d'), d = c.createImageData(n, n);
  b.width = b.height = n;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const u = Math.abs((x + 0.5) / n - 0.5) * 2, v = Math.abs((y + 0.5) / n - 0.5) * 2, r = Math.hypot(u, v), p = (u + v) / Math.SQRT2, q = Math.abs(u - v) / Math.SQRT2, strahl = (lang, quer, breit, weit) => Math.exp(-quer / breit) * Math.max(0, 1 - lang / weit) ** 2;
    const w = Math.max(0, 1 - r) ** 5 * 0.9 + Math.exp(-r * r * 420) + strahl(u, v, 0.012, 1) + strahl(v, u, 0.012, 1) + 0.5 * strahl(p, q, 0.012, 0.6);
    d.data.set([255, 255, 255, 255 * Math.min(1, w)], (y * n + x) * 4);
  }
  c.putImageData(d, 0, 0);
  const o = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(b), color: new THREE.Color(3, 2.4, 1.25), transparent: true, depthWrite: false, depthTest: false, fog: false, blending: THREE.AdditiveBlending }));
  o.renderOrder = 9;
  // Er blitzt ab „wann“ zweimal auf und glimmt dann nach
  const zucke = (t, wann) => { const s = t - wann; return s < 0 ? 0 : Math.exp(-((s - 0.28) ** 2) * 16) + 0.7 * Math.exp(-((s - 1.05) ** 2) * 14) + 0.34 * weich(s, 0, 0.5) * (0.8 + 0.2 * Math.sin(s * 7)); };
  return { o, zeige(ort, gross, t, wann, dreh = 0) { const w = zucke(t, wann); o.visible = w > 0.01; o.position.set(...ort); o.scale.setScalar(gross * (0.35 + 0.65 * Math.min(1.2, w))); o.material.opacity = Math.min(1, w); o.material.rotation = dreh; } };
}

// Viele kleine Sterne überall am Turm. Jeder blitzt für sich, bis zu der Höhe, die das Licht schon erreicht hat
function baueFunkeln(bild) {
  const n = 260, z = zufallsquelle(89), ort = new Float32Array(n * 3), wer = new Float32Array(n), g = new THREE.BufferGeometry();
  for (let i = 0; i < n; i++) { const { von: a, bis: b } = TURMTEILE[Math.floor(z() ** 0.8 * TURMTEILE.length)], u = z(); ort.set(a.map((v, k) => v + (b[k] - v) * u), i * 3); wer[i] = z(); }
  g.setAttribute('position', new THREE.BufferAttribute(ort, 3)); g.setAttribute('wer', new THREE.BufferAttribute(wer, 1));
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { bild: { value: bild }, zeit: { value: 0 }, stark: { value: 0 }, bis: { value: 0 } },
    vertexShader: `attribute float wer; uniform float zeit, stark, bis; varying float vHell;
void main() {
  float takt = fract(zeit * (.32 + wer * .3) + wer * 17.);
  vHell = stark * exp(-pow((takt - .5) * 9., 2.)) * step(position.y, bis);
  vec4 p = modelViewMatrix * vec4(position, 1.); p.z += .4;
  gl_Position = projectionMatrix * p;
  gl_PointSize = vHell < .02 ? 0. : (2.6 + wer * 3.4) * (.5 + .5 * vHell) * projectionMatrix[1][1] * HOCH / -p.z;
}`.replace('HOCH', '360.'),
    fragmentShader: 'uniform sampler2D bild; varying float vHell; void main() { gl_FragColor = vec4(vec3(3.4, 2.5, 1.1), texture2D(bild, gl_PointCoord).a * min(1., vHell)); }',
  });
  const o = new THREE.Points(g, mat); o.frustumCulled = false; o.renderOrder = 8;
  return { o, zeige(t, stark, bis) { mat.uniforms.zeit.value = t; mat.uniforms.stark.value = stark; mat.uniforms.bis.value = bis; } };
}

// welt: was film.js aus welt.js braucht, siehe dort
export function baueFilm(welt) {
  const { szene, himmel, sonne, licht, schattenAuf, spitze, laub } = welt;
  const buehne = new THREE.Group(), orte = baueOrte(), sternchen = stern(), leute = {};
  let schlange = null, ziege = null, apparat = null, funkeln = null, zeitungen = null, bild = '', versteckt = [], ort = null, kreide = null;
  const alt = { dunst: szene.fog.color.clone(), nah: szene.fog.near, weit: szene.fog.far, sonne: sonne.intensity, licht: licht.intensity };
  buehne.add(sternchen.o);
  const person = (id, wer = id, mehr) => { if (!leute[id]) { leute[id] = darsteller(wer, mehr); buehne.add(leute[id].g); if (leute[id].amBoden) buehne.add(leute[id].amBoden); } leute[id].g.visible = true; return leute[id]; };
  const holeSchlange = () => { if (!schlange) { schlange = baueSchlange(); buehne.add(schlange.gruppe); } schlange.gruppe.visible = true; return schlange; };
  const holeFunkeln = () => { if (!funkeln) buehne.add((funkeln = baueFunkeln(sternchen.o.material.map)).o); funkeln.o.visible = true; return funkeln; };
  const holeZiege = () => { if (!ziege) { ziege = baueZiege(); buehne.add(ziege.gruppe); } ziege.gruppe.visible = true; return ziege; };

  // Paris aus und den Ort an, oder umgekehrt. Der Himmel ist überall derselbe
  function reise(id) {
    if (ort?.id === id) return;
    if (ort) { szene.remove(ort.g); for (const o of versteckt) o.visible = true; versteckt = []; }
    ort = id ? { id, ...orte.hole(id, laub()) } : null;
    himmel.position.x = ort ? FERN : 0;
    if (ort) {
      versteckt = szene.children.filter((o) => o.visible && o !== himmel && o !== buehne && !o.isLight && o !== sonne.target);
      for (const o of versteckt) o.visible = false;
      szene.add(ort.g);
      schattenAuf(FERN, 0, -3);
    }
    stelleLicht(ort?.sonne ?? alt.sonne, alt.licht, ort?.himmel ?? '#ffffff');
    if (ort) { szene.fog.color.set(ort.dunst[0]); szene.fog.near = ort.dunst[1]; szene.fog.far = ort.dunst[2]; } else { szene.fog.color.copy(alt.dunst); szene.fog.near = alt.nah; }
  }
  const farbe = new THREE.Color();
  function stelleLicht(s, l, h) { sonne.intensity = s; licht.intensity = l; himmel.children[0].material.color.copy(farbe.set(h)); }

  const HAUFEN = STATIONEN.erz, ZEIGT = Math.atan2(HAUFEN.x - CHEF.x, HAUFEN.z - CHEF.z);
  // Die Reisenden in der Schlange, von vorn nach hinten
  const REISENDE = [['lady', { gepaeck: '#7a4a5a' }], ['lord', { gepaeck: '#5a3f2c' }], ['hirtin', { gepaeck: '#6f8a5a' }], ['fotograf', { gepaeck: '#8a5d3b' }], ['urlauber', { gepaeck: '#c9a05a' }], ['junge', { gross: 0.64 }], ['dame', { gepaeck: '#7d3b5a' }]];
  const fern = (x) => FERN + x;

  // Jedes Bild: kamera(kamera, u, t) und was darin passiert. t: Sekunden seit Anfang des Bildes, u: Anteil davon
  const BILDER = {
    flug: { fahre: fahrt([[[64, 58, 128], [22, 6, -40]], [[52, 40, 84], [19, 4, -38]], [[27, 20, 46], [10, 2, -16]], [[7, 6.4, 27], [1, 1, -2]]]), fov: 48 },
    anstehen: {
      fahre: fahrt([[[-5.4, 1.75, 17.4], [-2.2, 0.8, 9.6]], [[-3.1, 1.35, 17.3], [0.1, 0.72, 11.2]], [[-0.9, 1.05, 17], [0.75, 0.6, 12.6]]]), fov: 44,
      spiel(t, dt) {
        holeSchlange().offen(false); schlange.nummer(68);
        ['wartend1', 'wartend2', 'wartend3', 'wartend4'].forEach((id, i) => { const { x, z } = PLATZ(i); person(id).spiele([[0, x, z, Math.PI + (i % 2 ? 0.25 : -0.2), 'wartet']], t, dt); });
        const { x, z } = PLATZ(4);
        person('vorarbeiter').spiele([[0, CHEF.x, CHEF.z, 0, 'schreibt']], t, dt);
        person('angereist', 'angereist', { gepaeck: '#94622f' }).spiele([[0, 3.2, 18.4, 0, 'wartet'], [0.6, 3.2, 18.4, 0, 'wartet'], [3.4, x, z, Math.PI, 'wartet']], t, dt);
      },
    },
    nummer: {
      fahre: fahrt([[[2.35, 0.98, 12.1], [0.98, 0.66, 9.5]], [[2.1, 0.98, 11.9], [0.9, 0.66, 9.5]], [[2, 1.04, 12], [0.72, 0.66, 9.4]]]), fov: 38,
      spiel(t, dt) {
        holeSchlange().offen(false);
        // Erst wird die 72 weggewischt, dann steht die 73 da
        if (t < 1.1) schlange.nummer(72); else schlange.nummer(73, weich(t, 1.4, 3));
        const { x, z } = PLATZ(0);
        person('wartend4').spiele([[0, x - 0.55, z - 0.3, Math.PI, 'wartet'], [0.2, x - 0.55, z - 0.3, Math.PI, 'wartet'], [2, -1.3, 7.2, Math.PI, 'wartet'], [6, -5.4, 2.6, Math.PI, 'wartet']], t, dt);
        person('angereist', 'angereist', { gepaeck: '#94622f' }).spiele([[0, x, z + 0.66, Math.PI, 'wartet'], [0.5, x, z + 0.66, Math.PI, 'wartet'], [1.2, x, z, Math.PI, 'wartet'], [4.5, x, z, Math.PI, 'redet'], [7.3, x, z, Math.PI, 'wartet'], [9.4, x, z, Math.PI + 0.75, 'wartet']], t, dt);
        person('vorarbeiter').spiele([[0, CHEF.x, CHEF.z, 0, 'schreibt'], [0.7, CHEF.x, CHEF.z, 0, 'redet'], [2.9, CHEF.x, CHEF.z, 0, 'schreibt'], [7.6, CHEF.x, CHEF.z, 0.05, 'redet'], [9.3, CHEF.x, CHEF.z, ZEIGT + 0.75, 'zeigt']], t, dt);
      },
    },
    erz: {
      // Endet genau dort, wo das Spiel anfängt
      fahre: fahrt([[[0.5, 1.5, 9.0], [HAUFEN.x, 0.4, HAUFEN.z]], [[-0.4, 1.15, 6.9], [HAUFEN.x + 0.6, 0.4, HAUFEN.z - 0.3]], [[START.x, FIGUR.auge, START.z], [START.x, FIGUR.auge - 0.7, START.z - 5]]]), fov: 'spiel',
      spiel() { holeSchlange().offen(false); },
    },

    fahne: {
      fahre: fahrt([[[M.x + 7.5, OBEN + 2.2, M.z + 8.5], [M.x + 0.9, OBEN - 1.6, M.z]], [[M.x + 9.5, OBEN + 1, M.z + 10], [M.x + 0.8, OBEN - 2, M.z]], [[M.x + 26, OBEN - 12, M.z + 46], [M.x, OBEN - 34, M.z]], [[M.x + 36, 40, M.z + 100], [M.x, 48, M.z]], [[M.x + 32, 30, M.z + 112], [M.x, 48, M.z]]]), fov: 56,
      an() { spitze.hisse(); },
      spiel(t) {
        // Erst liegt Paris im Schatten einer Wolke, dann kommt die Sonne heraus
        const hell = weich(t, 6.6, 8.4), h = new THREE.Color('#c4cbd2').lerp(farbe.set('#ffffff'), hell);
        stelleLicht(alt.sonne * (0.3 + 0.7 * hell), alt.licht * (0.9 + 0.1 * hell), h);
        szene.fog.color.copy(alt.dunst).multiply(farbe.copy(h));
        blitz(t - 8.3);
        sternchen.zeige([M.x, OBEN - 0.4, M.z], 52, t, 10, 0.12);
      },
    },
    london: {
      fahre: fahrt([[[fern(-0.5), 0.72, 4.3], [fern(1.3), 2.2, -8]], [[fern(0.5), 0.72, 4.1], [fern(2.3), 2.2, -8]]]), fov: 54, reise: 'london', blitz: 1.1, stern: 17,
      spiel(t, dt) {
        person('lady', 'lady', { gepaeck: '#7a4a5a' }).spiele([[0, fern(0.2), 0.1, -1.9, 'redet'], [1.4, fern(0.2), 0.1, 2.5, 'staunt'], [5.4, fern(0.2), 0.1, 1.6, 'wartet'], [5.9, fern(0.2), 0.1, 1.6, 'wartet'], [7.6, fern(5), 0.6, 1.6, 'wartet']], t, dt, { steht: 5.6 });
        person('lord', 'lord', { gepaeck: '#5a3f2c' }).spiele([[0, fern(-0.75), -0.15, 1.3, 'wartet'], [1.9, fern(-0.75), -0.15, 2.4, 'staunt'], [4.2, fern(-0.75), -0.15, 1.2, 'redet'], [5.6, fern(-0.75), -0.15, 1.6, 'wartet'], [7.3, fern(4.1), 0.3, 1.6, 'wartet']], t, dt, { steht: 5.4 });
      },
    },
    alpen: {
      fahre: fahrt([[[fern(0.75), 0.8, 3.3], [fern(0.3), 1.35, -8]], [[fern(-0.05), 0.8, 3.5], [fern(-0.6), 1.35, -8]]]), fov: 50, reise: 'alpen', blitz: 0.9, stern: 30,
      spiel(t, dt) {
        const z = holeZiege(); z.gruppe.position.set(fern(-0.62), 0, 0.25); z.gruppe.rotation.y = 0.75; z.zeige(t, weich(t, 2.4, 3.2) * 0.5);
        person('hirtin', 'hirtin', { gepaeck: '#6f8a5a' }).spiele([[0, fern(0.35), 0, -0.9, 'wartet'], [1.3, fern(0.35), 0, 3.6, 'staunt'], [2.5, fern(0.35), 0, -1.25, 'redet'], [5.2, fern(0.35), 0, -2.3, 'wartet'], [5.6, fern(0.35), 0, -2.3, 'wartet'], [8, fern(-3.6), -3, -2.3, 'wartet']], t, dt, { steht: 5.3 });
      },
    },
    pisa: {
      fahre: fahrt([[[fern(-0.7), 0.74, 3.9], [fern(1.4), 2.05, -8]], [[fern(-0.2), 0.74, 3.9], [fern(1.2), 2.05, -8]]]), fov: 58, reise: 'pisa', blitz: 2.7, stern: 21,
      spiel(t, dt) {
        // Er „stützt“ den Turm fürs Foto. Lässt er los, sackt der noch ein Stück
        const los = 3.35, k = weich(t, los + 0.2, los + 0.75) * (1 + 0.35 * Math.exp(-(t - los) * 1.6) * Math.sin((t - los) * 13));
        ort.turm.rotation.z = -0.094 - 0.034 * Math.max(0, k);
        person('urlauber', 'urlauber', { gepaeck: '#c9a05a' }).spiele([[0, fern(1.36), 0.05, -Math.PI / 2, 'stuetzt'], [los, fern(1.36), 0.05, -2.4, 'staunt'], [5.8, fern(1.36), 0.05, -1.7, 'wartet'], [6.1, fern(1.36), 0.05, -1.7, 'wartet'], [8.4, fern(-4), -0.6, -1.7, 'wartet']], t, dt, { steht: 5.9 });
        person('fotograf', 'fotograf', { gepaeck: '#8a5d3b' }).spiele([[0, fern(-1.62), 0.62, 1.7, 'redet'], [3.1, fern(-1.62), 0.62, 1.7, 'wartet'], [4.4, fern(-1.62), 0.62, -2.2, 'staunt']], t, dt, { steht: 99 });
      },
    },
    newyork: {
      fahre: fahrt([[[fern(0.55), 0.78, 4], [fern(-0.5), 1.75, -8]], [[fern(-0.25), 0.78, 3.8], [fern(0.1), 1.75, -8]]]), fov: 52, reise: 'newyork', blitz: 0.8, stern: 25,
      spiel(t, dt) {
        const junge = person('junge', 'junge', { gross: 0.64 });
        zeitungen ??= junge.mensch.halte(zeitung());
        junge.spiele([[0, fern(-0.75), 0.15, 0.5, 'wartet'], [1.2, fern(-0.75), 0.15, 0.45, 'ruft'], [4.6, fern(-0.75), 0.15, 1.2, 'ruft']], t, dt);
        person('dame', 'dame', { gepaeck: '#7d3b5a' }).spiele([[0, fern(0.7), 0, -1.2, 'wartet'], [1.5, fern(0.7), 0, 2.7, 'staunt'], [4.7, fern(0.7), 0, 1.5, 'wartet'], [5.1, fern(0.7), 0, 1.5, 'wartet'], [7.6, fern(5.6), 0.3, 1.5, 'wartet']], t, dt, { steht: 4.9 });
      },
    },
    schlange: {
      fahre: fahrt([[[2.5, 1.0, 12.3], [0.9, 0.68, 9.6]], [[2.15, 0.95, 12.1], [0.75, 0.66, 9.8]], [[2.2, 0.98, 12.6], [0.7, 0.64, 10.6]]]), fov: 38,
      // Danach die ganze Schlange, und am Schluss geht der Blick am Turm hinauf
      zweite: { ab: 11.7, fahre: fahrt([[[-2.4, 0.92, 16.6], [0.9, 0.72, 11.6]], [[-2.2, 0.84, 16.5], [1, 0.8, 11]], [[-2.1, 0.8, 16.6], [2.6, 3.4, 9]], [[-2.1, 0.8, 16.8], [6, 17, 1]]]), fov: 50 },
      spiel(t, dt) {
        holeSchlange().offen(true);
        if (t < 2) schlange.nummer(73); else schlange.nummer(74, weich(t, 2.3, 3.8));
        REISENDE.forEach(([id, mehr], i) => {
          const { x, z } = PLATZ(i), w = Math.PI + (i % 2 ? 0.22 : -0.18), plan = [[0, x, z, w, 'wartet']];
          if (id === 'lady') plan.push([4.8, x, z, Math.PI, 'redet'], [7.8, x, z, Math.PI, 'wartet']);
          // Der Junge tritt einen Schritt aus der Reihe, sonst sähe ihn niemand
          if (id === 'junge') plan.push([11.2, x, z, w, 'wartet'], [11.9, x - 0.62, z - 0.1, w, 'redet'], [14.8, x - 0.62, z - 0.1, w, 'wartet']);
          person(id, id, mehr).spiele(plan, t, dt);
        });
        const zi = holeZiege(); zi.gruppe.position.set(1.5, 0, PLATZ(2).z + 0.1); zi.gruppe.rotation.y = -2.7; zi.zeige(t);
        if (!apparat) buehne.add(apparat = plattenkamera(-0.02, PLATZ(3).z + 0.05, 2.9));
        apparat.visible = true;
        person('vorarbeiter').spiele([[0, CHEF.x, CHEF.z, 0, 'schreibt'], [1.5, CHEF.x, CHEF.z, 0, 'redet'], [4.4, CHEF.x, CHEF.z, 0, 'schreibt'], [8.1, CHEF.x, CHEF.z, 0.05, 'redet'], [11.4, CHEF.x, CHEF.z, 0.1, 'wartet'], [15, CHEF.x, CHEF.z, 0.1, 'zuckt'], [18.4, CHEF.x, CHEF.z, 0, 'schreibt']], t, dt);
        // Nummer 73 steht daneben und schaut zu
        person('spieler').spiele([[0, -0.75, 9.0, 0.5, 'wartet']], t, dt);
      },
    },
    namen: {
      fahre: fahrt([[[M.x - 11.5, FRIES.y - 0.5, FRIES.z + 5.4], [M.x - 7.6, FRIES.y, FRIES.z]], [[M.x - 5, FRIES.y - 0.35, FRIES.z + 4], [M.x - 3, FRIES.y - 0.05, FRIES.z]], [[M.x + 0.2, FRIES.y - 0.7, FRIES.z + 3.9], [M.x, FRIES.y - 0.42, FRIES.z]], [[M.x, FRIES.y - 0.75, FRIES.z + 3.2], [M.x, FRIES.y - 0.46, FRIES.z]]]), fov: 42,
      spiel(t) { kreide = weich(t, 8.3, 10.6); },
    },
    abspann: {
      fov: 52,
      fahre(kamera, u, fov, t) {
        const w = 0.55 + t * 0.021, r = 108 + Math.sin(t * 0.05) * 8;
        kamera.position.set(M.x + Math.sin(w) * r, 36 + Math.sin(t * 0.04) * 16, M.z + Math.cos(w) * r); kamera.fov = fov; kamera.updateProjectionMatrix();
        // Links steht der Text, deshalb rückt der Turm nach rechts
        const seite = kamera.aspect > 1.2 ? 27 : 0;
        kamera.lookAt(M.x - Math.cos(w) * seite, 53, M.z + Math.sin(w) * seite); kamera.updateMatrixWorld();
      },
      spiel(t) { kreide = 1; TURMBLITZ.value.set(0, 1, 0, 0.35); holeFunkeln().zeige(t, 0.45, 1e3); },
    },
  };
  // Das goldene Band läuft in gut zwei Sekunden den Turm hinauf, danach funkelt er noch
  function blitz(t) { const an = weich(t, 0, 0.25), hoch = -8 + 118 * weich(t, 0, 2.3); TURMBLITZ.value.set(hoch, 9, 1.5 * an * (1 - weich(t, 2.2, 3)), 0.8 * weich(t, 0.7, 2.1)); holeFunkeln().zeige(t, weich(t, 0.3, 1.2), hoch); }
  function zeitung() {
    const b = document.createElement('canvas'), c = b.getContext('2d'); b.width = 256; b.height = 340;
    c.fillStyle = '#f1ead9'; c.fillRect(0, 0, 256, 340); c.fillStyle = '#2b2622'; c.textAlign = 'center'; c.font = '700 40px Georgia, serif'; c.fillText('EXTRA', 128, 46); c.fillRect(16, 58, 224, 4); c.fillRect(70, 74, 116, 96);
    for (let i = 0; i < 12; i++) c.fillRect(16 + (i % 2) * 118, 186 + Math.floor(i / 2) * 24, 106, 9);
    const t = new THREE.CanvasTexture(b); t.colorSpace = THREE.SRGBColorSpace;
    const o = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.27), new THREE.MeshStandardMaterial({ map: t, side: THREE.DoubleSide, roughness: 1 })); o.position.set(0, -0.12, 0.03); o.rotation.set(Math.PI, 0, 0); o.castShadow = true; return o;
  }

  return {
    buehne,
    get reist() { return !!ort; },
    get kreide() { return kreide; },
    // Zeigt ein Bild. t: Sekunden seit seinem Anfang, dauer: so lang ist es. sichtfeld: so weit sieht man im Spiel
    zeige(id, t, dauer, dt, kamera, sichtfeld) {
      const b = BILDER[id], neu = bild !== id;
      if (neu) {
        bild = id; kreide = null; TURMBLITZ.value.set(0, 1, 0, 0);
        // Erst sind alle weg. Wer in diesem Bild mitspielt, kommt gleich in spiel() wieder dazu
        for (const p of Object.values(leute)) { p.g.visible = false; if (p.amBoden) p.amBoden.visible = false; p.los(); }
        for (const o of [ziege?.gruppe, schlange?.gruppe, apparat, funkeln?.o, sternchen.o]) if (o) o.visible = false;
        reise(b.reise ?? null);
        b.an?.();
      }
      const u = Number.isFinite(dauer) ? klemme(t / dauer, 0, 1) : 0, z = b.zweite && t >= b.zweite.ab ? b.zweite : null;
      if (z) z.fahre(kamera, (t - z.ab) / (dauer - z.ab), z.fov); else b.fahre(kamera, b.zweite ? t / b.zweite.ab : u, b.fov === 'spiel' ? THREE.MathUtils.lerp(44, sichtfeld, weich(u)) : b.fov, t);
      b.spiel?.(t, dt);
      if (ort && b.blitz !== undefined) { const [x, y, zz] = ort.blitz; sternchen.zeige([FERN + x, y, zz], b.stern, t, b.blitz, 0.1); }
      if (ort) { ort.gruen?.naehe({ x: kamera.position.x - FERN, y: kamera.position.y, z: kamera.position.z }); wasserLaeuft(dt); windWeht(dt); wolkenZiehen(dt); himmel.children[1].rotation.y += dt * 0.002; } // in Paris macht das umgebung.js
    },
    // Alles wieder wie im Spiel
    ende() {
      reise(null); stelleLicht(alt.sonne, alt.licht, '#ffffff'); TURMBLITZ.value.set(0, 1, 0, 0);
      bild = ''; kreide = null; sternchen.o.visible = false;
      buehne.visible = false; orte.vergiss();
    },
    beginne() { buehne.visible = true; },
  };
}
