// Spielstand in Text umwandeln und zurück. Wo der Text liegt, entscheidet die Oberfläche.

import { neuesSpiel, STAND_VERSION } from './spiel.js';
import { TURMTEILE } from '../daten/turm.js';
import { GRENZE } from '../daten/baustelle.js';

const HAND = ['erz', 'kohle', 'kelle', 'block', 'traeger'];
const FORM = ['leer', 'kuehlt', 'fertig'];

export function packe(s) {
  const { arbeit, ereignisse, ...stand } = s;
  return JSON.stringify(stand);
}

const zahl = (w, min, max, ersatz) => (Number.isFinite(w) ? Math.min(max, Math.max(min, w)) : ersatz);
const ganz = (w, max = 1e9) => Math.floor(zahl(w, 0, max, 0));

// Gibt null zurück, wenn der Text kein brauchbarer Spielstand ist
export function entpacke(text) {
  let roh;
  try { roh = JSON.parse(text); } catch { return null; }
  if (!roh || typeof roh !== 'object' || roh.version !== STAND_VERSION) return null;
  const s = neuesSpiel();
  s.geld = ganz(roh.geld);
  s.platziert = ganz(roh.platziert, TURMTEILE.length);
  s.spielzeit = zahl(roh.spielzeit, 0, 1e9, 0);
  if (HAND.includes(roh.hand?.art)) s.hand = { art: roh.hand.art, menge: Math.max(1, ganz(roh.hand.menge)) };
  s.ofen = { erz: ganz(roh.ofen?.erz), kohle: ganz(roh.ofen?.kohle), fluessig: roh.ofen?.fluessig === true };
  s.formen = s.formen.map((leer, i) => {
    const f = roh.formen?.[i];
    return FORM.includes(f?.zustand) ? { zustand: f.zustand, rest: zahl(f.rest, 0, 600, 0) } : leer;
  });
  s.walzwerk.traeger = ganz(roh.walzwerk?.traeger);
  s.figur = {
    x: zahl(roh.figur?.x, GRENZE.x1, GRENZE.x2, s.figur.x),
    z: zahl(roh.figur?.z, GRENZE.z1, GRENZE.z2, s.figur.z),
    blick: zahl(roh.figur?.blick, -10, 10, s.figur.blick),
  };
  // Volle Kelle ohne freie Form wäre eine Sackgasse
  if (s.hand?.art === 'kelle' && !s.formen.some((f) => f.zustand === 'leer')) s.hand = null;
  return s;
}
