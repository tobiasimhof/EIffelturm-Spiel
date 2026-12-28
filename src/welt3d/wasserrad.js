// Das Wasserrad im Aufzug in 3D: zwei Räder mit Schaufeln, dazwischen die Kette mit ihren Haken, und unten und oben ein Trog.
// Alles ist um die Mitte des Turms herum gebaut. Maße: RAD in daten/aufzug.js, der Weg der Träger: regeln/rad.js

import { L } from '../daten/sprache.js';
import * as THREE from 'three';
import { BUEHNEN, ETAGE_Y, RAD } from '../daten/aufzug.js';
import { gueteBei } from '../regeln/sorten.js';
import { kasten, modell, rolle, stoff, stoffEisen, zeigeGuete } from './formen.js';
import { balken } from './geruest.js';
import { EISEN, EISEN2, HOLZ, HOLZ2, MESSING } from './stationen.js';
import { traegerEinfach } from './traeger.js';

const { r: R, y: ACHSE, abstand: ABSTAND, buendel: BUENDEL, vor: VOR, trog: TROG } = RAD;
const VORN = -0.24, HINTEN = -0.92, MITTE = (VORN + HINTEN) / 2, BREIT = VORN - HINTEN; // so tief im Schacht liegt alles
const ROT = '#b5532f', WAND = 0.5; // so hoch sind die Wände der Tröge, etwas niedriger als die Rampe der Bänder
const INNEN = R - 0.1; // die Kette läuft außen um das Rad

// Ein Rad: zwei Reifen mit Speichen, dazwischen Schaufeln
function rad() {
  const teile = [{ g: rolle(0.045, BREIT + 0.16, 8).rotateX(Math.PI / 2), f: EISEN }, { g: rolle(0.13, BREIT - 0.06, 12).rotateX(Math.PI / 2), f: HOLZ2 }];
  const n = 12, sehne = 2 * INNEN * Math.tan(Math.PI / n);
  for (const z of [-BREIT / 2 + 0.06, BREIT / 2 - 0.06]) {
    for (let i = 0; i < n; i++) { const w = (i / n) * Math.PI * 2; teile.push({ g: kasten(sehne, 0.09, 0.05), f: i % 2 ? HOLZ : ROT, r: [0, 0, w + Math.PI / 2], p: [Math.cos(w) * INNEN, Math.sin(w) * INNEN, z] }); }
    for (let i = 0; i < 3; i++) teile.push({ g: kasten(2 * INNEN, 0.075, 0.04), f: HOLZ2, r: [0, 0, (i / 3) * Math.PI], p: [0, 0, z] });
  }
  for (let i = 0; i < n; i++) { const w = ((i + 0.5) / n) * Math.PI * 2; teile.push({ g: kasten(0.24, 0.025, BREIT - 0.14), f: HOLZ, r: [0, 0, w], p: [Math.cos(w) * (INNEN - 0.1), Math.sin(w) * (INNEN - 0.1), 0] }); }
  return modell(teile);
}
// Der Balken vorn und hinten, in dem sich die Achse dreht
const lager = () => modell([VORN + 0.05, HINTEN - 0.05].flatMap((z) => [balken([-1.04, 0, z], [1.04, 0, z], 0.07, EISEN2), { g: kasten(0.16, 0.16, 0.06), f: MESSING, p: [0, 0, z] }]));

function trog() {
  const { x, z, b, t } = TROG, teile = [{ g: kasten(b - 0.1, 0.05, t - 0.14), f: HOLZ2, p: [x, 0.03, z - 0.02] }];
  for (const s of [-1, 1]) {
    for (const h of [0.14, 0.32]) teile.push({ g: kasten(0.05, 0.16, t - 0.12), f: s > 0 ? HOLZ : HOLZ2, p: [x + s * (b / 2 - 0.05), h, z - 0.02] }, { g: kasten(b - 0.1, 0.16, 0.05), f: h > 0.2 ? HOLZ : HOLZ2, p: [x, h, z + s * (t / 2 - 0.08) - 0.02] });
    for (const q of [-1, 1]) teile.push({ g: kasten(0.08, WAND, 0.08), f: EISEN2, p: [x + s * (b / 2 - 0.05), WAND / 2, z + q * (t / 2 - 0.08) - 0.02] });
    teile.push({ g: kasten(0.07, 0.04, t - 0.08), f: EISEN, p: [x + s * (b / 2 - 0.05), 0.43, z - 0.02] }, { g: kasten(b - 0.04, 0.04, 0.07), f: EISEN, p: [x, 0.43, z + s * (t / 2 - 0.08) - 0.02] });
  }
  return modell(teile);
}

