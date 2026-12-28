// Welche Musik passt gerade? Gibt einen der Momente aus daten/musik.js zurück

import { ZWEI_Y } from '../daten/aufzug.js';
import { SPITZE } from '../daten/turm.js';

export function stimmung(s) {
  if (s.streik.an) return 'streik';
  if (s.aufzug.abgebaut && s.figur.y > SPITZE.y - 1) return 'spitze';
  return s.figur.y > ZWEI_Y - 0.5 ? 'oben' : 'bauen';
}
