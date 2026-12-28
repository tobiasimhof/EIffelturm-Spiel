// Pariser Häuser. Die Fassaden malt das Spiel beim Start selbst: vier verschiedene nebeneinander, mit Fenstern, Läden, Balkonen und Geschäften im Erdgeschoss.
//
// Für die Stadt (paris.js) ist alles nur gemalt. Rund um die Baustelle steht davor echte Tiefe: Rahmen, Fensterläden, Balkone mit Gittern, Markisen,
// Gauben und Schornsteine. Dafür gibt es das Bild ein zweites Mal, ohne das, was schon gebaut ist. Beide Fassungen folgen demselben PLAN.

import * as THREE from 'three';
import { zufallsquelle } from './formen.js';
import { mitSchatten } from './schatten.js';

export const BREIT = 5.9, TIEF = 5; // so groß ist ein Haus
const HOCH = 6; // dafür sind die Teile gebaut, gestreckt wird danach

// Alles in Anteilen der Fassade. spalten: Mitte der Fenster, fb: halbe Breite. balkon: 'ganz' über das Haus oder 'je' Fenster, je Stockwerk (1 bis 3)
const PLAN = [
  { spalten: [0.18, 0.5, 0.82], fb: 0.068, laeden: '#dfe3df', balkon: { 1: 'ganz' }, laden: { farbe: '#7c2f2a', text: 'CAFÉ', markise: ['#b9473a', '#f2e6cf'] } },
  { spalten: [0.135, 0.378, 0.622, 0.865], fb: 0.056, laeden: null, balkon: { 1: 'ganz', 3: 'ganz' }, laden: { farbe: '#27466b', text: 'BOULANGERIE', markise: null } },
  { spalten: [0.2, 0.5, 0.8], fb: 0.072, laeden: '#7f9a86', balkon: { 1: 'je', 2: 'je' }, laden: null },
  { spalten: [0.135, 0.378, 0.622, 0.865], fb: 0.054, laeden: '#9fb0bd', balkon: { 3: 'ganz' }, laden: { farbe: '#2f5540', text: 'LIBRAIRIE', markise: ['#4f7d5b', '#f2e6cf'] } },
];
const STOCK = [0, 0.27, 0.53, 0.78, 1]; // Böden der vier Stockwerke
// Unter- und Oberkante der Fenster in einem Stockwerk
const fenster = (s) => [STOCK[s] + 0.022, STOCK[s] + (s === 3 ? 0.172 : 0.205)];

// ---------- Das Bild. Oben die Fassaden, darunter das Dach mit Gauben, ganz unten Balkongitter und eine weiße Stelle ----------

const PB = 2048, PH = 1024, JE = PB / 4, FH = 736, DACH = [748, 900], GITTER = [916, 1008];
const v = (y) => 1 - y / PH;
export const BILD = { je: 0.25, fassade: [v(FH - 2), v(2)], dach: [v(DACH[1]), v(DACH[0])], gitter: [v(GITTER[1]), v(GITTER[0])], glatt: [1990 / PB, v(962)], lamellen: [(PB - 236) / PB, v(1006), (PB - 136) / PB, v(918)] };

