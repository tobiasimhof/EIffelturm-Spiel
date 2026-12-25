// Streik: wann er kommt, wie er um sich greift, und wie man ihn mit dem Schlauch beendet

import test from 'node:test';
import assert from 'node:assert/strict';
import { aktionAn, hinweisAn, laufenLassen, naechsterSchritt, neuesSpiel, schritt, stationHier } from '../src/regeln/spiel.js';
import { stationenUeberall } from '../src/regeln/bauen.js';
import { alleOrte, bildeAus, entlasse, nimmMit, schubVon, streikt, tempoAn, warumNichtLernen } from '../src/regeln/arbeiter.js';
import { hatSchlauch, lasseSchlauch, ruhe, streikende } from '../src/regeln/streik.js';
import { jeMinute } from '../src/regeln/monteur.js';
import { kaufe } from '../src/regeln/ausbau.js';
import { entpacke, packe } from '../src/regeln/speichern.js';
import { LOESCHWAGEN, SCHLAUCH, STREIK } from '../src/daten/streik.js';
import { GRENZE } from '../src/daten/baustelle.js';
import { JE_PFEILER } from '../src/daten/turm.js';

let id = 500;
const neu = (beruf, platz, mehr = {}) => ({ id: ++id, beruf, selten: 'standard', stufe: 1, name: `Luc${id}`, bart: true, platz, lernt: null, zurueck: null, ...mehr });
const form = (nr, x, z) => ({ id: nr, art: 'form', x, z, dreh: 0, zustand: 'leer', rest: 0, dauer: 5 });
// Fünf Leute: am Ofen, an zwei Formen, am Walzwerk und ein Monteur drüben am zweiten Pfeiler
function spiel() {
  const s = Object.assign(neuesSpiel(), { platziert: JE_PFEILER + 5, automatik: true, geld: 5000, warBeimHaendler: true, kenntArbeiter: true, naechsteId: 400 });
  s.bauten = [form(1, -0.9, -1.2), form(2, -0.9, -2.2), { id: 9, art: 'sammel', x: 33, z: -4, dreh: 0, traeger: 10 }];
  s.arbeiter = [neu('ofen', 'ofen'), neu('kuehlen', 'baute-1'), neu('kuehlen', 'baute-2'), neu('walzwerk', 'walzwerk'), neu('monteur', 'baute-9')];
  return s;
}
const laufen = (s, sek, dt = 0.05) => { for (let t = 0; t < sek - 1e-9; t += dt) laufenLassen(s, dt); };
const starte = (s) => { s.streik.anteil = 0.99999; laufen(s, 0.05); };
const wagen = (s) => stationenUeberall(s).find((st) => st.art === 'loeschwagen');
const ort = (s, a) => alleOrte(s).find((o) => o.a === a).ort;
// Der Blick aus einem Meter Abstand genau auf diesen Arbeiter
function blickAuf(s, a, weit = 2) {
  const o = ort(s, a), auge = { x: o.x + weit, y: o.y + 0.75, z: o.z }, d = [o.x - auge.x, o.y + 0.25 - auge.y, o.z - auge.z], l = Math.hypot(...d);
  Object.assign(s.figur, { x: auge.x, y: o.y, z: auge.z });
  return { ...auge, rx: d[0] / l, ry: d[1] / l, rz: d[2] / l };
}

test('Der Streik kommt mal nach 5, mal nach 8 und mal nach 10 Minuten, mit der Kantine nach 10 bis 15', () => {
  for (const kantine of [false, true]) {
    const dauer = new Set();
    for (let wahl = 0; wahl < STREIK.laenger.length; wahl++) {
      const s = spiel();
      s.streik.wahl = wahl;
      if (kantine) assert.ok(kaufe(s, 'kantine'));
      let t = 0;
      while (!s.streik.an && t < 2000) { laufenLassen(s, 0.5); t += 0.5; }
      assert.equal(streikende(s).length, 1, 'einer fängt an');
      assert.ok(s.ereignisse.some((e) => e.typ === 'streik') && wagen(s), 'der Löschwagen steht da');
      dauer.add(Math.round(t / 60));
    }
    assert.deepEqual([...dauer], kantine ? [10, 13, 15] : [5, 8, 10]);
  }
  const wahl = new Set(Array.from({ length: 60 }, () => neuesSpiel().streik.wahl));
  assert.equal(wahl.size, 3, 'ausgelost');
  // Kauft man die Kantine mittendrin, dauert auch die laufende Ruhe länger
  const s = spiel();
  s.streik.wahl = 0;
  laufen(s, 150, 0.5);
  const rest = (1 - s.streik.anteil) * ruhe(s);
  kaufe(s, 'kantine');
  assert.ok(Math.abs(rest - 150) < 1 && Math.abs((1 - s.streik.anteil) * ruhe(s) - 300) < 2);
});

