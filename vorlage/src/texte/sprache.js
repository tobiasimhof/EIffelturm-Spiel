// Deutsch oder Englisch. Welche Sprache gilt, steht schon oben in index.html fest. Wechselt man sie im Menü, lädt die Seite neu.
// Im Code steht immer der deutsche Text: L('Spielen') oder L`Noch ${n} Kisten`. Den englischen holt L aus englisch.js.

import { ENGLISCH } from './englisch.js';

export const SPRACHE = globalThis.__sprache === 'en' ? 'en' : 'de';
export const LAND = SPRACHE === 'en' ? 'en-US' : 'de-DE'; // für Zahlen und Datum

const EN = SPRACHE === 'en';
export const schluesselVon = (teile) => teile.reduce((t, x, i) => `${t}{${i - 1}}${x}`); // „Noch {0} Kisten“

export function L(teile, ...werte) {
  if (typeof teile === 'string') return EN ? ENGLISCH[teile] ?? teile : teile;
  if (!EN) return teile.reduce((t, x, i) => t + werte[i - 1] + x);
  const k = schluesselVon(teile);
  return (ENGLISCH[k] ?? k).replace(/\{(\d+)\}/g, (_, i) => werte[i]);
}
