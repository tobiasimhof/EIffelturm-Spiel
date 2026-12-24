// Träger am Turm verbauen, Geld dafür bekommen und Prämien für fertige Bauabschnitte

import { ABSCHNITTE, TURMTEILE } from '../daten/turm.js';
import { GELD } from '../daten/werte.js';

export const fertig = (s) => s.platziert >= TURMTEILE.length;
// Der Bauabschnitt, an dem gerade gebaut wird. Ist alles fertig, gibt es keinen mehr
export const abschnittVon = (s) => ABSCHNITTE.find((a) => s.platziert < a.bis) ?? null;

export function platziere(s, stueck) {
  const menge = Math.min(stueck, TURMTEILE.length - s.platziert), vorher = s.platziert;
  if (menge <= 0) return;
  s.platziert += menge;
  s.geld += menge * GELD.jeTraeger;
  s.ereignisse.push({ typ: 'platziert', menge, geld: menge * GELD.jeTraeger });
  for (const a of ABSCHNITTE) if (vorher < a.bis && s.platziert >= a.bis) {
    s.geld += a.praemie;
    s.ereignisse.push({ typ: 'abschnitt', abschnitt: a, praemie: a.praemie });
  }
  if (fertig(s)) s.ereignisse.push({ typ: 'pfeiler-fertig' });
}
