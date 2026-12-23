// Bauplan des Turms: eine Liste von Teilen in der Reihenfolge, in der gebaut wird.
// v0.2.0: ein Probestück, der erste Fuß mit 64 Trägern. Der ganze Turm folgt später.

import { STATIONEN } from './baustelle.js';

const SOCKEL = 0.45; // Höhe der Steinsockel
const STUFEN = 4;
const STUFENHOEHE = 1.15;

// Eckpunkte des Fußes in einer bestimmten Stufe: nach oben schmaler und leicht zur Turmmitte geneigt
function ecken(stufe) {
  const halb = 1.1 - stufe * 0.1;
  const neigung = stufe * 0.16;
  const { x, z } = STATIONEN.turm;
  const y = SOCKEL + stufe * STUFENHOEHE;
  return [[-1, 1], [1, 1], [1, -1], [-1, -1]].map(([a, b]) => [x + a * halb + neigung, y, z + b * halb - neigung]);
}

function ersterFuss() {
  const teile = [];
  for (let s = 0; s < STUFEN; s++) {
    const unten = ecken(s);
    const oben = ecken(s + 1);
    for (let i = 0; i < 4; i++) teile.push({ art: 'stuetze', stufe: s, von: unten[i], bis: oben[i] });
    for (let i = 0; i < 4; i++) teile.push({ art: 'riegel', stufe: s, von: oben[i], bis: oben[(i + 1) % 4] });
    for (let i = 0; i < 4; i++) {
      teile.push({ art: 'strebe', stufe: s, von: unten[i], bis: oben[(i + 1) % 4] });
      teile.push({ art: 'strebe', stufe: s, von: unten[(i + 1) % 4], bis: oben[i] });
    }
  }
  return teile;
}

export const SOCKEL_HOEHE = SOCKEL;
export const SOCKEL_ECKEN = ecken(0);
export const TURMTEILE = ersterFuss();
