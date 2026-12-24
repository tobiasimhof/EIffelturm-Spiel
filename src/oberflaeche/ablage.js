// Spielstand und Einstellungen im Browser ablegen

import { packe, entpacke } from '../regeln/speichern.js';
import { STAND_VERSION } from '../regeln/spiel.js';

const STAND = 'eiffelturm-spielstand', EINSTELLUNGEN = 'eiffelturm-einstellungen';
// Wer am Gerät weniger Bewegung eingestellt hat, bei dem wackelt das Bild beim Gehen nicht
const ruhig = !!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
export const VORGABE = { laut: 0.7, umsehen: 1, schatten: true, fein: true, sichtfeld: 65, wackeln: !ruhig };

function schreibe(k, w) { try { localStorage.setItem(k, w); return true; } catch { return false; } }
function lies(k) { try { return localStorage.getItem(k); } catch { return null; } }

export const speichereStand = (s) => schreibe(STAND, packe(s));
export const ladeStand = () => entpacke(lies(STAND));
// Liegt da noch ein Spielstand aus einer Fassung, die nicht mehr passt?
export function alterStand() {
  try { return JSON.parse(lies(STAND)).version < STAND_VERSION; } catch { return false; }
}
export const speichereEinstellungen = (e) => schreibe(EINSTELLUNGEN, JSON.stringify(e));

export function ladeEinstellungen() {
  let e = null;
  try { e = JSON.parse(lies(EINSTELLUNGEN)); } catch { /* unlesbar: Vorgabe */ }
  const zahl = (w, min, max, ersatz) => (typeof w === 'number' && w >= min && w <= max ? w : ersatz);
  return {
    laut: zahl(e?.laut, 0, 1, VORGABE.laut),
    umsehen: zahl(e?.umsehen, 0.2, 3, VORGABE.umsehen),
    schatten: typeof e?.schatten === 'boolean' ? e.schatten : VORGABE.schatten,
    fein: typeof e?.fein === 'boolean' ? e.fein : VORGABE.fein,
    sichtfeld: zahl(e?.sichtfeld, 50, 90, VORGABE.sichtfeld),
    wackeln: typeof e?.wackeln === 'boolean' ? e.wackeln : VORGABE.wackeln,
  };
}