test('Ohne Leute bei der Arbeit steht die Uhr, und der Wagen ist nur beim Streik da', () => {
  const s = spiel();
  for (const a of s.arbeiter) a.platz = null;
  laufen(s, 1200, 0.5);
  assert.deepEqual([s.streik.an, s.streik.anteil, wagen(s)], [false, 0, undefined]);
  const erste = neuesSpiel();
  laufen(erste, 1200, 0.5);
  assert.ok(!erste.streik.an, 'vor den Arbeitern gibt es keinen Streik');
  assert.ok(LOESCHWAGEN.z - LOESCHWAGEN.t / 2 > GRENZE.z2, 'er steht außerhalb des Bauplatzes');
});

test('Alle 20 Sekunden macht der Nächste mit. Maschinen laufen ohne Schub weiter, Monteure hören auf', () => {
  const s = spiel(), [ofen, , , , monteur] = s.arbeiter;
  s.arbeiter[3].stufe = 3;
  laufen(s, 3);
  assert.ok(monteur.gang, 'er ist gerade unterwegs');
  const alle = () => s.bauten[2].traeger + s.platziert + (monteur.gang?.traegt ? 1 : 0), vorher = alle();
  starte(s);
  for (let n = 1; n <= 5; n++) { laufen(s, STREIK.weiter / 2); assert.equal(streikende(s).length, n); laufen(s, STREIK.weiter / 2); }
  assert.equal(streikende(s).length, 5, 'am Ende alle');
  for (const platz of ['ofen', 'baute-1', 'baute-2', 'walzwerk', 'baute-9']) assert.equal(tempoAn(s, platz), 1, platz);
  const gesetzt = s.platziert;
  assert.deepEqual([monteur.gang ?? null, alle(), jeMinute(s, monteur)], [null, vorher, 0], 'den Träger in der Hand hat er zurückgelegt');
  Object.assign(s.ofen, { schmilzt: 1, rest: 5, dauer: 5 });
  laufen(s, 5.1);
  assert.deepEqual([s.ofen.fluessig, s.platziert], [1, gesetzt], 'der Ofen schmilzt so schnell wie ohne Arbeiter, am Turm tut sich nichts');
  // Wer streikt, geht nicht weg, lernt nicht und macht seinen Platz nicht frei
  assert.ok(!nimmMit(s, ofen.id) && !bildeAus(s, ofen.id));
  assert.equal(warumNichtLernen(s, ofen), 'Streikt gerade');
  const ersatz = neu('ofen', null);
  s.arbeiter.push(ersatz); s.hand = { art: 'arbeiter', menge: 1, wer: [ersatz.id] };
  const st = stationenUeberall(s).find((x) => x.schluessel === 'ofen');
  assert.equal(aktionAn(s, st), null);
  assert.match(hinweisAn(s, st), /streikt gerade/);
});

test('Zuerst stecken sich die Nächsten an', () => {
  const s = spiel();
  Object.assign(s.streik, { an: true, naechster: STREIK.weiter });
  s.arbeiter[1].streik = 'an';
  laufen(s, 20.1);
  assert.ok(streikt(s.arbeiter[2]) && !streikt(s.arbeiter[4]), 'erst der Kollege an der Form daneben');
  laufen(s, 40);
  assert.ok(!streikt(s.arbeiter[4]), 'der Monteur am anderen Pfeiler ganz zuletzt');
});

