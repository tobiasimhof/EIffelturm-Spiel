// SKIZZE zum Blick über Paris, wird vom Spiel nicht geladen. Hieraus entstand plan-blick-ueber-paris.jpg.
// So kam sie ins Bild: als src/welt3d/paris.js, in umgebung.js nach haeuser() mit baueParis(fassade()) einhängen, den Boden „fern“ und die alte Brücke weglassen,
// die hinteren Häuserreihen auf 42 Einheiten links und rechts der Turmmitte öffnen, Wasser und Ufermauern 800 lang.
// Himmel 420 weit, Wolken weiter weg und größer, Dunst von 70 bis 390 (welt.js), Kamera bis 700 (kamera.js).

import * as THREE from 'three';
import { TURM_MITTE as M } from '../daten/baustelle.js';
import { kasten, rolle, brocken, kugel, verschmelze, stoff, zufallsquelle } from './formen.js';

export const RAND = 420; // so weit reicht der Boden
const STADT = 315, UFER = -62;
const TROCA = { x: M.x, z: -136, y: 4 }, HUEGEL = { x: 152, z: -128, r: 50, h: 25 }, STATUE = { x: -60, z: UFER };
const imKasten = (x, z, [a, b, c, d]) => x > a && x < b && z > c && z < d;
const FREI = [
  [-1000, 1000, UFER - 11.5, UFER + 11.5], // Seine und Uferallee
  [-33, 61, -52, 36], // rund um die Baustelle
  [M.x - 27, M.x + 27, 30, 158], // Marsfeld
  [M.x - 40, M.x + 40, -152, -70], // Trocadéro mit Garten
];
const frei = (x, z) => FREI.some((k) => imKasten(x, z, k)) || Math.hypot(x - HUEGEL.x, z - HUEGEL.z) < HUEGEL.r * 0.5;
const hoehe = (x, z) => { const d = Math.hypot(x - HUEGEL.x, z - HUEGEL.z) / HUEGEL.r * 1.4 - 0.4; return d <= 0 ? HUEGEL.h : d >= 1 ? 0 : HUEGEL.h * (0.5 + 0.5 * Math.cos(d * Math.PI)); };

function bodenbild() {
  const px = 2048, b = document.createElement('canvas'); b.width = b.height = px;
  const c = b.getContext('2d'), k = px / (2 * RAND), X = (x) => (x - M.x + RAND) * k, Z = (z) => (z - M.z + RAND) * k;
  const kiste = (f, [a, e, u, o]) => { c.fillStyle = f; c.fillRect(X(a), Z(u), (e - a) * k, (o - u) * k); };
  c.fillStyle = '#c9bd9f'; c.fillRect(0, 0, px, px);
  kiste('#93b45f', [-40, 64, -52, 36]); kiste('#d9cba6', [M.x - 27, M.x + 27, 30, 158]);
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) kiste('#93b45f', [M.x + (s < 0 ? -23 : 5), M.x + (s < 0 ? -5 : 23), 38 + i * 30, 63 + i * 30]);
  kiste('#d9cba6', [M.x - 40, M.x + 40, -152, -70]); kiste('#5f98ab', [-1000, 1000, UFER - 6.5, UFER + 6.5]);
  const t = new THREE.CanvasTexture(b); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  const o = new THREE.Mesh(new THREE.CircleGeometry(RAND, 64).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: t, roughness: 1 }));
  o.position.set(M.x, -0.06, M.z);
  return o;
}

