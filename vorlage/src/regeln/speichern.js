// Spielstand in Text umwandeln und zurück. Wo der Text liegt, entscheidet kern/ablage.js.

import { FASSUNG, neuesSpiel, neuerSpieler } from './spiel.js';
import { KISTEN, PLATZ } from '../daten/werte.js';

// Ältere Spielstände ziehen um, Schritt für Schritt. UMZUG[1] macht aus Fassung 1 die Fassung 2 und so weiter. Alte Schritte nie löschen
export const UMZUG = {
  // 1: (s) => { s.neuesFeld = 0; },
};

export function packe(s) {
  const { ereignisse, ...stand } = s;
  return JSON.stringify(stand);
}

const zahl = (w, min, max, ersatz) => (Number.isFinite(w) ? Math.min(max, Math.max(min, w)) : ersatz);
const ganz = (w, ersatz = 0) => Math.floor(zahl(w, 0, 1e9, ersatz));
const ort = (o, ersatz) => ({ x: zahl(o?.x, -PLATZ.halb, PLATZ.halb, ersatz.x), z: zahl(o?.z, -PLATZ.halb, PLATZ.halb, ersatz.z) });

// Gibt null zurück, wenn der Text kein Spielstand ist. Kaputte Werte werden ersetzt: Ein Stand darf das Spiel nie zum Absturz bringen
export function entpacke(text) {
  let d;
  try { d = JSON.parse(text); } catch { return null; }
  if (!d || !Number.isInteger(d.fassung) || d.fassung < 1 || d.fassung > FASSUNG) return null;
  for (; d.fassung < FASSUNG; d.fassung++) UMZUG[d.fassung](d);
  const s = neuesSpiel();
  s.zeit = zahl(d.zeit, 0, 1e9, 0);
  s.zufall = Number.isInteger(d.zufall) ? d.zufall | 0 : s.zufall;
  s.neuIn = zahl(d.neuIn, 0, KISTEN.neuNach, s.neuIn);
  if (Array.isArray(d.kisten)) s.kisten = d.kisten.slice(0, KISTEN.viele).map((k, i) => ({ id: i + 1, ...ort(k, { x: 0, z: 0 }) }));
  s.naechsteId = s.kisten.length + 1;
  if (Array.isArray(d.spieler) && d.spieler.length) s.spieler = d.spieler.slice(0, 4).map((p) => ({ ...neuerSpieler(), ...ort(p, neuerSpieler()), kisten: ganz(p?.kisten) }));
  return s;
}
