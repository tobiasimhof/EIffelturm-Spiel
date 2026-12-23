import test from 'node:test';
import assert from 'node:assert/strict';
import { neuesSpiel, schritt, aktionAn, naechsterSchritt, hinweisAn, fertig } from '../src/regeln/spiel.js';
import { packe, entpacke } from '../src/regeln/speichern.js';
import { bewege, stationenInReichweite } from '../src/regeln/bewegung.js';
import { STATIONEN, GRENZE, START } from '../src/daten/baustelle.js';
import { TURMTEILE } from '../src/daten/turm.js';
import { ZEITEN, FIGUR } from '../src/daten/werte.js';
import { spieleBis } from './bot.js';

const S = STATIONEN;
// Hält E an einer Station, bis die laufende Aktion fertig ist
function mach(s, station, id) {
  assert.equal(aktionAn(s, station)?.id, id);
  for (let i = 0; i < 1000 && !s.ereignisse.some((e) => e.id === id); i++) schritt(s, 0.05, station, true);
  assert.ok(s.ereignisse.some((e) => e.id === id), `${id} wurde nicht fertig`);
  s.ereignisse.length = 0;
}

test('ein Träger von Hand: vom Erz bis zum Geld', () => {
  const s = neuesSpiel();
  mach(s, S.erz, 'erz-nehmen');
  assert.deepEqual(s.hand, { art: 'erz', menge: 1 });
  assert.equal(aktionAn(s, S.kohle), null, 'man trägt immer nur eine Sorte');
  mach(s, S.ofen, 'einwerfen');
  assert.equal(hinweisAn(s, S.ofen), 'Es fehlt noch Kohle');
  mach(s, S.kohle, 'kohle-nehmen');
  mach(s, S.ofen, 'einwerfen');
  mach(s, S.ofen, 'ruehren');
  assert.deepEqual(s.ofen, { erz: 0, kohle: 0, fluessig: true });
  mach(s, S.ofen, 'kelle-fuellen');
  mach(s, S.form1, 'giessen');
  assert.equal(s.formen[0].zustand, 'kuehlt');
  assert.equal(aktionAn(s, S.form1), null, 'heißes Eisen kann man nicht herausnehmen');
  schritt(s, ZEITEN.abkuehlen - 0.1, null, false);
  assert.equal(s.formen[0].zustand, 'kuehlt');
  schritt(s, 0.2, null, false);
  assert.equal(s.formen[0].zustand, 'fertig');
  s.ereignisse.length = 0;
  mach(s, S.form1, 'block-nehmen');
  mach(s, S.walzwerk, 'walzen');
  assert.equal(s.geld, 0);
  mach(s, S.walzwerk, 'traeger-nehmen');
  mach(s, S.turm, 'platzieren');
  assert.equal(s.platziert, 1);
  assert.equal(s.geld, 1, 'Geld gibt es erst beim Platzieren');
  assert.equal(s.hand, null);
});

test('Loslassen: der Balken läuft zurück, ohne E passiert nichts', () => {
  const s = neuesSpiel();
  schritt(s, 0.5, S.erz, true);
  assert.ok(Math.abs(s.arbeit.fortschritt - 0.5) < 1e-9);
  schritt(s, 0.4, S.erz, false);
  assert.ok(s.arbeit.fortschritt < 0.5 && s.arbeit.fortschritt > 0);
  schritt(s, 100, S.erz, false);
  assert.equal(s.arbeit.fortschritt, 0);
  assert.equal(s.hand, null);
});

test('volle Kelle gibt es nur mit freier Form', () => {
  const s = neuesSpiel();
  s.ofen.fluessig = true;
  s.formen[0] = { zustand: 'kuehlt', rest: 5 };
  assert.equal(aktionAn(s, S.ofen), null);
  assert.equal(hinweisAn(s, S.ofen), 'Die Form ist noch belegt');
});

test('Tempo: 10 Träger brauchen ohne jede Pause 4 bis 5 Minuten', () => {
  const s = spieleBis((x) => x.platziert >= 10);
  console.log(`   10 Träger nach ${(s.spielzeit / 60).toFixed(2)} Minuten`);
  assert.ok(s.spielzeit > 4 * 60 && s.spielzeit < 5 * 60, `${s.spielzeit} s`);
  assert.equal(s.geld, 10);
});