// echt: ohne das, was rund um die Baustelle gebaut ist
function male(echt) {
  const b = document.createElement('canvas'), z = zufallsquelle(1889);
  b.width = PB; b.height = PH;
  const c = b.getContext('2d');
  const kiste = (f, x, y, w, h) => { c.fillStyle = f; c.fillRect(x, y, w, h); };
  const verlauf = (x, y, h, ...farben) => { const g = c.createLinearGradient(x, y, x, y + h); farben.forEach((f, i) => g.addColorStop(i / (farben.length - 1), f)); return g; };
  kiste('#f7f3ea', 0, 0, PB, FH + 6);

  // Eine Scheibe mit Sprossen, Vorhängen und etwas Himmel darin. x, y: links oben
  const scheibe = (x, y, w, h, reihen = 3) => {
    kiste(verlauf(x, y, h, '#7f97a8', '#45586a', '#2f3b49'), x, y, w, h);
    c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip();
    c.fillStyle = 'rgba(214,232,242,.20)'; c.beginPath(); c.moveTo(x, y + h * 0.5); c.lineTo(x + w, y + h * 0.12); c.lineTo(x + w, y + h * 0.34); c.lineTo(x, y + h * 0.72); c.fill();
    if (z() < 0.72) for (const s of [0, 1]) { // Vorhänge
      const weit = w * (0.16 + z() * 0.14), g = c.createLinearGradient(s ? x + w : x, 0, s ? x + w - weit : x + weit, 0);
      g.addColorStop(0, 'rgba(246,238,220,.85)'); g.addColorStop(1, 'rgba(226,214,190,.5)'); kiste(g, s ? x + w - weit : x, y, weit, h);
    }
    c.restore();
    const holz = '#ece6d8';
    kiste(holz, x + w / 2 - 2.5, y, 5, h);
    for (let i = 1; i < reihen; i++) kiste(holz, x, y + (h * i) / reihen - 1.5, w, 3);
    c.strokeStyle = holz; c.lineWidth = 4; c.strokeRect(x + 2, y + 2, w - 4, h - 4);
    kiste(verlauf(x, y, 14, 'rgba(20,16,20,.55)', 'rgba(20,16,20,0)'), x, y, w, 14); // Schatten vom Sturz
    kiste('rgba(20,16,20,.22)', x, y, 5, h);
  };
  const lamellen = (f, x, y, w, h) => { kiste(f, x, y, w, h); for (let i = y + 5; i < y + h - 4; i += 5) kiste('rgba(30,34,40,.28)', x + 4, i, w - 8, 2); c.strokeStyle = 'rgba(30,34,40,.35)'; c.lineWidth = 1.5; c.strokeRect(x + 0.75, y + 0.75, w - 1.5, h - 1.5); };
  // Schmiedeeisen: Stäbe, Kreise und Bögen
  const gitter = (x, y, w, h, dick = 1) => {
    c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip();
    c.strokeStyle = c.fillStyle = '#2d2b32';
    const n = Math.max(2, Math.round(w / (h * 0.62))), je = w / n;
    c.fillRect(x, y, w, h * 0.1 * dick); c.fillRect(x, y + h * 0.86, w, h * 0.08 * dick); c.fillRect(x, y + h * 0.24, w, h * 0.05 * dick);
    for (let i = 0; i <= n; i++) c.fillRect(x + i * je - h * 0.035 * dick, y, h * 0.07 * dick, h);
    c.lineWidth = h * 0.055 * dick;
    for (let i = 0; i < n; i++) { const m = x + (i + 0.5) * je; c.beginPath(); c.ellipse(m, y + h * 0.57, je * 0.3, h * 0.24, 0, 0, 7); c.stroke(); c.beginPath(); c.arc(m, y + h * 0.57, h * 0.075, 0, 7); c.fill(); c.beginPath(); c.moveTo(m, y + h * 0.27); c.lineTo(m, y + h * 0.88); c.stroke(); }
    c.restore();
  };

  PLAN.forEach((p, nr) => {
    const ox = nr * JE, X = (u) => ox + u * JE, Y = (w) => FH * (1 - w);
    c.save(); c.beginPath(); c.rect(ox, 0, JE, FH + 6); c.clip();
    // Putz und Steinfugen, das Erdgeschoss mit tiefen Rillen
    for (let i = 0; i < 90; i++) { c.fillStyle = z() < 0.6 ? 'rgba(150,120,88,.05)' : 'rgba(255,255,255,.12)'; c.beginPath(); c.ellipse(ox + z() * JE, z() * FH, 14 + z() * 50, 10 + z() * 40, z() * 3, 0, 7); c.fill(); }
    for (let y = 0; y < Y(STOCK[1]); y += 17) { kiste('rgba(120,95,70,.10)', ox, y, JE, 1.5); for (let x = ((y / 17) % 2) * 24; x < JE; x += 48) kiste('rgba(120,95,70,.07)', ox + x, y, 1.5, 17); }
    for (let y = Y(STOCK[1]); y < FH; y += 22) { kiste('rgba(90,68,48,.32)', ox, y, JE, 3); kiste('rgba(255,255,255,.35)', ox, y + 3, JE, 1.5); }
    // Ecksteine und die Naht zum Nachbarn
    for (const x of [0, JE - 20]) for (let y = 0, i = 0; y < Y(STOCK[1]); y += 24, i++) { kiste(i % 2 ? 'rgba(255,255,255,.35)' : 'rgba(255,255,255,.2)', ox + x, y + 1, 20, 21); kiste('rgba(120,95,70,.16)', ox + x, y + 22, 20, 2); }
    kiste('rgba(70,52,40,.35)', ox, 0, 2, FH + 6); kiste('rgba(70,52,40,.35)', ox + JE - 2, 0, 2, FH + 6);
    // Fenster
    for (const s of [1, 2, 3]) {
      const [u, o] = fenster(s);
      for (const m of p.spalten) {
        const x = X(m - p.fb), w = 2 * p.fb * JE, y = Y(o), h = Y(u) - Y(o);
        kiste('rgba(110,86,64,.28)', x - 9, y - 11, w + 18, h + 13); // Rahmen mit Schatten
        kiste('#fffaf0', x - 7, y - 9, w + 14, h + 9);
        scheibe(x, y, w, h);
        kiste('#fffaf0', x - 11, y - 15, w + 22, 7); kiste('rgba(80,60,44,.35)', x - 11, y - 8, w + 22, 3); // Sturz
        kiste('rgba(110,86,64,.10)', x + 2, y + h + 4, w - 4, 34); // Regenspuren
        if (!echt) {
          if (p.laeden) for (const [a, d] of [[x - 7 - w * 0.44, 0], [x + w + 7, 0]]) lamellen(p.laeden, a, y - 2, w * 0.44, h + 2);
          if (p.balkon[s] === 'je') { gitter(x - 10, y + h * 0.62, w + 20, h * 0.36); kiste('#e8dfcf', x - 13, y + h * 0.98, w + 26, 6); }
          else if (!p.balkon[s]) kiste('#fffaf0', x - 10, y + h, w + 20, 6);
        }
      }
      if (!echt && p.balkon[s] === 'ganz') { gitter(ox + 14, Y(u) - (Y(u) - Y(o)) * 0.4, JE - 28, (Y(u) - Y(o)) * 0.38); kiste('#f3ecdf', ox + 8, Y(u) - 3, JE - 16, 8); kiste(verlauf(0, Y(u) + 5, 16, 'rgba(50,36,28,.5)', 'rgba(50,36,28,0)'), ox + 8, Y(u) + 5, JE - 16, 16); }
    }
    // Gesimse
    for (const s of [1, 2, 3]) { const y = Y(STOCK[s]); kiste('#fffaf0', ox, y - 8, JE, 8); kiste(verlauf(0, y, 13, 'rgba(70,50,38,.45)', 'rgba(70,50,38,0)'), ox, y, JE, 13); }
    kiste('#fffaf0', ox, 0, JE, 13); kiste(verlauf(0, 13, 18, 'rgba(60,44,34,.5)', 'rgba(60,44,34,0)'), ox, 13, JE, 18);
    // Erdgeschoss
    const eu = Y(STOCK[1]), l = p.laden;
    if (l) {
      kiste(l.farbe, ox + 22, eu + 16, JE - 44, FH - eu - 10);
      kiste('rgba(255,255,255,.10)', ox + 22, eu + 16, JE - 44, 3); kiste('rgba(0,0,0,.25)', ox + 22, eu + 50, JE - 44, 4);
      c.fillStyle = '#ecc766'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '700 28px "Zilla Slab", Georgia, serif'; c.letterSpacing = '5px'; c.fillText(l.text, ox + JE / 2, eu + 34); c.letterSpacing = '0px';
      const n = 4, je = (JE - 60) / n, tuer = nr === 1 ? 1 : 2;
      for (let i = 0; i < n; i++) {
        const x = ox + 30 + i * je + 5, y = eu + 62, w = je - 10, h = FH - y - (i === tuer ? 0 : 30);
        scheibe(x, y, w, h, i === tuer ? 4 : 2);
        kiste(l.farbe, x + w / 2 - 3, y, 6, i === tuer ? h : 0);
        if (i !== tuer) { kiste('rgba(255,226,160,.18)', x + 4, y + h * 0.4, w - 8, h * 0.6); for (let k = 0; k < 7; k++) kiste(['#d8a35a', '#b9643f', '#e6d6b0', '#7a5a45', '#8fa06a'][Math.floor(z() * 5)], x + 8 + (k * (w - 18)) / 7, y + h - 10 - z() * 14, 9, 14); kiste('rgba(255,255,255,.12)', x, FH - 25, w, 2); }
      }
      if (!echt && l.markise) { const y = eu + 54; for (let i = 0; i < 24; i++) kiste(l.markise[i % 2], ox + 24 + i * ((JE - 48) / 24), y, (JE - 48) / 24 + 0.5, 34); kiste('rgba(0,0,0,.3)', ox + 24, y + 34, JE - 48, 8); }
    } else {
      // Ein Tor mit Bogen in der Mitte, Fenster daneben
      for (const m of [0.2, 0.8]) { const x = X(m - 0.08), w = 0.16 * JE, y = eu + 34, h = 110; kiste('#fffaf0', x - 8, y - 8, w + 16, h + 14); scheibe(x, y, w, h, 3); kiste('rgba(45,43,50,.9)', x, y + h - 34, w, 3); for (let i = 0; i < 9; i++) kiste('rgba(45,43,50,.9)', x + 3 + (i * (w - 8)) / 8, y + h - 34, 2.5, 34); }
      const m = X(0.5), w = 58, y = eu + 40;
      for (const [d, f] of [[14, '#fffaf0'], [2, '#241c1c'], [0, '#4d3527']]) { c.fillStyle = f; c.beginPath(); c.moveTo(m - w - d, FH + 6); c.lineTo(m - w - d, y + w); c.arc(m, y + w, w + d, Math.PI, 0); c.lineTo(m + w + d, FH + 6); c.fill(); }
      for (const s of [-1, 1]) for (const [a, h] of [[y + w + 8, 44], [y + w + 60, 40]]) { c.strokeStyle = 'rgba(20,12,8,.6)'; c.lineWidth = 3; c.strokeRect(m + (s < 0 ? -w + 9 : 8), a, w - 17, h); c.strokeStyle = 'rgba(255,220,180,.16)'; c.strokeRect(m + (s < 0 ? -w + 11 : 10), a + 2, w - 17, h); }
      kiste('rgba(15,8,6,.7)', m - 1.5, y + 4, 3, FH - y); c.fillStyle = '#d9a441'; c.beginPath(); c.arc(m + 10, y + w + 54, 4, 0, 7); c.fill();
    }
    kiste(verlauf(0, FH - 40, 46, 'rgba(70,52,40,0)', 'rgba(70,52,40,.28)'), ox, FH - 40, JE, 46); // Schmutz am Sockel
    c.restore();

    // Das Dach: Schiefer, für die Stadt mit gemalten Gauben
    const [d1, d2] = DACH, dh = d2 - d1;
    c.save(); c.beginPath(); c.rect(ox, d1 - 6, JE, dh + 12); c.clip();
    kiste('#76818f', ox, d1 - 6, JE, dh + 12);
    for (let y = d1 - 6, i = 0; y < d2 + 6; y += 9, i++) { for (let x = -(i % 2) * 9; x < JE; x += 18) kiste(['rgba(255,255,255,.07)', 'rgba(20,26,40,.10)', 'rgba(90,110,150,.12)'][Math.floor(z() * 3)], ox + x, y, 17, 8); kiste('rgba(20,24,36,.28)', ox, y + 8, JE, 1.2); }
    kiste('rgba(20,24,36,.3)', ox, d1 - 6, 3, dh + 12);
    if (!echt) for (const m of p.spalten) {
      const w = 0.11 * JE, x = X(m) - w / 2, y = d1 + 30, h = dh - 40;
      kiste('rgba(20,22,34,.4)', x + 4, y + 4, w + 10, h + 2); kiste('#e9e1d0', x, y, w, h); scheibe(x + 8, y + 12, w - 16, h - 14, 2);
      c.fillStyle = '#9aa5b0'; c.beginPath(); c.moveTo(x - 7, y + 3); c.quadraticCurveTo(x + w / 2, y - 24, x + w + 7, y + 3); c.fill();
    }
    kiste('#a8b0b8', ox, d1 - 6, JE, 10); kiste('#8d969f', ox, d2 - 3, JE, 9);
    c.restore();
  });
  // Balkongitter und die weiße Stelle. Dazwischen ist es durchsichtig
  c.clearRect(0, GITTER[0] - 8, PB, PH);
  gitter(0, GITTER[0], PB - JE / 2, GITTER[1] - GITTER[0], 1.35);
  kiste('#ffffff', PB - 110, GITTER[0] - 6, 110, 110);
  kiste('#ffffff', PB - 242, GITTER[0] - 6, 112, 110); for (let i = 0; i < 12; i++) { kiste('rgba(24,30,40,.38)', PB - 230, GITTER[0] + 8 + i * 7, 88, 2.5); kiste('rgba(24,30,40,.10)', PB - 230, GITTER[0] + 10.5 + i * 7, 88, 2); }
  const t = new THREE.CanvasTexture(b);
  Object.assign(t, { colorSpace: THREE.SRGBColorSpace, wrapS: THREE.RepeatWrapping, anisotropy: 8 });
  return t;
}
let gemalt = null;
export const fassadenBild = () => (gemalt ??= male(false));

