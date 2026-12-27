// Das Holzgerüst an den Pfeilern in 3D: Stege, Treppen, Seile, Bretter zum Hochspringen und die Heuhaufen. Maße: daten/geruest.js.
// Gebaut wird es einmal. An den anderen Pfeilern stehen dieselben Modelle gespiegelt

import * as THREE from 'three';
import { amPfeiler, istHinten, istRechts } from '../daten/baustelle.js';
import { DICK, ETAGEN, ETAGENBODEN, GERUEST, HEUHAUFEN, ebeneNr } from '../daten/geruest.js';
import { ALLE_PFEILER, ETAGE, ETAGE_ZWEI, schnitt } from '../daten/turm.js';
import { holz } from '../regeln/klettern.js';
import { alleOffen, zweiterOffen } from '../regeln/turmbau.js';
import { brocken, kasten, modell, rolle, zufallsquelle } from './formen.js';
import { standschatten } from './stoffe.js';
import { HOLZ, HOLZ2 } from './stationen.js';
import { genauigkeit, hinterDemBoden } from './traeger.js';

const BOHLEN = ['#b98d5e', '#a97e52', '#c39a6b', '#b08558'], SEILFARBE = '#d8c08e', GRIFF = '#e9dcc0', SCHWER = '#b5452c';
const HOCH = 0.42; // so hoch hängt das obere Seil

const hoch = new THREE.Vector3(0, 1, 0), v = new THREE.Vector3(), q = new THREE.Quaternion(), e = new THREE.Euler();
// Ein Balken oder Seil von a nach b
function strecke(a, b, g, f, m) {
  v.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
  const l = v.length();
  e.setFromQuaternion(q.setFromUnitVectors(hoch, v.normalize()));
  return { g: g(l), f, m, p: a.map((w, i) => (w + b[i]) / 2), r: [e.x, e.y, e.z] };
}
export const balken = (a, b, dick = 0.08, f = HOLZ2) => strecke(a, b, (l) => kasten(dick, l, dick), f, 'holz');
const seil = (a, b, dick = 0.014) => strecke(a, b, (l) => rolle(dick, l, 5), SEILFARBE, 'seil');

// Bohlen längs, darunter alle paar Schritte ein Querholz
export function belag(f, z, teile, grob) {
  if (grob) { teile.push({ g: kasten(f.x2 - f.x1, DICK, f.z2 - f.z1), f: BOHLEN[0], m: 'holz', p: [(f.x1 + f.x2) / 2, f.y - DICK / 2, (f.z1 + f.z2) / 2] }); return; }
  const quer = f.x2 - f.x1 < f.z2 - f.z1, lang = quer ? f.z2 - f.z1 : f.x2 - f.x1, breit = quer ? f.x2 - f.x1 : f.z2 - f.z1;
  const n = Math.max(1, Math.round(breit / 0.26)), b = breit / n, stueck = Math.max(1, Math.round(lang / 2.6));
  const lege = (l, w, laenge, breite, y, dicke, farbe) => teile.push({ g: quer ? kasten(breite, dicke, laenge) : kasten(laenge, dicke, breite), f: farbe, m: 'holz', p: quer ? [f.x1 + w, y, f.z1 + l] : [f.x1 + l, y, f.z1 + w] });
  for (let i = 0; i < n; i++) for (let k = 0; k < stueck; k++) lege((k + 0.5) * (lang / stueck), (i + 0.5) * b, lang / stueck - 0.02, b - 0.018, f.y - DICK / 2 - z() * 0.008, DICK - 0.01, BOHLEN[Math.floor(z() * 4)]);
  for (let l = 0.12; l < lang; l += 1.3) lege(l, breit / 2, 0.09, breit - 0.02, f.y - DICK - 0.05, 0.09, HOLZ2);
}

function treppe(t, teile) {
  const [dx, dz] = t.richtung, lang = Math.hypot(dx * (t.x2 - t.x1), dz * (t.z2 - t.z1)), breit = dx ? t.z2 - t.z1 : t.x2 - t.x1;
  const mx = dx ? 0 : (t.x1 + t.x2) / 2, mz = dz ? 0 : (t.z1 + t.z2) / 2, n = Math.round((t.y2 - t.y1) / 0.17);
  const ort = (l, quer, y) => [dx ? t.start[0] + dx * l : mx + quer, y, dz ? t.start[1] + dz * l : mz + quer];
  for (let i = 0; i < n; i++) {
    const w = (i + 0.6) / n;
    teile.push({ g: dx ? kasten(lang / n + 0.05, 0.045, breit - 0.06) : kasten(breit - 0.06, 0.045, lang / n + 0.05), f: BOHLEN[i % 4], m: 'holz', p: ort(w * lang, 0, t.y1 + (t.y2 - t.y1) * w - 0.02) });
  }
  for (const s of [-1, 1]) {
    const quer = s * (breit / 2 - 0.03);
    teile.push(balken(ort(0, quer, t.y1 + 0.02), ort(lang, quer, t.y2 - 0.09), 0.1, HOLZ));
    if (!t.y1) teile.push(balken(ort(lang * 0.98, quer, 0), ort(lang * 0.98, quer, t.y2 - 0.1), 0.09), balken(ort(lang * 0.5, quer, 0), ort(lang * 0.5, quer, t.y2 / 2 - 0.08), 0.08));
  }
}

