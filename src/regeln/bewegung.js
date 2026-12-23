// Laufen und Zusammenstoßen, ohne 3D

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

// Bewegt die Figur in Richtung (rx, rz). Gibt zurück, ob sie wirklich läuft.
export function bewege(figur, rx, rz, dt, hindernisse) {
  const l = Math.hypot(rx, rz);
  if (l < 1e-3) return false;
  const weg = FIGUR.tempo * dt * Math.min(1, l);
  figur.x += (rx / l) * weg;
  figur.z += (rz / l) * weg;
  figur.blick = Math.atan2(rx, rz);
  schiebeHeraus(figur, hindernisse);
  return true;
}

// Steckt die Figur in etwas drin, kommt sie auf dem kürzesten Weg heraus
export function schiebeHeraus(figur, hindernisse) {
  for (let runde = 0; runde < 3; runde++) {
    for (const o of hindernisse) {
      const a = abstandZu(o, figur.x, figur.z);
      if (a.d < FIGUR.radius) {
        figur.x += a.nx * (FIGUR.radius - a.d);
        figur.z += a.nz * (FIGUR.radius - a.d);
      }
    }
  }
  figur.x = klemme(figur.x, GRENZE.x1, GRENZE.x2);
  figur.z = klemme(figur.z, GRENZE.z1, GRENZE.z2);
}

// Alle Stationen in Reichweite, die nächste zuerst
export function stationenInReichweite(figur, stationen) {
  return stationen
    .map((station) => ({ station, d: abstandZu(station, figur.x, figur.z).d }))
    .filter((e) => e.d <= FIGUR.reichweite)
    .sort((a, b) => a.d - b.d)
    .map((e) => e.station);
}