// Häuserblöcke mit Innenhof, in Vierteln mit eigener Ausrichtung. Dazwischen Boulevards mit Bäumen
function stadt(bild) {
  const z = zufallsquelle(77), viertel = [], baeume = [];
  for (let i = -5; i <= 5; i++) for (let j = -5; j <= 5; j++) viertel.push({ x: M.x + (i + (z() - 0.5) * 0.75) * 70, z: M.z + (j + (z() - 0.5) * 0.75) * 70, w: z() * Math.PI / 2 });
  // Am Ufer liegen die Straßen gerade zum Fluss
  for (const v of viertel) if (Math.abs(v.z - UFER) < 45) v.w = (z() - 0.5) * 0.12;
  const nah = (x, zz) => { let a = null, da = 1e9, db = 1e9; for (const v of viertel) { const d = Math.hypot(v.x - x, v.z - zz); if (d < da) { db = da; da = d; a = v; } else if (d < db) db = d; } return [a, db - da]; };
  const sektoren = Array.from({ length: 12 }, () => ({ wand: [], wuv: [], wn: [], wc: [], dach: [], dn: [], dc: [] }));
  const putz = ['#f0e2c4', '#ead7b8', '#f4ead2', '#e6cdb0', '#efdcc6'].map((f) => new THREE.Color(f)), blei = ['#74808f', '#67727f', '#7d8794', '#6d7683'].map((f) => new THREE.Color(f)), kamin = new THREE.Color('#b9694d');
  const e1 = new THREE.Vector3(), e2 = new THREE.Vector3(), n = new THREE.Vector3();
  const flaeche = (P, N, C, p, f, uv, UV) => { e1.subVectors(p[1], p[0]); e2.subVectors(p[2], p[0]); n.crossVectors(e1, e2).normalize(); for (const i of [0, 1, 2, 0, 2, 3]) { P.push(p[i].x, p[i].y, p[i].z); N.push(n.x, n.y, n.z); C.push(f.r, f.g, f.b); if (uv) UV.push(...uv[i]); } };
  const v3 = (x, y, zz) => new THREE.Vector3(x, y, zz);
  let zahl = 0;
  const block = (cx, cz, w, b, t) => {
    const g = hoehe(cx, cz), co = Math.cos(w), si = Math.sin(w), d = Math.hypot(cx - M.x, cz - M.z);
    const s = sektoren[Math.floor(((Math.atan2(cz - M.z, cx - M.x) / (2 * Math.PI) + 1) % 1) * 12)];
    const h = 5 + z() * 1.7, f = putz[Math.floor(z() * 5)].clone().multiplyScalar(0.94 + z() * 0.1), r = blei[Math.floor(z() * 4)];
    const ring = (ein, y) => [[-1, 1], [1, 1], [1, -1], [-1, -1]].map(([a, c]) => { const x = a * (b / 2 - ein), q = c * (t / 2 - ein); return v3(cx + x * co + q * si, g + y, cz - x * si + q * co); });
    const hof = Math.min(b, t) > 8.5, A = ring(0, -4 * (g > 0)), B = ring(0, h), D = ring(0.8, h + 1.5), E = ring(hof ? 3.1 : Math.min(b, t) * 0.36, h + 1.85), F = hof ? ring(3.1, 0) : null;
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4, l = (i % 2 ? t : b) / 5.9;
      flaeche(s.wand, s.wn, s.wc, [A[i], A[j], B[j], B[i]], f, [[0, 0], [l, 0], [l, 1], [0, 1]], s.wuv);
      flaeche(s.dach, s.dn, s.dc, [B[i], B[j], D[j], D[i]], r);
      flaeche(s.dach, s.dn, s.dc, [D[i], D[j], E[j], E[i]], r.clone().multiplyScalar(1.12));
      if (hof) flaeche(s.dach, s.dn, s.dc, [F[j], F[i], E[i], E[j]], f.clone().multiplyScalar(0.62));
      if (d < 210) for (let q = 0.5; q < l; q += d < 130 ? 1 : 2) { // Schornsteine
        const m = B[i].clone().lerp(B[j], q / l).lerp(v3(cx, g + h, cz), 0.16), y1 = g + h + 1, y2 = g + h + 2.9 + z() * 0.5, u = 0.3, o = 0.62;
        const K = [[-1, 1], [1, 1], [1, -1], [-1, -1]].map(([a, c]) => [m.x + a * u * co + c * o * si, m.z - a * u * si + c * o * co]);
        for (let k = 0; k < 4; k++) { const k2 = (k + 1) % 4; flaeche(s.dach, s.dn, s.dc, [v3(K[k][0], y1, K[k][1]), v3(K[k2][0], y1, K[k2][1]), v3(K[k2][0], y2, K[k2][1]), v3(K[k][0], y2, K[k][1])], kamin); }
        flaeche(s.dach, s.dn, s.dc, K.map(([x, q2]) => v3(x, y2, q2)), kamin);
      }
    }
    if (!hof) flaeche(s.dach, s.dn, s.dc, E, r.clone().multiplyScalar(1.12));
    zahl++;
  };
  for (const v of viertel) {
    const B = 15 + z() * 4, T = 11.5 + z() * 2.5, S = 2.6, co = Math.cos(v.w), si = Math.sin(v.w);
    const passt = (x, q, b, t) => { for (const [a, c] of [[0, 0], [-1, -1], [1, -1], [1, 1], [-1, 1]]) { const lx = x + (a * b) / 2, lz = q + (c * t) / 2, X = v.x + lx * co + lz * si, Z = v.z - lx * si + lz * co; if (frei(X, Z) || Math.hypot(X - M.x, Z - M.z) > STADT) return 'frei'; const [wer, luft] = nah(X, Z); if (wer !== v || luft < 3.4) return 'strasse'; } return null; };
    for (let i = -7; i <= 7; i++) for (let j = -9; j <= 9; j++) {
      const x = i * (B + S), q = j * (T + S), ort = (lx, lz) => [v.x + lx * co + lz * si, v.z - lx * si + lz * co];
      if (!passt(x, q, B, T)) { block(...ort(x, q), v.w, B, T); continue; }
      for (const [a, c] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
        const lx = x + (a * B) / 4, lz = q + (c * T) / 4, warum = passt(lx, lz, B / 2, T / 2);
        if (!warum) block(...ort(lx, lz), v.w, B / 2, T / 2);
        else if (warum === 'strasse' && !passt(lx, lz, 0.1, 0.1) && z() < 0.8) { const [X, Z] = ort(lx, lz); baeume.push([X, hoehe(X, Z), Z, 1.5 + z()]); }
      }
    }
  }
  const geo = (p, nn, c, uv) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nn, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); if (uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); return g; };
  const mw = new THREE.MeshStandardMaterial({ map: bild, vertexColors: true, roughness: 1 }), md = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 });
  const aus = sektoren.flatMap((s) => (s.wand.length ? [new THREE.Mesh(geo(s.wand, s.wn, s.wc, s.wuv), mw), new THREE.Mesh(geo(s.dach, s.dn, s.dc), md)] : []));
  return { aus, baeume, zahl };
}

