// Spielstand und Einstellungen im Browser ablegen

import { alsDatei, packe, entpacke, liesDatei } from '../regeln/speichern.js';
import { STAND_VERSION } from '../regeln/spiel.js';

const STAND = 'eiffelturm-spielstand', SICHERUNG = 'eiffelturm-spielstand-vorher', EINSTELLUNGEN = 'eiffelturm-einstellungen';
// Wer am Gerät weniger Bewegung eingestellt hat, bei dem wackelt das Bild beim Gehen nicht
const ruhig = !!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
// Am Tablet ist das Teuerste an der Grafik anfangs aus. Im Menü lässt es sich einschalten
const tablet = !!globalThis.matchMedia?.('(pointer: coarse)').matches;
export const VORGABE = { laut: 0.7, musik: 0.5, umsehen: 1, schatten: true, weich: !tablet, laub: !tablet, strahlen: !tablet, spiegel: !tablet, leuchten: true, fein: true, sichtfeld: 65, wackeln: !ruhig };

function schreibe(k, w) { try { localStorage.setItem(k, w); return true; } catch { return false; } }
function lies(k) { try { return localStorage.getItem(k); } catch { return null; } }

export const speichereStand = (s) => schreibe(STAND, packe(s));
export const ladeStand = () => entpacke(lies(STAND));
// Liegt da noch ein Spielstand aus einer Fassung, die nicht mehr passt?
export function alterStand() {
  try { return JSON.parse(lies(STAND)).version < STAND_VERSION; } catch { return false; }
}
export const fuerDatei = alsDatei; // zum Mitnehmen auf ein anderes Gerät
// Ein anderer Stand kommt an die Stelle von diesem. Der bisherige (s) bleibt als Sicherung liegen, man kann ihn zurückholen
export function ersetzeStand(text, s) {
  const war = lies(SICHERUNG);
  if (s.spielzeit > 0 && !schreibe(SICHERUNG, alsDatei(s))) return false;
  if (schreibe(STAND, text)) return true;
  if (war !== null) schreibe(SICHERUNG, war);
  return false;
}
// Der Stand von vor dem letzten Laden: { text, stand, am } oder null
export function sicherung() {
  const text = lies(SICHERUNG), d = text ? liesDatei(text) : null;
  return d?.stand ? { text, ...d } : null;
}
export const speichereEinstellungen = (e) => schreibe(EINSTELLUNGEN, JSON.stringify(e));

export function ladeEinstellungen() {
  let e = null;
  try { e = JSON.parse(lies(EINSTELLUNGEN)); } catch { /* unlesbar: Vorgabe */ }
  const zahl = (w, min, max, ersatz) => (typeof w === 'number' && w >= min && w <= max ? w : ersatz);
  return {
    sprache: ['de', 'en'].includes(e?.sprache) ? e.sprache : null, // null: die vom Browser. Gelesen wird sie schon oben in index.html
    laut: zahl(e?.laut, 0, 1, VORGABE.laut),
    musik: zahl(e?.musik, 0, 1, VORGABE.musik),
    umsehen: zahl(e?.umsehen, 0.2, 3, VORGABE.umsehen),
    schatten: typeof e?.schatten === 'boolean' ? e.schatten : VORGABE.schatten,
    weich: typeof e?.weich === 'boolean' ? e.weich : VORGABE.weich,
    laub: typeof e?.laub === 'boolean' ? e.laub : VORGABE.laub,
    strahlen: typeof e?.strahlen === 'boolean' ? e.strahlen : VORGABE.strahlen,
    spiegel: typeof e?.spiegel === 'boolean' ? e.spiegel : VORGABE.spiegel,
    leuchten: typeof e?.leuchten === 'boolean' ? e.leuchten : VORGABE.leuchten,
    fein: typeof e?.fein === 'boolean' ? e.fein : VORGABE.fein,
    sichtfeld: zahl(e?.sichtfeld, 50, 90, VORGABE.sichtfeld),
    wackeln: typeof e?.wackeln === 'boolean' ? e.wackeln : VORGABE.wackeln,
  };
}
