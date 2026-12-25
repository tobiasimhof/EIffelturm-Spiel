// Förderbänder abzweigen: verlegen, gleichmäßig verteilen, umleiten, aufheben und speichern. Dazu: ein Greifarm für mehrere Bänder, einer je Walzwerk

import test from 'node:test';
import assert from 'node:assert/strict';
import { hinweisAn, laufenLassen, neuesSpiel } from '../src/regeln/spiel.js';
import { alsStation, bauText, beginneBau, passt, warumNicht, zielOrt } from '../src/regeln/bauen.js';
import { anschlussVon, bandAnfang, bandHier, bandHinweise, bandText, bandWeg, bandZelle, beginneBand, hebeBandAuf, legeBand, neuerAnfang, nimmZurueck, schwenktZu, setzeAnfang, unterwegs, wegeVonArm } from '../src/regeln/transport.js';
import { entpacke, packe } from '../src/regeln/speichern.js';
import { BAND } from '../src/daten/werte.js';
import { JE_PFEILER } from '../src/daten/turm.js';

const AUSGANG = [3.95, -1.5]; // hier steht der Greifarm am Walzwerk
function spiel(...bauten) {
  const s = Object.assign(neuesSpiel(), { platziert: JE_PFEILER, automatik: true, geld: 500, warBeimHaendler: true, naechsteId: 100, gekauft: ['transport-1', 'platz-1', 'platz-2', 'platz-3'] });
  Object.assign(s.figur, { x: 0, z: 6 });
  Object.assign(s, { bauten, anlagen: { werkzeuge: { x: 12, z: -10, dreh: 0 }, upgrades: { x: 16, z: -10, dreh: 0 } } }); // rechts vom Walzwerk ist Platz
  return s;
}
let id = 1;
const lager = (x, z, traeger = 0) => ({ id: ++id, art: 'sammel', x, z, dreh: 0, traeger });
const arm = (x, z) => ({ id: ++id, art: 'greifarm', x, z, dreh: 0 });
// Verlegt wie im Spiel: auf den Anfang zeigen, klicken, dann zu jedem Punkt weiter
function zieh(s, von, ...bis) {
  assert.ok(beginneBand(s));
  setzeAnfang(s, bandAnfang(s, ...von));
  for (const p of bis) assert.ok(legeBand(s, s.bandbau.von, bandZelle(s, ...p, true)), `bis ${p}`);
  s.bandbau = null;
  return s.baender.at(-1);
}
// Am Walzwerk gibt es immer genug
function lauf(s, sek, nebenbei = () => {}) { for (let t = 0; t < sek; t += 0.05) { s.walzwerk.traeger = 10; laufenLassen(s, 0.05); s.ereignisse.length = 0; nebenbei(); } }
const texte = (s) => bandHinweise(s).map((h) => h.text);
const genauGleich = (a, b) => assert.ok(Math.abs(a - b) <= 1, `gleich viel: ${a} und ${b}`);

test('Abzweigen: auf ein Bandstück zeigen, klicken und in eine andere Richtung weiterlegen', () => {
  const rechts = lager(9, -1.25), unten = lager(6.5, 2.75), s = spiel(arm(...AUSGANG), rechts, unten);
  const band = zieh(s, [4.5, -1.5], [8, -1.5]), geld = s.geld;
  assert.ok(beginneBand(s));
  const anfang = bandAnfang(s, 6.55, -1.4);
  assert.deepEqual([anfang.zelle, anfang.band, bandText(s, anfang.zelle)], [[6.5, -1.5], null, 'Hier abzweigen']);
  setzeAnfang(s, anfang);
  assert.equal(bandWeg(s, [6.5, -1.5], [6.5, -1.5]).grund, 'kurz', 'auf dieselbe Stelle klicken macht nichts');
  assert.equal(bandWeg(s, [6.5, -1.5], [6.5, 0]).preis, 3 * BAND.preis, 'das Stück, von dem es abgeht, ist schon bezahlt');
  assert.ok(legeBand(s, s.bandbau.von, [6.5, 0]));
  const ast = s.baender.at(-1);
  assert.deepEqual([ast.ab, ast.zellen, s.geld, s.bandbau.band === ast], [[6.5, -1.5], [[6.5, -1], [6.5, -0.5], [6.5, 0]], geld - 3, true]);
  assert.deepEqual(texte(s), ['Das Band muss bis zur Sammelstation führen'], 'der Ast ist noch nicht fertig');
  assert.ok(legeBand(s, s.bandbau.von, bandZelle(s, 6.5, 2.5, true)));
  assert.equal(s.bandbau, null, 'an der Sammelstation ist er fertig');
  assert.deepEqual(texte(s), []);
  assert.deepEqual([anschlussVon(s, ast).vor, anschlussVon(s, ast).ast, anschlussVon(s, band).ast], [[6.5, -1.5], true, false]);
  lauf(s, 150);
  assert.ok(rechts.traeger > 25, `${rechts.traeger}`);
  genauGleich(rechts.traeger, unten.traeger);
});

