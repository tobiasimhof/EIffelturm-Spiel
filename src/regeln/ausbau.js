// Kaufen und freischalten: Was darf man, was kostet es, was bringt es?

import { ANFANG } from '../daten/werte.js';
import { ANGEBOT, WARE } from '../daten/angebot.js';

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
export const anzahl = (s, art) => [...s.bauten, ...s.lager, ...(s.bau ? [s.bau.baute] : [])].filter((b) => b.art === art).length;

export function preisVon(s, w) {
  // Die ersten zwei Formen hat man schon, ab der dritten wird es teurer
  return w.preis + (w.teurer ? w.teurer * Math.max(0, anzahl(s, w.bringt) - 2) : 0);
}

// gekauft, voll (mehr geht nicht), gesperrt (etwas fehlt vorher), teuer (Geld fehlt), kaufbar
export function lageVon(s, w) {
  if (w.hoechstens) { if (anzahl(s, w.bringt) >= w.hoechstens) return w.hoechstens === 1 ? 'gekauft' : 'voll'; }
  else if (hatGekauft(s, w.id)) return 'gekauft';
  if (w.braucht?.some((id) => !hatGekauft(s, id))) return 'gesperrt';
  return s.geld >= preisVon(s, w) ? 'kaufbar' : 'teuer';
}

export const fehltFuer = (s, w) => (w.braucht ?? []).filter((id) => !hatGekauft(s, id)).map((id) => WARE[id]);
export const kaufbarBei = (s, haendler) => ANGEBOT.filter((w) => w.bei === haendler && lageVon(s, w) === 'kaufbar');

export function kaufe(s, id) {
  const w = WARE[id];
  if (!w || lageVon(s, w) !== 'kaufbar') return false;
  s.geld -= preisVon(s, w);
  if (!w.hoechstens) s.gekauft.push(id);
  if (w.bringt) s.lager.push({ id: s.naechsteId++, art: w.bringt, ...(w.bringt === 'form' ? { zustand: 'leer', rest: 0 } : {}) });
  s.ereignisse.push({ typ: 'gekauft', ware: id });
  return true;
}
