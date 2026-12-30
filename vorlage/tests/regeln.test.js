import test from 'node:test';
import assert from 'node:assert/strict';
import { baueTakt } from '../src/kern/takt.js';
import { FIGUR, KISTEN, PLATZ } from '../src/daten/werte.js';
import { befehl, kisteImBlick, neuerSpieler, neuesSpiel, schritt } from '../src/regeln/spiel.js';
import { FASSUNG } from '../src/regeln/spiel.js';
import { UMZUG, entpacke, packe } from '../src/regeln/speichern.js';

const warte = (s, sek) => { for (let i = 0; i < Math.round(sek * 60); i++) schritt(s, 1 / 60); };
const geheZu = (s, k, wer = 0) => { for (let i = 0; i < 1200; i++) { const p = s.spieler[wer], w = Math.hypot(k.x - p.x, k.z - p.z); if (w < 1) break; befehl(s, wer, { art: 'laufe', richtung: [(k.x - p.x) / w, (k.z - p.z) / w] }); schritt(s, 1 / 60); } befehl(s, wer, { art: 'laufe', richtung: [0, 0] }); };

test('Laufen: gleich schnell in jede Richtung, und am Rand ist Schluss', () => {
  const s = neuesSpiel(), z = s.spieler[0].z;
  befehl(s, 0, { art: 'laufe', richtung: [5, 5] });
  warte(s, 1);
  assert.ok(Math.abs(Math.hypot(s.spieler[0].x, s.spieler[0].z - z) - FIGUR.tempo) < 0.01);
  warte(s, 20);
  assert.deepEqual([s.spieler[0].x, s.spieler[0].z], [PLATZ.halb, PLATZ.halb]);
});

test('Eine Kiste aufheben: nur von nahem, und später kommt eine neue', () => {
  const s = neuesSpiel(), k = s.kisten.find((o) => Math.hypot(o.x - s.spieler[0].x, o.z - s.spieler[0].z) > FIGUR.greift);
  assert.equal(befehl(s, 0, { art: 'nimm', kiste: k.id }), false, 'zu weit weg');
  geheZu(s, k);
  assert.equal(befehl(s, 0, { art: 'nimm', kiste: k.id }), true);
  assert.equal(befehl(s, 0, { art: 'nimm', kiste: k.id }), false, 'schon weg');
  assert.equal(s.spieler[0].kisten, 1);
  assert.deepEqual(s.ereignisse.map((e) => e.typ), ['aufgehoben']);
  warte(s, KISTEN.neuNach + 0.1);
  assert.equal(s.kisten.length, KISTEN.viele);
});

test('Der Blick trifft die Kiste, vor der man steht', () => {
  const s = neuesSpiel(), p = s.spieler[0];
  s.kisten = [{ id: 1, x: p.x, z: p.z - 1.5 }];
  const l = Math.hypot(1.5, FIGUR.auge - 0.35), strahl = { x: p.x, y: FIGUR.auge, z: p.z, rx: 0, ry: (0.35 - FIGUR.auge) / l, rz: -1.5 / l };
  assert.equal(kisteImBlick(s, 0, strahl)?.id, 1);
  assert.equal(kisteImBlick(s, 0, { ...strahl, rz: 1.5 / l }), null, 'umgedreht');
});

test('Zwei Spieler: jeder läuft und sammelt für sich', () => {
  const s = neuesSpiel(); s.spieler.push(neuerSpieler());
  const k = s.kisten[0];
  geheZu(s, k, 1);
  assert.ok(befehl(s, 1, { art: 'nimm', kiste: k.id }));
  assert.deepEqual(s.spieler.map((p) => p.kisten), [0, 1]);
  assert.equal(befehl(s, 7, { art: 'laufe', richtung: [1, 0] }), false, 'den gibt es nicht');
  assert.equal(befehl(s, 0, { art: 'constructor' }), false, 'das gibt es nicht');
});

test('Gleicher Anfang, gleicher Verlauf', () => {
  const lauf = (saat) => { const s = neuesSpiel(saat); const k = s.kisten[2]; geheZu(s, k); befehl(s, 0, { art: 'nimm', kiste: k.id }); warte(s, 5); return packe(s); };
  assert.equal(lauf(7), lauf(7));
  assert.notEqual(lauf(7), lauf(8));
});

test('Der Takt: egal wie schnell der Bildschirm ist, es kommt gleich viel Zeit an', () => {
  for (const hz of [24, 60, 144]) {
    const t = baueTakt(); let n = 0;
    for (let i = 0; i < hz * 10; i++) t.laufe(1 / hz, () => n++);
    assert.ok(Math.abs(n - 600) <= 1, `${hz}: ${n}`);
  }
  let n = 0; baueTakt().laufe(99, () => n++);
  assert.equal(n, 15, 'nach einer langen Pause wird nicht alles nachgeholt');
});

test('Speichern und laden: nichts geht verloren', () => {
  const s = neuesSpiel(3); warte(s, 2); s.spieler[0].kisten = 12;
  const t = entpacke(packe(s));
  assert.deepEqual(t.spieler, s.spieler); assert.equal(t.zufall, s.zufall);
  assert.deepEqual(t.kisten.map(({ x, z }) => [x, z]), s.kisten.map(({ x, z }) => [x, z]));
});

test('Kaputte Spielstände bringen nichts zum Absturz', () => {
  for (const t of [null, '', 'quatsch', '[]', '{}', '5', JSON.stringify({ fassung: FASSUNG + 1 }), JSON.stringify({ fassung: 0 })]) assert.equal(entpacke(t), null, `${t}`);
  const s = entpacke(JSON.stringify({ fassung: 1, zeit: 'x', kisten: [null, { x: 1e9 }], spieler: [{ x: 'a', kisten: -4 }], zufall: 'z' }));
  warte(s, 10);
  assert.ok(s.kisten.every((k) => Math.abs(k.x) <= PLATZ.halb && Math.abs(k.z) <= PLATZ.halb));
  assert.equal(s.spieler[0].kisten, 0);
});

test('Zu jeder älteren Fassung gibt es einen Umzug', () => {
  for (let f = 1; f < FASSUNG; f++) assert.equal(typeof UMZUG[f], 'function', `Fassung ${f}`);
});