test('Schlauch holen, nass spritzen, 30 Sekunden besonders schnell, dann wieder normal', () => {
  const s = spiel();
  starte(s); laufen(s, 85);
  assert.equal(streikende(s).length, 5);
  assert.deepEqual([naechsterSchritt(s).ziel, /5 Arbeiter machen nicht mehr mit/.test(naechsterSchritt(s).text)], ['loeschwagen', true]);
  // Mit vollen Händen geht es nicht
  s.hand = { art: 'erz', menge: 1 };
  assert.equal(aktionAn(s, wagen(s)), null);
  assert.match(hinweisAn(s, wagen(s)), /freie Hände/);
  assert.notEqual(naechsterSchritt(s).ziel, 'loeschwagen', 'erst wird man los, was man trägt');
  s.hand = null;
  schritt(s, 0.02, wagen(s), { klick: true });
  assert.ok(hatSchlauch(s));
  const [a, b, c] = s.arbeiter;
  // Wer daneben schaut oder zu weit weg ist, trifft nicht
  const st = stationHier(s, blickAuf(s, a));
  assert.deepEqual([st.art, st.wer, aktionAn(s, st).text], ['schlauch', [a.id], `${a.name} nass spritzen`]);
  assert.equal(stationHier(s, blickAuf(s, a, SCHLAUCH.weit + 1)).wer.length, 0);
  assert.equal(aktionAn(s, stationHier(s, { ...blickAuf(s, a), rx: 1, ry: 0, rz: 0 })).text, 'Wasser marsch!');
  // Man muss halten
  schritt(s, 0.3, st, { klick: true });
  assert.ok(!a.nass);
  schritt(s, STREIK.nass / 2, st, { haelt: true });
  assert.ok(Math.abs(a.nass - 0.5) < 0.01 && streikt(a));
  schritt(s, STREIK.nass / 2 + 0.01, st, { haelt: true });
  assert.deepEqual([streikt(a), s.streik.an, s.ereignisse.some((e) => e.typ === 'nass' && e.wer === a.id && e.noch === 4)], [false, true, true]);
  assert.ok(Math.abs(tempoAn(s, 'ofen') - (1 + schubVon(a) + STREIK.schub)) < 1e-9);
  laufen(s, STREIK.weiter * 2);
  assert.ok(!streikt(a), 'bei diesem Streik macht er nicht mehr mit');
  assert.equal(tempoAn(s, 'ofen'), 1 + schubVon(a), 'nach 30 Sekunden wieder normal');
  // Stehen zwei dicht beieinander, werden beide nass
  const o = ort(s, b), p = ort(s, c), mitte = { x: (o.x + p.x) / 2, y: 0.25, z: (o.z + p.z) / 2 };
  Object.assign(s.figur, { x: mitte.x + 1, y: 0, z: mitte.z });
  if (Math.hypot(o.x - p.x, o.z - p.z) < SCHLAUCH.breit * 2) assert.equal(stationHier(s, { x: mitte.x + 1, y: 0.25 + o.y, z: mitte.z, rx: -1, ry: 0, rz: 0 }).wer.length, 2);
  for (const x of s.arbeiter.slice(1)) schritt(s, STREIK.nass + 0.01, stationHier(s, blickAuf(s, x)), { haelt: true });
  assert.deepEqual([s.streik.an, s.hand, streikende(s).length, wagen(s)], [false, null, 0, undefined], 'vorbei, und der Schlauch ist weg');
  assert.ok(s.streik.anteil < 0.01 && s.arbeiter.every((x) => !x.streik));
  // Danach macht beim nächsten Streik wieder jeder mit
  starte(s); laufen(s, 81);
  assert.equal(streikende(s).length, 5);
});

test('Schlauch loslassen oder zurückhängen, und mit dem Schlauch in der Hand geht sonst nichts', () => {
  const s = spiel();
  starte(s);
  schritt(s, 0.02, wagen(s), { klick: true });
  assert.equal(aktionAn(s, stationenUeberall(s).find((x) => x.schluessel === 'erz')), null);
  assert.equal(aktionAn(s, wagen(s)).id, 'schlauch-weg');
  schritt(s, 0.02, wagen(s), { klick: true });
  assert.equal(s.hand, null);
  schritt(s, 0.02, wagen(s), { klick: true });
  assert.ok(lasseSchlauch(s) && !s.hand && !lasseSchlauch(s));
  // Entlässt man den Einzigen, der streikt, ist es auch vorbei
  s.arbeiter = streikende(s);
  entlasse(s, s.arbeiter[0].id);
  laufen(s, 0.1);
  assert.ok(!s.streik.an);
});

test('Laden mitten im Streik: Er geht weiter, der Schlauch hängt wieder am Wagen', () => {
  const s = spiel();
  starte(s); laufen(s, 25);
  const nass = s.arbeiter.find((a) => !streikt(a));
  Object.assign(nass, { streik: 'nass', eifer: 12 });
  s.hand = { art: 'schlauch', menge: 1 };
  const neuer = entpacke(packe(s));
  assert.deepEqual([neuer.streik.an, streikende(neuer).length, neuer.hand], [true, 2, null]);
  assert.ok(Math.abs(neuer.streik.naechster - s.streik.naechster) < 1e-9);
  const da = neuer.arbeiter.find((a) => a.name === nass.name);
  assert.deepEqual([da.streik, da.eifer], ['nass', 12]);
  // Ein Spielstand von vorher kennt keinen Streik, und Unsinn stört nicht
  const roh = JSON.parse(packe(spiel()));
  delete roh.streik;
  assert.deepEqual([entpacke(JSON.stringify(roh)).streik.an, entpacke(JSON.stringify({ ...roh, streik: { an: true, anteil: 'x', wahl: 99 } })).streik], [false, { an: false, anteil: 0, wahl: 2, naechster: STREIK.weiter }]);
});
