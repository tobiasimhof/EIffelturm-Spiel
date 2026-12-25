// Der zweite Pfeiler: Zaun, Bauplatz, Kran und Wege auf beiden Seiten

import test from 'node:test';
import assert from 'node:assert/strict';
import { laufenLassen, naechsterSchritt, neuesSpiel } from '../src/regeln/spiel.js';
import { alleHindernisse, beginneBau, hebeAnlageAuf, stelleHin, warumNicht } from '../src/regeln/bauen.js';
import { stelleAmSteg } from '../src/regeln/aufhaengen.js';
import { schiebeHeraus } from '../src/regeln/bewegung.js';
import { laufe, stehtEbene } from '../src/regeln/klettern.js';
import { verbindung } from '../src/regeln/kran.js';
import { zielAmTurm } from '../src/regeln/einsetzen.js';
import { entpacke, packe } from '../src/regeln/speichern.js';
import { abschnittVon, bauplatz, istGesetzt, offeneTeile, setzeEin, zweiterOffen } from '../src/regeln/turmbau.js';
import { GRENZE, GRENZE_ZWEI, PFEILER, SOCKEL, pfeilerBei, spiegle } from '../src/daten/baustelle.js';
import { EBENEN, GERUEST } from '../src/daten/geruest.js';
import { JE_PFEILER, TURMTEILE } from '../src/daten/turm.js';

const spiel = (platziert, mehr = {}) => Object.assign(neuesSpiel(), { platziert, automatik: true, gekauft: ['transport-1', 'plan-kran'], ...mehr });
let id = 100;
function stelle(s, art, ort, mehr = {}) {
  s.lager.unshift({ id: ++id, art, ...mehr });
  assert.ok(beginneBau(s));
  assert.equal(warumNicht(s, s.bau.baute, ort.x, ort.z, ort.dreh ?? 0, ort.ebene), null, art);
  assert.ok(stelleHin(s, ort));
  return s.bauten.at(-1);
}

test('Der Zaun rechts geht mit dem letzten Träger am ersten Pfeiler auf', () => {
  const s = spiel(JE_PFEILER - 1), weit = () => { const f = { x: 40, z: 0 }; schiebeHeraus(f, [], bauplatz(s)); return f.x; };
  assert.deepEqual([zweiterOffen(s), bauplatz(s), abschnittVon(s).pfeiler], [false, GRENZE, 0]);
  assert.ok(weit() <= GRENZE.x2);
  setzeEin(s, offeneTeile(s)[0]);
  assert.deepEqual(s.ereignisse.filter((e) => e.typ === 'pfeiler-fertig').map((e) => e.pfeiler), [0]);
  assert.deepEqual([zweiterOffen(s), bauplatz(s), abschnittVon(s).pfeiler, abschnittVon(s).nr], [true, GRENZE_ZWEI, 1, 1]);
  assert.equal(weit(), 40);
  // Jetzt sind genau die vier Füße des anderen Pfeilers dran
  assert.ok(offeneTeile(s).every((nr) => nr >= JE_PFEILER && pfeilerBei(TURMTEILE[nr].von[0], TURMTEILE[nr].von[2]) === 1));
});

test('Zu Fuß kommt man vom ersten zum zweiten Pfeiler, ohne hängen zu bleiben', () => {
  const s = spiel(JE_PFEILER);
  Object.assign(s.figur, { x: 12, z: 1, y: 0 });
  let sek = 0;
  while (s.figur.x < 30 && sek < 20) { laufe(s, 1, -0.05, 1 / 60, alleHindernisse(s)); sek += 1 / 60; }
  console.log(`   vom alten Zaun bis zum Pfeiler: ${sek.toFixed(1)} s`);
  assert.ok(sek < 9);
});

test('Drüben darf alles stehen, nur Ofen und Haufen nicht', () => {
  const da = { x: 24, z: 0 };
  for (const [platziert, form] of [[JE_PFEILER - 1, /./], [JE_PFEILER, null]]) {
    const s = spiel(platziert), grund = warumNicht(s, { id: 1, art: 'form' }, da.x, da.z, 0);
    if (form) assert.match(grund ?? '', form); else assert.equal(grund, null);
  }
  const s = spiel(JE_PFEILER);
  for (const art of ['form', 'sammel', 'kran']) assert.equal(warumNicht(s, { id: 1, art }, da.x, da.z, 0), null, art);
  stelle(s, 'sammel', da);
  assert.equal(warumNicht(s, { id: 1, art: 'greifarm' }, da.x, da.z + 1.1, 0), null, 'Greifarm an der Sammelstation');
  // Das Walzwerk zieht mit um, der Ofen bleibt
  for (const [anlage, erwartet] of [['walzwerk', null], ['ofen', 'Ofen: nur auf dem ersten Bauplatz']]) {
    const x = spiel(JE_PFEILER);
    hebeAnlageAuf(x, anlage);
    assert.equal(warumNicht(x, x.bau.baute, da.x, da.z, 0), erwartet, anlage);
  }
});

