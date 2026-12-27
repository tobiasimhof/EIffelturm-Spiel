// Von der ersten bis zur zweiten Etage: 8 weitere Stege je Pfeiler, Kräne auf Kräne, und alte Spielstände laufen weiter

import test from 'node:test';
import assert from 'node:assert/strict';
import { laufenLassen, naechsterSchritt, neuesSpiel } from '../src/regeln/spiel.js';
import { alleHindernisse, beginneBau, stelleHin, warumNicht } from '../src/regeln/bauen.js';
import { stelleAmSteg } from '../src/regeln/aufhaengen.js';
import { grenzeVon, kaufe, preisVon } from '../src/regeln/ausbau.js';
import { ebeneVon, grund, laufe, stehtEbene } from '../src/regeln/klettern.js';
import { punktAuf, standplaetze, wegBis, zielAmTurm } from '../src/regeln/einsetzen.js';
import { jeMinute, laufweg } from '../src/regeln/monteur.js';
import { verbindung } from '../src/regeln/kran.js';
import { entpacke, packe } from '../src/regeln/speichern.js';
import { abschnittVon, etageFertig, fertig, imBau, jePfeiler, naechsteTeile, offenBis, offeneTeile, setzeEin } from '../src/regeln/turmbau.js';
import { spieleBis } from './bot.js';
import { WARE } from '../src/daten/angebot.js';
import { TURM_MITTE, amPfeiler } from '../src/daten/baustelle.js';
import { EBENEN, ETAGENSTEG, GERUEST, STEGE_JE, ebeneNr } from '../src/daten/geruest.js';
import { ALLE_PFEILER, ETAGE, GANZ, SCHRITTE, TURMTEILE, stueckOben } from '../src/daten/turm.js';

const DT = 1 / 60, AB = SCHRITTE[2].davor, OBEN = GERUEST.filter((e) => e.stufe > EBENEN && !e.schwebt), ZWEI = SCHRITTE[3].davor; // so viele sitzen an jedem Pfeiler, wenn er bis zur zweiten Etage reicht
const spiel = (je = [0, 0, 0, 0], mehr = {}) => { const alle = je.map((n) => AB + n); return Object.assign(neuesSpiel(), { platziert: alle.reduce((a, b) => a + b), jePfeiler: alle, automatik: true, gekauft: ['transport-1', 'plan-kran', 'kran-2', 'kran-3', 'winde'], geld: 9000, warBeimHaendler: true, kenntArbeiter: true, streik: { an: false, anteil: 0, wahl: 0, naechster: 20 }, ...mehr }); };
const monteur = (lager, stufe = 3) => ({ id: ++id, beruf: 'monteur', selten: 'standard', name: 'Luc', bart: true, stufe, platz: `baute-${lager.id}`, lernt: null, zurueck: null });
let id = 100;
// Außen an der Seite, die nach links oder rechts zeigt, bei d zwischen 0 (hinten) und 1
function haenge(s, p, stufe, art, z, mehr = {}) {
  const e = GERUEST[ebeneNr(p, stufe)], [x, pz] = amPfeiler(p, GERUEST[stufe <= EBENEN ? stufe : ebeneNr(0, stufe)].aussen.x1, z), ort = stelleAmSteg(e.nr, art, x, pz);
  s.lager.unshift({ id: ++id, art, ...(art === 'sammel' ? { traeger: 0 } : {}), ...mehr }); assert.ok(beginneBau(s));
  assert.equal(warumNicht(s, s.bau.baute, ort.x, ort.z, ort.dreh, ort.ebene), null, `${art} auf ${stufe} an ${p + 1}`);
  assert.ok(stelleHin(s, ort));
  return s.bauten.at(-1);
}

