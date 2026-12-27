// Die Spitze: Die Hebebühne wird abgebaut, an ihrer Stelle liegt die dritte Etage. Von dort führt eine Treppe ohne Zaun hinauf. Ohne 3D.
//
// s.aufzug.abgebaut: Das ist schon passiert. Die Höhe der Bühne (s.aufzug.buehne) bleibt stehen, denn dort oben hält jetzt der Aufzug,
// und der obere Trog vom Wasserrad ist auch noch da. Maße: daten/spitze.js

import { DECKEL, STOCK } from '../daten/spitze.js';
import { SCHACHT } from '../daten/aufzug.js';
import { TURM_MITTE } from '../daten/baustelle.js';
import { SPITZE } from '../daten/turm.js';
import { verliertPlatz } from './arbeiter.js';
import { inKabine } from './aufzug.js';
import { brichBauAb } from './bauen.js';
import { umgehe } from './bewegung.js';
import { lagerAufBuehne } from './oben.js';
import { bodenVon } from './raster.js';
import { legeZu, nimmVon } from './sorten.js';
import { hebeBandAuf } from './transport.js';
import { spitzeBis } from './turmbau.js';
import { insLager } from './umzug.js';

const { x: X, z: Z } = TURM_MITTE;

// Sobald die dritte Etage steht: Was auf der Bühne stand, kommt ins Lager. Die Träger daraus liegen im Trog vom Wasserrad, so hat man sie gleich zur Hand.
// Die Bänder gibt es als Geld zurück, und die Monteure setzen sich auf die Bank
export function baueBuehneAb(s) {
  if (s.aufzug.abgebaut || !spitzeBis(s)) return false;
  s.bandbau = null;
  if (s.bau) brichBauAb(s);
  const vorher = s.geld, ab = s.ereignisse.length;
  let leute = 0;
  for (const b of s.baender.filter((x) => bodenVon(x) === 'buehne')) hebeBandAuf(s, b);
  s.ereignisse.length = ab;
  const lager = lagerAufBuehne(s);
  for (const b of lager) {
    leute += s.arbeiter.filter((a) => a.platz === `baute-${b.id}`).length;
    verliertPlatz(s, b);
    const n = b.traeger ?? 0;
    if (n) legeZu(s.aufzug.oben, n, nimmVon(b, n));
    insLager(s, b);
  }
  s.aufzug.abgebaut = true;
  if (s.aufzug.nach === 'buehne') s.aufzug.nach = 'drei';
  // Wer auf der Bühne oder auf dem Rundgang stand, steht jetzt auf der Etage
  const f = s.figur, weit = SPITZE.halb - 0.35;
  if (!inKabine(s) && f.y > SPITZE.y - 3) {
    let [x, z] = [f.x - X, f.z - Z].map((w) => Math.max(-weit, Math.min(weit, w)));
    if (Math.max(Math.abs(x), Math.abs(z)) < SCHACHT + 0.5) z = SCHACHT + 0.6;
    Object.assign(f, { x: X + x, z: Z + z, y: SPITZE.y });
    delete f.luft; s.liegt = 0;
  }
  s.umbau++;
  s.ereignisse.push({ typ: 'dritte-etage', stationen: lager.length, leute, geld: s.geld - vorher });
  return true;
}

// ---------- Worauf man steht ----------

// So viele Stockwerke gibt es gerade über der Etage
export const stockBis = (s) => (s.aufzug.abgebaut ? Math.max(0, spitzeBis(s) - 1) : 0);
// Die Galerien und Stiegen, in derselben Form wie ein Steg (geruest.js). fest: Die Leitern stehen immer
export const galerien = (s) => [{ y: DECKEL.y, flaechen: [DECKEL], stangen: [], bretter: [], treppe: null }, ...STOCK.slice(1, stockBis(s) + 1).map((k) => ({ y: SPITZE.y + k.h, flaechen: [...k.flaechen, ...k.stufen], stangen: k.sperrt ? [{ ...k.sperrt, y: SPITZE.y + k.h }] : [], bretter: [], treppe: null, ...(k.leitern.length ? { leitern: k.leitern, fest: true } : {}) }))];
// Auf welchem Stockwerk ist man? Auf einer Stiege zählt das darunter
export function stockHier(s, y = s.figur.y) {
  let k = 0;
  while (k < stockBis(s) && y >= SPITZE.y + STOCK[k + 1].h - 0.05) k++;
  return k;
}

// ---------- Wege ----------

// Der Weg von einer Stelle zu einer anderen: { d, punkte: [{ x, y, z }, …] ohne den Anfang, hinauf: -1, 0 oder 1 }. von: { x, z, y }, nach: { x, z, stock }
export function spitzeWeg(s, von, nach) {
  const y = von.y ?? SPITZE.y, a = stockHier(s, y), b = nach.stock ?? 0, punkte = [], hinauf = Math.sign(b - a);
  let hier = [von.x, von.z], hoehe = y, d = 0;
  const zu = (p) => { d += Math.hypot(p.x - hier[0], p.z - hier[1]) + Math.abs(p.y - hoehe); punkte.push(p); hier = [p.x, p.z]; hoehe = p.y; };
  const geh = (k, p) => {
    const um = [...STOCK[k].um, ...(k < stockBis(s) ? [STOCK[k + 1].imWeg] : [])], h = SPITZE.y + STOCK[k].h;
    // Steht man zu dicht an etwas, erst einen Schritt davon weg
    for (const o of um) {
      const [dx, dz] = [hier[0] - o.x, hier[1] - o.z], [wx, wz] = [o.b / 2 + 0.225 - Math.abs(dx), o.t / 2 + 0.225 - Math.abs(dz)];
      if (wx > 0 && wz > 0) zu(wx < wz ? { x: hier[0] + (Math.sign(dx) || 1) * (wx + 0.14), z: hier[1], y: h } : { x: hier[0], z: hier[1] + (Math.sign(dz) || 1) * (wz + 0.14), y: h });
    }
    for (const [x, z] of umgehe(hier, [p.x, p.z], um)) zu({ x, z, y: h });
  };
  // Steht man schon vor dem ersten von diesen Punkten, genau in Richtung des nächsten? Dann geht es gleich dorthin, sonst liefe man immer wieder zurück
  const los = ([p, q]) => { const l = Math.hypot(q.x - p.x, q.z - p.z), [ax, az] = [hier[0] - p.x, hier[1] - p.z]; return Math.hypot(ax, az) < 0.7 && Math.abs(ax * (q.z - p.z) - az * (q.x - p.x)) / l < 0.2; };
  const entlang = (k, orte) => { if (!los(orte)) geh(k, orte[0]); orte.slice(1).forEach(zu); };
  // Steht man gerade auf einer Stiege oder auf ihrem letzten Absatz?
  const stiege = y > SPITZE.y + STOCK[a].h + 0.1 && STOCK[a + 1]?.weg, absatz = a === 2 && von.z - Z < -1.8 ? STOCK[2].weg : null;
  if (stiege) for (const p of b > a ? stiege.slice(1) : [stiege[0]]) zu(p);
  else if (absatz && b >= a) zu(absatz[2]);
  else if (absatz && !los([absatz[1], absatz[0]])) zu(absatz[1]);
  for (let k = a + (stiege && b > a ? 2 : 1); k <= b; k++) entlang(k - 1, STOCK[k].weg);
  for (let k = a; k > b; k--) if (absatz && k === a) zu(absatz[0]); else entlang(k, STOCK[k].weg.toReversed());
  geh(b, nach);
  return { d, punkte, hinauf: hinauf || (stiege ? -1 : 0) };
}