test('Unter und am zweiten Pfeiler gelten dieselben Regeln, nur seitenverkehrt', () => {
  const s = spiel(JE_PFEILER + GERUEST[2].ab);
  assert.ok(SOCKEL.length === 16 && alleHindernisse(s).filter((o) => SOCKEL.includes(o)).length === 16);
  for (const e of GERUEST.slice(1, EBENEN + 1)) {
    const d = GERUEST[e.nr + EBENEN];
    assert.deepEqual([d.stufe, d.y, d.pfeiler], [e.stufe, e.y, 1]);
    assert.ok(Math.abs(d.aussen.x2 - spiegle(e.aussen.x1)) < 1e-9 && Math.abs(d.treppe.fuss[0] - spiegle(e.treppe.fuss[0])) < 1e-9);
    assert.equal(stehtEbene(s, d.nr), e.stufe <= 2);
  }
});

test('Der Kran hebt auch am zweiten Pfeiler, und nur zu Stationen an diesem Pfeiler', () => {
  const s = spiel(JE_PFEILER + GERUEST[2].ab), unten = stelle(s, 'sammel', { x: 35, z: -3.75, dreh: 0 }, { traeger: 10 }), kran = stelle(s, 'kran', { x: 34.2, z: -4.95, dreh: 0 });
  const oben = (nr, x) => { const e = GERUEST[nr]; Object.assign(s.figur, { x, y: e.y, z: e.aussen.z2 - 0.4 }); return stelle(s, 'sammel', stelleAmSteg(nr, 'sammel', x, e.aussen.z2)); };
  oben(2, 3); // hängt am ersten
  assert.equal(verbindung(s, kran).fehlt, 'Häng oben eine Sammelstation an den Steg');
  const e2 = oben(EBENEN + 2, 34.3);
  assert.deepEqual([verbindung(s, kran).fehlt, verbindung(s, kran).nach], [null, [e2]]);
  for (let i = 0; i < 40 * 20; i++) laufenLassen(s, 0.05);
  assert.deepEqual([unten.traeger, e2.traeger], [0, 10]);
  // Und am Steg rechts, wo es am ersten Pfeiler links ist
  const e = GERUEST[EBENEN + 2], rechts = stelleAmSteg(e.nr, 'sammel', e.aussen.x2, PFEILER.z);
  assert.ok(rechts && rechts.x > e.aussen.x2 && rechts.dreh === 1, JSON.stringify(rechts));
});

test('Der Pfeil zeigt vom einen Pfeiler hinunter und zum anderen hinüber', () => {
  const s = spiel(JE_PFEILER, { hand: { art: 'traeger', menge: 1 } });
  Object.assign(s.figur, { x: 5, z: GERUEST[3].aussen.z2 - 0.5, y: GERUEST[3].y });
  assert.ok(zielAmTurm(s).drueben);
  assert.match(naechsterSchritt(s).text, /hinüber zum zweiten Pfeiler/);
  Object.assign(s.figur, { x: 28, z: -2, y: 0 });
  assert.ok(!zielAmTurm(s).drueben);
});

test('Laden: Bauten am zweiten Pfeiler, ein langes Band und die Träger bleiben', () => {
  const s = spiel(JE_PFEILER + GERUEST[1].ab);
  stelle(s, 'sammel', { x: 35, z: -3.75, dreh: 0 }, { traeger: 7 });
  s.baender.push({ id: 90, zellen: Array.from({ length: 65 }, (_, i) => [3 + i / 2, 2.5]), ware: [] });
  Object.assign(s.figur, { x: 33, z: 1, y: 0 });
  const neu = entpacke(packe(s));
  assert.deepEqual([neu.platziert, neu.figur.x, neu.bauten.at(-1).traeger, neu.baender.at(-1).zellen.length], [s.platziert, 33, 7, 65]);
  assert.ok(istGesetzt(neu, JE_PFEILER - 1) && istGesetzt(neu, s.platziert - 1));
  // Ein Spielstand aus der Zeit davor: fertiger Pfeiler, und die Figur steht noch auf der alten Baustelle
  const alt = entpacke(JSON.stringify({ ...JSON.parse(packe(spiel(JE_PFEILER))) }));
  assert.ok(zweiterOffen(alt) && abschnittVon(alt).pfeiler === 1);
});
