// Der Trainingspark: Hantel stemmen, XP sammeln, stärker werden.
//
// Ein Zeiger läuft auf einer Skala hin und her. Wer klickt, wenn er im grünen Bereich ist, bekommt XP.
// Bei jedem Treffer wird der Bereich schmaler, nach einem Fehler ist er wieder breit. Daneben gibt es nichts.
// Man muss nicht trainieren: Ohne Training trägt man einfach immer nur ein Eisen.

import { TRAINING } from '../daten/werte.js';

export const HOECHSTENS = TRAINING.staerke.length + 1;
// So viele Blöcke oder Träger trägt man auf einmal
export const tragkraft = (s) => s.staerke.stufe;
export const ausgelernt = (s) => s.staerke.stufe >= HOECHSTENS;
export const brauchtXp = (s) => TRAINING.staerke[s.staerke.stufe - 1] ?? 0;

// phase läuft immer weiter. Der Zeiger geht von 0 nach 1 und wieder zurück
const hinUndHer = (phase) => { const p = ((phase % 2) + 2) % 2; return p < 1 ? p : 2 - p; };
export const zeigerOrt = (u) => hinUndHer(u.phase);
export const imGruenen = (u, ort = zeigerOrt(u)) => Math.abs(ort - u.mitte) <= u.breit / 2;

// Der nächste grüne Bereich liegt immer ein Stück voraus und nie unter dem Zeiger, damit man Zeit zum Hinschauen hat
function neuerBereich(u) {
  u.nr++;
  let voraus = 0.35 + 0.25 * ((u.nr * 0.618) % 1);
  do {
    u.mitte = Math.min(0.84, Math.max(0.16, hinUndHer(u.phase + voraus)));
    voraus += 0.05;
  } while (Math.abs(u.mitte - zeigerOrt(u)) < 0.28);
  u.breit = Math.max(TRAINING.schmal, TRAINING.breit * TRAINING.kleiner ** u.serie);
  u.neu = false;
}
function beginne() {
  const u = { phase: 0, nr: 0, serie: 0, mitte: 0.5, breit: 0, neu: false, pause: TRAINING.anfang, lief: 0, erfolg: null };
  neuerBereich(u);
  return u;
}

// Ein Zeitschritt an der Hantel. vor: So viele Sekunden liegt der Klick schon zurück (der Stift meldet ihn erst beim Abheben)
export function uebe(s, dt, klick, vor = 0) {
  s.parkBis = 0; // Den Weg kennt man jetzt
  const u = (s.uebung ??= beginne());
  if (u.pause > 0) { // Hantel oben oder abgesetzt: Klicks zählen erst danach wieder
    u.pause -= dt;
    if (u.neu && u.pause < TRAINING.schauen) neuerBereich(u);
    if (u.pause <= 0) { u.erfolg = null; u.lief = 0; }
    return klick;
  }
  if (!klick) { u.phase += TRAINING.tempo * dt; u.lief += dt; return false; }
  u.phase -= TRAINING.tempo * Math.min(vor, u.lief);
  u.erfolg = imGruenen(u);
  u.serie = u.erfolg ? u.serie + 1 : 0;
  u.pause = u.erfolg ? TRAINING.oben : TRAINING.daneben;
  u.neu = true;
  s.ereignisse.push({ typ: 'gestemmt', treffer: u.erfolg, serie: u.serie });
  if (u.erfolg) bekommeXp(s, TRAINING.treffer);
  return true;
}

function bekommeXp(s, xp) {
  const k = s.staerke;
  k.xp += xp;
  while (!ausgelernt(s) && k.xp >= brauchtXp(s)) {
    k.xp -= brauchtXp(s);
    k.stufe++;
    s.ereignisse.push({ typ: 'staerker', stufe: k.stufe });
  }
  if (ausgelernt(s)) k.xp = 0;
}

// Zum ersten Mal bleibt etwas liegen, weil man nicht mehr tragen kann: Das Spiel zeigt einmal den Weg zum Park.
// Wer nicht hinwill, liest nach zwei Trägern wieder die normalen Hinweise.
export function merkeZuSchwer(s) {
  if (s.parkBis !== null || ausgelernt(s)) return;
  s.parkBis = s.platziert + 2;
  s.ereignisse.push({ typ: 'zu-schwer' });
}
export const zeigtPark = (s) => !ausgelernt(s) && s.platziert < (s.parkBis ?? 0);
