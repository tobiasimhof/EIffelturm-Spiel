// Die Gießrinne: Flüssiges Eisen läuft vom Ofen von allein in die Formen
//
// Verlegt wird sie wie ein Förderband (transport.js). Jede Portion läuft zu einer bestimmten freien Form. Es kommt nur so viel
// aus dem Ofen, wie Formen frei sind. Ist die Form inzwischen voll oder weg, nimmt die Portion die nächste, sonst fließt sie zurück.

import { BAND, RINNE } from '../daten/werte.js';
import { anlage } from './anlagen.js';
import { alsStation, zelleFrei } from './bauen.js';

const gleich = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]) < 1e-6;
const QUELLE = -0.8; // so viele Stücke vor dem ersten kommt das Eisen aus dem Ofen

// Fängt diese Rinne vorn am Ofen an?
export const amOfen = (s, band) => anlage(s, 'ofen').rinne.find((a) => gleich(a.zelle, band.zellen[0])) ?? null;

// Zeigt man vorn auf den Ofen oder dicht davor: das nächste freie Stück, an dem eine Rinne anfangen kann
export function ausgussBei(s, x, z) {
  const nah = anlage(s, 'ofen').rinne.filter((a) => zelleFrei(s, ...a.zelle)).map((a) => {
    const vor = (x - a.zelle[0]) * a.n[0] + (z - a.zelle[1]) * a.n[1], quer = Math.abs((x - a.zelle[0]) * a.n[1]) + Math.abs((z - a.zelle[1]) * a.n[0]);
    return { c: a.zelle, quer, nah: vor > -0.8 && vor < 0.4 && quer < 0.7 };
  }).filter((a) => a.nah).sort((a, b) => a.quer - b.quer)[0];
  return nah?.c ?? null;
}

// Die Formen, an denen diese Stücke dicht vorbeiführen: { baute, i: beim wievielten Stück, n: Richtung zur Form }
export function formenAn(s, zellen) {
  const aus = [];
  for (const baute of s.bauten) {
    if (baute.art !== 'form') continue;
    const f = alsStation(baute);
    let beste = null;
    zellen.forEach(([x, z], i) => {
      const dx = f.x - x, dz = f.z - z, ax = Math.abs(dx) - f.b / 2, az = Math.abs(dz) - f.t / 2;
      const n = az < -0.05 && ax <= RINNE.nah ? [Math.sign(dx), 0] : ax < -0.05 && az <= RINNE.nah ? [0, Math.sign(dz)] : null, mitte = Math.hypot(dx, dz);
      if (n && (!beste || mitte < beste.mitte - 1e-6)) beste = { baute, i, n, mitte };
    });
    if (beste) aus.push(beste);
  }
  return aus.sort((a, b) => a.i - b.i);
}

export function fliesse(s, dt, k, rinnen) {
  if (!rinnen.length) return;
  const vergeben = new Set(rinnen.flatMap((r) => r.band.ware.map((w) => w.ziel)));
  const frei = (f) => f.baute.zustand === 'leer' && !vergeben.has(f.baute.id);
  for (const { band, am, formen } of rinnen) {
    for (const w of [...band.ware]) {
      w.ort += RINNE.tempo * dt;
      let ziel = formen.find((f) => f.baute.id === w.ziel && f.baute.zustand === 'leer');
      if (!ziel) {
        vergeben.delete(w.ziel);
        ziel = formen.find((f) => frei(f) && f.i >= w.ort - 0.5);
        if (!ziel) { band.ware.splice(band.ware.indexOf(w), 1); s.ofen.fluessig += 1; continue; }
        w.ziel = ziel.baute.id;
        vergeben.add(w.ziel);
      }
      if (w.ort < ziel.i) continue;
      Object.assign(ziel.baute, { zustand: 'kuehlt', rest: k.abkuehlen, dauer: k.abkuehlen });
      band.ware.splice(band.ware.indexOf(w), 1);
      vergeben.delete(w.ziel);
      s.ereignisse.push({ typ: 'gegossen', baute: ziel.baute });
    }
    if (!am || s.ofen.fluessig < 1 || (band.ware.at(-1)?.ort ?? 9) < QUELLE + BAND.abstand) continue;
    const ziel = formen.findLast(frei); // die hinterste zuerst, dann ist der Weg für die nächste frei
    if (!ziel) continue;
    s.ofen.fluessig -= 1;
    vergeben.add(ziel.baute.id);
    band.ware.push({ art: 'eisen', ort: QUELLE, ziel: ziel.baute.id });
  }
}
