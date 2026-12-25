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
