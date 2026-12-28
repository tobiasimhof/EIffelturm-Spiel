// Deutsch oder Englisch. Welche Sprache gilt, steht schon oben in index.html fest. Wechselt man sie im Menü, lädt die Seite neu.
// Im Code steht immer der deutsche Text: L('Hol Erz') oder L`Noch ${n} Träger`. Den englischen holt L aus englisch.js.

import { ENGLISCH } from './englisch.js';

export const SPRACHE = globalThis.__sprache === 'en' ? 'en' : 'de';
export const LAND = SPRACHE === 'en' ? 'en-US' : 'de-DE'; // für Zahlen und Datum
export const PROZENT = SPRACHE === 'en' ? '%' : ' %';

const EN = SPRACHE === 'en';
export const zitat = (t) => (EN ? `“${t}”` : `„${t}“`);
const klein = (t) => `${t}`.replace(/^./, (b) => b.toLowerCase());
const fuelle = (t, werte) => t.replace(/\{(\d+)(~?)\}/g, (_, i, k) => (k ? klein(werte[i]) : werte[i]));
const schluessel = new WeakMap(); // Vorlage → „Noch {0} Träger“
function schluesselVon(teile) {
  let k = schluessel.get(teile);
  if (k === undefined) schluessel.set(teile, k = teile.reduce((t, x, i) => `${t}{${i - 1}}${x}`));
  return k;
}

export function L(teile, ...werte) {
  if (typeof teile === 'string') return EN ? ENGLISCH[teile] ?? teile : teile;
  if (!EN) return teile.reduce((t, x, i) => t + werte[i - 1] + x);
  const k = schluesselVon(teile);
  return fuelle(ENGLISCH[k] ?? k, werte);
}
// Ein fertiger Text mit Zahlen darin, zum Beispiel „Schaft, Stück 3 von 22“. Im Wörterbuch steht er mit Platzhaltern
export function mitZahlen(text) {
  if (!EN) return text;
  const werte = [], k = text.replace(/\d+/g, (z) => `{${werte.push(z) - 1}}`);
  return fuelle(ENGLISCH[k] ?? k, werte);
}