function huegel() {
  const g = new THREE.CircleGeometry(HUEGEL.r, 40, 0, Math.PI * 2).rotateX(-Math.PI / 2), p = [], ringe = 10, ecken = 36, idx = [];
  for (let i = 0; i <= ringe; i++) for (let k = 0; k < ecken; k++) { const r = (i / ringe) * HUEGEL.r, w = (k / ecken) * Math.PI * 2, x = HUEGEL.x + Math.cos(w) * r, z = HUEGEL.z + Math.sin(w) * r; p.push(x, hoehe(x, z) - 0.05, z); }
  for (let i = 0; i < ringe; i++) for (let k = 0; k < ecken; k++) { const a = i * ecken + k, b = i * ecken + ((k + 1) % ecken), c = a + ecken, d = b + ecken; idx.push(a, b, c, b, d, c); }
  const h = new THREE.BufferGeometry(); h.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); h.setIndex(idx); h.computeVertexNormals(); g.dispose();
  return new THREE.Mesh(h, new THREE.MeshStandardMaterial({ color: '#9db36c', roughness: 1 }));
}

const HELL = '#ead9b4', BAND = '#d2a77c', DUNKEL = '#6d6258', KUPPEL = '#7f8a92', GOLD = '#d9b45c';
function trocadero() {
  const t = [], { y } = TROCA, k = (b, h, d, f, x, yy, z, r = 0) => t.push({ g: kasten(b, h, d), f, m: 'glatt', p: [x, yy + h / 2, z], r: [0, r, 0] });
  const zyl = (r, h, f, x, yy, z, r2 = r, e = 24) => t.push({ g: rolle(r, h, e, r2), f, m: 'glatt', p: [x, yy + h / 2, z] });
  // Terrasse und Garten, der zum Ufer hin abfällt
  k(80, y, 28, '#d8c8a2', 0, 0, -2);
  t.push({ g: kasten(70, 0.3, 46), f: '#93b45f', m: 'glatt', p: [0, y / 2 - 0.1, 35], r: [Math.atan2(y, 46), 0, 0] });
  for (const x of [-14, 14]) t.push({ g: kasten(3, 0.3, 46), f: '#e0d2ae', m: 'glatt', p: [x, y / 2 + 0.02, 35], r: [Math.atan2(y, 46), 0, 0] });
  // Wasserspiele: Stufen bis zum großen Becken
  for (let i = 0; i < 6; i++) { const yy = y - 0.1 - i * 0.62, z = 14 + i * 5.2; k(9.4, 0.8, 5.4, '#e8dcbc', 0, yy - 0.45, z); k(7.6, 0.1, 4.8, '#8fc3d2', 0, yy + 0.33, z); }
  zyl(8, 0.5, '#e8dcbc', 0, 0.2, 49); zyl(7.2, 0.12, '#8fc3d2', 0, 0.68, 49);
  // Rundbau
  zyl(11, 9.5, HELL, 0, y, 0); zyl(11.35, 0.5, BAND, 0, y + 4.4, 0); zyl(11.5, 0.7, HELL, 0, y + 9.2, 0); zyl(9.6, 2.2, BAND, 0, y + 9.6, 0); zyl(10, 3.4, KUPPEL, 0, y + 11.8, 0, 2.6); zyl(2.2, 1.6, HELL, 0, y + 15, 0, 2.2, 12); zyl(2.5, 1.6, KUPPEL, 0, y + 16.6, 0, 0.2, 12);
  for (let i = 0; i < 9; i++) { const w = ((i - 4) / 9) * Math.PI * 0.96, x = Math.sin(w) * 11.05, z = Math.cos(w) * 11.05; for (const [yy, h] of [[0.6, 3.3], [5.3, 3.2]]) k(1.9, h, 0.3, DUNKEL, x, y + yy, z, w); }
  // Zwei hohe Türme
  for (const s of [-1, 1]) {
    const x = s * 13.4;
    k(4.2, 23, 4.2, HELL, x, y, -3); for (const h of [6, 12, 18]) k(4.5, 0.5, 4.5, BAND, x, y + h, -3);
    for (const h of [7.4, 13.4]) for (const [dx, dz, b, d] of [[0, 2.15, 1.1, 0.1], [2.15, 0, 0.1, 1.1], [-2.15, 0, 0.1, 1.1]]) k(b, 3.2, d, DUNKEL, x + dx, y + h, -3 + dz);
    for (const [dx, dz, b, d] of [[-0.9, 2.15, 0.9, 0.1], [0.9, 2.15, 0.9, 0.1], [2.15, 0, 0.1, 2.6], [-2.15, 0, 0.1, 2.6]]) k(b, 3, d, DUNKEL, x + dx, y + 19.2, -3 + dz);
    k(4.9, 0.6, 4.9, HELL, x, y + 23, -3); zyl(1.9, 1.7, HELL, x, y + 23.6, -3, 1.9, 8); zyl(2.2, 2.6, GOLD, x, y + 25.3, -3, 0.15, 8);
  }
  // Zwei Flügel, die sich zum Fluss hin biegen
  for (const s of [-1, 1]) for (let i = 0; i < 9; i++) {
    const w = 0.08 + i * 0.145, R = 27, x = s * (15 + Math.sin(w) * R * 0.86), z = -3 + (1 - Math.cos(w)) * R, r = -s * w * 1.02, ende = i === 8;
    k(4.3, ende ? 6.6 : 4.8, 4.4, HELL, x, y, z, r); k(4.5, 0.4, 4.7, BAND, x, y + (ende ? 6.6 : 4.8), z, r); k(3.9, 0.9, 3, KUPPEL, x, y + (ende ? 7 : 5.2), z, r);
    for (const q of [-1.1, 1.1]) k(1.2, 3.2, 0.3, DUNKEL, x + Math.cos(r) * q + Math.sin(r) * 2.1, y + 0.6, z - Math.sin(r) * q + Math.cos(r) * 2.1, r);
  }
  const o = new THREE.Mesh(verschmelze(t), stoff); o.position.set(TROCA.x, 0, TROCA.z); return o;
}

