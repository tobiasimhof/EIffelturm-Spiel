// Was man gerade in der Hand hat, um es hinzustellen, kann auch ins Lager oder zurück an den Händler: zum vollen Preis.
//
// Im Lager liegt zweierlei: frisch Gekauftes, das noch einen Platz sucht, und Weggelegtes (weg: true).
// Weggelegtes drängt sich nicht auf: Q stellt zuerst um, was man genau anschaut (umstellbar in main.js).

import { ANGEBOT } from '../daten/angebot.js';
import { verliertPlatz } from './arbeiter.js';
import { koennen, preisVon, stueckzahl } from './ausbau.js';
import { ausLager, leereGreifer, leereWerk, rette } from './bauen.js';
import { legeZu, nimmVon } from './sorten.js';

const inDerHand = (s) => (s.bau && !s.bau.baute.anlage ? s.bau.baute : null);

export const kannEinlagern = (s) => !!inDerHand(s) && (!!s.bau.alt || !s.bau.baute.weg);
// Was darin liegt, bleibt darin
export function lagereEin(s) {
  if (!kannEinlagern(s)) return false;
  const { baute } = s.bau;
  verliertPlatz(s, baute);
  for (const was of ['x', 'z', 'nr', 'ebene', 'boden', 'y']) delete baute[was];
  s.lager.push(Object.assign(baute, { weg: true }));
  s.bau = null;
  s.umbau++;
  s.ereignisse.push({ typ: 'eingelagert' });
  return true;
}

// So viel gibt es dafür: genau das, was das letzte Stück gekostet hat. null: Das kann man nicht verkaufen, denn ohne Form geht nichts
export function erloes(s) {
  const baute = inDerHand(s), ware = baute && ANGEBOT.find((w) => w.bringt === baute.art);
  if (!ware) return null;
  const n = stueckzahl(s, ware);
  return baute.art === 'form' && n < 2 ? null : preisVon(s, ware, n - 1);
}
export function verkaufe(s) {
  const geld = erloes(s);
  if (geld === null) return false;
  const { baute } = s.bau;
  verliertPlatz(s, baute);
  leereGreifer(s, baute);
  leereWerk(s, baute);
  if (baute.art === 'form' && baute.zustand !== 'leer') rette(s, 'block');
  // Träger kommen in die anderen Sammelstationen. Was dort nicht hineinpasst, liegt wieder am Walzwerk
  for (const b of s.bauten) if (b.art === 'sammel' && baute.traeger) { const m = Math.min(baute.traeger, Math.max(0, koennen(s).platz - b.traeger)); legeZu(b, m, nimmVon(baute, m)); }
  if (baute.traeger) legeZu(s.walzwerk, baute.traeger, nimmVon(baute, baute.traeger));
  s.geld += geld;
  s.bau = null;
  s.umbau++;
  s.ereignisse.push({ typ: 'verkauft', art: baute.art, geld });
  return true;
}

// Liegt noch etwas anderes im Lager? Damit kann man tauschen, was man gerade aus dem Lager genommen hat
export const anderesImLager = (s) => (inDerHand(s) && !s.bau.alt ? ausLager(s, (b) => b.art !== s.bau.baute.art) : null);
export function tauscheImLager(s) {
  const neu = anderesImLager(s);
  if (!neu) return false;
  s.lager.splice(s.lager.indexOf(neu), 1);
  s.lager.push(s.bau.baute);
  s.bau = { baute: neu, dreh: 0, alt: null };
  return true;
}