test('Steht die erste Etage, wachsen alle vier Pfeiler weiter: je 1.000 Träger, 16 Abschnitte und 8 Stege', () => {
  const s = Object.assign(spiel(), { platziert: 6999, jePfeiler: [1750, 1750, 1749, 1750] });
  assert.deepEqual([imBau(s), etageFertig(s), abschnittVon(s, 0), offenBis(s, 1)], [[2], false, null, AB]);
  setzeEin(s, offeneTeile(s)[0]);
  assert.deepEqual([imBau(s), etageFertig(s), abschnittVon(s, 0).name, abschnittVon(s, 3).nr, offenBis(s, 1), fertig(s)], [[0, 1, 2, 3], true, 'Eckstiele, Stück 17–18', 31, ZWEI, false]);
  assert.deepEqual(s.ereignisse.filter((e) => e.typ === 'schritt-fertig').map((e) => e.nr), [1]);
  for (const p of ALLE_PFEILER) while (jePfeiler(s)[p] < ZWEI) assert.ok(setzeEin(s, offeneTeile(s, p)[0]));
  assert.deepEqual([fertig(s), imBau(s), s.platziert, abschnittVon(s, 0).name], [false, [0, 1, 2, 3], 11000, 'Zweite Etage, Feld 1']);
  assert.deepEqual(s.ereignisse.filter((e) => e.typ === 'ebene').map((e) => [e.pfeiler, e.stufe]), ALLE_PFEILER.flatMap((p) => [9, 10, 11, 12, 13, 14, 15, 16].map((k) => [p, k])));
  assert.deepEqual(s.ereignisse.filter((e) => e.typ === 'schritt-fertig').map((e) => e.nr), [1, 2]);
});

test('Die neuen Stege: gleich hoch wie die Teile, jeder steht erst, wenn die Eckstiele so weit sind, und die Mitte bleibt frei', () => {
  assert.equal(OBEN.length, 32);
  for (const e of OBEN) {
    assert.ok(Math.abs(e.y - stueckOben(2 * e.stufe)) < 1e-9 && e.nr === ebeneNr(e.pfeiler, e.stufe));
    assert.deepEqual([stehtEbene({ platziert: 0, jePfeiler: ALLE_PFEILER.map(() => 0) }, e.nr), GERUEST[e.unter].ueber], [false, e.nr]);
    const s = spiel(ALLE_PFEILER.map((p) => (p === e.pfeiler ? e.ab - AB : 0)));
    assert.ok(stehtEbene(s, e.nr) && (e.ueber === null || !stehtEbene(s, e.ueber)));
    // Von Pfeiler zu Pfeiler bleibt Platz, und in der Mitte ein Schacht von mindestens 2,5 × 2,5
    for (const f of [...e.flaechen, e.treppe]) for (const [a, b, m] of [[f.x1, f.x2, TURM_MITTE.x], [f.z1, f.z2, TURM_MITTE.z]]) assert.ok(b < m || a > m, `${e.nr} ragt über die Mitte`);
    const f = [...e.flaechen, e.treppe].map((q) => Math.max(Math.min(Math.abs(q.x1 - TURM_MITTE.x), Math.abs(q.x2 - TURM_MITTE.x)), Math.min(Math.abs(q.z1 - TURM_MITTE.z), Math.abs(q.z2 - TURM_MITTE.z))));
    assert.ok(Math.min(...f) > 1.25, `${e.stufe}: ${Math.min(...f).toFixed(2)} bis zur Mitte`);
  }
});

test('Auf jedem Steg kommt man zu Fuß einmal ganz herum, auch wenn alles steht', () => {
  const s = spiel([1000, 1000, 1000, 1000]);
  for (const e of [...ALLE_PFEILER.map((p) => GERUEST[ETAGENSTEG(p)]), ...OBEN]) {
    const { bahn: b } = e, w = b.x2 - b.x1, t = b.z2 - b.z1, f = Object.assign(s.figur, punktAuf(b, 0), { y: e.y });
    delete f.luft;
    for (const u of [w, w + t, 2 * w + t, 2 * (w + t)]) {
      const ziel = punktAuf(b, u);
      for (let i = 0; i < 900 && Math.hypot(ziel.x - f.x, ziel.z - f.z) > 0.08; i++) laufe(s, ziel.x - f.x, ziel.z - f.z, DT, alleHindernisse(s));
      assert.ok(Math.hypot(ziel.x - f.x, ziel.z - f.z) < 0.1 && Math.abs(f.y - e.y) < 0.12, `Ebene ${e.stufe} an ${e.pfeiler + 1}: hängt bei ${JSON.stringify(f)} auf dem Weg zu ${JSON.stringify(ziel)}`);
    }
    assert.equal(ebeneVon(s).nr, e.nr);
  }
});

