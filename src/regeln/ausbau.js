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

// Bandstücke, die man noch hat, und die verlegten
export const alleBandstuecke = (s) => s.baender.reduce((n, b) => n + b.zellen.length, s.bandstuecke);
// Wie oft man eine Ware schon hat, die es mehrmals gibt
export const stueckzahl = (s, w) => (w.bringt ? anzahl(s, w.bringt) : Math.floor(alleBandstuecke(s) / w.baender));

export function preisVon(s, w) {
  // Bei einer Liste steht der erste Preis für das erste Stück, das man dazukauft. Eine Form hat man schon.
  if (Array.isArray(w.preis)) return w.preis[Math.min(w.preis.length, Math.max(1, stueckzahl(s, w))) - 1];
  return w.preis + (w.teurer ? w.teurer * Math.max(0, stueckzahl(s, w) - w.frei) : 0);
}

// So viele Stück darf man zurzeit haben
export const grenzeVon = (s, w) => (!s.automatik && w.anfangs) || w.hoechstens;

// gekauft, voll (mehr geht nicht), gesperrt (etwas fehlt vorher), teuer (Geld fehlt), kaufbar
export function lageVon(s, w) {
  if (w.hoechstens) { if (stueckzahl(s, w) >= grenzeVon(s, w)) return w.hoechstens === 1 ? 'gekauft' : 'voll'; }
  else if (hatGekauft(s, w.id)) return 'gekauft';
  if (w.spaeter && !s.automatik) return 'gesperrt';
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
  if (w.baender) s.bandstuecke += w.baender;
  if (w.bringt) s.lager.push({ id: s.naechsteId++, art: w.bringt, ...(w.bringt === 'form' ? { zustand: 'leer', rest: 0 } : {}) });
  s.ereignisse.push({ typ: 'gekauft', ware: id });
  return true;
}
