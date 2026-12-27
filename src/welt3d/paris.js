// Paris um 1889, nur zum Anschauen: Häuserblöcke bis zum Horizont, Marsfeld, Garten am Trocadéro, der Hügel und viele Bäume.
// Die einzelnen Bauwerke stehen in wahrzeichen.js. Was nah an der Baustelle liegt, gehört zu umgebung.js.
//
// Damit es flüssig bleibt, liegt die Stadt in Ringen um den Turm: innen mit Höfen und Schornsteinen, außen immer einfacher.
// Jeder Ring ist in Stücke wie bei einer Torte geteilt, und gezeichnet wird nur, was im Blick liegt.

import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { TURM_MITTE as M, UFER } from '../daten/baustelle.js';
import { baueWahrzeichen, HUEGEL, STATUE, TROCADERO } from './wahrzeichen.js';
import { brocken, rolle, zufallsquelle } from './formen.js';
import { gruenzeug } from './pflanzen.js';
import { wasserStoff } from './wasser.js';

export const WEIT = 800; // Radius des Himmels
export const WASSER = 1240; // so lang ist die Seine
const STADT = 600; // so weit stehen Häuser
const RINGE = [120, 330, STADT]; // Schornsteine und Höfe, nur noch Höfe, ganz einfach
const STUECKE = 12;
// Ab welcher Höhe des Auges man einen Ring sieht. Vom Boden aus verdeckt der innerste alles dahinter
const AB = [-1, 4, 22];
// Wo der Dunst alles verschluckt: je höher, desto weiter weg. Bis der äußere Ring dazukommt, liegt der ganz im Dunst, sonst tauchte er plötzlich auf
export const dunstBis = (hoch) => RINGE[1] + (640 - RINGE[1]) * Math.min(1, Math.max(0, (hoch - AB[2]) / 66));

const STRASSE = '#cdbf9e', RASEN = '#93b45f', WEG = '#dccda6', TEICH = '#7fb4c4';
const FELD = { x1: M.x - 27, x2: M.x + 27, z1: 36, z2: 158 }; // Marsfeld
const GARTEN = { x1: M.x - 40, x2: M.x + 40, z1: -156, z2: -72 };
// Hier stehen keine Blöcke, sondern Fluss, Baustelle, Gärten und die Häuserreihen aus umgebung.js
const FREI = [
  { x1: -2000, x2: 2000, z1: UFER - 11.5, z2: UFER + 11.5 },
  { x1: -40, x2: 67, z1: -54, z2: 35 },
  { x1: -68, x2: M.x - 40, z1: -92, z2: UFER }, { x1: M.x + 40, x2: 100, z1: -92, z2: UFER },
  FELD, GARTEN,
];
const imFeld = (x, z, f) => x > f.x1 && x < f.x2 && z > f.z1 && z < f.z2;
const vomTurm = (x, z) => Math.hypot(x - M.x, z - M.z);
const frei = (x, z) => FREI.some((f) => imFeld(x, z, f)) || Math.hypot(x - HUEGEL.x, z - HUEGEL.z) < HUEGEL.r * 0.5;
// Wie hoch der Boden hier liegt: überall 0, nur nicht am Hügel
function gelaende(x, z) {
  const d = (Math.hypot(x - HUEGEL.x, z - HUEGEL.z) / HUEGEL.r) * 1.4 - 0.4;
  return d <= 0 ? HUEGEL.h : d >= 1 ? 0 : HUEGEL.h * (0.5 + 0.5 * Math.cos(d * Math.PI));
}

// Die Häuser am Ende des Marsfelds und am Hügel sieht man auch vom Boden aus
const immer = (x, z) => gelaende(x, z) > 1 || (z > FELD.z2 && z < FELD.z2 + 45 && Math.abs(x - M.x) < 36);