// ---------- Ein Haus als Netz. Vorn ist +z, unten y = 0, die Mitte bei x = 0 ----------

function netzbau() {
  const orte = [], normalen = [], farben = [], bild = [], putz = [], a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  const F = new Map(), farbe = (f) => F.get(f) ?? F.set(f, new THREE.Color(f)).get(f);
  const o = {
    // p: vier Punkte gegen den Uhrzeigersinn von außen. uv: [u1, v1, u2, v2]. tont: bekommt die Farbe des Hauses
    viereck(p, f = '#ffffff', uv = null, tont = false, hell = 1) {
      a.set(...p[0]); b.set(...p[1]).sub(a); c.set(...p[2]).sub(a); b.cross(c).normalize();
      const [gu, gv] = BILD.glatt, w = uv ? [[uv[0], uv[1]], [uv[2], uv[1]], [uv[2], uv[3]], [uv[0], uv[3]]] : [[gu, gv], [gu, gv], [gu, gv], [gu, gv]], { r, g, b: bl } = farbe(f);
      for (const i of [0, 1, 2, 0, 2, 3]) { orte.push(...p[i]); normalen.push(b.x, b.y, b.z); farben.push(r * hell, g * hell, bl * hell); bild.push(...w[i]); putz.push(tont ? 1 : 0); }
    },
    // Ein Quader ohne Rückseite. kippt: So weit steht die Unterkante vorn weiter heraus. Oben und unten ist er dunkler, sonst leuchten die Kanten im Schatten
    quader(x, y, z, w, h, t, f, tont = false, kippt = 0, vorn = null) {
      const l = x - w / 2, r = x + w / 2, u = y - h / 2, d = y + h / 2, v1 = z + t / 2, v2 = v1 + kippt, n = z - t / 2;
      o.viereck([[l, u, v2], [r, u, v2], [r, d, v1], [l, d, v1]], f, vorn, tont);
      o.viereck([[l, d, v1], [r, d, v1], [r, d, n], [l, d, n]], f, null, tont, 0.66); o.viereck([[l, u, n], [r, u, n], [r, u, v2], [l, u, v2]], f, null, tont, 0.42);
      o.viereck([[r, u, v2], [r, u, n], [r, d, n], [r, d, v1]], f, null, tont); o.viereck([[l, u, n], [l, u, v2], [l, d, v1], [l, d, n]], f, null, tont);
    },
    fertig() {
      const g = new THREE.BufferGeometry();
      for (const [name, w, n] of [['position', orte, 3], ['normal', normalen, 3], ['color', farben, 3], ['uv', bild, 2], ['putz', putz, 1]]) g.setAttribute(name, new THREE.Float32BufferAttribute(w, n));
      return g;
    },
  };
  return o;
}

