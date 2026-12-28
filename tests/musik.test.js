// Musik: Zu jedem Moment gibt es Stücke, jedes Bild im Film hat seinen, und der Spieler blendet, wechselt und schweigt zur richtigen Zeit

import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { ZWEI_Y } from '../src/daten/aufzug.js';
import { DANK, FILME } from '../src/daten/geschichte.js';
import { IM_FILM, MOMENTE, STUECKE } from '../src/daten/musik.js';
import { SPITZE } from '../src/daten/turm.js';
import { neuesSpiel } from '../src/regeln/spiel.js';
import { stimmung } from '../src/regeln/stimmung.js';
import { baueMusik } from '../src/oberflaeche/musik.js';

test('Sieben Stücke, jedes kommt irgendwo vor und steht mit Lizenz im Abspann', () => {
  assert.equal(Object.keys(STUECKE).length, 7);
  const benutzt = new Set(Object.values(MOMENTE).flatMap((m) => m.stuecke));
  assert.deepEqual([...benutzt].sort(), Object.keys(STUECKE).sort());
  const dank = DANK.find((d) => d.titel === 'Musik').zeilen;
  for (const m of Object.values(STUECKE)) {
    assert.ok(dank.some(([titel, wer, lizenz]) => titel === m.titel && wer === m.wer && /^https:/.test(lizenz[1])), m.titel);
    assert.ok(existsSync(new URL(`../assets/musik/${m.datei.split('/')[0]}/License.txt`, import.meta.url)));
  }
  for (const { id } of Object.values(FILME).flat()) assert.ok(MOMENTE[IM_FILM[id]], id);
});

test('Die Stimmung richtet sich danach, wo man ist und ob gestreikt wird', () => {
  const s = neuesSpiel();
  assert.equal(stimmung(s), 'bauen');
  s.figur.y = ZWEI_Y; assert.equal(stimmung(s), 'oben');
  s.aufzug.abgebaut = true; assert.equal(stimmung(s), 'oben');
  s.figur.y = SPITZE.y; assert.equal(stimmung(s), 'spitze');
  s.streik.an = true; assert.equal(stimmung(s), 'streik');
});

// Ein nachgebautes Audio-Element. Jedes Stück dauert 60 Sekunden
class Ton { constructor(src) { Object.assign(this, { src, volume: 1, paused: true, currentTime: 0, ended: false, error: null }); Ton.alle.push(this); } play() { this.paused = false; return Promise.resolve(); } pause() { this.paused = true; } removeAttribute() { this.src = ''; } load() {} }
Ton.alle = [];
const lauf = (m, moment, sek) => { for (let i = 0; i < sek * 20; i++) { m.zeige(moment, 0.05); for (const t of Ton.alle) if (!t.paused) { t.currentTime += 0.05; if (t.currentTime >= 60) t.ended = true; } } };

test('Beim Bauen: erst Stille, dann leise, danach eine lange Pause und das nächste Stück', () => {
  globalThis.Audio = Ton; Ton.alle.length = 0;
  const m = baueMusik(1);
  lauf(m, 'bauen', MOMENTE.bauen.erst - 1); assert.equal(m.laeuft, null); assert.equal(Ton.alle.length, 0, 'Vorher wird nichts geladen');
  lauf(m, 'bauen', 4); assert.equal(m.laeuft.stueck, 'gymnopedie1'); assert.ok(Math.abs(m.laeuft.laut - MOMENTE.bauen.laut) < 1e-6);
  lauf(m, 'bauen', 60); assert.equal(m.laeuft, null); assert.ok(m.stille > 70);
  let ruhe = 0; while (!m.laeuft && ruhe < 200) { lauf(m, 'bauen', 1); ruhe++; }
  assert.ok(ruhe >= 70 && ruhe <= 152, `${ruhe}`); assert.equal(m.laeuft.stueck, 'gymnopedie3');
  // Steigt man hinauf, spielt es zu Ende, und dann kommt bald das passende
  lauf(m, 'oben', 1); assert.equal(m.laeuft.stueck, 'gymnopedie3');
});

test('Ein Streik unterbricht sofort, danach ist Ruhe', () => {
  Ton.alle.length = 0;
  const m = baueMusik(0.5);
  lauf(m, 'bauen', 30); lauf(m, 'streik', 3);
  assert.equal(m.laeuft.stueck, 'cancan'); assert.ok(Ton.alle[0].paused, 'Das alte ist aus');
  lauf(m, 'streik', 70); assert.equal(m.laeuft.stueck, 'cancan', 'Es fängt von vorn an, solange gestreikt wird');
  lauf(m, 'bauen', 5); assert.equal(m.laeuft, null); assert.ok(Ton.alle.every((t) => t.paused)); assert.ok(m.stille > 15);
});

test('Wenn die Fahne steigt, kommt sofort der Ausschnitt mit dem großen Anstieg und läuft bis zum Abspann durch. An der Spitze kommt das ganze Stück', () => {
  Ton.alle.length = 0;
  const m = baueMusik(1), ende = FILME.ende[0];
  assert.equal(ende.id, 'fahne');
  lauf(m, 'bauen', 30); lauf(m, IM_FILM.fahne, 2);
  assert.equal(m.laeuft.stueck, 'clairdelune'); assert.ok(Ton.alle.at(-1).src.endsWith('/clair-de-lune-fahne.mp3')); assert.ok(m.laeuft.laut > 0.7);
  const anzahl = Ton.alle.length; for (const { id } of FILME.ende.slice(1, -1)) lauf(m, IM_FILM[id], 2); assert.equal(Ton.alle.length, anzahl, 'Es fängt zwischendurch nichts Neues an');
  const oben = baueMusik(1); lauf(oben, 'spitze', 6); assert.ok(Ton.alle.at(-1).src.endsWith('/clair-de-lune.mp3'));
});

test('Regler auf 0: Es wird nichts geladen, und was läuft, hört auf. Im Hintergrund hält es an', () => {
  Ton.alle.length = 0;
  const m = baueMusik(0);
  lauf(m, 'spitze', 20); assert.equal(Ton.alle.length, 0);
  m.lautstaerke(1); lauf(m, 'spitze', 6); assert.equal(m.laeuft.stueck, 'clairdelune');
  m.pause(true); const da = Ton.alle[0].currentTime; lauf(m, 'spitze', 5); assert.ok(Ton.alle[0].paused && Ton.alle[0].currentTime === da);
  m.pause(false); lauf(m, 'spitze', 1); assert.ok(Ton.alle[0].currentTime > da);
  m.lautstaerke(0); lauf(m, 'spitze', 1); assert.equal(m.laeuft, null); assert.ok(Ton.alle[0].paused);
});
