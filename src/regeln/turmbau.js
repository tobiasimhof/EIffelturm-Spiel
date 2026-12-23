// Träger am Turm verbauen und Geld dafür bekommen

import { TURMTEILE } from '../daten/turm.js';
import { GELD } from '../daten/werte.js';

export const fertig = (s) => s.platziert >= TURMTEILE.length;

export function platziere(s, stueck) {
  const menge = Math.min(stueck, TURMTEILE.length - s.platziert);
  if (menge <= 0) return;
  s.platziert += menge;
  s.geld += menge * GELD.jeTraeger;
  s.ereignisse.push({ typ: 'platziert', menge, geld: menge * GELD.jeTraeger });
  if (fertig(s)) s.ereignisse.push({ typ: 'pfeiler-fertig' });
}
