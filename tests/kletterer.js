// Wie der Test-Bot am Turm läuft: Treppen hinauf, auf den Stegen herum, mit einem Sprung wieder hinunter

import { GERUEST, ersteEbene } from '../src/daten/geruest.js';
import { SOCKEL, pfeilerBei } from '../src/daten/baustelle.js';
import { alleHindernisse } from '../src/regeln/bauen.js';
import { ebeneVon, stehtEbene } from '../src/regeln/klettern.js';
import { punktAuf, stelleAuf, wegAuf } from '../src/regeln/einsetzen.js';
import { wegpunkt } from './bot.js';

// Am Boden: Stationen, Formen und der untere Teil der ersten Treppen, unter dem man sich stoßen würde
const TREPPEN = GERUEST.filter((e) => e.stufe === 1).map(({ nr, treppe: t }) => ({ nr, schluessel: 'treppe', x: t.start[0] + t.richtung[0] * 0.75, z: (t.z1 + t.z2) / 2, b: 1.1, t: t.z2 - t.z1 - 0.3 }));
export const imWeg = (s) => [...alleHindernisse(s), ...TREPPEN.filter((t) => stehtEbene(s, t.nr))];

const weit = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const alsPunkt = ([x, z]) => ({ x, z });

// Auf dem Steg rundherum bis zu dieser Stelle
function aufSteg(f, bahn, ziel) {
  const u = stelleAuf(bahn, f.x, f.z), hier = punktAuf(bahn, u);
  if (Math.abs(wegAuf(bahn, u, stelleAuf(bahn, ziel.x, ziel.z))) < 0.2) return ziel;
  if (weit(f, hier) > 0.15) {
    // Vom Absatz unten an der nächsten Treppe geht es nur durch die Lücke im Seil
    const tr = GERUEST[GERUEST.find((e) => e.bahn === bahn).ueber]?.treppe;
    if (tr) { const fuss = alsPunkt(tr.fuss), [dx, dz] = tr.richtung; if (weit(f, fuss) < 0.7 && Math.abs((f.x - fuss.x) * dx + (f.z - fuss.z) * dz) > 0.15) return fuss; }
    return hier;
  }
  const v = stelleAuf(bahn, ziel.x, ziel.z), d = wegAuf(bahn, u, v), b = bahn.x2 - bahn.x1, t = bahn.z2 - bahn.z1;
  // Bis zur nächsten Ecke, sonst schneidet er sie ab
  const ecken = [-t, 0, b, b + t, 2 * b + t, 2 * (b + t), 3 * b + 2 * t];
  const ecke = d > 0 ? ecken.find((e) => e > u + 0.05) : ecken.findLast((e) => e < u - 0.05);
  return punktAuf(bahn, d > 0 ? Math.min(u + d, ecke) : Math.max(u + d, ecke));
}
// Erst neben die Treppe, dann davor, dann hinauf (oder umgekehrt)
function ueberTreppe(f, von, nach, bahn, drauf, hindernisse) {
  const a = alsPunkt(von), b = alsPunkt(nach);
  const lang = weit(a, b), vor = ((f.x - a.x) * (b.x - a.x) + (f.z - a.z) * (b.z - a.z)) / lang, neben = Math.abs((f.x - a.x) * (b.z - a.z) - (f.z - a.z) * (b.x - a.x)) / lang;
  if (drauf || weit(f, a) < 0.12 || (neben < 0.15 && vor > 0 && vor < 0.6)) return b;
  if (!bahn) return wegpunkt(f, a, hindernisse);
  const p = punktAuf(bahn, stelleAuf(bahn, a.x, a.z)), l = weit(p, a) || 1;
  const quer = Math.abs((f.x - p.x) * (a.z - p.z) - (f.z - p.z) * (a.x - p.x)) / l;
  if (weit(f, p) < 0.15 || (quer < 0.15 && weit(f, p) + weit(f, a) < l + 0.1)) return a;
  return aufSteg(f, bahn, p);
}

// Der nächste Punkt auf dem Weg zu dieser Stelle am Turm (siehe zielAmTurm). am = null: hinunter auf den Boden
export function kletterpunkt(s, am, hindernisse) {
  const f = s.figur, { nr, ueber, treppe } = ebeneVon(s), e = GERUEST[nr];
  if (am && nr && pfeilerBei(am.x, am.z) !== e.pfeiler) am = null; // am anderen Pfeiler: erst hinunter
  if (f.luft && !am) return { x: f.x, z: f.z + 1 };
  if (!am) { // vorn über das Seil springen
    if (!nr) return { x: f.x, z: f.z + 1 };
    if (treppe && f.y > e.y + 0.05) return alsPunkt(GERUEST[ueber].treppe.fuss);
    const kante = { x: e.bahn.x1 + 1.5, z: e.bahn.z2 };
    if (Math.abs(f.z - kante.z) > 0.3 && f.z < kante.z) return aufSteg(f, e.bahn, kante);
    // Steht vorn etwas im Weg, zum Beispiel ein Kran, springt er daneben
    const davor = s.bauten.find((b) => b.ebene === nr && Math.abs(b.x - f.x) < 1.1);
    if (davor) return { x: davor.x - 1.3 > e.bahn.x1 ? davor.x - 1.3 : davor.x + 1.3, z: f.z };
    return { x: f.x, z: f.z + 1, springt: true };
  }
  const { stufe } = GERUEST[am.ebene];
  if (stufe > e.stufe) { const t = GERUEST[nr ? ueber : ersteEbene(GERUEST[am.ebene].pfeiler)].treppe; return ueberTreppe(f, t.fuss, t.kopf, e.bahn, treppe, hindernisse); }
  if (treppe && f.y > e.y + 0.05) return alsPunkt(GERUEST[ueber].treppe.fuss); // erst ganz hinunter
  if (stufe < e.stufe) return ueberTreppe(f, e.treppe.kopf, e.treppe.fuss, e.bahn, false, hindernisse);
  if (nr) return aufSteg(f, e.bahn, am);
  // Steckt die Stelle in einem Sockel, geht er nah heran
  const sockel = SOCKEL.find((o) => Math.abs(o.x - am.x) < o.b / 2 + 0.4 && Math.abs(o.z - am.z) < o.t / 2 + 0.4);
  return wegpunkt(f, { x: am.x, z: am.z, schluessel: sockel?.schluessel }, hindernisse);
}
