// Zusammenstoßen und Reichweite, ohne 3D. Laufen und Springen stehen in klettern.js

import { FIGUR } from '../daten/werte.js';
import { GRENZE } from '../daten/baustelle.js';

const klemme = (w, min, max) => Math.min(max, Math.max(min, w));

// Abstand vom Rand eines Hindernisses, dazu die Richtung von dort zur Figur
export function abstandZu(o, x, z) {
  if (o.r) {
    const dx = x - o.x, dz = z - o.z;
    const l = Math.hypot(dx, dz) || 1e-6;
    return { d: l - o.r, nx: dx / l, nz: dz / l };
  }
  const hb = o.b / 2, ht = o.t / 2;
  const lx = x - o.x, lz = z - o.z;
  const px = klemme(lx, -hb, hb), pz = klemme(lz, -ht, ht);
  const dx = lx - px, dz = lz - pz;
  const l = Math.hypot(dx, dz);
  if (l > 1e-6) return { d: l, nx: dx / l, nz: dz / l };
  // Mittendrin: auf dem kürzesten Weg hinaus
  const wx = hb - Math.abs(lx), wz = ht - Math.abs(lz);
  return wx < wz ? { d: -wx, nx: Math.sign(lx) || 1, nz: 0 } : { d: -wz, nx: 0, nz: Math.sign(lz) || 1 };
}

// Steckt die Figur in etwas drin, kommt sie auf dem kürzesten Weg heraus. grenze: weiter geht es nicht
export function schiebeHeraus(figur, hindernisse, grenze = GRENZE) {
  for (let runde = 0; runde < 3; runde++) {
    for (const o of hindernisse) {
      const a = abstandZu(o, figur.x, figur.z);
      if (a.d < FIGUR.radius) {
        figur.x += a.nx * (FIGUR.radius - a.d);
        figur.z += a.nz * (FIGUR.radius - a.d);
      }
    }
  }
  figur.x = klemme(figur.x, grenze.x1, grenze.x2);
  figur.z = klemme(figur.z, grenze.z1, grenze.z2);
}

// Alle Stationen in Reichweite, die nächste zuerst. y: So hoch steht sie, nur auf derselben Höhe kommt man heran
export function stationenInReichweite(figur, stationen) {
  return stationen
    .filter((station) => Math.abs((figur.y ?? 0) - (station.y ?? 0)) <= 1)
    .map((station) => ({ station, d: abstandZu(station, figur.x, figur.z).d }))
    .filter((e) => e.d <= FIGUR.reichweite)
    .sort((a, b) => a.d - b.d)
    .map((e) => e.station);
}

// Für Monteure: geradeaus von a nach b, um alles Hohe außen herum. Gibt die Punkte nach a zurück
const SEITLICH = 0.22; // so weit geht er daran vorbei
// Ab welchem Anteil des Wegs geht es durch o? null: gar nicht. Steht er selbst dicht daran, geht er einfach los
function trifftAb([ax, az], [bx, bz], o) {
  const hb = (o.r ?? o.b / 2) + SEITLICH, ht = (o.r ?? o.t / 2) + SEITLICH;
  let t0 = 0, t1 = 1;
  for (const [p, d, m, h] of [[ax, bx - ax, o.x, hb], [az, bz - az, o.z, ht]]) {
    if (Math.abs(d) < 1e-9) { if (Math.abs(p - m) >= h) return null; continue; }
    t0 = Math.max(t0, Math.min((m - h - p) / d, (m + h - p) / d)); t1 = Math.min(t1, Math.max((m - h - p) / d, (m + h - p) / d));
  }
  return t0 < t1 - 1e-6 && t0 > 0 && t1 < 1 ? t0 : null;
}
export function umgehe(a, b, hohe, tiefe = 0) {
  let o = null, ab = Infinity;
  for (const x of hohe) { const t = trifftAb(a, b, x); if (t !== null && t < ab) { ab = t; o = x; } }
  if (!o || tiefe > 4) return [b];
  // Über eine Ecke oder über zwei nebeneinander, je nachdem, was kürzer ist und nicht noch einmal hindurchführt
  const hb = (o.r ?? o.b / 2) + SEITLICH + 0.01, ht = (o.r ?? o.t / 2) + SEITLICH + 0.01, lang = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]);
  const ecken = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => [o.x + i * hb, o.z + j * ht]);
  let gut = null;
  for (const weg of ecken.flatMap((e, i) => [[e], [e, ecken[(i + 1) % 4]], [e, ecken[(i + 3) % 4]]])) {
    const alle = [a, ...weg, b], l = alle.reduce((s, p, i) => (i ? s + lang(p, alle[i - 1]) : 0), 0);
    if ((!gut || l < gut.l) && alle.every((p, i) => !i || trifftAb(alle[i - 1], p, o) === null)) gut = { l, weg };
  }
  if (!gut) return [b];
  return [...gut.weg, b].flatMap((p, i) => umgehe(i ? gut.weg[i - 1] : a, p, hohe, tiefe + 1));
}