function sacreCoeur() {
  const t = [], W = '#f6f0e2', S = '#ddd2bd', H = '#a9764c', k = (b, h, d, f, x, y, z, r = [0, 0, 0]) => t.push({ g: kasten(b, h, d), f, m: 'glatt', p: [x, y + h / 2, z], r });
  const zyl = (r, h, f, x, y, z, r2 = r, e = 12) => t.push({ g: rolle(r, h, e, r2), f, m: 'glatt', p: [x, y + h / 2, z] });
  k(24, 4, 26, S, 0, -3.4, 0); k(14, 9, 18, W, 0, 0.6, 0); k(18, 7.5, 9, W, 0, 0.6, 0); k(10, 6, 3, W, 0, 0.6, 10); k(14.6, 0.5, 18.6, S, 0, 9.4, 0);
  for (const x of [-3, 0, 3]) k(1.9, 3.8, 0.3, DUNKEL, x, 0.8, 11.5);
  for (const x of [-4.4, -1.5, 1.5, 4.4]) k(1.2, 3.2, 0.3, DUNKEL, x, 5.2, 9.05);
  for (const s of [-1, 1]) for (const z of [-3, 0, 3]) k(0.3, 3.4, 1.3, DUNKEL, s * 9.05, 2.6, z);
  // Nur angefangen: vier Stümpfe und der Ring für die große Kuppel
  for (const x of [-5, 5]) for (const z of [-5.6, 5.6]) { zyl(1.9, 1.6 + (x > 0 ? 1 : 0), W, x, 9.8, z); }
  zyl(4.6, 3.2, W, 0, 9.8, 0, 4.6, 18); zyl(4.8, 0.4, S, 0, 12.6, 0, 4.8, 18);
  // Gerüst
  for (const y of [4, 8, 12, 16, 20]) for (const s of [-1, 1]) { k(y > 9 ? 12.5 : 0.01, 0.35, 0.35, H, 0, y, s * 6.1); k(0.35, 0.35, 12.5, H, s * 6.1, y > 9 ? y : 12, 0); }
  for (const x of [-6.1, -2, 2, 6.1]) for (const z of [-6.1, 6.1]) { k(0.38, 11.6, 0.38, H, x, 9.6, z); k(0.38, 11.6, 0.38, H, z, 9.6, x); }
  for (const s of [-1, 1]) for (const q of [-1, 1]) { k(0.28, 9.2, 0.28, H, q * 3, 11.2, s * 6.15, [0, 0, q * 0.72]); k(0.28, 9.2, 0.28, H, s * 6.15, 11.2, q * 3, [q * -0.72, 0, 0]); }
  k(12.6, 0.2, 2, '#c08a4e', 0, 16.3, 5.4); k(2, 0.2, 12.6, '#c08a4e', 5.4, 12.3, 0);
  // Der Kran oben drauf
  k(0.6, 8, 0.6, H, -2, 20.4, 0); k(11, 0.5, 0.5, H, 1.6, 27.2, 0, [0, 0, 0.16]); k(0.12, 7, 0.12, '#3a3944', 6.4, 20.8, 0); k(1.5, 1.1, 1.5, W, 6.4, 19.8, 0);
  const o = new THREE.Mesh(verschmelze(t), stoff); o.position.set(HUEGEL.x, HUEGEL.h - 0.4, HUEGEL.z); o.rotation.y = Math.atan2(M.x - HUEGEL.x, M.z - HUEGEL.z) + 0.35; return o;
}