test('Ein Bandstück geht in drei Richtungen weiter, und jede Station bekommt gleich viel', () => {
  const oben = lager(6.5, -5.25), rechts = lager(10, -1.25), unten = lager(6.5, 2.75), s = spiel(arm(...AUSGANG), oben, rechts, unten);
  zieh(s, [4.5, -1.5], [9, -1.5]); zieh(s, [6.5, -1.5], [6.5, 2.5]); zieh(s, [6.5, -1.5], [6.5, -5]);
  assert.deepEqual(s.baender.slice(1).map((b) => [b.ab, b.zellen[0]]), [[[6.5, -1.5], [6.5, -1]], [[6.5, -1.5], [6.5, -2]]]);
  lauf(s, 200);
  assert.ok(oben.traeger > 20);
  genauGleich(oben.traeger, rechts.traeger); genauGleich(oben.traeger, unten.traeger);
  // Mehr geht nicht: Alle vier Seiten sind belegt
  beginneBand(s); setzeAnfang(s, bandAnfang(s, 6.5, -1.5));
  assert.equal(bandWeg(s, s.bandbau.von, [7.5, -2.5]).geht, false);
});

test('Vier Stationen an einem Band mit drei Abzweigen hintereinander: Auch die letzte bekommt ihren Teil', () => {
  const alle = [lager(5.5, 2.75), lager(7.5, 2.75), lager(9.5, 2.75), lager(12, -1.25)], s = spiel(arm(...AUSGANG), ...alle);
  zieh(s, [4.5, -1.5], [11, -1.5]);
  for (const x of [5.5, 7.5, 9.5]) zieh(s, [x, -1.5], [x, 2.5]);
  assert.deepEqual([s.baender.length, texte(s)], [4, []]);
  lauf(s, 280);
  assert.ok(alle[0].traeger > 20, `${alle.map((b) => b.traeger)}`);
  for (const b of alle) assert.ok(Math.abs(b.traeger - alle[0].traeger) <= 2, `${alle.map((x) => x.traeger)}`);
});

test('Ist ein Ast voll oder noch nicht fertig, bekommen die anderen alles, und nichts bleibt auf der Weiche stehen', () => {
  const rechts = lager(9, -1.25, 100), unten = lager(6.5, 2.75), s = spiel(arm(...AUSGANG), rechts, unten);
  const band = zieh(s, [4.5, -1.5], [8, -1.5]), ast = zieh(s, [6.5, -1.5], [6.5, 2.5]);
  lauf(s, 40);
  const vorher = unten.traeger;
  lauf(s, 60);
  assert.ok(unten.traeger - vorher >= 28, `voll wie ohne Abzweig: ${unten.traeger - vorher} in einer Minute`);
  assert.equal(rechts.traeger, 100);
  // Beide voll: Dann füllen sich die Bänder, und alles wartet
  unten.traeger = 100;
  lauf(s, 60);
  const faehrt = unterwegs(s).traeger;
  lauf(s, 10);
  assert.equal(unterwegs(s).traeger, faehrt, 'es steht');
  assert.ok(ast.ware.length >= 6 && band.ware.length >= 6, `${ast.ware.length} ${band.ware.length}`);
  for (const b of s.baender) for (let i = 1; i < b.ware.length; i++) assert.ok(b.ware[i - 1].ort - b.ware[i].ort >= BAND.abstand - 1e-6, 'nichts liegt übereinander');
  assert.ok(ast.ware.every((w) => w.ort >= 0) && band.ware.every((w) => Math.abs(w.ort - 4) > 0.9 || w.ort <= 4), 'gleich hinter der Weiche ist frei');
  // Sobald es auf einer Seite weitergeht, läuft es dort
  lauf(s, 60, () => { rechts.traeger = Math.min(rechts.traeger, 99); });
  assert.equal(unten.traeger, 100);
  // Ein Ast, der ins Leere führt, bekommt nichts
  assert.ok(hebeBandAuf(s, ast, 3));
  rechts.traeger = 0;
  lauf(s, 60);
  assert.ok(rechts.traeger >= 28 && ast.ware.length <= 3);
  assert.deepEqual(texte(s), ['Das Band muss bis zur Sammelstation führen']);
});

