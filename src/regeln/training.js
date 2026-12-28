// Der Trainingspark: Hantel für die Stärke, Laufband für das Tempo, Sprungglocke für die Sprungkraft.
//
// Überall gilt: Im grünen Bereich gibt es XP, daneben nichts. Mit jedem Treffer in Folge wird es schwerer und bringt mehr,
// nach einem Fehler ist es wieder leicht. Nichts bleibt stehen. Man muss nicht trainieren.
//
// s.uebung gibt es nur, solange man an einem Gerät steht:
// { uebt, serie, sperre: so lange zählt noch kein Klick, erfolg: wie der letzte Versuch war, vor „her“ Sekunden, … }

import { L } from '../daten/sprache.js';
import { FIGUR, HANTEL, LAUFBAND, SPRUNG, TRAINING } from '../daten/werte.js';

export const hoechstens = (was) => TRAINING.xp[was].length + 1; // die letzte Stufe
export const KOENNEN = { staerke: L('Stärke'), tempo: L('Tempo'), sprung: L('Sprungkraft') };
export const ausgelernt = (s, was = 'staerke') => s[was].stufe >= hoechstens(was);
export const brauchtXp = (s, was = 'staerke') => TRAINING.xp[was][s[was].stufe - 1] ?? 0;

// Was es bringt: So viele Blöcke oder Träger trägt man auf einmal, so schnell läuft man, so hoch springt man
export const tragkraft = (s) => s.staerke.stufe;
export const schneller = (s) => 1 + LAUFBAND.bringt * (s.tempo.stufe - 1);
export const lauftempo = (s) => FIGUR.tempo * schneller(s);
export const sprunghoehe = (s) => SPRUNG.hoch[s.sprung.stufe - 1];

const TREFFER = { staerke: HANTEL.treffer, tempo: LAUFBAND.treffer, sprung: SPRUNG.treffer };
// So viele XP bringt der nächste Treffer
export const wertVon = ({ uebt, serie }) => TREFFER[uebt][Math.min(serie, TREFFER[uebt].length - 1)];

function werte(s, u, erfolg) {
  Object.assign(u, { erfolg, her: 0 });
  const xp = erfolg ? wertVon(u) : 0;
  u.serie = erfolg ? u.serie + 1 : 0;
  u.sperre = erfolg ? 0 : TRAINING.sperre;
  s.ereignisse.push({ typ: 'geuebt', uebt: u.uebt, treffer: erfolg, serie: u.serie, xp });
  if (xp) bekommeXp(s, u.uebt, xp);
}
function bekommeXp(s, was, xp) {
  const k = s[was];
  k.xp += xp;
  while (!ausgelernt(s, was) && k.xp >= brauchtXp(s, was)) {
    k.xp -= brauchtXp(s, was);
    k.stufe++;
    s.ereignisse.push({ typ: 'gelernt', uebt: was, stufe: k.stufe });
  }
  if (ausgelernt(s, was)) k.xp = 0;
}

// ---- Hantel: phase läuft immer weiter. Der Zeiger geht von 0 nach 1 und wieder zurück

const hinUndHer = (phase) => { const p = ((phase % 2) + 2) % 2; return p < 1 ? p : 2 - p; };
export const zeigerOrt = (u) => (u.uebt === 'sprung' ? u.kraft ?? 0 : hinUndHer(u.phase));
export const imGruenen = (u, ort = zeigerOrt(u)) => Math.abs(ort - u.mitte) <= u.breit / 2;

// So viel der Skala schafft der Zeiger gerade je Sekunde. Mit jedem Treffer in Folge wird er schneller, nach einem Fehler ist er wieder langsam
export const zeigerTempo = ({ serie }) => Math.min(HANTEL.schnellster, HANTEL.tempo + HANTEL.schneller * serie);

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
  u.breit = Math.max(HANTEL.schmal, HANTEL.breit * HANTEL.kleiner ** u.serie);
  const [von, bis] = HANTEL.voraus, schnell = zeigerTempo(u) / HANTEL.tempo, frueh = Math.max(0.33 * schnell - u.breit / 2, u.sperre * HANTEL.tempo), rand = 0.01 + HANTEL.breit / 2;
  let voraus = Math.max(von * schnell, frueh + u.breit / 2) + (bis - von) * ((u.nr * 0.618) % 1);
  // Nicht jede Stellung des Zeigers lässt so viel Abstand zu, dann gilt die Stelle, die am weitesten weg ist
  let beste = null;
  for (let i = 0; i < 40 && !(beste?.weg >= frueh); i++, voraus += 0.05) {
    u.mitte = Math.min(1 - rand, Math.max(rand, hinUndHer(u.phase + voraus)));
    const weg = bisDahin(u);
    if (!beste || weg > beste.weg) beste = { weg, mitte: u.mitte };
  }
  u.mitte = beste.mitte;
  u.seit = 0; // so lange gibt es diesen grünen Bereich schon
}
function stemme(s, u, dt, { klick, vor }) {
  if (klick && u.sperre <= 0) {
    werte(s, u, imGruenen(u, hinUndHer(u.phase - zeigerTempo(u) * Math.min(vor, u.seit))));
    neuerBereich(u);
  }
  u.phase += zeigerTempo(u) * dt;
  u.seit += dt;
}

