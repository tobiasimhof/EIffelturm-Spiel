// Bauplan des Turms: eine Liste von Teilen in der Reihenfolge, in der gebaut wird.
//
// Der ganze Turm hat am Ende 18.038 Teile. Jetzt gibt es alle vier Pfeiler, vom Boden bis zur ersten Etage (57,6 m).
// Sie sind Spiegelbilder des ersten. In der Liste stehen erst alle Teile von Pfeiler 1, dann von 2, 3 und 4.
// Die ersten beiden baut man nacheinander, die letzten beiden gleichzeitig (regeln/turmbau.js).

import { MASSSTAB, PFEILER, PFEILERZAHL, amPfeiler, istHinten } from './baustelle.js';
import { GELD } from './werte.js';

export const SOCKEL_HOEHE = 0.6;
const HOEHE = 57.6 * MASSSTAB - SOCKEL_HOEHE;
const FELDER = 4; // große Kreuze übereinander
const STUFEN = 4; // Stücke je Feld in den Eckstielen
const MEHR_STEGE = 10; // so werden es glatt 1.500 Teile
const ECKEN = [[-1, 1], [1, 1], [1, -1], [-1, -1]];

const misch = (a, b, t) => a.map((w, i) => w + (b[i] - w) * t);
const laenge = (a, b) => Math.hypot(...a.map((w, i) => b[i] - w));

// Ecke eines Vierecks auf Höhe t (0 = Sockel, 1 = erste Etage). Der Pfeiler wird nach oben
// schmaler und neigt sich zur Turmmitte.
function ecke(i, t, halb) {
  const [a, b] = ECKEN[i], weg = 22.5 * MASSSTAB * (1.12 * t - 0.12 * t * t);
  return [PFEILER.x + weg + a * halb, SOCKEL_HOEHE + HOEHE * t, PFEILER.z - weg + b * halb];
}
const mitteHalb = (t) => 3.55 - 1.45 * t; // Abstand der Eckstiele von der Pfeilermitte
const kastenHalb = (t) => 0.42 - 0.12 * t; // halbe Breite eines Eckstiels
// Jeder Eckstiel ist selbst ein kleiner Gitterkasten mit vier Kanten
function kante(stiel, k, t) {
  const m = ecke(stiel, t, mitteHalb(t)), d = kastenHalb(t);
  return [m[0] + ECKEN[k][0] * d, m[1], m[2] + ECKEN[k][1] * d];
}

// Auf dieser Höhe (y): die Mitte des ersten Pfeilers, der Abstand der Eckstiele davon und ihre halbe Breite
export function schnitt(y) {
  const t = Math.min(1, Math.max(0, (y - SOCKEL_HOEHE) / HOEHE)), weg = 22.5 * MASSSTAB * (1.12 * t - 0.12 * t * t);
  return { x: PFEILER.x + weg, z: PFEILER.z - weg, halb: mitteHalb(t), stiel: kastenHalb(t) };
}
export const stueckOben = (k) => SOCKEL_HOEHE + (HOEHE * k) / (FELDER * STUFEN); // Oberkante des k-ten Stücks der Eckstiele

// Eine lange Strecke in Trägerlängen teilen
function stuecke(von, bis, art, n = Math.max(1, Math.round(laenge(von, bis) / 1.35))) {
  return Array.from({ length: n }, (_, i) => ({ art, von: misch(von, bis, i / n), bis: misch(von, bis, (i + 1) / n) }));
}

// Für die Namen der Bauabschnitte
const ZAHL = ['Erst', 'Zweit', 'Dritt', 'Viert'];

