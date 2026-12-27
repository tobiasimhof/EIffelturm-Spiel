// Spielstand auf ein anderes Gerät mitnehmen, und die Auskunft, wann die Hebebühne kommt oder steigt

import test from 'node:test';
import assert from 'node:assert/strict';
import { FASSUNG, STAND_VERSION, laufenLassen, neuesSpiel } from '../src/regeln/spiel.js';
import { buehneWartet } from '../src/regeln/aufzug.js';
import { alsDatei, entpacke, liesDatei, packe } from '../src/regeln/speichern.js';
import { BUEHNEN } from '../src/daten/aufzug.js';
import { SPITZE_AB } from '../src/daten/turm.js';
import { ganzeAnlage, setze, spiel, stufe, AB } from './oben.js';

test('Mitnehmen: Aus der Datei wird am anderen Gerät genau derselbe Spielstand', () => {
  const s = ganzeAnlage(12, 20), am = new Date('2026-12-26T18:30:00Z');
  Object.assign(s, { geld: 4321, spielzeit: 45000 });
  s.arbeiter.push({ id: s.naechsteId++, beruf: 'kuehlen', selten: 'mythisch', name: 'Émile', bart: true, stufe: 4, platz: null, lernt: null, zurueck: null });
  const d = liesDatei(alsDatei(s, am));
  assert.equal(d.fehler, undefined);
  assert.equal(d.am.getTime(), am.getTime());
  assert.deepEqual(JSON.parse(packe(d.stand)), JSON.parse(packe(entpacke(packe(s)))), 'wie beim normalen Laden');
  assert.deepEqual([d.stand.geld, d.stand.platziert, d.stand.jePfeiler, d.stand.arbeiter.at(-1).name], [4321, s.platziert, s.jePfeiler, 'Émile']);
  for (let i = 0; i < 120; i++) laufenLassen(d.stand, 1 / 60); // und er läuft weiter
  // Auch wer gerade etwas in der Hand hat, um es hinzustellen, verliert es nicht
  const t = neuesSpiel(); t.bau = { baute: { id: 99, art: 'form', zustand: 'leer', rest: 0 }, dreh: 0 };
  assert.equal(liesDatei(alsDatei(t)).stand.lager.length, 1);
});

test('Laden: Fremde, kaputte, zu alte und zu neue Dateien werden erkannt', () => {
  const gut = JSON.parse(alsDatei(neuesSpiel())), mit = (mehr) => liesDatei(JSON.stringify({ ...gut, ...mehr })).fehler;
  for (const text of ['', 'Hallo', '[]', 'null', '5', '{}', '{"version":4}', alsDatei(neuesSpiel()).slice(0, 400)]) assert.equal(liesDatei(text).fehler, 'fremd', text.slice(0, 20));
  assert.equal(mit({}), undefined);
  assert.equal(mit({ version: STAND_VERSION - 1 }), 'alt');
  assert.equal(mit({ version: STAND_VERSION + 1 }), 'neu');
  assert.equal(mit({ fassung: FASSUNG + 1 }), 'neu');
  assert.equal(mit({ fassung: FASSUNG - 3 }), undefined, 'ältere Fassungen ziehen wie immer um');
  assert.equal(liesDatei(JSON.stringify({ ...gut, am: 'gestern' })).am, null);
  // Ein Name aus einer fremden Datei darf nichts in die Fenster schmuggeln
  assert.equal(liesDatei(JSON.stringify({ ...gut, arbeiter: [{ beruf: 'kuehlen', selten: 'standard', name: '<b onclick="x">Luc', stufe: 1 }] })).stand.arbeiter[0].name, 'b onclick=xLuc');
});

test('Hebebühne: Man erfährt, welche Pfeiler noch fehlen und bis zu welcher Ebene', () => {
  assert.equal(buehneWartet(spiel(0, { gekauft: ['transport-1', 'plan-aufzug'] })), null, 'ohne Aufzug gibt es sie nicht');
  const s = spiel(0), zehn = AB + stufe(10);
  assert.deepEqual(buehneWartet(s), { stufe: 10, fehlen: [0, 1, 2, 3] });
  setze(s, [zehn, zehn - 1, zehn + 40, AB]);
  assert.deepEqual(buehneWartet(s), { stufe: 10, fehlen: [1, 3] });
  setze(s, [zehn, zehn, zehn, zehn]);
  assert.deepEqual(buehneWartet(s), { stufe: 11, fehlen: [0, 1, 2, 3] }, 'gleich steigt sie, dann zählt die nächste Ebene');
  const { ab: oben, stufe: ganz } = BUEHNEN.at(-1);
  setze(s, [SPITZE_AB, SPITZE_AB, oben - 1, oben]);
  assert.deepEqual(buehneWartet(s), { stufe: ganz, fehlen: [2] });
  setze(s, [oben, oben, oben, oben]);
  assert.equal(buehneWartet(s), null, 'ganz oben');
});