// An der Spitze holt man die Träger selbst aus dem oberen Trog: Dann hängen Schilder darüber, links, rechts und hinten
function trogSchilder() {
  const b = document.createElement('canvas'), c = b.getContext('2d'), g = new THREE.Group();
  b.width = 512; b.height = 208;
  c.fillStyle = '#f4ead5'; c.fillRect(0, 0, 512, 208);
  c.strokeStyle = '#43352e'; c.lineWidth = 10; c.strokeRect(5, 5, 502, 198);
  c.fillStyle = '#38291f'; c.textAlign = 'center'; c.textBaseline = 'middle';
  c.font = '700 84px "Zilla Slab", Georgia, serif'; c.fillText(L('Träger'), 256, 66);
  c.font = '600 44px "Zilla Slab", Georgia, serif'; c.fillText(L('für die Spitze'), 256, 132);
  c.fillStyle = '#f08a24'; c.beginPath(); c.moveTo(216, 160); c.lineTo(296, 160); c.lineTo(256, 194); c.fill();
  const t = new THREE.CanvasTexture(b);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  const bild = new THREE.MeshBasicMaterial({ map: t }), form = new THREE.PlaneGeometry(1.06, 0.43), brett = modell([{ g: kasten(1.12, 0.49, 0.03), f: HOLZ2, p: [0, 0, -0.02] }, ...[-0.4, 0.4].map((x) => ({ g: kasten(0.035, 0.3, 0.02), f: EISEN, p: [x, 0.38, -0.02] }))]);
  for (const [x, z, w] of [[-1.15, TROG.z, -Math.PI / 2], [1.15, TROG.z, Math.PI / 2], [0, -1.15, Math.PI]]) { const o = new THREE.Group(); o.add(brett.clone(), new THREE.Mesh(form, bild)); o.position.set(x, 1.12, z); o.rotation.y = w; g.add(o); }
  return g;
}

// Wo auf der Kette ist man nach diesem Weg? Unten in der Mitte geht es los, links hinauf, oben herum und rechts wieder hinunter
export function aufDerKette(l, hoch) {
  const bogen = (w, y) => [Math.cos(w) * R, y + ACHSE + Math.sin(w) * R];
  if (l < VOR) return bogen(-Math.PI / 2 - l / R, 0);
  if ((l -= VOR) < hoch) return [-R, ACHSE + l];
  if ((l -= hoch) < Math.PI * R) return bogen(Math.PI - l / R, hoch);
  if ((l -= Math.PI * R) < hoch) return [R, ACHSE + hoch - l];
  return bogen(-(l - hoch) / R, 0);
}