test('Die Wege der Monteure haben überall Boden unter den Füßen, und die gerechnete Länge stimmt', () => {
  const s = spiel([1000, 1000, 1000, 1000]);
  for (const p of ALLE_PFEILER) for (const [von, nach] of [[8, 9], [8, 16], [12, 10], [16, 8], [11, 12], [6, 11], [13, 13]]) {
    const a = GERUEST[ebeneNr(p, von)], b = GERUEST[ebeneNr(p, nach)], start = { ebene: a.nr, x: a.bahn.x1, z: (a.bahn.z1 + a.bahn.z2) / 2 }, ziel = { ebene: b.nr, x: (b.bahn.x1 + b.bahn.x2) / 2, z: b.bahn.z1 };
    const weg = laufweg(s, start, ziel), l = wegBis(start, { nr: a.nr, treppe: false }, ziel, s);
    assert.ok(Math.abs(weg.at(-1).l - l) < Math.abs(von - nach) * 1.3 + 1, `${von} → ${nach}: ${weg.at(-1).l.toFixed(1)} ${l.toFixed(1)}`);
    for (let i = 1; i < weg.length; i++) for (let k = 0; k <= 8; k++) {
      const u = weg[i - 1], v = weg[i], [x, y, z] = ['x', 'y', 'z'].map((w) => u[w] + (v[w] - u[w]) * k / 8);
      assert.ok(Math.abs(grund(s, x, z, y + 0.45).y - y) < 0.45, `${von} → ${nach} an ${p + 1}: kein Boden bei ${[x, y, z].map((w) => w.toFixed(2))}`);
    }
  }
});

test('Kräne reichen Träger von der ersten bis hinauf zur zweiten Etage, an jedem Pfeiler gleich', () => {
  for (const p of ALLE_PFEILER) {
    const s = spiel([999, 999, 999, 999]);
    const a = haenge(s, p, 8, 'sammel', -21, { traeger: 10 }), eins = haenge(s, p, 8, 'kran', -19.6), b = haenge(s, p, 12, 'sammel', -21.5), zwei = haenge(s, p, 12, 'kran', -20), c = haenge(s, p, 16, 'sammel', -21.5);
    assert.deepEqual([verbindung(s, eins).fehlt, verbindung(s, zwei).fehlt], [null, null], `an ${p + 1}`);
    assert.deepEqual([verbindung(s, eins).von, verbindung(s, eins).nach, verbindung(s, zwei).nach], [a, [b], [c]]);
    for (let i = 0; i < 90 * 20 && c.traeger < 10; i++) laufenLassen(s, 0.05);
    assert.deepEqual([a.traeger, b.traeger, c.traeger], [0, 0, 10]);
  }
});

test('Kräne 9 bis 16 gibt es mit der ersten Etage und kosten 250 bis 390', () => {
  const s = spiel([-1, 0, 0, 0], { geld: 1e5 }), kran = WARE.kran, preise = [];
  while (kaufe(s, 'kran'));
  assert.deepEqual([s.lager.length, grenzeVon(s, kran)], [8, 8]);
  setzeEin(s, offeneTeile(s)[0]);
  assert.equal(grenzeVon(s, kran), 16);
  for (let n = preisVon(s, kran); kaufe(s, 'kran'); n = preisVon(s, kran)) preise.push(n);
  assert.deepEqual(preise, [250, 270, 290, 310, 330, 350, 370, 390]);
});

test('Monteure bauen von der Etage aus hinauf, von oben geht es schneller. Drüben helfen sie über die Etage', () => {
  const s = spiel([600, 0, 0, 0]), unten = haenge(s, 0, 8, 'sammel', -21, { traeger: 10 }), oben = haenge(s, 0, 12, 'sammel', -21.5, { traeger: 10 });
  s.arbeiter = [monteur(unten), monteur(oben)];
  const [vonUnten, vonOben] = s.arbeiter.map((a) => jeMinute(s, a));
  console.log(`   je Minute auf Ebene 13: von der Etage aus ${vonUnten.toFixed(1)}, von Ebene 12 ${vonOben.toFixed(1)}`);
  assert.ok(vonOben > vonUnten * 1.5 && vonUnten > 1.5);
  for (let i = 0; i < 400 * 20 && jePfeiler(s)[0] < AB + 620; i++) laufenLassen(s, 0.05);
  assert.deepEqual(jePfeiler(s), [AB + 620, AB, AB, AB]);
  // Sein Pfeiler ist fertig: Er geht nur bis zur Etage hinunter
  const t = spiel([1000, 0, 0, 0]), lager = haenge(t, 0, 12, 'sammel', -21.5, { traeger: 3 });
  t.arbeiter = [monteur(lager)];
  let tief = Infinity;
  for (let i = 0; i < 300 * 20 && t.platziert < 8003; i++) { laufenLassen(t, 0.05); tief = Math.min(tief, t.arbeiter[0].gang?.ort?.y ?? Infinity); }
  assert.deepEqual([t.platziert, lager.traeger], [8003, 0]);
  assert.ok(tief > ETAGE.y - 0.05, `war unten: ${tief}`);
});