// Sammelt Vierecke zu einem Netz. Punkte sind [x, y, z], gegen den Uhrzeigersinn von außen gesehen
const GLATT = [[0.03, 0.5], [0.03, 0.5], [0.03, 0.5], [0.03, 0.5]]; // eine weiße Stelle im Bild der Fassade
function netzbau() {
  const orte = [], normalen = [], farben = [], bild = [];
  return {
    leer: () => !orte.length,
    // unten: Farbe der ersten zwei Punkte, oben: die der anderen
    viereck(p, unten, oben = unten, uv = GLATT) {
      const [a, b, c] = p, ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
      const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, l = Math.hypot(nx, ny, nz) || 1;
      for (const i of [0, 1, 2, 0, 2, 3]) {
        const f = i < 2 ? unten : oben;
        orte.push(...p[i]); normalen.push(nx / l, ny / l, nz / l); farben.push(f.r, f.g, f.b); bild.push(...uv[i]);
      }
    },
    netz(stoff) {
      const g = new THREE.BufferGeometry(), setze = (name, werte, n) => g.setAttribute(name, new THREE.Float32BufferAttribute(werte, n));
      setze('position', orte, 3); setze('normal', normalen, 3); setze('color', farben, 3); setze('uv', bild, 2);
      return new THREE.Mesh(g, stoff);
    },
  };
}

const PUTZ = ['#f0e2c4', '#ead7b8', '#f4ead2', '#e6cdb0', '#efdcc6'].map((f) => new THREE.Color(f));
const BLEI = ['#74808f', '#67727f', '#7d8794', '#6d7683'].map((f) => new THREE.Color(f)), KAMIN = new THREE.Color('#b9694d');
const ECKEN = [[-1, 1], [1, 1], [1, -1], [-1, -1]];

