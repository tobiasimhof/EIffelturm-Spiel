// Spielt nur mit den Regeln, ohne Grafik: sucht den Weg zum nächsten Ziel und hält dort E.

import { neuesSpiel, schritt, naechsterSchritt, aktionAn } from '../src/regeln/spiel.js';
import { bewege, stationenInReichweite } from '../src/regeln/bewegung.js';
import { STATIONEN, HINDERNISSE } from '../src/daten/baustelle.js';

const LUFT = 0.34; // so viel Abstand hält der Weg zu Hindernissen

// Schneidet die Strecke a-b das vergrößerte Hindernis?
function versperrt(a, b, o, luft) {
  if (o.r) {
    const dx = b.x - a.x, dz = b.z - a.z;
    const t = Math.max(0, Math.min(1, ((o.x - a.x) * dx + (o.z - a.z) * dz) / (dx * dx + dz * dz || 1)));
    return Math.hypot(a.x + dx * t - o.x, a.z + dz * t - o.z) < o.r + luft;
  }
  const hb = o.b / 2 + luft, ht = o.t / 2 + luft;
  let t0 = 0, t1 = 1;
  for (const [p, d, m, h] of [[a.x, b.x - a.x, o.x, hb], [a.z, b.z - a.z, o.z, ht]]) {
    if (Math.abs(d) < 1e-9) { if (Math.abs(p - m) >= h) return false; continue; }
    const u = (m - h - p) / d, v = (m + h - p) / d;
    t0 = Math.max(t0, Math.min(u, v)); t1 = Math.min(t1, Math.max(u, v));
  }
  return t1 - t0 > 1e-6;
}

// Nächster Wegpunkt auf dem kürzesten Weg zum Ziel (um Ecken herum)
export function wegpunkt(von, ziel) {
  const andere = HINDERNISSE.filter((o) => o !== ziel);
  // Der erste Schritt darf knapper sein, falls man schon dicht an einer Wand steht
  const frei = (a, b) => !andere.some((o) => versperrt(a, b, o, a === von ? 0.2 : LUFT - 0.06));
  if (frei(von, ziel)) return ziel;
  const punkte = andere.flatMap((o) => {
    if (o.r) return Array.from({ length: 8 }, (_, i) => ({ x: o.x + Math.cos(i * Math.PI / 4) * (o.r + LUFT) * 1.09, z: o.z + Math.sin(i * Math.PI / 4) * (o.r + LUFT) * 1.09 }));
    const hb = o.b / 2 + LUFT, ht = o.t / 2 + LUFT;
    return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => ({ x: o.x + i * hb, z: o.z + j * ht }));
  });
  const knoten = [von, ...punkte, ziel];
  const kosten = knoten.map(() => Infinity), vor = [], offen = new Set(knoten.keys());
  kosten[0] = 0;
  while (offen.size) {
    const i = [...offen].reduce((a, b) => (kosten[b] < kosten[a] ? b : a));
    offen.delete(i);
    if (kosten[i] === Infinity || knoten[i] === ziel) break;
    for (const j of offen) {
      const k = kosten[i] + Math.hypot(knoten[i].x - knoten[j].x, knoten[i].z - knoten[j].z);
      if (k < kosten[j] && frei(knoten[i], knoten[j])) { kosten[j] = k; vor[j] = i; }
    }
  }
  let i = knoten.length - 1;
  while (vor[i] > 0) i = vor[i];
  return knoten[i];
}

export function spieleBis(ziel, { maxSekunden = 3600, dt = 1 / 30, s = neuesSpiel() } = {}) {
  let punkt = null, neuBei = 0;
  while (!ziel(s)) {
    if (s.spielzeit > maxSekunden) throw new Error(`Nicht geschafft in ${maxSekunden} s: ${JSON.stringify(s)}`);
    const soll = STATIONEN[naechsterSchritt(s).ziel];
    const nah = stationenInReichweite(s.figur);
    const dort = soll && nah.includes(soll);
    if (soll && !dort) {
      if (s.spielzeit >= neuBei) { punkt = wegpunkt(s.figur, soll); neuBei = s.spielzeit + 0.2; }
      bewege(s.figur, punkt.x - s.figur.x, punkt.z - s.figur.z, dt);
    }
    const station = nah.find((st) => aktionAn(s, st)) ?? nah[0] ?? null;
    schritt(s, dt, station, dort);
    s.ereignisse.length = 0;
  }
  return s;
}
