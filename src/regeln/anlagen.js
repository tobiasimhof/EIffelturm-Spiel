// Die großen Anlagen: Ofen, Walzwerk, Haufen, Stände, Trainingspark. Wo stehen sie gerade, und wo rasten sie beim Umstellen ein?
// s.anlagen merkt sich nur, was nicht mehr am Anfangsplatz steht: { ofen: { x, z, dreh } }

import { STATIONEN, aufgestellt } from '../daten/baustelle.js';
import { GERUEST } from '../daten/geruest.js';
import { BAND } from '../daten/werte.js';
import { pfeilerFertig } from './turmbau.js';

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
// Manche gibt es erst später
export const gibtEs = (s, st) => !st.ab || pfeilerFertig(s) >= st.ab;
export const offeneAnlagen = (s) => Object.values(anlagen(s)).filter((st) => gibtEs(s, st));

export function versetze(s, id, { x, z, dreh }) { s.anlagen = { ...s.anlagen, [id]: { x, z, dreh } }; }

// Unter den Pfeilern und ihren Stegen ist kein Platz für etwas Großes
const UNTEN = GERUEST.filter((e) => e.stufe === 1).map(({ aussen: a, treppe: t }) => ({ x1: Math.min(a.x1, t.x1), x2: Math.max(a.x2, t.x2), z1: Math.min(a.z1, t.z1), z2: Math.max(a.z2, t.z2) }));
export const unterTurm = (a) => { const b = a.r ?? a.b / 2, t = a.r ?? a.t / 2; return UNTEN.some((u) => a.x + b > u.x1 && a.x - b < u.x2 && a.z + t > u.z1 && a.z - t < u.z2); };

// Die Plätze rund um eine Stelle, bei denen die Eingänge genau im Raster der Förderbänder liegen. Die nächsten zuerst.
// st: die Station, wie sie am Nullpunkt stünde
export function rasterPlaetze(st, x, z) {
  const [dx, dz] = st.rein[0]?.zelle ?? [0, 0];
  const rund = (w, d) => Math.round((w + d) / Z) * Z - d, mx = rund(x, dx), mz = rund(z, dz), aus = [];
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) aus.push({ x: mx + i * Z, z: mz + j * Z });
  return aus.sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z));
}