// Die Stadt besteht aus Vierteln, jedes mit eigener Richtung. Dazwischen laufen Boulevards mit Bäumen
function stadt(fassade) {
  const z = zufallsquelle(77), je = 70, weit = Math.ceil(STADT / je) + 1, viertel = new Map(), baeume = [];
  const nr = (i, j) => i * 1000 + j;
  for (let i = -weit; i <= weit; i++) for (let j = -weit; j <= weit; j++) {
    const v = { x: M.x + (i + (z() - 0.5) * 0.75) * je, z: M.z + (j + (z() - 0.5) * 0.75) * je, w: (z() * Math.PI) / 2 };
    // Am Ufer und an den Gärten liegen die Straßen gerade
    if (FREI.some((f) => v.x > f.x1 - 38 && v.x < f.x2 + 38 && v.z > f.z1 - 38 && v.z < f.z2 + 38)) v.w = (z() - 0.5) * 0.1;
    viertel.set(nr(i, j), v);
  }
  // Zu welchem Viertel gehört diese Stelle, und wie weit ist es bis zum nächsten?
  function wo(x, zz) {
    const i = Math.round((x - M.x) / je), j = Math.round((zz - M.z) / je);
    let wer = null, a = 1e9, b = 1e9;
    for (let p = i - 2; p <= i + 2; p++) for (let q = j - 2; q <= j + 2; q++) {
      const v = viertel.get(nr(p, q));
      if (!v) continue;
      const d = Math.hypot(v.x - x, v.z - zz);
      if (d < a) { b = a; a = d; wer = v; } else if (d < b) b = d;
    }
    return { wer, luft: b - a };
  }
  const stuecke = RINGE.map(() => Array.from({ length: STUECKE }, netzbau));

  function block(cx, cz, w, b, t) {
    const d = vomTurm(cx, cz), ring = RINGE.findIndex((r) => d <= r), grob = ring === 2, co = Math.cos(w), si = Math.sin(w), g = gelaende(cx, cz);
    const n = stuecke[immer(cx, cz) ? 0 : ring][Math.floor(((Math.atan2(cz - M.z, cx - M.x) / (2 * Math.PI) + 1) % 1) * STUECKE)];
    const h = 5 + z() * 1.7, f = PUTZ[Math.floor(z() * 5)].clone().multiplyScalar(0.94 + z() * 0.1), dach = BLEI[Math.floor(z() * 4)], first = dach.clone().multiplyScalar(1.14);
    // Rundherum in dieser Höhe, um „ein“ nach innen gerückt
    const rund = (ein, y) => ECKEN.map(([p, q]) => { const x = p * (b / 2 - ein), zz = q * (t / 2 - ein); return [cx + x * co + zz * si, g + y, cz - x * si + zz * co]; });
    const hof = !grob && g === 0 && Math.min(b, t) > 8.5, fuss = rund(0, g > 0 ? -4 : 0), traufe = rund(0, h), knick = grob ? null : rund(0.8, h + 1.5), oben = rund(hof ? 3.1 : Math.min(b, t) * 0.34, h + 1.9), innen = hof ? rund(3.1, 0) : null;
    const schatten = f.clone().multiplyScalar(0.7), dunkel = f.clone().multiplyScalar(0.42), hell = f.clone().multiplyScalar(0.68);
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4, l = (i % 2 ? t : b) / 5.9;
      n.viereck([fuss[i], fuss[j], traufe[j], traufe[i]], schatten, f, [[0, 0], [l, 0], [l, 1], [0, 1]]);
      if (grob) { n.viereck([traufe[i], traufe[j], oben[j], oben[i]], dach); continue; }
      n.viereck([traufe[i], traufe[j], knick[j], knick[i]], dach);
      n.viereck([knick[i], knick[j], oben[j], oben[i]], first);
      if (hof) n.viereck([innen[j], innen[i], oben[i], oben[j]], dunkel, hell);
      // Schornsteine, je weiter weg, desto weniger
      if (d < 210) for (let q = 0.5; q < l; q += ring ? 2 : 1) {
        const mitte = (k) => { const an = traufe[i][k] + ((traufe[j][k] - traufe[i][k]) * q) / l; return an + ([cx, 0, cz][k] - an) * 0.16; };
        const x = mitte(0), zz = mitte(2), hoch = g + h + 2.9 + z() * 0.5, ecken = ECKEN.map(([p, r]) => [x + p * 0.3 * co + r * 0.62 * si, zz - p * 0.3 * si + r * 0.62 * co]);
        for (let k = 0; k < 4; k++) { const [[x1, z1], [x2, z2]] = [ecken[k], ecken[(k + 1) % 4]]; n.viereck([[x1, g + h + 1, z1], [x2, g + h + 1, z2], [x2, hoch, z2], [x1, hoch, z1]], KAMIN); }
        n.viereck(ecken.map(([x1, z1]) => [x1, hoch, z1]), KAMIN);
      }
    }
    if (!hof) n.viereck(oben, first);
  }

  for (const v of viertel.values()) {
    const fern = vomTurm(v.x, v.z) > RINGE[1], B = fern ? 21 + z() * 6 : 15 + z() * 4, T = fern ? 16 + z() * 4 : 11.5 + z() * 2.5, S = 2.6, co = Math.cos(v.w), si = Math.sin(v.w);
    const ort = (x, q) => [v.x + x * co + q * si, v.z - x * si + q * co];
    // Was steht hier im Weg? 'frei' heißt: Hier ist Wiese oder Fluss
    const stoert = (x, q, b, t) => {
      for (const [p, r] of [[0, 0], ...ECKEN]) {
        const [X, Z] = ort(x + (p * b) / 2, q + (r * t) / 2);
        if (frei(X, Z) || vomTurm(X, Z) > STADT) return 'frei';
        const { wer, luft } = wo(X, Z);
        if (wer !== v || luft < 3.4) return 'strasse';
      }
      return null;
    };
    const ni = Math.ceil(68 / (B + S)), nj = Math.ceil(68 / (T + S));
    for (let i = -ni; i <= ni; i++) for (let j = -nj; j <= nj; j++) {
      const x = i * (B + S), q = j * (T + S);
      if (!stoert(x, q, B, T)) { block(...ort(x, q), v.w, B, T); continue; }
      // Passt kein ganzer Block, dann vielleicht ein Viertel davon, sonst ein Baum
      for (const [p, r] of ECKEN) {
        const lx = x + (p * B) / 4, lz = q + (r * T) / 4, warum = stoert(lx, lz, B / 2, T / 2), [X, Z] = ort(lx, lz);
        if (!warum) block(X, Z, v.w, B / 2, T / 2);
        else if (!fern && warum === 'strasse' && wo(X, Z).wer === v && !frei(X, Z) && z() < 0.75) baeume.push([X, gelaende(X, Z), Z, 1.5 + z()]);
      }
    }
  }
  const stoff = new THREE.MeshLambertMaterial({ map: fassade, vertexColors: true });
  return { ringe: stuecke.map((alle, i) => { const g = new THREE.Group(); g.name = `ring-${i}`; g.add(...alle.filter((n) => !n.leer()).map((n) => n.netz(stoff))); return g; }), baeume };
}

