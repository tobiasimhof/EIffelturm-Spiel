// Spielt nur mit den Regeln, ohne Grafik: sucht den Weg zum nächsten Ziel, klickt oder hält dort E,
// kauft immer das Günstigste und stellt es auf.

import { neuesSpiel, schritt, naechsterSchritt, stationHier } from '../src/regeln/spiel.js';
import { bewege } from '../src/regeln/bewegung.js';
import { kaufbarBei, kaufe, preisVon } from '../src/regeln/ausbau.js';
import { alleStationen, alleHindernisse, beginneBau, passt, stelleHin, zielOrt } from '../src/regeln/bauen.js';
import { STATIONEN } from '../src/daten/baustelle.js';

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
export function wegpunkt(von, ziel, hindernisse) {
  const andere = hindernisse.filter((o) => o.schluessel !== ziel.schluessel);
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


// Gute Plätze für weitere Formen, in dieser Reihenfolge
export const PLAETZE = [[-0.9, -2.2], [-0.9, -3.2], [-0.8, 0.4], [-3.4, -3.4], [0.9, 0.4], [-2.8, 0.8], [2.6, 0.6]];

// Stellt alles aus dem Lager auf, ohne hinzulaufen (das kostet den Bot nur etwas Zeit)
export function stelleAllesAuf(s) {
  while (s.lager.length) {
    beginneBau(s);
    const { baute } = s.bau, st = { ruehrmaschine: STATIONEN.ofen, walzmotor: STATIONEN.walzwerk }[baute.art];
    const orte = st ? [zielOrt(s, st.x - 3, st.z), zielOrt(s, st.x, st.z - 2), zielOrt(s, st.x + 2, st.z)] : PLAETZE.map(([x, z]) => ({ x, z }));
    const ort = orte.find((o) => passt(s, baute, o.x, o.z, 0));
    if (!ort) throw new Error(`Kein Platz für ${baute.art}`);
    stelleHin(s, ort);
  }
}

// kaeufe: Liste, in die jeder Kauf mit Zeitpunkt eingetragen wird. kauft = false: nur arbeiten
export function spieleBis(ziel, { maxSekunden = 3600, dt = 1 / 30, s = neuesSpiel(), kauft = false, kaeufe = [] } = {}) {
  let punkt = null, neuBei = 0, will = null;
  while (!ziel(s)) {
    if (s.spielzeit > maxSekunden) throw new Error(`Nicht geschafft in ${maxSekunden} s: ${JSON.stringify(s)}`);
    if (kauft && !s.hand && !will) will = ['werkzeuge', 'upgrades'].flatMap((h) => kaufbarBei(s, h)).sort((a, b) => preisVon(s, a) - preisVon(s, b))[0] ?? null;
    const id = will?.bei ?? naechsterSchritt(s).ziel;
    const soll = alleStationen(s).find((st) => st.schluessel === id);
    const hier = stationHier(s), dort = !!soll && hier?.schluessel === id;
    if (dort && will) {
      kaeufe.push({ name: will.name, preis: preisVon(s, will), min: s.spielzeit / 60, traeger: s.platziert });
      kaufe(s, will.id);
      stelleAllesAuf(s);
      for (let i = 0; i < 4 / dt; i++) schritt(s, dt, null); // 4 Sekunden im Fenster des Händlers
      will = null;
      continue;
    }
    if (soll && !dort) {
      if (s.spielzeit >= neuBei) { punkt = wegpunkt(s.figur, soll, alleHindernisse(s)); neuBei = s.spielzeit + 0.4; }
      bewege(s.figur, punkt.x - s.figur.x, punkt.z - s.figur.z, dt, alleHindernisse(s));
    }
    schritt(s, dt, hier, { haelt: dort, klick: dort });
    s.ereignisse.length = 0;
  }
  return s;
}
