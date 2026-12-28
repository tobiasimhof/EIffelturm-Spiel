// Anfang, Ende und Abspann: Texte und Zeiten passen zusammen, Stürze werden gezählt, alte Spielstände kommen mit

import test from 'node:test';
import assert from 'node:assert/strict';
import { BERUFE } from '../src/daten/arbeiter.js';
import { DANACH, DANK, FILME, NAMEN, WIDMUNG, laenge } from '../src/daten/geschichte.js';
import { GANZ } from '../src/daten/turm.js';
import { STURZ } from '../src/daten/werte.js';
import { bilanz } from '../src/regeln/bilanz.js';
import { hindernisseUeberall } from '../src/regeln/bauen.js';
import { laufe } from '../src/regeln/klettern.js';
import { entpacke, liesDatei, packe } from '../src/regeln/speichern.js';
import { FASSUNG, fertig, neuesSpiel } from '../src/regeln/spiel.js';

test('Am Turm stehen 72 verschiedene Namen, 18 auf jeder Seite', () => {
  assert.deepEqual(Object.values(NAMEN).map((n) => n.length), [18, 18, 18, 18]);
  assert.equal(new Set(Object.values(NAMEN).flat()).size, 72);
});

test('Jeder Satz steht lange genug da, und keiner überschneidet sich mit dem nächsten', () => {
  assert.ok(laenge('anfang') > 25 && laenge('anfang') < 36, `Anfang: ${laenge('anfang')}`);
  const ohneAbspann = FILME.ende.filter((b) => b.id !== 'abspann').reduce((n, b) => n + b.dauer, 0);
  assert.ok(ohneAbspann > 12 && ohneAbspann < 18, `Ende: ${ohneAbspann}, so lang ist auch die Musik dazu`);
  assert.ok(FILME.ende.every((b) => !b.text.length), 'Das Ende kommt ohne Worte aus');
  assert.equal(FILME.ende.at(-1).id, 'abspann');
  for (const film of Object.values(FILME)) for (const { id, dauer, text } of film) {
    let bis = 0;
    for (const [von, zu, satz] of text) {
      assert.ok(von >= bis && zu > von && zu <= dauer, `${id}: ${satz}`);
      assert.ok(zu - von >= 1 + satz.length * 0.034, `${id}: zu kurz für „${satz}“ (${(zu - von).toFixed(1)} s)`);
      bis = zu;
    }
  }
  assert.equal(new Set(Object.values(FILME).flat().map((b) => b.id)).size, Object.values(FILME).flat().length);
});

test('Niemand nennt den Turm beim Namen', () => {
  const alles = JSON.stringify([FILME, DANK, DANACH, WIDMUNG]);
  assert.ok(!/eiffel/i.test(alles.replace('toureiffel.paris', '')));
});

test('Gezählt wird jeder Sturz, bei dem man liegen bleibt. Ins Heu und von einer Stufe zählt nicht', () => {
  const s = neuesSpiel(), falle = (tief) => { Object.assign(s.figur, { x: 0, z: 4, y: tief, luft: { vy: 0, ab: tief } }); for (let i = 0; i < 400; i++) laufe(s, 0, 0, 1 / 60, hindernisseUeberall(s)); };
  falle(1); assert.equal(s.stuerze, 0);
  falle(STURZ.frei + 0.5); assert.equal(s.stuerze, 1);
  falle(12); assert.equal(s.stuerze, 2);
  assert.equal(entpacke(packe(s)).stuerze, 2);
});

test('Die Zahlen für den Abspann', () => {
  const s = neuesSpiel(), berufe = Object.keys(BERUFE);
  Object.assign(s, { platziert: 10, guete: '0110200001', spielzeit: 7265, stuerze: 3 });
  s.arbeiter = [[berufe[2], 'Hugo', 1], [berufe[0], 'Marie', 2], [berufe[0], 'Luc', 4]].map(([beruf, name, stufe], id) => ({ id, beruf, name, stufe, selten: 'standard' }));
  const b = bilanz(s);
  assert.deepEqual(b.traeger, { alle: 10, normal: 6, poliert: 3, glanz: 1 });
  assert.deepEqual([b.spielzeit, b.stuerze, b.spaeter], [7265, 3, false]);
  assert.deepEqual(b.arbeiter.map((a) => a.name), ['Luc', 'Marie', 'Hugo']);
});

test('Ein alter Spielstand kommt mit: Gezählt wird ab jetzt, und das Ende steht noch aus', () => {
  const s = neuesSpiel();
  Object.assign(s, { platziert: 18038, jePfeiler: [...GANZ], spielzeit: 5000, gekauft: ['transport-1', 'plan-kran', 'plan-aufzug', 'aufzug'] });
  const roh = JSON.parse(packe(s));
  for (const was of ['stuerze', 'stuerzeAb', 'ende']) delete roh[was];
  const alt = entpacke(JSON.stringify({ ...roh, fassung: 30 }));
  assert.deepEqual([fertig(alt), alt.stuerze, alt.stuerzeAb, alt.ende, bilanz(alt).spaeter], [true, 0, 5000, false, true]);
  // Danach bleibt es dabei, auch wenn man weiterspielt und neu lädt
  Object.assign(alt, { spielzeit: 6000, stuerze: 4, ende: true });
  const neu = entpacke(packe(alt));
  assert.deepEqual([neu.stuerze, neu.stuerzeAb, neu.ende, neu.fassung], [4, 5000, true, FASSUNG]);
  // Wer neu anfängt, bei dem fehlt nichts
  const frisch = entpacke(packe(neuesSpiel()));
  assert.deepEqual([frisch.stuerzeAb, frisch.ende, bilanz(frisch).spaeter], [0, false, false]);
  assert.ok(liesDatei(packe(alt)).stand);
});