// Zwei Holme und Sprossen. Oben ragen die Holme über den Steg, damit man sie von Weitem sieht
export function leiter(t, teile, grob) {
  const [dx, dz] = t.richtung, breit = (dx ? t.z2 - t.z1 : t.x2 - t.x1) - 0.1, hoch = t.y2 - t.y1, weiter = 0.5;
  const ort = (y, quer) => { const w = (y / hoch) * t.lauf; return [t.start[0] + dx * w + (dx ? 0 : quer), t.y1 + y, t.start[1] + dz * w + (dz ? 0 : quer)]; };
  for (const s of [-1, 1]) teile.push(balken(ort(0, (s * breit) / 2), ort(hoch + weiter, (s * breit) / 2), 0.075, HOLZ));
  if (!grob) for (let y = 0.2; y < hoch + 0.1; y += 0.24) teile.push(balken(ort(y, -breit / 2), ort(y, breit / 2), 0.05, BOHLEN[2]));
}

export function seile(e_, teile, grob) {
  for (const s of e_.seile) {
    const [ax, az] = s.von, [bx, bz] = s.bis, l = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(l / 1.5)), ya = s.y - s.schraeg / 2, yb = s.y + s.schraeg / 2;
    const bei = (w, h) => [ax + (bx - ax) * w, ya + (yb - ya) * w + h, az + (bz - az) * w];
    for (let i = 0; i <= n; i++) teile.push(balken(bei(i / n, -0.12), bei(i / n, HOCH + 0.05), 0.05, HOLZ));
    if (grob) { teile.push(balken(bei(0, HOCH), bei(1, HOCH), 0.022, SEILFARBE)); continue; }
    // Das obere Seil hängt zwischen zwei Pfosten etwas durch
    for (let i = 0; i < n; i++) {
      const durch = l / n > 0.8 ? 0.035 : 0;
      teile.push(seil(bei(i / n, HOCH), bei((i + 0.5) / n, HOCH - durch)), seil(bei((i + 0.5) / n, HOCH - durch), bei((i + 1) / n, HOCH)), seil(bei(i / n, HOCH / 2), bei((i + 1) / n, HOCH / 2), 0.01));
    }
  }
}

// Ein Längsbalken an der Innenkante, von den vier Eckstielen schräg abgestützt
function stuetzen(e_, teile) {
  const { innen: a, aussen: b, y } = e_, tief = 0.95, s = schnitt(y - tief), rand = s.halb + s.stiel * 0.5;
  for (const [von, bis] of [[[a.x1, a.z2 + 0.06], [a.x2, a.z2 + 0.06]], [[a.x1, a.z1 - 0.06], [a.x2, a.z1 - 0.06]], [[a.x1 - 0.06, a.z1], [a.x1 - 0.06, a.z2]], [[a.x2 + 0.06, a.z1], [a.x2 + 0.06, a.z2]]]) teile.push(balken([von[0], y - 0.2, von[1]], [bis[0], y - 0.2, bis[1]], 0.12, HOLZ));
  for (const e1 of [-1, 1]) for (const e2 of [-0.42, 0.42]) {
    const x = s.x + e1 * s.halb + e2 * s.stiel, z = s.z + e1 * s.halb + e2 * s.stiel;
    teile.push(balken([x, y - tief, s.z + rand], [x, y - 0.14, b.z2 - 0.15]), balken([x, y - tief, s.z - rand], [x, y - 0.14, b.z1 + 0.15]));
    teile.push(balken([s.x - rand, y - tief, z], [b.x1 + 0.15, y - 0.14, z]), balken([s.x + rand, y - tief, z], [b.x2 - 0.15, y - 0.14, z]));
  }
}

