// Hilfe für die Tests und Bilder zum Wasserrad: ein Spiel mit Aufzug, Hebebühne, Sammelstationen und Bändern oben im Turm

import assert from 'node:assert/strict';
import { laufenLassen, neuesSpiel } from '../src/regeln/spiel.js';
import { alsStation, beginneBau, stelleHin, zelleFrei, zielOrtOben } from '../src/regeln/bauen.js';
import { stelleAmSteg } from '../src/regeln/aufhaengen.js';
import { bandWeg, legeBand } from '../src/regeln/transport.js';
import { quellenOben } from '../src/regeln/oben.js';
import { radStationen } from '../src/regeln/rad.js';
import { BUEHNEN } from '../src/daten/aufzug.js';
import { TURM_MITTE as M } from '../src/daten/baustelle.js';
import { GERUEST, ebeneNr } from '../src/daten/geruest.js';
import { ALLE_PFEILER, SCHRITTE } from '../src/daten/turm.js';

export const DT = 1 / 60, AB = SCHRITTE[2].davor;
export const stufe = (n) => GERUEST[ebeneNr(0, n)].ab - AB;
export const spiel = (je = 0, mehr = {}) => { const alle = Array.isArray(je) ? je.map((n) => AB + n) : ALLE_PFEILER.map(() => AB + je); return Object.assign(neuesSpiel(), { platziert: alle.reduce((a, b) => a + b), jePfeiler: alle, automatik: true, gekauft: ['transport-1', 'plan-kran', 'plan-aufzug', 'aufzug'], geld: 9000, warBeimHaendler: true, kenntArbeiter: true, mitArbeitern: true, streik: { an: false, uhr: 0, naechster: 1e9 }, ereignisse: [] }, mehr); };
export const stelle = (s, x, z, y) => { Object.assign(s.figur, { x: M.x + x, z: M.z + z, y }); delete s.figur.luft; return s; };
export const lass = (s, t) => { for (let i = 0; i < t * 60; i++) laufenLassen(s, DT); return s; };
export const setze = (s, je) => Object.assign(s, { jePfeiler: je, platziert: je.reduce((a, b) => a + b) });
// Mit fertig ausgefahrener Bühne
export const oben = (n = 10, mehr) => { const s = spiel(stufe(n), mehr); while (s.aufzug.buehne !== BUEHNEN.find((b) => b.stufe === n).y) laufenLassen(s, DT * 10); s.ereignisse.length = 0; return s; };
// Eine Sammelstation außen an Steg 8 dieses Pfeilers
export function haenge(s, p, traeger = 0, nr = 0) {
  const e = ebeneNr(p, 8), h = GERUEST[e].haengt[nr], mitte = (h.von + h.bis) / 2, [x, z] = h.dreh % 2 ? [0, mitte] : [mitte, 0];
  const ort = stelleAmSteg(e, 'sammel', h.dreh % 2 ? (h.dreh === 3 ? GERUEST[e].aussen.x1 - 0.5 : GERUEST[e].aussen.x2 + 0.5) : x, h.dreh % 2 ? z : h.dreh === 2 ? GERUEST[e].aussen.z1 - 0.5 : GERUEST[e].aussen.z2 + 0.5);
  const b = { id: s.naechsteId++, art: 'sammel', x: ort.x, z: ort.z, dreh: ort.dreh, ebene: e, traeger };
  s.bauten.push(b); s.umbau++;
  return b;
}
// Stellt eine Sammelstation auf die Bühne, so wie man es selbst macht
export function stelleAuf(s, x, z, dreh = 0, traeger = 0) {
  stelle(s, x * 0.6, z * 0.6 || 2, s.aufzug.buehne);
  s.lager.unshift({ id: s.naechsteId++, art: 'sammel', traeger });
  assert.ok(beginneBau(s)); s.bau.dreh = dreh;
  const ort = zielOrtOben(s, M.x + x, M.z + z);
  assert.ok(ort.passt, ort.warum); assert.equal(ort.boden, 'buehne');
  assert.ok(stelleHin(s, ort));
  return s.bauten.at(-1);
}
export const quelle = (s, art) => quellenOben(s).filter((q) => q.st.art === art);
// Zieht ein Band von der nächsten Startstelle dieser Quelle zum nächsten Eingang des Ziels
export function ziehe(s, q, ziel) {
  const alle = q.anfaenge.map((e) => e.zelle).filter((c) => zelleFrei(s, ...c)).flatMap((a) => ziel.rein.map((e) => e.zelle).filter((c) => zelleFrei(s, ...c)).map((c) => ({ a, c, d: Math.hypot(a[0] - c[0], a[1] - c[1]) }))).sort((x, y) => x.d - y.d);
  s.bandbau = { von: null, band: null, rinne: false };
  for (const { a, c } of alle) {
    const w = bandWeg(s, a, c);
    if (!w.geht) continue;
    assert.ok(legeBand(s, a, c)); s.bandbau = null;
    return s.baender.at(-1);
  }
  throw new Error('kein Weg');
}
export const rad = (s, was) => radStationen(s).find((st) => st.schluessel === `rad-${was}`);

// Alles zusammen: an jedem Pfeiler eine Sammelstation am Steg mit Band zum Wasserrad, oben vier auf der Bühne mit Bändern dorthin, dazu Monteure
export function ganzeAnlage(n = 10, sekunden = 30, mehr = {}) {
  const s = oben(n, mehr);
  s.gekauft.push('sammel-2');
  for (const p of ALLE_PFEILER) { const b = haenge(s, p, 25); ziehe(s, quellenOben(s).find((q) => q.st.baute === b), rad(s, 'unten')); }
  const auf = [[-1.2, 7.4], [1.2, 7.4], [-1.2, -7.4], [1.2, -7.4]].map(([x, z]) => stelleAuf(s, x, z, 0, 8));
  for (const b of auf) ziehe(s, quelle(s, 'radoben')[0], alsStation(b));
  s.arbeiter = auf.map((b, i) => ({ id: 500 + i, beruf: 'monteur', selten: 'standard', stufe: 1, name: ['Luc', 'Henri', 'Odette', 'Gaston'][i], bart: i !== 2, platz: `baute-${b.id}`, lernt: null, zurueck: null }));
  return lass(s, sekunden);
}
