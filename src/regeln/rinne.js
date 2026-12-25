// Die Gießrinne: Flüssiges Eisen läuft vom Ofen von allein in die Formen
//
// Verlegt wird sie wie ein Förderband (transport.js). Jede Portion läuft zu einer bestimmten freien Form. Es kommt nur so viel
// aus dem Ofen, wie Formen frei sind. Ist die Form inzwischen voll oder weg, nimmt die Portion die nächste, sonst fließt sie zurück.
//
// Eine Rinne darf sich verzweigen, so oft man will. Jeder Ast ist ein eigenes Band, das neben einer anderen Rinne anfängt.

import { BAND, RINNE } from '../daten/werte.js';
import { alleVon, alsStation, zelleFrei } from './bauen.js';
import { inhaltVon } from './werke.js';

const gleich = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]) < 1e-6;
const QUELLE = -0.8; // so viele Stücke vor dem ersten kommt das Eisen aus dem Ofen

// Fängt diese Rinne vorn an einem Ofen an? Dann ist es dieser
export const amOfen = (s, band) => alleVon(s, 'ofen').find((st) => st.rinne.some((a) => gleich(a.zelle, band.zellen[0]))) ?? null;

// Zeigt man vorn auf den Ofen oder dicht davor: das nächste freie Stück, an dem eine Rinne anfangen kann
export function ausgussBei(s, x, z) {
  const nah = alleVon(s, 'ofen').flatMap((st) => st.rinne).filter((a) => zelleFrei(s, ...a.zelle)).map((a) => {
    const vor = (x - a.zelle[0]) * a.n[0] + (z - a.zelle[1]) * a.n[1], quer = Math.abs((x - a.zelle[0]) * a.n[1]) + Math.abs((z - a.zelle[1]) * a.n[0]);
    return { c: a.zelle, quer, nah: vor > -0.8 && vor < 0.4 && quer < 0.7 };
  }).filter((a) => a.nah).sort((a, b) => a.quer - b.quer)[0];
  return nah?.c ?? null;
}

// Die Formen, an denen diese Stücke dicht vorbeiführen: { baute, i: beim wievielten Stück, n: Richtung zur Form }
export function formenAn(s, zellen) {
  const aus = [];
  for (const baute of s.bauten) {
    if (baute.art !== 'form') continue;
    const f = alsStation(baute);
    let beste = null;
    zellen.forEach(([x, z], i) => {
      const dx = f.x - x, dz = f.z - z, ax = Math.abs(dx) - f.b / 2, az = Math.abs(dz) - f.t / 2;
      const n = az < -0.05 && ax <= RINNE.nah ? [Math.sign(dx), 0] : ax < -0.05 && az <= RINNE.nah ? [0, Math.sign(dz)] : null, mitte = Math.hypot(dx, dz);
      if (n && (!beste || mitte < beste.mitte - 1e-6)) beste = { baute, i, n, mitte };
    });
    if (beste) aus.push(beste);
  }
  return aus.sort((a, b) => a.i - b.i);
}

