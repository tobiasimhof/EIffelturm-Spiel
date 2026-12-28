// Das Wasserrad im Aufzug: hebt Träger ohne Pause von der ersten Etage zur Hebebühne. Es dreht sich, sobald es die Bühne gibt. Ohne 3D.
//
// In s.aufzug stehen dafür: unten und oben, die beiden Tröge { traeger }, kette: wie weit jeder Träger auf der Kette schon ist (der vorderste zuerst).
// An einem Haken hängen bis zu fünf (RAD.buendel), die sind dann gleich weit.
// blank: für jeden davon, welche Güte er hat (sorten.js),
// lauf: wie weit die Kette seit dem letzten Haken gelaufen ist

import { L } from '../daten/sprache.js';
import { ETAGE_Y, RAD } from '../daten/aufzug.js';
import { TURM_MITTE } from '../daten/baustelle.js';
import { koennen } from './ausbau.js';
import { aufZelle } from './raster.js';
import { legeEinen, nimmEinen } from './sorten.js';
import { fertig } from './turmbau.js';

const { x: X, z: Z } = TURM_MITTE;
const hatAufzug = (s) => s.gekauft.includes('aufzug');
export const neuesRad = () => ({ unten: { traeger: 0 }, oben: { traeger: 0 }, kette: [], blank: [], lauf: 0 });
// So lang ist der Weg vom unteren in den oberen Trog
export const radWeg = (s) => RAD.vor + s.aufzug.buehne - ETAGE_Y + RAD.nach;
export const radTempo = (s) => (RAD.abstand * koennen(s).rad) / RAD.buendel / 60;

export function laufeRad(s, dt) {
  const a = s.aufzug;
  if (!hatAufzug(s) || !a.buehne) return;
  const ende = radWeg(s), platz = koennen(s).platz;
  a.blank ??= [];
  // Ist der Trog oben voll, hält die Kette an, sobald der nächste Träger dort ist
  const weit = Math.max(0, Math.min(radTempo(s) * dt, a.oben.traeger >= platz && a.kette.length ? ende - a.kette[0] : Infinity));
  for (let i = 0; i < a.kette.length; i++) a.kette[i] += weit;
  while (a.kette[0] >= ende - 1e-9 && a.oben.traeger < platz) { a.kette.shift(); legeEinen(a.oben, a.blank.shift()); }
  for (a.lauf += weit; a.lauf >= RAD.abstand; ) {
    a.lauf -= RAD.abstand;
    // Der Haken nimmt mit, was da ist, und wartet nicht, bis fünf beisammen sind
    for (let i = 0; i < RAD.buendel && a.unten.traeger > 0 && !fertig(s); i++) { a.blank[a.kette.length] = nimmEinen(a.unten); a.kette.push(a.lauf); }
  }
}

// Die beiden Tröge als Stationen: unten kommen Bänder an, oben fangen sie an
export function radStationen(s) {
  if (!hatAufzug(s)) return [];
  const { x, z, b, t, h } = RAD.trog;
  const trog = (was, boden, y) => {
    const rundum = RAD.zellen.map(([dx, dz, nx, nz]) => ({ zelle: aufZelle(X + dx, Z + dz, boden), ort: [X + dx - nx / 2, Z + dz - nz / 2], n: [nx, nz] }));
    return { schluessel: `rad-${was}`, art: `rad${was}`, name: L('Wasserrad'), x: X + x, z: Z + z, b, t, h, y, boden, dreh: 0, rampe: was === 'unten', inhalt: s.aufzug[was], rein: was === 'unten' ? rundum : [], raus: was === 'oben' ? rundum : [] };
  };
  return [trog('unten', 'etage', ETAGE_Y), ...(s.aufzug.buehne ? [trog('oben', 'buehne', s.aufzug.buehne)] : [])];
}
