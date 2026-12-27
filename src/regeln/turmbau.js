// Träger am Turm verbauen, Geld dafür bekommen und Prämien für fertige Bauabschnitte
//
// Die ersten beiden Pfeiler baut man nacheinander, die letzten beiden gleichzeitig: Jeder hat seinen eigenen Stand.
// Reichen alle vier bis zur ersten Etage, geht es an allen zugleich weiter. So auch bei jedem Schritt danach (turm.js, SCHRITTE).
// Die zweite Etage liegt dort, wo die Hebebühne zuletzt hielt: Dort geht es erst los, wenn sie eine Ebene höher steht.
// s.platziert zählt alle Träger, s.jePfeiler die an jedem einzelnen. Fertige Abschnitte sind immer ganz. In denen, an denen
// gerade gebaut wird, darf man frei wählen, wo man weitermacht: s.gesetzt sind die Nummern der Teile, die darin schon sitzen.

import { GRENZE, GRENZE_ALLE, GRENZE_ZWEI, PFEILER, amPfeiler, pfeilerBei } from '../daten/baustelle.js';
import { ABSCHNITTE, ALLE_PFEILER, JE_PFEILER, SCHRITTE, TURMTEILE, pfeilerVon } from '../daten/turm.js';
import { BUEHNEN } from '../daten/aufzug.js';
import { ETAGEN, GERUEST } from '../daten/geruest.js';
import { GELD } from '../daten/werte.js';
import { merkeGuete, mitGuete } from './sorten.js';

// Passt es nicht zur Summe (Spielstand bis v0.24.1), sitzen alle der Reihe nach
export function jePfeiler(s) {
  if (s.jePfeiler?.length !== ALLE_PFEILER.length || s.jePfeiler.reduce((a, b) => a + b, 0) !== s.platziert) s.jePfeiler = ALLE_PFEILER.map((p) => SCHRITTE.reduce((n, x) => n + Math.min(x.je, Math.max(0, s.platziert - x.ab - p * x.je)), 0));
  return s.jePfeiler;
}
const steht = (s, p) => jePfeiler(s)[p] >= JE_PFEILER; // bis zur ersten Etage
export const fertig = (s) => s.platziert >= TURMTEILE.length;
export const pfeilerFertig = (s) => jePfeiler(s).filter((n) => n >= JE_PFEILER).length; // so viele stehen ganz
export const etageFertig = (s, nr = 0) => jePfeiler(s).every((n) => n >= ETAGEN[nr].ab); // nr: 0 die erste, 1 die zweite
// Alle vier Pfeiler sind hoch genug für die zweite Etage, aber die Hebebühne liegt noch im Weg
const DRUEBER = BUEHNEN.at(-1).y - 1e-6;
export const machtPlatz = (s) => s.gekauft.includes('aufzug') && s.aufzug.buehne < DRUEBER && jePfeiler(s).every((n) => n >= SCHRITTE[3].davor);
// Steht der erste Pfeiler, ist der Zaun rechts weg, und man baut und läuft bis hinter den zweiten. Danach fällt auch der Zaun hinten
export const zweiterOffen = (s) => steht(s, 0);
export const alleOffen = (s) => steht(s, 0) && steht(s, 1);
export const bauplatz = (s) => (alleOffen(s) ? GRENZE_ALLE : zweiterOffen(s) ? GRENZE_ZWEI : GRENZE);
const offen = (s, p) => !p || (p === 1 ? zweiterOffen(s) : alleOffen(s));
// Bis hierher darf man an diesem Pfeiler schon bauen, in Teilen. Einen neuen Schritt fängt man erst an, wenn alle vier mit dem alten fertig sind
export function offenBis(s, p) {
  const wenig = Math.min(...jePfeiler(s)), x = SCHRITTE.findLast((e, i) => wenig >= e.davor && !(i === 3 && machtPlatz(s)));
  return offen(s, p) ? x.davor + x.je : 0;
}
// An diesen Pfeilern wird gerade gebaut: erst an einem, dann an zweien, danach an allen
export const wirdGebaut = (s, p) => jePfeiler(s)[p] < offenBis(s, p);
export const imBau = (s) => ALLE_PFEILER.filter((p) => wirdGebaut(s, p));
// An welchem baut man, wenn man hier steht? Steht der an dieser Stelle schon, dann am nächstgelegenen. null: alles fertig
export function pfeilerFuer(s, { x, z }) {
  const hier = pfeilerBei(x, z);
  if (wirdGebaut(s, hier)) return hier;
  const weit = (p) => { const [px, pz] = amPfeiler(p, PFEILER.x, PFEILER.z); return Math.hypot(px - x, pz - z); };
  return imBau(s).sort((a, b) => weit(a) - weit(b))[0] ?? null;
}
export const pfeilerHier = (s) => pfeilerFuer(s, s.figur);