test('Aufheben: Fehlt das Band davor, ist der Ast lose. Liegt dort wieder eins, hängt er wieder dran', () => {
  const rechts = lager(9, -1.25), unten = lager(6.5, 2.75), s = spiel(arm(...AUSGANG), rechts, unten);
  const band = zieh(s, [4.5, -1.5], [8, -1.5]), ast = zieh(s, [6.5, -1.5], [6.5, 2.5]), geld = s.geld;
  assert.ok(hebeBandAuf(s, band, 5), 'nur hinter der Weiche');
  assert.deepEqual([s.geld, texte(s)], [geld + 3, []], 'es geht noch über den Ast weiter');
  lauf(s, 60);
  assert.ok(unten.traeger > 20);
  assert.ok(hebeBandAuf(s, band, 2), 'samt der Weiche');
  assert.deepEqual(bandHinweise(s).map((h) => [h.x, h.z, h.text]), [[5, -1.5, 'Das Band muss bis zur Sammelstation führen'], [6.5, -1, 'Hier fehlt das Band davor']]);
  zieh(s, [5, -1.5], [8, -1.5]);
  assert.deepEqual([s.baender.length, texte(s), anschlussVon(s, ast).ast], [2, [], true], 'verlängert, und der Ast hängt wieder dran');
  unten.traeger = 0;
  lauf(s, 120);
  assert.ok(rechts.traeger > 15);
  genauGleich(rechts.traeger, unten.traeger);
  // Den Ast ganz weg: Das Band läuft weiter wie vorher, und das Geld ist wieder da
  assert.ok(hebeBandAuf(s, bandHier(s, [6.5, -1], 0.1).band));
  assert.deepEqual([s.baender, texte(s), s.geld], [[band], [], 500 - 8 * BAND.preis]);
});

test('Beim Legen: Zeigt man auf das eigene Band, zweigt man dort ab. Zeigt man auf ein fremdes, endet es dort', () => {
  const rechts = lager(9, -1.25), s = spiel(arm(...AUSGANG), rechts), band = zieh(s, [4.5, -1.5], [8, -1.5]);
  beginneBand(s); setzeAnfang(s, bandAnfang(s, 6, -1.5));
  assert.equal(neuerAnfang(s, 6, -1.5), null, 'dort ist man schon');
  assert.deepEqual(neuerAnfang(s, 7, -1.5), { zelle: [7, -1.5], band: null });
  assert.ok(legeBand(s, [6, -1.5], [6, 1]));
  const ast = s.bandbau.band;
  assert.deepEqual([neuerAnfang(s, 6, 0)?.zelle, neuerAnfang(s, 5, -1.5)?.zelle, neuerAnfang(s, 6, 1), neuerAnfang(s, 7, 1)], [[6, 0], [5, -1.5], null, null]);
  assert.deepEqual([bandText(s, [6, 0], { neu: true }), bandText(s, [6, 1], { neu: true })], ['Hier abzweigen', 'Hier das Band verlängern']);
  s.bandbau = { von: null, band: null, rinne: false };
  assert.deepEqual([bandAnfang(s, 6, 0.6).band, bandAnfang(s, 6, 1.4).band, bandAnfang(s, 6, 0.5)], [ast, ast, { zelle: [6, 0.5], band: null }], 'nah am losen Ende verlängert man, auf dem Stück davor zweigt man ab');
  setzeAnfang(s, bandAnfang(s, 6, 1));
  // Q nimmt den Ast Stück für Stück zurück, bis er weg ist
  for (let i = 0; i < 5; i++) nimmZurueck(s);
  assert.deepEqual([s.baender, s.bandbau.von], [[band], null]);
  s.bandbau = null;
  // Ein fremdes Band: Es endet daneben, auf der Seite, von der es kommt
  s.bauten.push(arm(3.25, -2.55)); s.umbau++;
  beginneBand(s); setzeAnfang(s, { zelle: [6, 3], band: null });
  const ende = bandZelle(s, 6.1, -1.6, true);
  assert.deepEqual(ende, [6, -1]);
  assert.ok(legeBand(s, [6, 3], ende, true));
  assert.deepEqual([s.bandbau, anschlussVon(s, s.baender[1]).seitlich.i], [null, 3]);
  assert.ok(ast.ab);
  // Auf der Rampe vor Ofen und Walzwerk geht es nicht, dann ist es das Stück davor
  const t = spiel(), zum = zieh(t, [0.5, 1], [2.75, -1.5]);
  beginneBand(t);
  assert.deepEqual(bandAnfang(t, ...zum.zellen.at(-1)).zelle, zum.zellen.at(-2));
});