// Gemalt ist nur die Mitte mit den Gärten, außen herum ist alles Straße
const BILD = { x1: M.x - 80, x2: M.x + 80, z1: -160, z2: 164 };
function boden() {
  const px = 1024, hoch = 2048, b = document.createElement('canvas'), z = zufallsquelle(31);
  b.width = px; b.height = hoch;
  const c = b.getContext('2d');
  c.scale(px / (BILD.x2 - BILD.x1), hoch / (BILD.z2 - BILD.z1)); c.translate(-BILD.x1, -BILD.z1); // ab hier in Metern
  const kiste = (f, x1, x2, z1, z2) => { c.fillStyle = f; c.fillRect(x1, z1, x2 - x1, z2 - z1); };
  // Rasen mit helleren und dunkleren Flecken
  const rasen = (x1, x2, z1, z2) => {
    kiste(RASEN, x1, x2, z1, z2);
    c.save(); c.beginPath(); c.rect(x1, z1, x2 - x1, z2 - z1); c.clip();
    for (let i = 0; i < (x2 - x1) * (z2 - z1) * 0.12; i++) { c.fillStyle = z() < 0.5 ? 'rgba(120,160,75,.25)' : 'rgba(170,195,110,.22)'; c.beginPath(); c.ellipse(x1 + z() * (x2 - x1), z1 + z() * (z2 - z1), 0.4 + z() * 1.4, 0.3 + z() * 0.8, z() * 3, 0, 7); c.fill(); }
    c.restore();
  };
  kiste(STRASSE, BILD.x1, BILD.x2, BILD.z1, BILD.z2);
  // Rund um die Baustelle: Hier setzt sich die Wiese aus umgebung.js fort
  rasen(WIESE.x1, WIESE.x2, WIESE.z1, WIESE.z2);
  // Marsfeld: vier Reihen Rasen, dazwischen Kieswege
  kiste(WEG, FELD.x1, FELD.x2, FELD.z1, FELD.z2);
  for (let i = 0; i < 4; i++) for (const [x1, x2] of [[M.x - 23, M.x - 5.5], [M.x + 5.5, M.x + 23]]) rasen(x1, x2, 39 + i * 30, 64 + i * 30);
  for (let i = 0; i < 3; i++) { c.fillStyle = WEG; c.beginPath(); c.arc(M.x, 66.5 + i * 30, 8, 0, 7); c.fill(); c.fillStyle = TEICH; c.beginPath(); c.arc(M.x, 66.5 + i * 30, 3.4, 0, 7); c.fill(); }
  kiste(WEG, GARTEN.x1, GARTEN.x2, GARTEN.z1, GARTEN.z2);
  kiste('#5f98ab', BILD.x1, BILD.x2, UFER - 6.5, UFER + 6.5);
  const t = new THREE.CanvasTexture(b);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  // Weiter hinten liegt, was weiter unten liegt: Aus der Ferne kann die Grafikkarte die paar Zentimeter sonst nicht unterscheiden
  const lage = (geo, werte, y, n) => { const o = new THREE.Mesh(geo.rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ ...werte, polygonOffset: true, polygonOffsetFactor: n, polygonOffsetUnits: n * 4 })); o.position.y = y; return o; };
  const fern = lage(new THREE.CircleGeometry(WEIT - 20, 64), { color: STRASSE }, -0.09, 2), mitte = lage(new THREE.PlaneGeometry(BILD.x2 - BILD.x1, BILD.z2 - BILD.z1), { map: t }, -0.05, 1);
  mitte.position.x = (BILD.x1 + BILD.x2) / 2; mitte.position.z = (BILD.z1 + BILD.z2) / 2;
  return [fern, mitte];
}
// Auf den gemalten Teichen am Marsfeld und in den Becken am Trocadéro liegt bewegtes Wasser, alles in einem Rutsch gezeichnet
function teiche() {
  const flach = (geo, x, y, zz) => geo.rotateX(-Math.PI / 2).translate(x, y, zz), { x, y, z: tz } = TROCADERO;
  const formen = [0, 1, 2].map((i) => flach(new THREE.CircleGeometry(3.4, 28), M.x, 0.01, 66.5 + i * 30));
  for (let i = 0; i < 6; i++) formen.push(flach(new THREE.PlaneGeometry(7.6, 4.6), x, y + 0.29 - i * 0.45, tz + 14 + i * 5.2));
  formen.push(flach(new THREE.CircleGeometry(7.15, 32), x, 0.82, tz + 49));
  return new THREE.Mesh(mergeGeometries(formen.map((g) => g.toNonIndexed())), wasserStoff({ fluss: [0.02, 0.12], welle: 0.8, tief: '#2f6f79', seicht: '#6fb0b2' }));
}

