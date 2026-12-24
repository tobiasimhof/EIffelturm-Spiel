// Die großen Anlagen: Ofen, Walzwerk, Haufen, Stände, Trainingspark. Wo stehen sie gerade, und wo rasten sie beim Umstellen ein?
// s.anlagen merkt sich nur, was nicht mehr am Anfangsplatz steht: { ofen: { x, z, dreh } }

import { STATIONEN, aufgestellt, gedreht } from '../daten/baustelle.js';
import { GERUEST } from '../daten/geruest.js';
import { BAND } from '../daten/werte.js';

const Z = BAND.zelle;
const gemerkt = new WeakMap(); // wird viele Male je Bild gebraucht
export function anlagen(s) {
  let alle = gemerkt.get(s.anlagen);
  if (!alle) {
    alle = { ...STATIONEN };
    for (const [id, ort] of Object.entries(s.anlagen)) alle[id] = aufgestellt(id, ort);
    gemerkt.set(s.anlagen, alle);
  }
  return alle;
}
export const anlage = (s, id) => anlagen(s)[id];

export function versetze(s, id, { x, z, dreh }) { s.anlagen = { ...s.anlagen, [id]: { x, z, dreh } }; }

// Unter dem Turm und seinen Stegen ist kein Platz für etwas Großes
const e = GERUEST[1], unten = { x1: e.aussen.x1, x2: Math.max(e.aussen.x2, e.treppe.x2), z1: e.aussen.z1, z2: e.treppe.z2 };
export const unterTurm = (a) => { const b = a.r ?? a.b / 2, t = a.r ?? a.t / 2; return a.x + b > unten.x1 && a.x - b < unten.x2 && a.z + t > unten.z1 && a.z - t < unten.z2; };

// Die Plätze rund um eine Stelle, bei denen die Eingänge genau im Raster der Förderbänder liegen. Die nächsten zuerst
export function rasterPlaetze(id, x, z, dreh) {
  const [ein] = STATIONEN[id].rein, [dx, dz] = ein ? gedreht(ein.zelle[0] - STATIONEN[id].x, ein.zelle[1] - STATIONEN[id].z, dreh) : [0, 0];
  const rund = (w, d) => Math.round((w + d) / Z) * Z - d, mx = rund(x, dx), mz = rund(z, dz), aus = [];
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) aus.push({ x: mx + i * Z, z: mz + j * Z });
  return aus.sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z));
}