// Der Bauabschnitt, an dem dieser Pfeiler gerade ist. null, wenn dort gerade nichts zu bauen ist
const JE_ABSCHNITTE = ALLE_PFEILER.map((p) => ABSCHNITTE.filter((a) => a.pfeiler === p));
const naechster = (s, p) => JE_ABSCHNITTE[p].find((a) => jePfeiler(s)[p] < a.voll) ?? null;
export const abschnittVon = (s, p = pfeilerHier(s)) => (p === null || !wirdGebaut(s, p) ? null : naechster(s, p));
export const drinIn = (s, a) => jePfeiler(s)[a.pfeiler] - a.davor; // so viele Teile sitzen in diesem Abschnitt, wenn dort gebaut wird
export const fertigeAbschnitte = (s) => ABSCHNITTE.filter((a) => a.voll <= jePfeiler(s)[a.pfeiler]).length;

// Was gerade sitzt und was noch fehlt. Wird viele Male je Bild gebraucht, deshalb gemerkt, bis sich etwas ändert
// drin: Teile in den Abschnitten, an denen gebaut wird. je: für jeden Pfeiler, was fehlt (offen) und das jeweils nächste Teil jedes Strangs (dran)
const gemerkt = new WeakMap();
function lage(s) {
  const je = jePfeiler(s), alt = gemerkt.get(s), wartet = machtPlatz(s);
  if (alt?.je === je && alt.liste === s.gesetzt && alt.wartet === wartet) return alt;
  const abschnitte = ALLE_PFEILER.map((p) => naechster(s, p)), wahl = new Set(s.gesetzt);
  // Passt die Liste nicht zur Anzahl (alter Spielstand), gelten in diesem Abschnitt die ersten
  const teile = abschnitte.flatMap((a) => {
    if (!a) return [];
    const n = drinIn(s, a), hier = [...wahl].filter((i) => i >= a.von && i < a.bis);
    return hier.length === n ? hier : Array.from({ length: n }, (_, i) => a.von + i);
  });
  if (teile.length !== s.gesetzt.length || teile.some((i) => !wahl.has(i))) s.gesetzt = teile;
  const drin = new Set(s.gesetzt);
  const neu = {
    je, liste: s.gesetzt, wartet, abschnitte, drin,
    pfeiler: abschnitte.map((a, p) => {
      const offene = [], dran = new Map();
      if (a && wirdGebaut(s, p)) for (let i = a.von; i < a.bis; i++) if (!drin.has(i)) { offene.push(i); if (!dran.has(TURMTEILE[i].strang)) dran.set(TURMTEILE[i].strang, i); }
      return { offene, dran };
    }),
  };
  neu.offene = neu.pfeiler.flatMap((x) => x.offene);
  neu.dran = new Map(neu.pfeiler.flatMap((x) => [...x.dran]));
  gemerkt.set(s, neu);
  return neu;
}
export const gesetzte = (s) => lage(s).liste;
export function istGesetzt(s, nr) {
  const l = lage(s), a = l.abschnitte[pfeilerVon(nr)];
  return !a || nr < a.von || l.drin.has(nr);
}
// Was in den Abschnitten noch fehlt, und davon das jeweils nächste Teil: Strang → Nummer. p: nur an diesem Pfeiler
export const offeneTeile = (s, p = null) => (p === null ? lage(s).offene : lage(s).pfeiler[p].offene);
export const naechsteTeile = (s, p = null) => (p === null ? lage(s).dran : lage(s).pfeiler[p].dran);

// Ein Teil sitzt. von: Ein Monteur hat es dort eingesetzt, { x, y, z }. guete: poliert und Glanzstück bringen mehr Geld (sorten.js)
export function setzeEin(s, teil, von = null, guete = 0) {
  const p = pfeilerVon(teil);
  if (!(teil >= 0) || !wirdGebaut(s, p) || istGesetzt(s, teil)) return false;
  const a = abschnittVon(s, p), drin = [...gesetzte(s), teil];
  s.jePfeiler = jePfeiler(s).map((n, i) => (i === p ? n + 1 : n));
  s.platziert += 1;
  merkeGuete(s, teil, guete);
  const geld = [GELD.jeTraeger, GELD.poliert, GELD.glanz][guete];
  s.geld += geld;
  s.ereignisse.push({ typ: 'platziert', menge: 1, geld, teil, von, ...mitGuete(guete) });
  const bis = jePfeiler(s)[p], voll = bis >= a.voll;
  s.gesetzt = voll ? drin.filter((i) => pfeilerVon(i) !== p) : drin;
  if (voll) {
    s.geld += a.praemie;
    s.ereignisse.push({ typ: 'abschnitt', abschnitt: a, praemie: a.praemie });
  }
  const ebene = GERUEST.find((e) => e.nr && !e.schwebt && e.pfeiler === p && e.ab === bis);
  if (ebene) s.ereignisse.push({ typ: 'ebene', stufe: ebene.stufe, pfeiler: p });
  if (bis === JE_PFEILER) s.ereignisse.push({ typ: 'pfeiler-fertig', pfeiler: p });
  // Alle vier sind mit einem Schritt fertig. Beim ersten sagt es schon die Meldung vom letzten Pfeiler
  const nr = SCHRITTE.findIndex((x) => bis === x.davor + x.je);
  if (nr > 0 && jePfeiler(s).every((n) => n >= bis)) s.ereignisse.push({ typ: 'schritt-fertig', nr });
  return true;
}
