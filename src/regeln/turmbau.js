// Träger am Turm verbauen, Geld dafür bekommen und Prämien für fertige Bauabschnitte
//
// Die ersten beiden Pfeiler baut man nacheinander, die letzten beiden gleichzeitig: Jeder hat seinen eigenen Stand.
// s.platziert zählt alle Träger, s.jePfeiler die an jedem einzelnen. Fertige Abschnitte sind immer ganz. In denen, an denen
// gerade gebaut wird, darf man frei wählen, wo man weitermacht: s.gesetzt sind die Nummern der Teile, die darin schon sitzen.

import { GRENZE, GRENZE_ALLE, GRENZE_ZWEI, PFEILER, amPfeiler, pfeilerBei } from '../daten/baustelle.js';
import { ABSCHNITTE, ALLE_PFEILER, JE_PFEILER, TURMTEILE, pfeilerVon } from '../daten/turm.js';
import { GERUEST } from '../daten/geruest.js';
import { GELD } from '../daten/werte.js';

// Passt es nicht zur Summe (Spielstand bis v0.24.1), sitzen alle der Reihe nach
export function jePfeiler(s) {
  if (s.jePfeiler?.length !== ALLE_PFEILER.length || s.jePfeiler.reduce((a, b) => a + b, 0) !== s.platziert) s.jePfeiler = ALLE_PFEILER.map((p) => Math.min(JE_PFEILER, Math.max(0, s.platziert - p * JE_PFEILER)));
  return s.jePfeiler;
}
const steht = (s, p) => jePfeiler(s)[p] >= JE_PFEILER;
export const fertig = (s) => s.platziert >= TURMTEILE.length;
export const pfeilerFertig = (s) => jePfeiler(s).filter((n) => n >= JE_PFEILER).length; // so viele stehen ganz
// Bis hierhin (Nummer in TURMTEILE) ist dieser Pfeiler gebaut
export const gebautBis = (s, p) => p * JE_PFEILER + jePfeiler(s)[p];
// Steht der erste Pfeiler, ist der Zaun rechts weg, und man baut und läuft bis hinter den zweiten. Danach fällt auch der Zaun hinten
export const zweiterOffen = (s) => steht(s, 0);
export const alleOffen = (s) => steht(s, 0) && steht(s, 1);
export const bauplatz = (s) => (alleOffen(s) ? GRENZE_ALLE : zweiterOffen(s) ? GRENZE_ZWEI : GRENZE);
const offen = (s, p) => !p || (p === 1 ? zweiterOffen(s) : alleOffen(s));
// An diesen Pfeilern wird gerade gebaut: erst an einem, am Ende an zweien
export const imBau = (s) => ALLE_PFEILER.filter((p) => offen(s, p) && !steht(s, p));
export const wirdGebaut = (s, p) => offen(s, p) && !steht(s, p);
// An welchem baut man, wenn man hier steht? Steht der an dieser Stelle schon, dann am nächstgelegenen. null: alles fertig
export function pfeilerFuer(s, { x, z }) {
  const hier = pfeilerBei(x, z);
  if (wirdGebaut(s, hier)) return hier;
  const weit = (p) => { const [px, pz] = amPfeiler(p, PFEILER.x, PFEILER.z); return Math.hypot(px - x, pz - z); };
  return imBau(s).sort((a, b) => weit(a) - weit(b))[0] ?? null;
}
export const pfeilerHier = (s) => pfeilerFuer(s, s.figur);

// Der Bauabschnitt, an dem dieser Pfeiler gerade ist. Steht er ganz, gibt es keinen mehr
const JE_ABSCHNITTE = ALLE_PFEILER.map((p) => ABSCHNITTE.filter((a) => a.pfeiler === p));
export const abschnittVon = (s, p = pfeilerHier(s)) => (p === null ? null : JE_ABSCHNITTE[p].find((a) => gebautBis(s, p) < a.bis) ?? null);
export const fertigeAbschnitte = (s) => ABSCHNITTE.filter((a) => a.bis <= gebautBis(s, a.pfeiler)).length;

// Was gerade sitzt und was noch fehlt. Wird viele Male je Bild gebraucht, deshalb gemerkt, bis sich etwas ändert
// drin: Teile in den Abschnitten, an denen gebaut wird. je: für jeden Pfeiler, was fehlt (offen) und das jeweils nächste Teil jedes Strangs (dran)
const gemerkt = new WeakMap();
function lage(s) {
  const je = jePfeiler(s), alt = gemerkt.get(s);
  if (alt?.je === je && alt.liste === s.gesetzt) return alt;
  const abschnitte = ALLE_PFEILER.map((p) => abschnittVon(s, p)), wahl = new Set(s.gesetzt);
  // Passt die Liste nicht zur Anzahl (alter Spielstand), gelten in diesem Abschnitt die ersten
  const teile = abschnitte.flatMap((a, p) => {
    if (!a) return [];
    const n = gebautBis(s, p) - a.von, hier = [...wahl].filter((i) => i >= a.von && i < a.bis);
    return hier.length === n ? hier : Array.from({ length: n }, (_, i) => a.von + i);
  });
  if (teile.length !== s.gesetzt.length || teile.some((i) => !wahl.has(i))) s.gesetzt = teile;
  const drin = new Set(s.gesetzt);
  const neu = {
    je, liste: s.gesetzt, abschnitte, drin,
    pfeiler: abschnitte.map((a, p) => {
      const offene = [], dran = new Map();
      if (a && offen(s, p)) for (let i = a.von; i < a.bis; i++) if (!drin.has(i)) { offene.push(i); if (!dran.has(TURMTEILE[i].strang)) dran.set(TURMTEILE[i].strang, i); }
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

// Ein Teil sitzt. von: Ein Monteur hat es dort eingesetzt, { x, y, z }
export function setzeEin(s, teil, von = null) {
  const p = pfeilerVon(teil);
  if (!(teil >= 0) || !wirdGebaut(s, p) || istGesetzt(s, teil)) return false;
  const a = abschnittVon(s, p), drin = [...gesetzte(s), teil];
  s.jePfeiler = jePfeiler(s).map((n, i) => (i === p ? n + 1 : n));
  s.platziert += 1;
  s.geld += GELD.jeTraeger;
  s.ereignisse.push({ typ: 'platziert', menge: 1, geld: GELD.jeTraeger, teil, von });
  const bis = gebautBis(s, p), voll = bis >= a.bis;
  s.gesetzt = voll ? drin.filter((i) => pfeilerVon(i) !== p) : drin;
  if (voll) {
    s.geld += a.praemie;
    s.ereignisse.push({ typ: 'abschnitt', abschnitt: a, praemie: a.praemie });
  }
  const ebene = GERUEST.find((e) => e.nr && e.pfeiler === p && e.ab === bis);
  if (ebene) s.ereignisse.push({ typ: 'ebene', stufe: ebene.stufe, pfeiler: p });
  if (steht(s, p)) s.ereignisse.push({ typ: 'pfeiler-fertig', pfeiler: p });
  return true;
}