const JE_LAGE = 12, STAPEL = 36;
const HAKEN = 2 * Math.ceil((BUEHNEN.at(-1).y - ETAGE_Y + Math.PI * R) / ABSTAND + 1); // so viele hängen an der Kette, wenn sie bis ganz oben reicht
export function baueWasserrad(traegerStoff = stoffEisen) {
  const gruppe = new THREE.Group(), m = new THREE.Matrix4(), einfach = traegerEinfach(), lang = 0.64;
  const oben = new THREE.Group(), unten = new THREE.Group(), raeder = [rad(), rad()];
  raeder.forEach((o, i) => { o.position.set(0, ACHSE, MITTE); const halter = lager(); halter.position.y = ACHSE; (i ? oben : unten).add(o, halter, trog()); });
  const viele = (geo, material, n) => { const o = new THREE.InstancedMesh(geo, material, n); o.frustumCulled = false; o.castShadow = o.receiveShadow = true; o.count = 0; return o; };
  // Was in den Trögen liegt: hier wie dort höchstens drei Lagen
  const liegt = [unten, oben].map((g) => {
    const o = viele(einfach, traegerStoff, STAPEL);
    for (let i = 0; i < STAPEL; i++) o.setMatrixAt(i, m.makeScale(0.92, 0.92, lang).setPosition((i % JE_LAGE - (JE_LAGE - 1) / 2) * 0.143, 0.125 + Math.floor(i / JE_LAGE) * 0.13, HINTEN + 0.05));
    g.add(o);
    return o;
  });
  const haken = viele(modell([{ g: kasten(0.05, 0.05, BREIT), f: EISEN }, ...[-1, 1].flatMap((s) => [{ g: kasten(0.03, 0.13, 0.03), f: MESSING, p: [0, -0.08, s * 0.2] }, { g: kasten(0.09, 0.03, 0.03), f: MESSING, p: [0.03, -0.14, s * 0.2] }])]).geometry, stoff, HAKEN);
  const traeger = viele(einfach, traegerStoff, (HAKEN / 2) * BUENDEL);
  // Links und rechts je zwei Ketten
  const ketten = viele(new THREE.BoxGeometry(0.035, 1, 0.035).translate(0, 0.5, 0), new THREE.MeshLambertMaterial({ color: '#4a4652' }), 4);
  gruppe.add(unten, oben, haken, traeger, ketten);
  unten.position.y = ETAGE_Y;
  let stand = null, lief = 0, weg = 0, schilder = null;
  return {
    gruppe,
    zeige(s) {
      const a = s.aufzug, steht = !a.buehne, hoch = Math.max(0, a.buehne - ETAGE_Y);
      if (stand !== s) { stand = s; lief = a.lauf; }
      weg = (weg + ((a.lauf - lief + ABSTAND) % ABSTAND)) % (Math.PI * 2 * R);
      lief = a.lauf;
      raeder.forEach((o) => { o.rotation.z = -weg / R; });
      oben.visible = haken.visible = traeger.visible = ketten.visible = !steht;
      liegt.forEach((o, i) => { const trog = a[i ? 'oben' : 'unten']; o.count = Math.min(STAPEL, trog.traeger); o.visible = o.count > 0; zeigeGuete(o, (k) => gueteBei(trog, k, o.count)); });
      if (steht) return;
      oben.position.y = a.buehne;
      if (a.abgebaut && !schilder) oben.add(schilder = trogSchilder());
      if (schilder) schilder.visible = !!a.abgebaut;
      const rund = 2 * hoch + 2 * Math.PI * R, setze = (netz, i, l, dy, dz, tiefe, dx = 0) => { const [x, y] = aufDerKette(l, hoch); netz.setMatrixAt(i, m.makeScale(1, 1, tiefe).setPosition(x + dx, ETAGE_Y + y + dy, dz)); };
      let n = 0;
      for (let l = a.lauf; l < rund && n < HAKEN; l += ABSTAND) setze(haken, n++, l, 0, MITTE, 1);
      haken.count = n;
      n = 0;
      // Was gleich weit ist, hängt am selben Haken: erst drei nebeneinander, darunter der Rest
      for (let von = 0, bis; von < a.kette.length; von = bis) {
        for (bis = von + 1; bis < a.kette.length && a.kette[bis] === a.kette[von]; ) bis++;
        for (let i = 0; i < bis - von && n < traeger.instanceMatrix.count; i++) { const reihe = Math.floor(i / 3), inReihe = Math.min(3, bis - von - reihe * 3); setze(traeger, n++, a.kette[von], -0.2 - reihe * 0.125, HINTEN + 0.02, lang, ((i % 3) - (inReihe - 1) / 2) * 0.12); }
      }
      traeger.count = n;
      zeigeGuete(traeger, (i) => a.blank?.[i] ?? 0);
      n = 0;
      for (const x of [-R, R]) for (const z of [VORN - 0.04, HINTEN + 0.04]) ketten.setMatrixAt(n++, m.makeScale(1, Math.max(0.001, hoch), 1).setPosition(x, ETAGE_Y + ACHSE, z));
      ketten.count = 4;
      for (const o of [haken, traeger, ketten]) o.instanceMatrix.needsUpdate = true;
    },
  };
}