test('der erste Fuß lässt sich zu Ende bauen', () => {
  const s = spieleBis(fertig);
  assert.equal(s.platziert, TURMTEILE.length);
  assert.equal(s.geld, TURMTEILE.length);
  assert.equal(naechsterSchritt(s).ziel, null);
});

test('keine Sackgassen: nach beliebigem Herumprobieren geht es immer weiter', () => {
  let zufall = 7;
  const wuerfel = (n) => { zufall = (zufall * 1103515245 + 12345) % 2147483648; return zufall % n; };
  const alle = Object.values(S);
  for (let runde = 0; runde < 40; runde++) {
    const s = neuesSpiel();
    for (let i = 0; i < 300; i++) schritt(s, 0.1 + wuerfel(20) / 10, alle[wuerfel(alle.length)], wuerfel(4) > 0);
    const vorher = s.platziert;
    if (!fertig(s)) spieleBis((x) => x.platziert > vorher || fertig(x), { s, maxSekunden: s.spielzeit + 300 });
  }
});

test('Laufen: nie in Hindernisse hinein und nie über den Zaun', () => {
  const figur = { ...START };
  for (let i = 0; i < 40000; i++) {
    const w = i * 0.37 + Math.floor(i / 90) * 1.9;
    bewege(figur, Math.sin(Math.floor(i / 90) * 2.4), Math.cos(Math.floor(i / 90) * 2.4 + w * 0), 1 / 30);
    assert.ok(figur.x >= GRENZE.x1 && figur.x <= GRENZE.x2 && figur.z >= GRENZE.z1 && figur.z <= GRENZE.z2);
    for (const o of Object.values(S)) {
      const innen = o.r ? Math.hypot(figur.x - o.x, figur.z - o.z) < o.r
        : Math.abs(figur.x - o.x) < o.b / 2 && Math.abs(figur.z - o.z) < o.t / 2;
      assert.ok(!innen, `steckt in ${o.name}`);
    }
  }
  assert.equal(stationenInReichweite({ x: S.ofen.x, z: S.ofen.z + S.ofen.t / 2 + FIGUR.radius })[0], S.ofen);
  assert.deepEqual(stationenInReichweite(START), []);
});

test('Speichern und Laden: alles bleibt erhalten', () => {
  const s = spieleBis((x) => x.platziert >= 3 && x.formen[0].zustand === 'kuehlt');
  const t = entpacke(packe(s));
  for (const k of ['geld', 'platziert', 'spielzeit', 'hand', 'ofen', 'formen', 'walzwerk', 'figur']) assert.deepEqual(t[k], s[k], k);
  assert.equal(t.arbeit, null);
  assert.deepEqual(t.ereignisse, []);
});

test('kaputte Spielstände bringen das Spiel nicht zum Absturz', () => {
  for (const text of ['', 'null', '[]', '{}', '{"version":99}', 'kein json', null]) assert.equal(entpacke(text), null);
  const s = entpacke('{"version":1,"geld":-5,"platziert":99999,"hand":{"art":"gold"},"formen":[{"zustand":"x"}],"figur":{"x":"a","z":1e9}}');
  assert.equal(s.geld, 0);
  assert.equal(s.platziert, TURMTEILE.length);
  assert.equal(s.hand, null);
  assert.equal(s.formen[0].zustand, 'leer');
  assert.equal(s.figur.z, GRENZE.z2);
  const k = entpacke('{"version":1,"hand":{"art":"kelle","menge":1},"formen":[{"zustand":"fertig","rest":0}]}');
  assert.equal(k.hand, null, 'volle Kelle ohne freie Form wird aufgelöst');
});

test('Bauplan: 64 Teile, jedes hat eine Länge und liegt über dem Boden', () => {
  assert.equal(TURMTEILE.length, 64);
  for (const t of TURMTEILE) {
    const l = Math.hypot(...t.bis.map((w, i) => w - t.von[i]));
    assert.ok(l > 0.8 && l < 3, `Länge ${l}`);
    assert.ok(Math.min(t.von[1], t.bis[1]) > 0);
  }
});
