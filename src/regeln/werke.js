// Öfen und Walzwerke. Das erste von jedem gehört zur Baustelle, sein Inhalt steht in s.ofen und s.walzwerk.
// Weitere kauft man. Das sind Bauten: Sie tragen ihren Inhalt selbst, und Rührmaschine oder Walzmotor sind schon eingebaut.

import { FUNKELT_BIS } from '../daten/werte.js';
import { legeZu } from './sorten.js';

export const neuerOfen = () => ({ erz: 0, kohle: 0, fluessig: 0, schmilzt: 0, rest: 0, dauer: 5 });
export const neuesWalzwerk = () => ({ bloecke: 0, traeger: 0, lauf: 0 }); // lauf: Fortschritt des Walzmotors in Sekunden
export const NEUES_WERK = { ofen: neuerOfen, walzwerk: neuesWalzwerk };
const MASCHINE = { ofen: 'ruehrmaschine', walzwerk: 'walzmotor' };

// Was in diesem Ofen oder Walzwerk liegt. st: eine Station oder ein Eintrag aus werke()
export const inhaltVon = (s, st) => st.baute ?? st.inhalt ?? s[st.art];
// Arbeitet es ohne einen Handgriff?
export const laeuftSelbst = (s, st) => !!st.baute || s.bauten.some((b) => b.art === MASCHINE[st.art]);
// An diesem Walzwerk sitzt eine Poliermaschine. Gezählt werden nur die Maschinen (s.polierer): Zuerst bekommt sie das erste Walzwerk, dann reihum die gekauften
export const poliertSelbst = (s, st) => s.polierer > 0 && werke(s, 'walzwerk').findIndex((w) => w.baute === st.baute) < s.polierer;
// Alles, was auf seinem Tisch liegt, ist dann poliert. Mit etwas Glück (0 bis 1) wird ein Träger dabei zum Glanzstück
export function poliere(s, st, glueck = 0) {
  const w = inhaltVon(s, st), roh = w.traeger - (w.poliert ?? 0) - (w.glanz ?? 0);
  if (roh <= 0 || !poliertSelbst(s, st)) return;
  const glanz = Array.from({ length: roh }, () => Math.random() < glueck).filter(Boolean).length;
  legeZu(w, 0, { poliert: roh - glanz, glanz });
  if (!glanz) return;
  s.ereignisse.push({ typ: 'glanzstueck', werk: st, menge: glanz, funkelt: glueck <= FUNKELT_BIS, erstes: !s.kenntGlanz });
  s.kenntGlanz = true;
}
// Alle dieser Art: { art, schluessel, baute (nur bei gekauften) }. Was man gerade umstellt, steht still
export const werke = (s, art) => [{ art, schluessel: art }, ...s.bauten.filter((b) => b.art === art).map((baute) => ({ art, schluessel: `baute-${baute.id}`, baute }))];
