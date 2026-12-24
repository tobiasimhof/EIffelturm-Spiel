// Träger am Turm verbauen, Geld dafür bekommen und Prämien für fertige Bauabschnitte
//
// s.platziert zählt alle Träger. Fertige Abschnitte sind immer ganz. Im aktuellen darf man frei wählen, wo man
// weitermacht: s.gesetzt sind die Nummern der Teile, die darin schon sitzen.

import { ABSCHNITTE, TURMTEILE } from '../daten/turm.js';
import { GERUEST } from '../daten/geruest.js';
import { GELD } from '../daten/werte.js';

export const fertig = (s) => s.platziert >= TURMTEILE.length;
// Der Bauabschnitt, an dem gerade gebaut wird. Ist alles fertig, gibt es keinen mehr
export const abschnittVon = (s) => ABSCHNITTE.find((a) => s.platziert < a.bis) ?? null;

// Welche Teile des Abschnitts schon sitzen. Passt die Liste nicht zur Anzahl (alter Spielstand), gelten die ersten
export function gesetzte(s) {
  const a = abschnittVon(s), n = a ? s.platziert - a.von : 0;
  if (s.gesetzt.length !== n || s.gesetzt.some((i) => i < a.von || i >= a.bis)) s.gesetzt = Array.from({ length: n }, (_, i) => a.von + i);
  return s.gesetzt;
}
export function istGesetzt(s, nr) {
  const a = abschnittVon(s);
  return !a || nr < a.von || (nr < a.bis && gesetzte(s).includes(nr));
}

// Was im Abschnitt noch fehlt, und davon das jeweils nächste Teil jedes Strangs
const gemerkt = new WeakMap();
function lage(s) {
  const liste = gesetzte(s), alt = gemerkt.get(s);
  if (alt?.platziert === s.platziert && alt.liste === liste) return alt;
  const a = abschnittVon(s), offen = [], dran = new Map();
  for (let i = a?.von ?? 0; i < (a?.bis ?? 0); i++) if (!liste.includes(i)) { offen.push(i); if (!dran.has(TURMTEILE[i].strang)) dran.set(TURMTEILE[i].strang, i); }
  const neu = { platziert: s.platziert, liste, offen, dran };
  gemerkt.set(s, neu);
  return neu;
}
export const offeneTeile = (s) => lage(s).offen;
export const naechsteTeile = (s) => lage(s).dran; // Strang → Nummer des Teils

// Ein Teil sitzt. seilzug: Es kam über ein Förderband
export function setzeEin(s, teil, seilzug = false) {
  if (fertig(s) || istGesetzt(s, teil)) return false;
  const a = abschnittVon(s);
  s.gesetzt = [...gesetzte(s), teil];
  s.platziert += 1;
  s.geld += GELD.jeTraeger;
  s.ereignisse.push({ typ: 'platziert', menge: 1, geld: GELD.jeTraeger, teil, seilzug });
  if (s.platziert >= a.bis) {
    s.gesetzt = [];
    s.geld += a.praemie;
    s.ereignisse.push({ typ: 'abschnitt', abschnitt: a, praemie: a.praemie });
  }
  const ebene = GERUEST.find((e) => e.nr && e.ab === s.platziert);
  if (ebene) s.ereignisse.push({ typ: 'ebene', nr: ebene.nr });
  if (fertig(s)) s.ereignisse.push({ typ: 'pfeiler-fertig' });
  return true;
}
// Der Seilzug nimmt immer das nächste freie Teil
export function ziehHoch(s) {
  const teil = offeneTeile(s)[0];
  return teil !== undefined && setzeEin(s, teil, true);
}
