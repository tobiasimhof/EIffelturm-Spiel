// Der Trainingspark: Hantel stemmen, XP sammeln, stärker werden.
//
// Ein Zeiger läuft auf einer Skala hin und her und bleibt nie stehen. Wer klickt, wenn er im grünen Bereich ist, bekommt XP.
// Bei jedem Treffer wird der Bereich schmaler und bringt mehr, nach einem Fehler ist er wieder breit. Daneben gibt es nichts.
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

// So viele XP bringt der nächste Treffer
export const wertVon = (u) => TRAINING.treffer[Math.min(u.serie, TRAINING.treffer.length - 1)];

// So weit läuft der Zeiger noch, bis er im grünen Bereich ankommt
function bisDahin(u) {
  let weg = 0;
  while (weg < 2 && Math.abs(hinUndHer(u.phase + weg) - u.mitte) > u.breit / 2) weg += 0.01;
  return weg;
}
// Der nächste grüne Bereich liegt immer ein Stück voraus, damit man Zeit zum Hinschauen hat.
// Nach einem Fehler kommt der Zeiger erst in seiner Mitte an, wenn Klicks wieder zählen
function neuerBereich(u) {
  u.nr++;
  u.breit = Math.max(TRAINING.schmal, TRAINING.breit * TRAINING.kleiner ** u.serie);
  const [von, bis] = TRAINING.voraus, frueh = Math.max(0.33 - u.breit / 2, u.sperre * TRAINING.tempo), rand = 0.01 + TRAINING.breit / 2;
  let voraus = Math.max(von, frueh + u.breit / 2) + (bis - von) * ((u.nr * 0.618) % 1);
  // Nicht jede Stellung des Zeigers lässt so viel Abstand zu, dann gilt die Stelle, die am weitesten weg ist
  let beste = null;
  for (let i = 0; i < 40 && !(beste?.weg >= frueh); i++, voraus += 0.05) {
    u.mitte = Math.min(1 - rand, Math.max(rand, hinUndHer(u.phase + voraus)));
    const weg = bisDahin(u);
    if (!beste || weg > beste.weg) beste = { weg, mitte: u.mitte };
  }
  u.mitte = beste.mitte;
  u.seit = 0;
}
// sperre: so lange zählt noch kein Klick. seit: so lange gibt es diesen grünen Bereich schon. erfolg: wie der letzte Klick war, vor „her“ Sekunden
function beginne() {
  const u = { phase: 0, nr: 0, serie: 0, mitte: 0.5, breit: 0, sperre: TRAINING.anfang, seit: 0, erfolg: null, her: 0 };
  neuerBereich(u);
  return u;
}

// Ein Zeitschritt an der Hantel. vor: So viele Sekunden liegt der Klick schon zurück (der Stift meldet ihn erst beim Abheben)
export function uebe(s, dt, klick, vor = 0) {
  s.parkBis = 0; // Den Weg kennt man jetzt
  const u = (s.uebung ??= beginne()), zaehlt = klick && u.sperre <= 0;
  if (zaehlt) {
    u.erfolg = imGruenen(u, hinUndHer(u.phase - TRAINING.tempo * Math.min(vor, u.seit)));
    u.her = 0;
    const xp = u.erfolg ? wertVon(u) : 0;
    u.serie = u.erfolg ? u.serie + 1 : 0;
    u.sperre = u.erfolg ? 0 : TRAINING.sperre;
    neuerBereich(u);
    s.ereignisse.push({ typ: 'gestemmt', treffer: u.erfolg, serie: u.serie, xp });
    if (xp) bekommeXp(s, xp);
  }
  u.phase += TRAINING.tempo * dt;
  u.seit += dt; u.her += dt; u.sperre -= dt;
  return klick; // auch ein Klick, der nicht zählt, ist verbraucht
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