// Liegen zwei Stücke direkt nebeneinander?
const daneben = (a, b) => Math.abs(Math.hypot(a[0] - b[0], a[1] - b[1]) - BAND.zelle) < 1e-6;
// Aus welchem Stück dieser Rinne kommt der Ast? Am liebsten geradeaus. -1: aus keinem
function astStelle(rinne, [a, b]) {
  const gerade = b && [2 * a[0] - b[0], 2 * a[1] - b[1]], i = gerade ? rinne.zellen.findIndex((c) => gleich(c, gerade)) : -1;
  return i >= 0 ? i : rinne.zellen.findIndex((c) => daneben(c, a));
}
// Alle Rinnen mit ihren Ästen, vom Ofen aus der Reihe nach: { band, am, ofen, vor (die Rinne davor, i: ihr Stück), kinder, formen, wege }
// am: Sie fängt an diesem Ofen an. ofen: Von dort kommt ihr Eisen, auch über andere Rinnen. wege: jede Form, die man von hier aus erreicht. i: bis zu welchem Stück, ast: auf diesem Ast weiter
export function verbinde(s) {
  const alle = s.baender.filter((b) => b.rinne).map((band) => { const am = amOfen(s, band); return { band, am, ofen: am, vor: null, kinder: [], formen: formenAn(s, band.zellen), wege: [] }; });
  const dran = alle.filter((r) => r.am), lose = new Set(alle.filter((r) => !r.am));
  for (const r of dran) for (const ast of lose) { // dran wächst dabei
    const i = astStelle(r.band, ast.band.zellen);
    if (i < 0) continue;
    ast.vor = { rinne: r, i };
    ast.ofen = r.ofen;
    ast.ab = (r.ab ?? 0) + i + 1; // so viele Stücke sind es vom Ofen bis hierher
    r.kinder.push({ ast, i });
    lose.delete(ast);
    dran.push(ast);
  }
  // Kommen zwei Äste an derselben Form vorbei, füllt sie der kürzere Weg
  const wurzel = (r) => (r.vor ? wurzel(r.vor.rinne) : r), weit = (r, f) => (r.ab ?? 0) + f.i;
  for (const r of dran) r.formen = r.formen.filter((f) => !dran.some((o) => o !== r && wurzel(o) === wurzel(r) && o.formen.some((g) => g.baute === f.baute && (weit(o, g) < weit(r, f) || (weit(o, g) === weit(r, f) && dran.indexOf(o) < dran.indexOf(r))))));
  for (const r of [...dran].reverse()) r.wege = [...r.formen.map((f) => ({ baute: f.baute, i: f.i, ast: null, weit: f.i })), ...r.kinder.flatMap(({ ast, i }) => ast.wege.map((w) => ({ baute: w.baute, i, ast, weit: i + 1 + w.weit })))].sort((a, b) => a.weit - b.weit);
  return [...dran, ...lose];
}

export function fliesse(s, dt, k, rinnen) {
  if (!rinnen.length) return;
  const vergeben = new Set(rinnen.flatMap((r) => r.band.ware.map((w) => w.ziel)));
  const frei = (f) => f.baute.zustand === 'leer' && !vergeben.has(f.baute.id);
  // Von hinten nach vorn: Was auf einen Ast wechselt, ist dort in diesem Schritt schon fertig
  for (const { band, am, ofen, wege } of [...rinnen].reverse()) {
    const quelle = ofen ? inhaltVon(s, ofen) : s.ofen;
    for (const w of [...band.ware]) {
      w.ort += RINNE.tempo * dt;
      let ziel = wege.find((f) => f.baute.id === w.ziel && f.baute.zustand === 'leer');
      if (!ziel) {
        vergeben.delete(w.ziel);
        ziel = wege.find((f) => frei(f) && f.i >= w.ort - 0.5);
        if (!ziel) { band.ware.splice(band.ware.indexOf(w), 1); quelle.fluessig += 1; continue; }
        w.ziel = ziel.baute.id;
        vergeben.add(w.ziel);
      }
      if (w.ort < ziel.i) continue;
      if (ziel.ast) { band.ware.splice(band.ware.indexOf(w), 1); w.ort -= ziel.i + 1; ziel.ast.band.ware.push(w); continue; }
      Object.assign(ziel.baute, { zustand: 'kuehlt', rest: k.abkuehlen, dauer: k.abkuehlen });
      band.ware.splice(band.ware.indexOf(w), 1);
      vergeben.delete(w.ziel);
      s.ereignisse.push({ typ: 'gegossen', baute: ziel.baute });
    }
    if (!am || quelle.fluessig < 1 || (band.ware.at(-1)?.ort ?? 9) < QUELLE + BAND.abstand) continue;
    const ziel = wege.findLast(frei); // die hinterste zuerst, dann ist der Weg für die nächste frei
    if (!ziel) continue;
    quelle.fluessig -= 1;
    vergeben.add(ziel.baute.id);
    band.ware.push({ art: 'eisen', ort: QUELLE, ziel: ziel.baute.id });
  }
}