// So weit reicht die Wiese um die Baustelle, dahinter kommt rundum eine Straße
export const WIESE = { x1: -29.5, x2: 55.5, z1: -51.5, z2: 30 };

function huegel() {
  const ringe = 10, ecken = 36, p = [], idx = [];
  for (let i = 0; i <= ringe; i++) for (let k = 0; k < ecken; k++) { const r = (i / ringe) * HUEGEL.r, w = (k / ecken) * Math.PI * 2, x = HUEGEL.x + Math.cos(w) * r, z = HUEGEL.z + Math.sin(w) * r; p.push(x, gelaende(x, z) - (i === ringe ? 0.3 : 0), z); }
  for (let i = 0; i < ringe; i++) for (let k = 0; k < ecken; k++) { const a = i * ecken + k, b = i * ecken + ((k + 1) % ecken); idx.push(a, b, a + ecken, b, b + ecken, a + ecken); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(idx); g.computeVertexNormals();
  return new THREE.Mesh(g, new THREE.MeshLambertMaterial({ color: '#9db36c' }));
}

// Alle Bäume haben eine Form, in Stücken gezeichnet wie die Stadt
function wald(baeume) {
  const z = zufallsquelle(6), krone = brocken(1), stamm = rolle(0.12, 1.1, 4).toNonIndexed(), g = new THREE.BufferGeometry();
  krone.scale(1, 1.25, 1).translate(0, 1.7, 0); stamm.translate(0, 0.5, 0);
  for (const [name, n] of [['position', 3], ['normal', 3]]) g.setAttribute(name, new THREE.Float32BufferAttribute([...krone.attributes[name].array, ...stamm.attributes[name].array], n));
  const nk = krone.attributes.position.count, f = [], gruen = new THREE.Color('#6f9f4a'), holz = new THREE.Color('#8d6446');
  for (let i = 0; i < g.attributes.position.count; i++) { const c = i < nk ? gruen : holz, unten = i < nk ? 0.8 + 0.2 * Math.min(1, Math.max(0, (g.attributes.position.getY(i) - 0.6) / 1.4)) : 1; f.push(c.r * unten, c.g * unten, c.b * unten); }
  g.setAttribute('color', new THREE.Float32BufferAttribute(f, 3));
  const stoff = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true });
  const m = new THREE.Matrix4(), c = new THREE.Color(), dreh = new THREE.Quaternion(), oben = new THREE.Vector3(0, 1, 0), stuecke = Array.from({ length: 8 }, () => []);
  for (const b of baeume) stuecke[Math.floor(((Math.atan2(b[2] - M.z, b[0] - M.x) / (2 * Math.PI) + 1) % 1) * 8)].push(b);
  return stuecke.filter((s) => s.length).map((s) => {
    const netz = new THREE.InstancedMesh(g, stoff, s.length);
    s.forEach(([x, y, zz, gross], i) => {
      netz.setMatrixAt(i, m.compose(new THREE.Vector3(x, y, zz), dreh.setFromAxisAngle(oben, z() * 6), new THREE.Vector3(gross, gross, gross)));
      netz.setColorAt(i, c.setRGB(0.88 + z() * 0.3, 0.9 + z() * 0.2, 0.8 + z() * 0.3));
    });
    return netz;
  });
}