// Gibt alle Teile zurück und dazu, wo jeder Bauabschnitt endet und nach wie vielen Teilen jedes Stück der Eckstiele steht.
// strang: Teile desselben Strangs setzt man der Reihe nach ein, zum Beispiel an einem Eckstiel von unten nach oben. Mit welchem Strang man anfängt, ist frei
function pfeiler() {
  const teile = [], abschnitte = [], hoehen = [];
  const ende = (name) => abschnitte.push({ name, von: abschnitte.at(-1)?.bis ?? 0, bis: teile.length });
  let mehrStege = MEHR_STEGE;
  // Ring um den Fuß jedes Eckstiels
  for (let e = 0; e < 4; e++) for (let k = 0; k < 4; k++) teile.push({ art: 'ring', von: kante(e, k, 0), bis: kante(e, (k + 1) % 4, 0), strang: e });
  ende('Die vier Füße');
  for (let feld = 0; feld < FELDER; feld++) {
    for (let st = 0; st < STUFEN; st++) {
      const u = (feld + st / STUFEN) / FELDER, o = (feld + (st + 1) / STUFEN) / FELDER;
      for (let e = 0; e < 4; e++) {
        for (let k = 0; k < 4; k++) teile.push({ art: 'kante', von: kante(e, k, u), bis: kante(e, k, o), strang: e });
        for (let k = 0; k < 4; k++) teile.push({ art: 'strebe', von: kante(e, (k + st) % 4, u), bis: kante(e, (k + st + 1) % 4, o), strang: e });
        for (let k = 0; k < 4; k++) teile.push({ art: 'ring', von: kante(e, k, o), bis: kante(e, (k + 1) % 4, o), strang: e });
        // Ganz am Anfang sind die Abschnitte klein, damit die erste Prämie schnell kommt
        if (!feld && !st && e % 2) ende(e === 1 ? 'Vordere Eckstiele' : 'Hintere Eckstiele');
      }
      const nr = feld * STUFEN + st + 1;
      hoehen[nr] = teile.length;
      if (feld === 1 || (!feld && st)) ende(`Eckstiele, Stück ${nr}`);
      else if (feld > 1 && st % 2) ende(`Eckstiele, Stück ${nr - 1}–${nr}`);
    }
    const u = feld / FELDER, o = (feld + 1) / FELDER;
    // Auf jeder Seite ein großes Kreuz aus Doppelträgern
    for (let e = 0; e < 4; e++) {
      const f = (e + 1) % 4;
      for (const [a, b] of [[e, f], [f, e]]) {
        const A = ecke(a, u, mitteHalb(u)), B = ecke(b, o - 0.045, mitteHalb(o));
        // Die zweite Strebe läuft knapp außen an der ersten vorbei
        const weit = a === e ? 0 : 0.09, aussen = [weit * (ECKEN[e][0] + ECKEN[f][0]), 0, weit * (ECKEN[e][1] + ECKEN[f][1])];
        const plus = (p, y) => [p[0] + aussen[0], p[1] + y, p[2] + aussen[2]], hoch = 0.17, runter = -0.17;
        const eins = stuecke(plus(A, hoch), plus(B, hoch), 'kreuz'), zwei = stuecke(plus(A, runter), plus(B, runter), 'kreuz', eins.length);
        const strang = e * 2 + (a === e ? 0 : 1);
        eins.forEach((t, i) => { teile.push({ ...t, strang }, { ...zwei[i], strang }); if (i % 2 === 0 || mehrStege-- > 0) teile.push({ art: 'steg', von: zwei[i].bis, bis: t.bis, strang }); });
      }
      if (feld < 2 && e === 1) ende(`${ZAHL[feld]}e Kreuze, vorn`);
    }
    ende(`${ZAHL[feld]}e Kreuze${feld < 2 ? ', hinten' : ''}`);
    // Darüber rundherum ein Gitterträger
    for (let e = 0; e < 4; e++) {
      const f = (e + 1) % 4;
      const oben = stuecke(ecke(e, o, mitteHalb(o)), ecke(f, o, mitteHalb(o)), 'riegel');
      const unten = stuecke(ecke(e, o - 0.04, mitteHalb(o)), ecke(f, o - 0.04, mitteHalb(o)), 'riegel', oben.length);
      oben.forEach((t, i) => {
        teile.push({ ...unten[i], strang: e }, { ...t, strang: e }, { art: 'steg', von: unten[i].von, bis: t.bis, strang: e });
        if (i) teile.push({ art: 'steg', von: unten[i].von, bis: t.von, strang: e });
      });
      if (!feld && e === 1) ende('Erster Kranz, vorn');
    }
    // Innen ein Kreuz, damit sich nichts verzieht. griff: Man schiebt die Träger von außen hinein, muss also nur an ein Ende heranreichen
    for (const [a, b] of [[0, 2], [1, 3]]) {
      const griff = [ecke(a, o, mitteHalb(o)), ecke(b, o, mitteHalb(o))];
      teile.push(...stuecke(...griff, 'riegel').map((t) => ({ ...t, strang: 4 + a, griff })));
    }
    ende(`${ZAHL[feld]}er Kranz${feld ? '' : ', hinten'}`);
  }
  return { teile, abschnitte, stuecke: hoehen };
}

const PLAN = pfeiler();
export const JE_PFEILER = PLAN.teile.length;
export const PFEILERNAME = ['Erster Pfeiler', 'Zweiter Pfeiler', 'Dritter Pfeiler', 'Vierter Pfeiler'];
export const ALLE_PFEILER = PFEILERNAME.map((_, p) => p);
export const pfeilerVon = (teil) => Math.floor(teil / JE_PFEILER); // an welchem Pfeiler sitzt das Teil mit dieser Nummer?
// Gespiegelt liegt „vorn“ hinten. Stränge zählen über alle Pfeiler weiter, damit keiner doppelt ist
const andersherum = (name) => name.replace(/vorn$|hinten$/, (w) => (w === 'vorn' ? 'hinten' : 'vorn')).replace(/^(Vorder|Hinter)e/, (_, w) => (w === 'Vorder' ? 'Hintere' : 'Vordere'));
const STRAENGE = Math.max(...PLAN.teile.map((t) => t.strang)) + 1;
function gespiegelt(t, p) {
  const ort = ([x, y, z]) => { const [a, b] = amPfeiler(p, x, z); return [a, y, b]; };
  return { ...t, von: ort(t.von), bis: ort(t.bis), strang: t.strang + p * STRAENGE, ...(t.griff ? { griff: t.griff.map(ort) } : {}) };
}
if (PFEILERNAME.length !== PFEILERZAHL) throw new Error('Jeder Pfeiler braucht einen Namen');
export const TURMTEILE = ALLE_PFEILER.flatMap((p) => PLAN.teile.map((t) => gespiegelt(t, p)));
export const STUECK_AB = PLAN.stuecke; // nach so vielen Teilen eines Pfeilers steht das k-te Stück aller vier Eckstiele
// Bauabschnitte: { nr, name, pfeiler, von, bis, praemie }. Dazu gehören die Teile von „von“ bis vor „bis“
export const ABSCHNITTE = PFEILERNAME.flatMap((_, pfeiler) => PLAN.abschnitte.map((a, i) => ({ nr: i + 1, name: istHinten(pfeiler) ? andersherum(a.name) : a.name, pfeiler, von: a.von + pfeiler * JE_PFEILER, bis: a.bis + pfeiler * JE_PFEILER, praemie: GELD.praemien[i] })));
