// Kaufen und freischalten: Was darf man, was kostet es, was bringt es?

import { ANFANG } from '../daten/werte.js';
import { ANGEBOT, WARE } from '../daten/angebot.js';
import { ARBEITER_AB, STATIONEN } from '../daten/baustelle.js';
import { aufzugPlatzFrei } from './bauen.js';
import { etageFertig, pfeilerFertig } from './turmbau.js';
import { NEUES_WERK } from './werke.js';

const hatGekauft = (s, id) => s.gekauft.includes(id);

// Alle Werte mit den gekauften Verbesserungen
const gemerkt = new WeakMap(); // wird viele Male je Bild gebraucht
export function koennen(s) {
  const alt = gemerkt.get(s.gekauft);
  if (alt?.anzahl === s.gekauft.length) return alt.k;
  const k = { ...ANFANG };
  for (const w of ANGEBOT) if (w.wirkt && hatGekauft(s, w.id)) Object.assign(k, w.wirkt);
  gemerkt.set(s.gekauft, { anzahl: s.gekauft.length, k });
  return k;
}

// So viele Stück einer Baute hat man insgesamt, auch im Lager und gerade in der Hand
export const anzahl = (s, art) => [...s.bauten, ...s.lager, ...(s.bau && !s.bau.baute.anlage ? [s.bau.baute] : [])].filter((b) => b.art === art).length;

// Wie oft man eine Ware schon hat, die es mehrmals gibt. Ein Ofen und ein Walzwerk stehen von Anfang an da
export const stueckzahl = (s, w) => (w.zaehlt ? s[w.zaehlt] : anzahl(s, w.bringt) + (STATIONEN[w.bringt] ? 1 : 0));
// Förderbänder zieht man, sobald man sie freigeschaltet hat
export const darfBand = (s) => hatGekauft(s, 'transport-1');
export const darfRinne = (s) => hatGekauft(s, 'rinne');

// da: So viele hat man schon
export function preisVon(s, w, da = stueckzahl(s, w)) {
  // Bei einer Liste steht der erste Preis für das erste Stück, das man dazukauft. Eine Form, einen Ofen und ein Walzwerk hat man schon.
  if (Array.isArray(w.preis)) return w.preis[Math.min(w.preis.length, Math.max(1, da)) - 1];
  return w.preis + (w.teurer ?? 0) * da;
}

// So viele Stück darf man zurzeit haben. Bei manchen steigt es mit jedem Pfeiler, der steht, und zuletzt mit der ersten Etage (mitPfeiler)
export const grenzeVon = (s, w) => (w.jeWerk ? Math.min(w.hoechstens, anzahl(s, w.jeWerk) + 1) : !s.automatik && w.anfangs) || w.mitPfeiler?.[pfeilerFertig(s) + (etageFertig(s) ? 1 : 0)] || w.hoechstens;

// Automatisieren darf man noch nicht, es steht noch kein Pfeiler oder die Etage noch nicht, oder es gibt noch keine Arbeiter oder keine Poliermaschine
export const zuFrueh = (s, w) => (w.spaeter && !s.automatik) || pfeilerFertig(s) < (w.ab ?? 0) || (w.etage && !etageFertig(s)) || (w.arbeiter && s.platziert < ARBEITER_AB) || (w.polieren && !s.polierer) || false;
// Am Boden steht noch etwas an seinem Platz
export const ohnePlatz = (s, w) => !!w.platz && !aufzugPlatzFrei(s);
// gekauft, voll (mehr geht nicht), gesperrt (etwas fehlt vorher), teuer (Geld fehlt), kaufbar
export function lageVon(s, w) {
  if (zuFrueh(s, w)) return 'gesperrt';
  if (w.hoechstens) { if (stueckzahl(s, w) >= grenzeVon(s, w)) return w.hoechstens === 1 ? 'gekauft' : 'voll'; }
  else if (hatGekauft(s, w.id)) return 'gekauft';
  if (w.braucht?.some((id) => !hatGekauft(s, id)) || ohnePlatz(s, w)) return 'gesperrt';
  return s.geld >= preisVon(s, w) ? 'kaufbar' : 'teuer';
}

export const fehltFuer = (s, w) => (w.braucht ?? []).filter((id) => !hatGekauft(s, id)).map((id) => WARE[id]);
export const kaufbarBei = (s, haendler) => ANGEBOT.filter((w) => w.bei === haendler && lageVon(s, w) === 'kaufbar');

export function kaufe(s, id) {
  const w = WARE[id];
  if (!w || lageVon(s, w) !== 'kaufbar') return false;
  s.geld -= preisVon(s, w);
  if (!w.hoechstens) s.gekauft.push(id);
  if (w.zaehlt) s[w.zaehlt] += 1;
  if (w.bringt) s.lager.push({ id: s.naechsteId++, art: w.bringt, ...(w.bringt === 'form' ? { zustand: 'leer', rest: 0 } : NEUES_WERK[w.bringt]?.()) });
  s.ereignisse.push({ typ: 'gekauft', ware: id });
  return true;
}