// Ein Brett zum Hochspringen hängt an zwei Latten vom Steg darüber
function brett(f, oben, teile) {
  const mx = (f.x1 + f.x2) / 2, mz = (f.z1 + f.z2) / 2, b = f.x2 - f.x1, t = f.z2 - f.z1;
  teile.push({ g: kasten(b, 0.06, t), f: BOHLEN[2], m: 'holz', p: [mx, f.y - 0.03, mz] });
  // Heller Rand: Hier darf man hin. Rot: nur mit mehr Sprungkraft
  if (f.schwer) teile.push({ g: kasten(0.05, 0.066, t + 0.01), f: SCHWER, p: [f.x1 + 0.03, f.y - 0.03, mz] });
  else teile.push({ g: kasten(b + 0.01, 0.066, 0.05), f: GRIFF, p: [mx, f.y - 0.03, f.z2 - 0.03] });
  for (const s of [-1, 1]) {
    // innen: dicht am Turm, aussen: vorn am Brett
    const quer = s * ((f.schwer ? t : b) / 2 - 0.05);
    const ort = (tiefe, y) => (f.schwer ? [f.x2 - 0.02 - tiefe, y, mz + quer] : [mx + quer, y, f.z1 + 0.02 + tiefe]);
    teile.push(balken(ort(0, f.y - 0.34), ort(0, oben - 0.03), 0.055, HOLZ), balken(ort(0.01, f.y - 0.3), ort((f.schwer ? b : t) - 0.08, f.y - 0.06), 0.045));
  }
}

const HEU = HEUHAUFEN.slice(0, 3); // am ersten Pfeiler
function heuhaufen(halme) {
  const z = zufallsquelle(61), teile = [], farben = ['#e0bd5c', '#d2ab49', '#ecca70', '#c99f42'];
  for (const h of HEU) {
    teile.push({ g: brocken(1), f: '#d9b354', m: 'glatt', p: [h.x, 0, h.z], s: [h.r * 0.97, h.h, h.r * 0.97] });
    for (let i = 0; i < halme; i++) {
      const w = z() * 7, a = Math.sqrt(z()), r = a * h.r * 1.04, y = h.h * (1 - a * a);
      teile.push({ g: kasten(0.018, 0.018, 0.22 + z() * 0.3), f: farben[i % 4], m: 'glatt', p: [h.x + Math.cos(w) * r, Math.max(0.02, y + 0.01), h.z + Math.sin(w) * r], r: [(z() - 0.5) * 1.1, z() * 6, 0] });
    }
  }
  return modell(teile);
}

// Eine Ebene, wie man sie aus der Nähe, aus der Ferne und von ganz weit weg sieht (genauigkeit in traeger.js)
function ebeneAlsModell(e_, stufe, z) {
  const teile = [], t = e_.treppe;
  for (const f of e_.flaechen) belag(f, z, teile, stufe > 0);
  if (stufe < 2) {
    treppe(t, teile);
    seile(e_, teile, stufe > 0);
    stuetzen(e_, teile);
  } else {
    // Die Treppe als schräges Brett, das Geländer als ein Balken je Strecke
    const [dx, dz] = t.richtung, lang = dx ? t.x2 - t.x1 : t.z2 - t.z1, breit = dx ? t.z2 - t.z1 : t.x2 - t.x1, hoehe = t.y2 - t.y1, schraeg = Math.atan2(hoehe, lang);
    teile.push({ g: dx ? kasten(Math.hypot(lang, hoehe), 0.08, breit) : kasten(breit, 0.08, Math.hypot(lang, hoehe)), f: BOHLEN[1], m: 'holz', p: [(t.x1 + t.x2) / 2, (t.y1 + t.y2) / 2, (t.z1 + t.z2) / 2], r: dx ? [0, 0, dx * schraeg] : [-dz * schraeg, 0, 0] });
    for (const s of e_.seile) teile.push(balken([s.von[0], s.y - s.schraeg / 2 + HOCH, s.von[1]], [s.bis[0], s.y + s.schraeg / 2 + HOCH, s.bis[1]], 0.05, SEILFARBE));
  }
  if (!stufe) for (const f of e_.bretter) brett(f, e_.y, teile);
  return modell(teile);
}