const STEIN = '#fbf4e6', ZINK = '#8f99a4', TON = '#b06f57', TOPF = '#c97a55';
// genau: mit allem, was vorsteht. Sonst nur Wand, Gesims, Dach, Gauben und Schornsteine, dafür die Fassade mit gemalten Balkonen
function baueHaus(nr, genau) {
  const p = PLAN[nr], n = netzbau(), B = BREIT / 2, T = TIEF / 2, H = HOCH, [f0, f1] = BILD.fassade, [d0, d1] = BILD.dach, u = nr * BILD.je, bis = u + BILD.je, X = (m) => (m - 0.5) * BREIT, Y = (w) => w * H;
  // Wände, die Seiten sind glatt
  n.viereck([[-B, 0, T], [B, 0, T], [B, H, T], [-B, H, T]], '#ffffff', [u, f0, bis, f1], true);
  n.viereck([[B, 0, -T], [-B, 0, -T], [-B, H, -T], [B, H, -T]], '#ffffff', [u, f0, bis, f1], true);
  for (const s of [-1, 1]) n.viereck(s < 0 ? [[-B, 0, -T], [-B, 0, T], [-B, H, T], [-B, H, -T]] : [[B, 0, T], [B, 0, -T], [B, H, -T], [B, H, T]], '#f7efe2', null, true);
  // Mansarddach: unten steil mit Schiefer, oben flach mit Zink. An den Seiten steht die Brandmauer
  const K = [T - 0.62, H + 1.25], F = H + 1.62;
  for (const s of [1, -1]) {
    n.viereck([[-B * s, H, T * s], [B * s, H, T * s], [B * s, K[1], K[0] * s], [-B * s, K[1], K[0] * s]], '#ffffff', [u, d0, bis, d1]);
    n.viereck([[-B * s, K[1], K[0] * s], [B * s, K[1], K[0] * s], [B * s, F, 0], [-B * s, F, 0]], ZINK);
    n.viereck([[B * s, H, T * s], [B * s, H, -T * s], [B * s, K[1], -K[0] * s], [B * s, K[1], K[0] * s]], '#e2d5c2', null, true);
    n.viereck([[B * s, K[1], K[0] * s], [B * s, K[1], -K[0] * s], [B * s, F, 0], [B * s, F, 0]], '#e2d5c2', null, true);
    // Schornsteine auf der Brandmauer, oben mit Töpfen
    for (const [z, t] of genau ? [[0.75, 1.5], [-1.1, 1.1]] : [[-0.2, 1.7]]) {
      const x = s * (B - 0.2), oben = F + 0.5;
      n.quader(x, (H + oben) / 2, z, 0.38, oben - H, t, TON); n.viereck([[x + 0.19, H, z - t / 2], [x - 0.19, H, z - t / 2], [x - 0.19, oben, z - t / 2], [x + 0.19, oben, z - t / 2]], TON);
      if (genau) { n.quader(x, oben + 0.02, z, 0.48, 0.09, t + 0.1, '#d8c7ab'); for (let i = 0; i < Math.round(t / 0.36); i++) n.quader(x, oben + 0.2, z - t / 2 + 0.2 + i * 0.36, 0.17, 0.28, 0.17, TOPF); }
    }
  }
  n.quader(0, H - 0.05, T, BREIT, 0.2, 0.42, STEIN, true); // Hauptgesims
  if (genau) n.quader(0, H + 0.08, T + 0.05, BREIT, 0.07, 0.34, ZINK); // Dachrinne
  // Gauben über den Fenstern. Ihr Fenster ist ein Stück aus dem dritten Stock
  const [w0, w1] = fenster(3), W = f1 - f0;
  if (genau) for (const m of p.spalten) {
    const x = X(m), b = 0.37, y0 = H + 0.14, y1 = H + 1.02, z = T - 0.16, hin = T - 0.62;
    n.viereck([[x - b, y0, z], [x + b, y0, z], [x + b, y1, z], [x - b, y1, z]], '#ffffff', [u + (m - p.fb * 1.18) * BILD.je, f0 + (w0 - 0.004) * W, u + (m + p.fb * 1.18) * BILD.je, f0 + (w1 + 0.012) * W]);
    n.viereck([[x + b, y0, z], [x + b, y0, hin], [x + b, y1, hin], [x + b, y1, z]], '#aab3bb'); n.viereck([[x - b, y0, hin], [x - b, y0, z], [x - b, y1, z], [x - b, y1, hin]], '#aab3bb');
    for (const s of [-1, 1]) n.quader(x + s * (b - 0.02), (y0 + y1) / 2, z + 0.03, 0.09, y1 - y0, 0.09, STEIN);
    // Runder Giebel aus drei Stücken
    const bogen = [[-b - 0.08, 0], [-b * 0.55, 0.17], [b * 0.55, 0.17], [b + 0.08, 0]];
    for (let i = 0; i < 3; i++) { const [[xa, ya], [xb, yb]] = [bogen[i], bogen[i + 1]]; n.viereck([[x + xa, y1 + ya, z + 0.1], [x + xb, y1 + yb, z + 0.1], [x + xb, y1 + yb, hin - 0.3], [x + xa, y1 + ya, hin - 0.3]], ZINK); }
    n.viereck(bogen.map(([bx, by]) => [x + bx, y1 + by, z + 0.1]).reverse().map((q, i, alle) => alle[(i + 1) % 4]), STEIN);
  }
  if (!genau) return n.fertig();

  for (const s of [1, 2, 3]) {
    n.quader(0, Y(STOCK[s]), T + 0.03, BREIT, 0.11, 0.2, STEIN, true);
    const [u0, u1] = fenster(s), h = Y(u1) - Y(u0), y = Y((u0 + u1) / 2), b = p.fb * BREIT, balkon = p.balkon[s];
    for (const m of p.spalten) {
      const x = X(m);
      for (const q of [-1, 1]) {
        n.quader(x + q * (b + 0.04), y, T + 0.04, 0.09, h, 0.1, STEIN, true);
        if (p.laeden) n.quader(x + q * (b * 1.5 + 0.1), y - 0.01, T + 0.035, b * 0.94, h - 0.03, 0.05, p.laeden, false, 0, BILD.lamellen);
      }
      n.quader(x, Y(u1) + 0.06, T + 0.07, 2 * b + 0.3, 0.12, 0.18, STEIN, true); // Sturz
      if (!balkon) n.quader(x, Y(u0) - 0.03, T + 0.07, 2 * b + 0.26, 0.06, 0.2, STEIN, true);
    }
    // Balkone: Platte, Konsolen und das Gitter davor und an den Seiten
    const [g0, g1] = BILD.gitter, weit = 0.4, hoch = 0.44, unten = Y(u0) - 0.02;
    for (const [x, w] of balkon === 'ganz' ? [[0, BREIT - 0.24]] : balkon ? p.spalten.map((m) => [X(m), 2 * b + 0.42]) : []) {
      n.quader(x, unten - 0.05, T + weit / 2, w, 0.1, weit, STEIN, true);
      for (const q of balkon === 'ganz' ? [-0.42, -0.14, 0.14, 0.42] : [-0.3, 0.3]) n.quader(x + q * w, unten - 0.2, T + 0.1, 0.12, 0.22, 0.2, STEIN, true, 0.14);
      const z = T + weit - 0.03, l = x - w / 2 + 0.03, r = x + w / 2 - 0.03, uv = (lang) => [0, g0, (lang / 0.44) * 0.0447, g1];
      n.viereck([[l, unten, z], [r, unten, z], [r, unten + hoch, z], [l, unten + hoch, z]], '#ffffff', uv(w));
      n.viereck([[r, unten, z], [r, unten, T], [r, unten + hoch, T], [r, unten + hoch, z]], '#ffffff', uv(weit)); n.viereck([[l, unten, T], [l, unten, z], [l, unten + hoch, z], [l, unten + hoch, T]], '#ffffff', uv(weit));
    }
  }
  const l = p.laden;
  if (l) {
    // Der Laden steht ein wenig vor. Darüber das Schild, bei zweien eine gestreifte Markise
    const eu = Y(STOCK[1]);
    n.quader(0, eu - 0.1, T + 0.09, BREIT - 0.4, 0.09, 0.24, l.farbe);
    for (const x of [-1, -0.5, 0, 0.5, 1]) n.quader(x * (B - 0.3), eu / 2 - 0.16, T + 0.05, 0.1, eu - 0.34, 0.11, l.farbe);
    n.quader(0, 0.1, T + 0.05, BREIT - 0.5, 0.2, 0.12, l.farbe);
    if (l.markise) for (let i = 0, je = (BREIT - 0.7) / 14; i < 14; i++) { const x = -B + 0.35 + (i + 0.5) * je; n.quader(x, eu - 0.62, T + 0.14, je, 0.3, 0.04, l.markise[i % 2], false, 0.62); n.quader(x, eu - 0.83, T + 0.77, je, 0.13, 0.02, l.markise[i % 2]); }
  } else {
    for (const m of [0.2, 0.8]) n.quader(X(m), Y(STOCK[1]) - 1.27, T + 0.07, 1.15, 0.08, 0.18, STEIN, true);
    for (const q of [-1, 1]) { n.quader(q * 0.77, 0.55, T + 0.06, 0.17, 1.1, 0.14, STEIN, true); n.quader(q * 1.05, 0.16, T + 0.14, 0.16, 0.32, 0.18, '#cdbfa6'); }
    n.quader(0, 1.4, T + 0.08, 0.3, 0.26, 0.2, STEIN, true);
  }
  return n.fertig();
}