function statue() {
  const t = [], G = '#86b7a2', G2 = '#74a591', add = (g, f, p, r = [0, 0, 0], s = 1) => t.push({ g, f, m: 'glatt', p, r, s });
  // Die Insel, lang und schmal wie ein Schiff
  add(kasten(46, 0.9, 3.4), '#d9cdb4', [-14, 0.3, 0]); add(kasten(45, 0.16, 2.6), '#93b45f', [-14.4, 0.8, 0]); add(rolle(1.7, 0.9, 12), '#d9cdb4', [9, 0.3, 0]);
  const X = 7.2;
  add(kasten(3, 0.8, 3), '#e6dcc6', [X, 1.1, 0]); add(kasten(2.1, 3, 2.1), '#efe5cf', [X, 2.9, 0]); add(kasten(2.5, 0.4, 2.5), '#e6dcc6', [X, 4.5, 0]);
  const y = 4.7;
  add(rolle(1, 2.6, 9, 0.72), G, [X, y + 1.3, 0]); add(rolle(0.72, 1.7, 9, 0.6), G2, [X, y + 3.3, 0]); add(rolle(0.62, 0.5, 9, 0.24), G, [X, y + 4.35, 0]);
  for (let i = 0; i < 7; i++) { const w = (i / 7) * Math.PI * 2; add(kasten(0.16, 2.9, 0.16), G2, [X + Math.cos(w) * 0.86, y + 1.5, Math.sin(w) * 0.86], [0, -w, 0.09]); }
  add(kugel(0.42), G, [X, y + 4.9, 0], [0, 0, 0], [0.95, 1.15, 0.95]);
  for (let i = 0; i < 7; i++) { const w = ((i - 3) / 6) * 2.5; add(rolle(0.07, 0.75, 4, 0.01), G2, [X, y + 5.35 + Math.cos(w) * 0.3, Math.sin(w) * 0.6], [w, 0, 0]); }
  add(rolle(0.24, 2.2, 7, 0.17), G, [X, y + 5.05, 0.95], [0.32, 0, 0]); add(rolle(0.12, 0.6, 8, 0.3), G2, [X, y + 6.35, 1.3]); add(rolle(0.24, 0.6, 7, 0.02), '#f0c25a', [X, y + 6.9, 1.3]);
  add(rolle(0.22, 1.4, 7), G, [X + 0.35, y + 3.6, -0.75], [0, 0, -0.9]); add(kasten(0.22, 1.2, 0.8), G2, [X + 0.8, y + 3.4, -0.75], [0, 0, 0.2]);
  const o = new THREE.Mesh(verschmelze(t), stoff); o.position.set(STATUE.x, 0, STATUE.z); return o;
}

