// Träger am Turm verbauen, Geld dafür bekommen und Prämien für fertige Bauabschnitte
//
// s.platziert zählt alle Träger, erst die am ersten Pfeiler, dann die am zweiten. Fertige Abschnitte sind immer ganz. Im aktuellen darf man frei wählen, wo man
// weitermacht: s.gesetzt sind die Nummern der Teile, die darin schon sitzen.

import { GRENZE, GRENZE_ZWEI } from '../daten/baustelle.js';
import { ABSCHNITTE, JE_PFEILER, TURMTEILE } from '../daten/turm.js';
import { GERUEST } from '../daten/geruest.js';
import { GELD } from '../daten/werte.js';

export const fertig = (s) => s.platziert >= TURMTEILE.length;
export const pfeilerFertig = (s) => Math.floor(s.platziert / JE_PFEILER); // so viele stehen ganz
// Steht der erste Pfeiler, ist der Zaun rechts weg, und man baut und läuft bis hinter den zweiten
export const zweiterOffen = (s) => s.platziert >= JE_PFEILER;
export const bauplatz = (s) => (zweiterOffen(s) ? GRENZE_ZWEI : GRENZE);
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

// Ein Teil sitzt. von: Ein Monteur hat es dort eingesetzt, { x, y, z }
export function setzeEin(s, teil, von = null) {
  if (fertig(s) || istGesetzt(s, teil)) return false;
  const a = abschnittVon(s);
  s.gesetzt = [...gesetzte(s), teil];
  s.platziert += 1;
  s.geld += GELD.jeTraeger;
  s.ereignisse.push({ typ: 'platziert', menge: 1, geld: GELD.jeTraeger, teil, von });
  if (s.platziert >= a.bis) {
    s.gesetzt = [];
    s.geld += a.praemie;
    s.ereignisse.push({ typ: 'abschnitt', abschnitt: a, praemie: a.praemie });
  }
  const ebene = GERUEST.find((e) => e.nr && e.ab === s.platziert);
  if (ebene) s.ereignisse.push({ typ: 'ebene', stufe: ebene.stufe, pfeiler: ebene.pfeiler });
  if (s.platziert % JE_PFEILER === 0) s.ereignisse.push({ typ: 'pfeiler-fertig', pfeiler: a.pfeiler });
  return true;
}