test('Ein Band, das dicht neben einem anderen anfängt, hängt von selbst dran, auch in alten Spielständen', () => {
  const form = { id: 99, art: 'form', x: -0.9, z: -1.2, dreh: 0, zustand: 'leer', rest: 0 }, s = spiel(form, arm(...AUSGANG), lager(9, -1.25), lager(6.5, 2.75)), unten = s.bauten[3];
  zieh(s, [4.5, -1.5], [8, -1.5]);
  beginneBand(s); setzeAnfang(s, { zelle: [6.5, -1], band: null });
  legeBand(s, [6.5, -1], [6.5, 0]);
  assert.deepEqual([s.baender[1].ab, texte(s)], [undefined, ['Hier fehlt ein Greifarm']], 'noch weiß niemand, wohin es soll');
  legeBand(s, s.bandbau.von, [6.5, 2]);
  assert.deepEqual([s.baender[1].ab, texte(s), s.bandbau], [[6.5, -1.5], [], null]);
  lauf(s, 60);
  assert.ok(unten.traeger > 10);
  const roh = JSON.parse(packe(s));
  delete roh.baender[1].ab;
  assert.deepEqual(entpacke(JSON.stringify(roh)).baender[1].ab, [6.5, -1.5]);
  // Fährt dort etwas anderes, bleiben sie getrennt. Mit eigenem Greifarm auch
  const t = spiel(arm(-5.7, 0.4), lager(-4, 4.75)), erz = zieh(t, [-5, 0.5], [-4.5, -1.5]);
  assert.equal(wegeVonArm(t, t.bauten[0])[0]?.art, 'erz');
  beginneBand(t); setzeAnfang(t, { zelle: [-4.5, 0.5], band: null });
  legeBand(t, [-4.5, 0.5], [-4, 4], true);
  assert.deepEqual([t.baender[1].ab, erz.ab], [undefined, undefined]);
});

test('Abzweig am Ende vor der Sammelstation und gleich am Anfang vor dem Greifarm', () => {
  const eins = lager(7, -1.25), zwei = lager(6, 2.75), s = spiel(arm(...AUSGANG), eins, zwei);
  const band = zieh(s, [4.5, -1.5], [6, -1.5]);
  zieh(s, [6, -1.5], [6, 2.5]);
  assert.equal(anschlussVon(s, band).rein.st.baute, eins, 'vorne geht es weiter in die Station');
  lauf(s, 120);
  assert.ok(eins.traeger > 20);
  genauGleich(eins.traeger, zwei.traeger);
  // Der Arm legt vor der Weiche ab, auch wenn ein Stück dahinter näher liegt
  const drei = lager(4.5, 3.75), vier = lager(9, -1.25), t = spiel(arm(...AUSGANG), drei, vier);
  zieh(t, [4.5, -1.5], [8, -1.5]); zieh(t, [4.5, -1.5], [4.5, 3.5]);
  assert.deepEqual([wegeVonArm(t, t.bauten[0])[0].ziele.length, wegeVonArm(t, t.bauten[0])[0].ziele[0].i], [1, 0]);
  lauf(t, 120);
  genauGleich(drei.traeger, vier.traeger);
});