test('Pfeil und Hinweis führen die Treppen hinauf und über die Etage hinüber', () => {
  const s = spiel([0, 0, 0, 0], { hand: { art: 'traeger', menge: 2 } }), steg = GERUEST[ETAGENSTEG(0)], [x, z] = [steg.bahn.x1 + 2, steg.bahn.z2];
  Object.assign(s.figur, { x, z, y: steg.y });
  assert.match(naechsterSchritt(s).text, /Setz die Träger am Turm ein/);
  const t = spiel([600, 0, 0, 0], { hand: { art: 'traeger', menge: 2 } });
  Object.assign(t.figur, { x, z, y: steg.y });
  const am = zielAmTurm(t);
  assert.deepEqual([am.hinauf, am.pfeiler, naechsterSchritt(t).text], [1, 0, 'Bring die Träger die Treppe hinauf']);
  assert.ok(Math.abs(am.punkt.x - GERUEST[steg.ueber].treppe.fuss[0]) < 1e-9);
  // Hier fertig: hinunter bis zur Etage, dort hinüber
  const u = spiel([1000, 0, 1000, 1000], { hand: { art: 'traeger', menge: 2 } }), hoch = GERUEST[ebeneNr(0, 11)];
  Object.assign(u.figur, { x: hoch.bahn.x1 + 1, z: hoch.bahn.z2, y: hoch.y });
  assert.equal(naechsterSchritt(u).text, 'Hier ist alles dran: Geh hinunter zur Etage und hinüber zum zweiten Pfeiler');
  assert.ok(Math.abs(zielAmTurm(u).punkt.x - hoch.treppe.kopf[0]) < 1e-9);
});

test('Spielstände: v0.32.0 mit fertiger Etage baut gleich weiter, und oben Aufgehängtes bleibt', () => {
  const s = spiel([0, 0, 0, 0]), alt = (fassung, x = s) => entpacke(JSON.stringify({ ...JSON.parse(packe(x)), fassung }));
  assert.deepEqual([alt(20).ereignisse, alt(21).ereignisse, jePfeiler(alt(20)), imBau(alt(20))], [[{ typ: 'neu-oben', nr: 2 }, { typ: 'aufzug-neu' }], [{ typ: 'aufzug-neu' }], [AB, AB, AB, AB], [0, 1, 2, 3]]);
  const t = spiel([700, 100, 300, 999]), hoch = haenge(t, 0, 12, 'sammel', -21.5, { traeger: 9 }), e = GERUEST[ebeneNr(3, 16)];
  Object.assign(t.figur, { x: e.bahn.x1 + 1, z: e.bahn.z1, y: e.y });
  setzeEin(t, offeneTeile(t, 1).at(-1));
  const neu = entpacke(packe(t)), da = neu.bauten.find((b) => b.ebene);
  assert.deepEqual([jePfeiler(neu), neu.gesetzt.toSorted(), da.ebene, da.traeger, da.x, da.z, neu.figur.y], [jePfeiler(t), t.gesetzt.toSorted(), hoch.ebene, 9, hoch.x, hoch.z, e.y]);
  assert.equal(TURMTEILE.length, GANZ.reduce((a, b) => a + b));
});

test('Der Bot holt Träger auf der Etage, steigt damit hinauf und setzt sie ein', () => {
  for (const [p, schon] of [[0, 10], [1, 430], [3, 960]]) {
    const s = spiel(ALLE_PFEILER.map((q) => (q === p ? schon : 0)), { geld: 0 }), lager = haenge(s, p, 8, 'sammel', -21, { traeger: 10 }), e = GERUEST[ETAGENSTEG(p)];
    Object.assign(s.figur, { x: (e.bahn.x1 + e.bahn.x2) / 2, z: e.bahn.z2, y: e.y });
    spieleBis((q) => q.bauten.find((b) => b.id === lager.id).traeger === 0 && !q.hand, { s, maxSekunden: s.spielzeit + 900 });
    assert.equal(jePfeiler(s)[p], AB + schon + 10, `Pfeiler ${p + 1} ab ${schon}`);
  }
  assert.ok(standplaetze(SCHRITTE[3].ab - 1).some((q) => q.ebene === ebeneNr(3, STEGE_JE)) && naechsteTeile(spiel()).size === 16);
});