// Ein Stück vom Boden einer Etage oder das Seil an seinem Ende. Schräge Streben tragen, was über den Gitterträger hinausragt
function bodenAlsModell(e_, stufe, z) {
  const teile = [], { y, halb } = e_.etage ? ETAGE_ZWEI : ETAGE, { x, z: mz } = schnitt(y), traeger = { x: [x - halb, x + halb], z: [mz + halb, mz - halb] };
  for (const f of e_.flaechen) belag(f, z, teile, stufe > 0);
  // Der Boden im Pfeiler liegt ein Brett höher: Rundherum schließt eine Leiste die Fuge
  for (const { x1, x2, z1, z2, y: h } of e_.flaechen) if (h > e_.y + 0.01) for (const [von, bis] of [[[x1, z1], [x2, z1]], [[x1, z2], [x2, z2]], [[x1, z1], [x1, z2]], [[x2, z1], [x2, z2]]]) teile.push(balken([von[0], h - 0.07, von[1]], [bis[0], h - 0.07, bis[1]], 0.13, HOLZ));
  // Der Bohlensteg zum Nachbarn liegt auf zwei Balken
  if (e_.bohlen) for (const s of e_.seile) teile.push(balken([s.von[0], e_.y - 0.19, s.von[1]], [s.bis[0], e_.y - 0.19, s.bis[1]], 0.13, HOLZ));
  if (stufe < 2) {
    seile(e_, teile, stufe > 0);
    for (const s of e_.streben ?? []) {
      const quer = s.von[0] === s.bis[0], w = quer ? 0 : 1, innen = (quer ? traeger.x : traeger.z).reduce((a, b) => (Math.abs(b - s.von[w]) < Math.abs(a - s.von[w]) ? b : a));
      const m = [(s.von[0] + s.bis[0]) / 2, (s.von[1] + s.bis[1]) / 2], ort = (v, y) => (quer ? [v, y, m[1]] : [m[0], y, v]), rand = s.von[w] + Math.sign(innen - s.von[w]) * 0.12;
      teile.push(balken(ort(innen, e_.y - 1.05), ort(rand, e_.y - 0.16), 0.09), balken(ort(innen, e_.y - 0.16), ort(rand, e_.y - 0.16), 0.09, HOLZ));
    }
  } else for (const s of e_.seile) teile.push(balken([s.von[0], s.y + HOCH, s.von[1]], [s.bis[0], s.y + HOCH, s.bis[1]], 0.05, SEILFARBE));
  return modell(teile);
}

export function baueGeruest() {
  const gruppe = new THREE.Group(), z = zufallsquelle(44), heu = [190, 26, 0].map(heuhaufen), schatten = standschatten(HEU.map((h) => [h.x, h.z, h.r * 2, h.r * 2]));
  const stege = GERUEST.filter((e_) => e_.nr && !e_.schwebt), vorlagen = stege.filter((e_) => !e_.pfeiler).map((e_) => [0, 1, 2].map((stufe) => ebeneAlsModell(e_, stufe, z)));
  const boeden = ETAGENBODEN.filter((e_) => !e_.pfeiler).map((e_) => [0, 1, 2].map((stufe) => bodenAlsModell(e_, stufe, z)));
  const zeigeStufe = (x, s, neu) => {
    const [mx, my, mz] = x.mitte;
    x.genau = genauigkeit(Math.hypot(s.figur.x - mx, s.figur.y - my, s.figur.z - mz) - x.halb + hinterDemBoden(s, my), neu ? null : x.genau);
    x.o.children.forEach((o, i) => { o.visible = i === x.genau; });
  };
  const inGruppe = (modelle) => { const o = new THREE.Group(); o.add(...modelle.map((m) => m.clone())); return o; };
  const pfeiler = ALLE_PFEILER.map((p) => {
    const g = new THREE.Group(), [x0, z0] = amPfeiler(p, 0, 0), stroh = { o: inGruppe(heu), genau: 0, halb: 9, mitte: [amPfeiler(p, HEU[0].x + 5, HEU[0].z)[0], 0, amPfeiler(p, 0, HEU[0].z - 1)[1]] };
    g.scale.set(istRechts(p) ? -1 : 1, 1, istHinten(p) ? -1 : 1); g.position.set(x0, 0, z0);
    g.add(stroh.o, schatten.clone());
    gruppe.add(g);
    const neu = (e_, modelle, { x1, x2, z1, z2 }) => {
      const o = inGruppe(modelle);
      o.visible = false;
      g.add(o);
      return { o, e: e_, da: 0, genau: 0, halb: 4, mitte: [(x1 + x2) / 2, e_.y, (z1 + z2) / 2] };
    };
    const ebenen = [
      ...stege.filter((e_) => e_.pfeiler === p).map((e_, i) => neu(e_, vorlagen[i], e_.aussen)),
      ...ETAGENBODEN.filter((e_) => e_.pfeiler === p).map((e_, i) => neu(e_, boeden[i], GERUEST[ebeneNr(p, ETAGEN[e_.etage].stufe)].aussen)),
    ];
    return { g, stroh, ebenen, offen: [() => true, zweiterOffen, alleOffen, alleOffen][p] };
  });
  let stand = null;
  return {
    gruppe,
    zeige(s, dt) {
      const neu = stand !== s; // gerade geladen: ohne Bewegung hinstellen
      stand = s;
      const da = new Set(holz(s));
      for (const { g, stroh, ebenen, offen } of pfeiler) {
        g.visible = offen(s);
        if (!g.visible) continue;
        zeigeStufe(stroh, s, neu);
        for (const x of ebenen) {
          x.o.visible = da.has(x.e);
          x.da = !x.o.visible ? 0 : neu ? 1 : Math.min(1, x.da + dt / 0.7);
          zeigeStufe(x, s, neu);
          x.o.position.y = x.da < 1 ? (1 - x.da) ** 2 * 0.9 : 0;
        }
      }
    },
  };
}