// ---------- Eine Häuserreihe ----------

const PUTZ = ['#f0e2c4', '#ead7b8', '#f4ead2', '#e6cdb0', '#efdcc6', '#e3d6c4'];
const stoffe = {}, formen = {};
function holeStoff(genau) {
  if (stoffe[genau]) return stoffe[genau];
  const mat = stoffe[genau] = new THREE.MeshStandardMaterial({ map: genau ? male(true) : fassadenBild(), vertexColors: true, roughness: 0.95, alphaTest: 0.35, alphaToCoverage: genau });
  mat.onBeforeCompile = (s) => {
    mitSchatten(s);
    // Nur die Wand bekommt die Farbe des Hauses, nicht Dach, Läden und Gitter
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float putz;')
      .replace('#include <color_vertex>', 'vColor = vec4(color.rgb, 1.);\n#ifdef USE_INSTANCING_COLOR\n  vColor.rgb *= mix(vec3(1.), instanceColor.rgb, putz);\n#endif');
  };
  return mat;
}
// plaetze: [{ x, z, w: gedreht, mehr: so viel höher }]. genau: mit echter Tiefe an der Fassade. zufall: aus zufallsquelle()
export function haeuserReihe(plaetze, genau, zufall) {
  const je = PLAN.map(() => []), m = new THREE.Matrix4(), q = new THREE.Quaternion(), oben = new THREE.Vector3(0, 1, 0), c = new THREE.Color();
  let davor = -1;
  for (const p of plaetze) { let nr = Math.floor(zufall() * 4); if (nr === davor) nr = (nr + 1) % 4; davor = nr; je[nr].push({ ...p, h: 5.4 + zufall() * 1.4 + (p.mehr ?? 0), f: PUTZ[Math.floor(zufall() * PUTZ.length)] }); }
  return je.flatMap((hier, nr) => {
    if (!hier.length) return [];
    const netz = new THREE.InstancedMesh(formen[`${nr}${genau}`] ??= baueHaus(nr, genau), holeStoff(genau), hier.length);
    hier.forEach((p, i) => { netz.setMatrixAt(i, m.compose(new THREE.Vector3(p.x, 0, p.z), q.setFromAxisAngle(oben, p.w), new THREE.Vector3(1, p.h / HOCH, 1))); netz.setColorAt(i, c.set(p.f)); });
    netz.computeBoundingSphere();
    netz.name = 'haeuser'; netz.receiveShadow = true; netz.userData.wirftWeit = true;
    return [netz];
  });
}
