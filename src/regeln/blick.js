// Wohin man schaut: welche Station man meint und wo der Blick auf den Boden trifft. Ohne 3D.
//
// strahl: { x, y, z } ist das Auge, { rx, ry, rz } die Richtung (Länge 1).

import { stationenInReichweite } from './bewegung.js';

const DANEBEN = 0.6; // so weit (etwa 34 Grad) darf man an einer Station vorbeischauen

const kanten = (o) => [[o.x, o.r ?? o.b / 2], [(o.y ?? 0) + o.h / 2, o.h / 2], [o.z, o.r ?? o.t / 2]]; // Mitte und halbe Größe

// Wie weit ist es bis zu diesem Hindernis? Infinity, wenn der Blick daran vorbeigeht
export function trifft(strahl, o) {
  const auge = [strahl.x, strahl.y, strahl.z], richtung = [strahl.rx, strahl.ry, strahl.rz];
  let t0 = 0, t1 = Infinity;
  for (const [i, [m, h]] of kanten(o).entries()) {
    const p = auge[i] - m, d = richtung[i];
    if (Math.abs(d) < 1e-9) { if (Math.abs(p) > h) return Infinity; continue; }
    t0 = Math.max(t0, Math.min((-h - p) / d, (h - p) / d));
    t1 = Math.min(t1, Math.max((-h - p) / d, (h - p) / d));
  }
  return t1 >= t0 ? t0 : Infinity;
}

// Um welchen Winkel schaut man daran vorbei? 0, wenn man genau hinschaut
export function daneben(strahl, o) {
  if (trifft(strahl, o) < Infinity) return 0;
  const auge = [strahl.x, strahl.y, strahl.z], richtung = [strahl.rx, strahl.ry, strahl.rz], k = kanten(o);
  // Abwechselnd den nächsten Punkt auf dem Blick und den nächsten Punkt am Hindernis suchen
  let punkt = k.map(([m]) => m);
  for (let n = 0; n < 6; n++) {
    const t = Math.max(0.05, punkt.reduce((summe, w, i) => summe + (w - auge[i]) * richtung[i], 0));
    punkt = k.map(([m, h], i) => Math.min(m + h, Math.max(m - h, auge[i] + richtung[i] * t)));
  }
  const weg = punkt.map((w, i) => w - auge[i]), l = Math.hypot(...weg) || 1e-6;
  return Math.acos(Math.min(1, Math.max(-1, weg.reduce((summe, w, i) => summe + w * richtung[i], 0) / l)));
}

// Alles in Reichweite, was man gerade anschaut. Das, worauf der Blick am genauesten zeigt, zuerst
export function imBlick(figur, stationen, strahl) {
  return stationenInReichweite(figur, stationen)
    .map((station) => ({ station, w: daneben(strahl, station), t: trifft(strahl, station) }))
    .filter((e) => e.w < DANEBEN)
    .sort((a, b) => a.w - b.w || a.t - b.t);
}

// Die Stelle am Boden, auf die man schaut, höchstens so weit weg. Steht etwas davor, dann kurz davor
export function bodenpunkt(strahl, weit, hindernisse = [], hoch = 0) {
  const flach = Math.hypot(strahl.rx, strahl.rz) || 1e-6;
  let t = strahl.ry < -1e-3 ? Math.min((hoch - strahl.y) / strahl.ry, weit / flach) : weit / flach;
  for (const o of hindernisse) t = Math.min(t, Math.max(0, trifft(strahl, o) - 0.12 / flach));
  return [strahl.x + strahl.rx * t, strahl.z + strahl.rz * t];
}