test('Ein Greifarm bedient alle Bänder, die bei ihm anfangen, und kein falscher Hinweis bleibt', () => {
  const rechts = lager(9, -1.25), unten = lager(4.5, 3.75), s = spiel(arm(...AUSGANG), rechts, unten);
  zieh(s, [4.5, -1.5], [8, -1.5]);
  s.baender.push({ id: s.naechsteId++, zellen: [-1, -0.5, 0, 0.5, 1, 1.5, 2, 2.5, 3].map((z) => [4.5, z]), ware: [] }); s.umbau++;
  assert.deepEqual([wegeVonArm(s, s.bauten[0])[0].ziele.length, texte(s)], [2, []]);
  const hin = new Set();
  lauf(s, 120, () => { if (s.bauten[0].hand) hin.add(`${schwenktZu(s, s.bauten[0]).nach.nach}`); });
  assert.equal(hin.size, 2, 'er schwenkt zu beiden');
  assert.ok(rechts.traeger > 20);
  genauGleich(rechts.traeger, unten.traeger);
  rechts.traeger = 100;
  const vorher = unten.traeger;
  lauf(s, 60);
  assert.ok(unten.traeger - vorher >= 26, `ist eins voll, bekommt das andere alles: ${unten.traeger - vorher}`);
});

test('Je Walzwerk nur ein Greifarm: Ein zweiter lässt sich nicht hinstellen, und ein alter steht still und sagt, warum', () => {
  const rechts = lager(9, -1.25), s = spiel(arm(...AUSGANG), rechts);
  zieh(s, [4.5, -1.5], [8, -1.5]);
  const neben = [3.25, -2.55], neu = { id: 50, art: 'greifarm' };
  assert.equal(warumNicht(s, neu, ...neben, 0), 'Je Walzwerk nur ein Greifarm');
  assert.ok(passt({ ...s, bauten: [rechts] }, neu, ...neben, 0), 'ohne den ersten ginge es');
  s.lager.unshift(neu);
  assert.ok(beginneBau(s));
  const ort = zielOrt(s, ...neben);
  assert.deepEqual([ort.passt, bauText(s, ort)], [false, 'Je Walzwerk nur ein Greifarm']);
  s.bau = null;
  // Aus einem Spielstand bis v0.23.0 stehen vielleicht schon zwei da
  const alt = arm(...neben), oben = lager(9, -4.25), t = spiel(arm(...AUSGANG), alt, rechts, oben);
  zieh(t, [4.5, -1.5], [8, -1.5]);
  t.baender.push({ id: 90, zellen: [[4, -3], [4, -3.5], [4, -4], [4, -4.5], [4.5, -4.5], [5, -4.5], [5.5, -4.5], [6, -4.5], [6.5, -4.5], [7, -4.5], [7.5, -4.5], [8, -4.5]], ware: [] }); t.umbau++;
  assert.deepEqual([wegeVonArm(t, t.bauten[0]).length, wegeVonArm(t, alt).length], [1, 0]);
  assert.ok(texte(t).includes('Je Walzwerk nur ein Greifarm. Zweig sein Band ab'));
  assert.equal(hinweisAn(t, alsStation(alt)), 'Je Walzwerk nur ein Greifarm. Zweig sein Band ab: Taste B');
  lauf(t, 60);
  assert.equal(oben.traeger, 0);
});

