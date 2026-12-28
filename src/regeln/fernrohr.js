// Durch ein Fernrohr schauen und etwas entdecken. s.entdeckt merkt sich, was man schon gefunden hat

import { L } from '../daten/sprache.js';
import { BLICK, FERNROHRE, FUNDE } from '../daten/fernrohr.js';
import { etageFertig } from './turmbau.js';

const STEHT = FERNROHRE.map(({ nr, x, z, y }) => ({ schluessel: `fernrohr-${nr}`, art: 'fernrohr', name: L('Fernrohr'), nr, x, z, y, b: 0.24, t: 0.24, h: 1.15 })), KEINE = [];
// Sie stehen da, sobald die zweite Etage fertig ist
export const fernrohre = (s) => (etageFertig(s, 1) ? STEHT : KEINE);
export const auge = ({ x, z, y, w }) => [x - Math.sin(w) * BLICK.vor, y + BLICK.auge, z - Math.cos(w) * BLICK.vor];
export const offenVon = (s, nr) => FUNDE.filter((f) => f.von.includes(nr) && !s.entdeckt.includes(f.id));

// Welcher Fund ist gerade in der Mitte? richtung: wohin man schaut (Länge 1), feld: Sichtfeld in Grad, wo(id): wo er gerade ist, falls er sich bewegt
export function imRohr(nr, richtung, feld, wo = () => null) {
  const [ax, ay, az] = auge(FERNROHRE[nr]);
  let bester = null, w = ((feld * Math.PI) / 180) * BLICK.trifft;
  for (const f of FUNDE) {
    if (!f.von.includes(nr)) continue;
    const [x, y, z] = wo(f.id) ?? f.ort, d = [x - ax, y - ay, z - az], l = Math.hypot(...d), winkel = Math.acos(Math.min(1, d.reduce((n, v, i) => n + (v / l) * richtung[i], 0)));
    if (winkel < w) { w = winkel; bester = f; }
  }
  return bester;
}
// Wie weit muss man es drehen und neigen, um genau dorthin zu schauen?
export function zielAuf(nr, [x, y, z]) {
  const [ax, ay, az] = auge(FERNROHRE[nr]), w = Math.atan2(ax - x, az - z) - FERNROHRE[nr].w;
  return { dreh: Math.atan2(Math.sin(w), Math.cos(w)), neig: Math.atan2(ay - y, Math.hypot(x - ax, z - az)) };
}
// true, wenn es neu ist
export function entdecke(s, id) {
  if (s.entdeckt.includes(id) || !FUNDE.some((f) => f.id === id)) return false;
  s.entdeckt.push(id);
  s.ereignisse.push({ typ: 'entdeckt', id, alle: s.entdeckt.length === FUNDE.length });
  return true;
}