// fassade: das Bild mit den Fenstern (umgebung.js)
export function baueParis(fassade) {
  const g = new THREE.Group(), z = zufallsquelle(5), { ringe, baeume } = stadt(fassade), alleen = [];
  // Vier Baumreihen am Marsfeld
  for (let i = 0; i < 26; i++) for (const q of [-25.2, -3.9, 3.9, 25.2]) if (Math.abs(q) > 5 || ![6, 7, 12, 13, 19, 20].includes(i)) alleen.push([M.x + q + z() * 0.4, 0, 39.5 + i * 4.6, 1.5 + z() * 0.4]);
  // Der Garten am Trocadéro steigt vom Ufer an
  for (const s of [-1, 1]) for (let i = 0; i < 46; i++) { const q = z(); alleen.push([M.x + s * (17.5 + z() * 18), (1 - q) * TROCADERO.y, TROCADERO.z + 21 + q * 40, 1.2 + z() * 0.9]); }
  // Beide Ufer hinunter, so weit man sieht. In der Nähe stehen dort die Bäume aus umgebung.js
  for (const s of [-1, 1]) for (let i = 0; i < 96; i++) for (const zz of [UFER - 9.3, UFER + 9]) alleen.push([M.x + s * (68 + i * 4) + z(), 0, zz + z() * 0.5, 1.05 + z() * 0.35]);
  for (let i = 0; i < 12; i++) alleen.push([STATUE.x - 36 + i * 2.6, 0.9, UFER, 1 + z() * 0.3]);
  const gruen = gruenzeug(), nah = new THREE.Group(), z2 = zufallsquelle(9);
  // An den Alleen stehen Platanen, sonst ist es gemischt. mal: Die Arten sind verschieden hoch gebaut
  const pflanze = (g, orte, kachel) => {
    gruen.einfach(g, () => wald(orte));
    const je = { platane: [], linde: [], kastanie: [] }, MAL = { platane: 1.75, linde: 2.25, kastanie: 2.35 };
    orte.forEach(([x, y, zz, gross], i) => { const art = g === nah && i < alleen.length ? 'platane' : ['platane', 'linde', 'kastanie'][Math.floor(z2() * 3)]; je[art].push({ x, y, z: zz, w: z2() * 6, s: gross * MAL[art] }); });
    for (const [art, hier] of Object.entries(je)) gruen.blaettrig(g, art, hier, { fein: false, kachel });
  };
  pflanze(nah, [...alleen, ...baeume.filter(([x, , zz]) => vomTurm(x, zz) < RINGE[0])], 60);
  pflanze(ringe[1], baeume.filter(([x, , zz]) => vomTurm(x, zz) >= RINGE[0]), 160);
  const bauten = [...ringe, huegel(), baueWahrzeichen(), nah], unten = [...boden(), teiche()];
  g.add(...unten, ...bauten);
  // Die Sonne wirft Schatten in die Straßen. Gerechnet wird das nur, wenn sich etwas ändert (schatten.js)
  for (const o of [...unten, ...bauten]) o.traverse((x) => { x.receiveShadow = true; });
  for (const o of bauten) o.traverse((x) => { x.userData.wirftWeit = true; });
  return {
    gruppe: g, laub: gruen.zeige,
    // hoch: so weit oben ist das Auge
    zeige(hoch) { ringe.forEach((r, i) => { r.visible = hoch > AB[i]; }); },
  };
}