test('Speichern: Abzweige bleiben verbunden, und Unsinn schadet nicht', () => {
  const form = { id: 99, art: 'form', x: -0.9, z: -1.2, dreh: 0, zustand: 'leer', rest: 0 }, s = spiel(form, arm(...AUSGANG), lager(9, -1.25), lager(6.5, 2.75));
  zieh(s, [4.5, -1.5], [8, -1.5]); zieh(s, [6.5, -1.5], [6.5, 2.5]);
  lauf(s, 30);
  const faehrt = unterwegs(s).traeger, t = entpacke(packe(s));
  assert.deepEqual([t.baender.map((b) => b.ab), unterwegs(t).traeger, texte(t)], [[undefined, [6.5, -1.5]], faehrt, []]);
  const [r, u] = t.bauten.filter((b) => b.art === 'sammel');
  lauf(t, 120);
  assert.ok(r.traeger > 30);
  genauGleich(r.traeger, u.traeger);
  for (const ab of [[6.5, 3], [1], 'x', [null, null], [6.5, -1]]) {
    const roh = JSON.parse(packe(s));
    roh.baender[1].ab = ab;
    const x = entpacke(JSON.stringify(roh));
    assert.deepEqual(x.baender[1].ab, [6.5, -1.5], `${ab}: Es liegt direkt daneben, also hängt es wieder dran`);
    laufenLassen(x, 0.1);
  }
  // Zwei Äste, die sich gegenseitig als Anfang nennen, bringen nichts zum Hängen
  const roh = JSON.parse(packe(s));
  roh.baender = [{ zellen: [[5, 2], [5.5, 2]], ab: [5, 2.5], ware: [{ art: 'traeger', ort: 0 }] }, { zellen: [[5.5, 2.5], [5, 2.5]], ab: [5.5, 2], ware: [] }];
  const kreis = entpacke(JSON.stringify(roh));
  lauf(kreis, 5);
  assert.equal(unterwegs(kreis).traeger - (kreis.bauten[1].hand ? 1 : 0), 1);
  beginneBand(kreis); setzeAnfang(kreis, bandAnfang(kreis, 5, 2));
  assert.ok(bandZelle(kreis, 7, 4, true));
});

test('Kreuz und quer: Bei 40 zufälligen Netzen geht nichts verloren, nichts liegt übereinander, und nichts bleibt hängen, solange eine Station frei ist', () => {
  let zufall = 11;
  const wuerfel = (n) => { zufall = (zufall * 1103515245 + 12345) % 2147483648; return Math.floor(zufall / 7) % n; };
  let mitAst = 0;
  for (let runde = 0; runde < 40; runde++) {
    const s = spiel(arm(...AUSGANG), ...[[9, -1.25], [6.5, 2.75], [3, 2.75], [10, 1.75]].slice(0, 1 + wuerfel(4)).map(([x, z]) => lager(x, z)));
    s.walzwerk.traeger = 60;
    const gesamt = () => s.walzwerk.traeger + unterwegs(s).traeger + s.bauten.reduce((n, b) => n + (b.traeger ?? 0), 0);
    for (let i = 0; i < 25; i++) {
      beginneBand(s);
      const auf = s.baender[wuerfel(s.baender.length || 1)], von = auf && wuerfel(4) ? auf.zellen[wuerfel(auf.zellen.length)] : [4.5, -1.5 + wuerfel(3) - 1];
      setzeAnfang(s, bandAnfang(s, ...von));
      const ziel = wuerfel(2) ? s.bauten[1 + wuerfel(s.bauten.length - 1)] : { x: 4 + wuerfel(14) / 2, z: -4 + wuerfel(16) / 2 };
      if (s.bandbau.von) { const bis = bandZelle(s, ziel.x, ziel.z, true); if (bis) legeBand(s, s.bandbau.von, bis, wuerfel(2) > 0); }
      s.bandbau = null;
      if (s.baender.length && wuerfel(5) === 0) { const b = s.baender[wuerfel(s.baender.length)]; hebeBandAuf(s, b, wuerfel(2) * wuerfel(b.zellen.length)); }
      for (let t = 0; t < 4; t += 0.1) { laufenLassen(s, 0.1); s.ereignisse.length = 0; }
      assert.equal(gesamt(), 60, `Runde ${runde}, Schritt ${i}`);
      for (const b of s.baender) for (let k = 0; k < b.ware.length; k++) {
        assert.ok(b.ware[k].ort >= -1 && b.ware[k].ort <= b.zellen.length, `${b.ware[k].ort}`);
        if (k) assert.ok(b.ware[k - 1].ort - b.ware[k].ort >= BAND.abstand - 1e-6, 'nichts liegt übereinander');
      }
    }
    if (s.baender.some((b) => anschlussVon(s, b).ast)) mitAst++;
    // Führt ein Weg vom Greifarm zu einer Station, leert er am Ende das ganze Walzwerk
    if (wegeVonArm(s, s.bauten[0]).length) { for (let t = 0; t < 200; t += 0.1) { laufenLassen(s, 0.1); s.ereignisse.length = 0; } assert.equal(s.walzwerk.traeger, 0, `Runde ${runde}`); }
    laufenLassen(entpacke(packe(s)), 0.1);
  }
  assert.ok(mitAst > 25, `${mitAst} Netze mit Abzweig`);
});