// ---- Laufband: ort zählt Schritte. Zu jeder ganzen Zahl gehört eine Fußspur, nr ist die nächste, die noch zählt

const spaetestens = (u) => LAUFBAND.breit + LAUFBAND.spaet / u.takt; // so lange nach dem Schritt kann noch ein Klick kommen
function renne(s, u, dt, { klick, vor }) {
  if (klick && u.sperre <= 0) {
    const ort = u.ort - Math.min(vor, LAUFBAND.spaet) / u.takt, nr = Math.round(ort), gut = Math.abs(ort - nr) <= LAUFBAND.breit && nr >= u.nr;
    werte(s, u, gut);
    u.nr = gut ? nr + 1 : Math.ceil(ort);
    if (gut) u.getroffen = nr;
  }
  // Einen Schritt verpasst: Es geht langsam wieder los. Wer nur daneben steht, merkt davon nichts
  if (u.ort > u.nr + spaetestens(u)) {
    u.nr++;
    if (u.serie) werte(s, u, false);
  }
  u.takt = Math.max(LAUFBAND.kuerzester, LAUFBAND.takt * LAUFBAND.schneller ** u.serie);
  u.ort += dt / u.takt;
}
// Die Fußspuren, die man gerade sieht: wo auf der Skala (0 bis 1), links oder rechts, schon getroffen?
export function fussspuren(u) {
  const aus = [];
  for (let nr = Math.max(1, Math.ceil(u.ort - LAUFBAND.ziel / LAUFBAND.abstand)); aus.length < 5; nr++) {
    const ort = LAUFBAND.ziel + (nr - u.ort) * LAUFBAND.abstand;
    if (ort > 1.05) break;
    aus.push({ nr, ort, gut: nr === u.getroffen, vorbei: nr < u.nr });
  }
  return aus;
}

// ---- Sprungglocke: kraft steigt, solange man hält. Beim Loslassen springt man wirklich

const anlauf = (hoch) => Math.sqrt(2 * FIGUR.schwere * hoch);
export const springeAb = (s, hoch = sprunghoehe(s)) => { s.figur.luft = { vy: anlauf(hoch), ab: s.figur.y ?? 0 }; s.ereignisse.push({ typ: 'gesprungen' }); };
function neuesZiel(u) {
  u.nr++;
  u.breit = Math.max(SPRUNG.schmal, SPRUNG.breit * SPRUNG.kleiner ** u.serie);
  u.mitte = SPRUNG.mitte[0] + (SPRUNG.mitte[1] - SPRUNG.mitte[0]) * ((u.nr * 0.618) % 1);
}
function spring(s, u, dt, { klick, haelt, vor }) {
  if (u.kraft === null) {
    if (s.figur.luft || u.sperre > 0 || !(haelt || klick)) return;
    u.kraft = Math.min(vor, 0.3) / SPRUNG.dauer; // Der Stift meldet das Halten etwas später
  } else u.kraft = Math.min(1, u.kraft + dt / SPRUNG.dauer);
  if (haelt) return;
  const gut = imGruenen(u);
  u.zuviel = u.kraft > u.mitte;
  u.kraft = null;
  werte(s, u, gut);
  neuesZiel(u);
  springeAb(s, gut ? sprunghoehe(s) : SPRUNG.daneben);
}

const GERAETE = {
  staerke: { neu: () => ({ phase: 0, nr: 0, mitte: 0.5, breit: 0 }), bereite: neuerBereich, tu: stemme },
  tempo: { neu: () => ({ ort: 0, nr: 1, takt: LAUFBAND.takt, getroffen: 0 }), tu: renne },
  sprung: { neu: () => ({ kraft: null, nr: 0, mitte: 0.5, breit: 0 }), bereite: neuesZiel, tu: spring },
};
// Ein Zeitschritt an einem Gerät. vor: So viele Sekunden liegt der Klick schon zurück (der Stift meldet ihn erst beim Abheben)
export function uebe(s, dt, was, { klick = false, haelt = false, vor = 0 } = {}) {
  s.parkBis = 0; // Den Weg kennt man jetzt
  const { neu, bereite, tu } = GERAETE[was];
  if (s.uebung?.uebt !== was) {
    s.uebung = { uebt: was, serie: 0, sperre: TRAINING.anfang, erfolg: null, her: 0, ...neu() };
    bereite?.(s.uebung);
  }
  const u = s.uebung;
  tu(s, u, dt, { klick, haelt, vor });
  u.her += dt; u.sperre -= dt;
  return klick; // auch ein Klick, der nicht zählt, ist verbraucht
}

// Zum ersten Mal bleibt etwas liegen, weil man nicht mehr tragen kann: Das Spiel zeigt einmal den Weg zum Park.
// Wer nicht hinwill, liest nach zwei Trägern wieder die normalen Hinweise.
export function merkeZuSchwer(s) {
  if (s.parkBis !== null || ausgelernt(s)) return;
  s.parkBis = s.platziert + 2;
  s.ereignisse.push({ typ: 'zu-schwer' });
}
export const zeigtPark = (s) => !ausgelernt(s) && s.platziert < (s.parkBis ?? 0);