function bruecke(x, breit = 4.6) {
  const t = [];
  for (const z of [4, 0, -4]) t.push({ g: kasten(breit + 0.2, 1.4, 0.9), f: '#cdbfa3', p: [x, 0.6, UFER + z] });
  t.push({ g: kasten(breit, 0.4, 15), f: '#dccfb4', p: [x, 1.35, UFER] });
  for (const s of [-1, 1]) t.push({ g: kasten(0.2, 0.45, 15), f: '#e6dcc6', p: [x + (s * breit) / 2, 1.75, UFER] });
  return t;
}

export function baueParis(bild) {
  const g = new THREE.Group(), z = zufallsquelle(5), { aus, baeume, zahl } = stadt(bild);
  for (let i = 0; i < 26; i++) for (const q of [-25.6, -3.9, 3.9, 25.6]) baeume.push([M.x + q + z() * 0.4, 0, 37 + i * 4.6, 1.5 + z() * 0.4]);
  for (const s of [-1, 1]) for (let i = 0; i < 46; i++) { const q = z(); baeume.push([M.x + s * (17 + z() * 18), (1 - q) * TROCA.y, -115 + q * 42, 1.2 + z() * 0.9]); }
  for (const s of [-1, 1]) for (let i = 0; i < 42; i++) for (const zz of [UFER - 9.3, UFER + 9]) { const x = M.x + s * (68 + i * 4.4); baeume.push([x, 0, zz + z() * 0.5, 1.7 + z() * 0.5]); }
  for (let i = 0; i < 12; i++) baeume.push([STATUE.x - 34 + i * 3, 0.9, UFER, 1 + z() * 0.3]);
  const netz = new THREE.InstancedMesh(brocken(1), new THREE.MeshStandardMaterial({ roughness: 1, flatShading: true }), baeume.length), m = new THREE.Matrix4(), c = new THREE.Color(), dreh = new THREE.Quaternion(), oben = new THREE.Vector3(0, 1, 0);
  baeume.forEach(([x, y, zz, s], i) => { netz.setMatrixAt(i, m.compose(new THREE.Vector3(x, y + s * 1.25, zz), dreh.setFromAxisAngle(oben, z() * 6), new THREE.Vector3(s, s * 1.3, s))); netz.setColorAt(i, c.set(['#6f9f4a', '#7ba856', '#648f42', '#86ad58'][Math.floor(z() * 4)])); });
  g.add(bodenbild(), ...aus, huegel(), trocadero(), sacreCoeur(), statue(), netz, new THREE.Mesh(verschmelze([...bruecke(M.x, 6), ...bruecke(-96), ...bruecke(98), ...bruecke(170)]), stoff));
  console.info(`Paris: ${zahl} Blöcke, ${baeume.length} Bäume`);
  return g;
}
