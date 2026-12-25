// Der Kran: Sammelstationen oben an den Steg hängen und Träger hinaufheben

import test from 'node:test';
import assert from 'node:assert/strict';
import { aktionAn, hinweisAn, laufenLassen, naechsterSchritt, neuesSpiel, schritt, stationHier } from '../src/regeln/spiel.js';
import { alsStation, beginneBau, brichBauAb, hebeAuf, hindernisseUeberall, kannDrehen, naechstesAusLager, passt, quellenBei, stelleHin, warumNicht, zielOrt, zielOrtOben } from '../src/regeln/bauen.js';
import { stegHier, stelleAmSteg } from '../src/regeln/aufhaengen.js';
import { aufstellText, hakenVon, kranHinweise, verbindung } from '../src/regeln/kran.js';
import { bandZelle } from '../src/regeln/transport.js';
import { kaufe } from '../src/regeln/ausbau.js';
import { laufe } from '../src/regeln/klettern.js';
import { entpacke, packe } from '../src/regeln/speichern.js';
import { EBENEN, GERUEST, STEGE_JE, ebeneNr } from '../src/daten/geruest.js';
import { TURMTEILE } from '../src/daten/turm.js';
import { KRAN } from '../src/daten/werte.js';

const UNTEN = { x: 2, z: -3.75, dreh: 0 }, MAST = { x: 2.85, z: -4.95, dreh: 0 };
const bis = (ebene) => GERUEST[ebene].ab; // so viele Träger, bis diese Ebene steht
function spiel(platziert, ...gekauft) {
  return Object.assign(neuesSpiel(), { platziert, gekauft: ['transport-1', 'plan-kran', ...gekauft], automatik: true });
}
let id = 100;
function stelle(s, art, ort, mehr = {}) {
  s.lager.unshift({ id: ++id, art, ...mehr });
  assert.ok(beginneBau(s));
  assert.equal(warumNicht(s, s.bau.baute, ort.x, ort.z, ort.dreh ?? 0, ort.ebene), null, `${art} auf Ebene ${ort.ebene ?? 0}`);
  assert.ok(stelleHin(s, ort));
  return s.bauten.at(-1);
}
const oben = (s, ebene, x, traeger = 0, art = 'sammel') => { s.figur.y = GERUEST[ebene].y; Object.assign(s.figur, { x, z: GERUEST[ebene].aussen.z2 - 0.4 }); const b = stelle(s, art, stelleAmSteg(ebene, art, x, GERUEST[ebene].aussen.z2 + 0.5), art === 'sammel' ? { traeger } : {}); Object.assign(s.figur, { x: 0, y: 0, z: 0 }); return b; };
const laufen = (s, sek) => { for (let i = 0; i < sek * 20; i++) laufenLassen(s, 0.05); };
const alleTraeger = (s) => s.bauten.reduce((n, b) => n + (b.traeger ?? 0) + (b.art === 'kran' && b.hand ? b.menge : 0), 0) + s.walzwerk.traeger;

test('Kran: hebt 10 Träger senkrecht hinauf, füllt beide Stationen und verliert keinen', () => {
  const s = spiel(bis(2)), unten = stelle(s, 'sammel', UNTEN, { traeger: 10 }), kran = stelle(s, 'kran', MAST);
  assert.equal(verbindung(s, kran).fehlt, 'Häng oben eine Sammelstation an den Steg');
  assert.equal(kranHinweise(s).length, 1);
  const e1 = oben(s, 1, 2.1), e2 = oben(s, 2, 3);
  assert.deepEqual([verbindung(s, kran).fehlt, verbindung(s, kran).nach.length], [null, 2]);
  laufen(s, 0.1);
  assert.deepEqual([kran.hand, kran.menge, unten.traeger], ['traeger', 10, 0], 'ein volles Bündel hängt gleich am Haken');
  let hoechstens = 0, sek = 0;
  while (kran.menge) { laufen(s, 0.05); sek += 0.05; const { y, r } = hakenVon(s, kran); hoechstens = Math.max(hoechstens, y); assert.ok(r >= 0.7 && r < KRAN.weit); assert.ok(sek < 40); assert.equal(alleTraeger(s), 10); }
  console.log(`   ein Hub über 2 Ebenen dauert ${sek.toFixed(0)} s`);
  assert.equal(e2.traeger, 10, 'die leerste zuerst, bei Gleichstand die höchste');
  assert.ok(hoechstens > GERUEST[2].y + 1.5, 'über den Stapel hinweg');
  // Danach leer zurück, und mit einem kleinen Rest wartet er erst
  unten.traeger = 3;
  while (kran.hub) laufen(s, 0.05);
  laufen(s, KRAN.geduld - 1);
  assert.equal(unten.traeger, 3);
  laufen(s, 30);
  assert.deepEqual([unten.traeger, e1.traeger], [0, 3], 'dann bringt er auch weniger');
  // Oben voll: Er wartet und nimmt nichts mehr
  Object.assign(e1, { traeger: 10 }); unten.traeger = 10;
  laufen(s, 60);
  assert.deepEqual([unten.traeger, e1.traeger, e2.traeger, kran.menge], [10, 10, 10, 0]);
  assert.equal(hinweisAn(s, alsStation(kran)), 'Kran: oben ist alles voll');
  // Nimmt man oben welche weg, geht es weiter
  e1.traeger = 4;
  laufen(s, 60);
  assert.deepEqual([unten.traeger, e1.traeger], [4, 10]);
});

test('Kran: anfangs 2 Ebenen, ausgebaut höchstens 4, höher nur mit einem zweiten am Steg', () => {
  const s = spiel(bis(8)), unten = stelle(s, 'sammel', UNTEN, { traeger: 10 });
  const kran = stelle(s, 'kran', MAST), e3 = oben(s, 3, 4), e4 = oben(s, 4, 5.2);
  hebeAuf(s, e3); s.bau = null;
  assert.equal(verbindung(s, kran).fehlt, 'Zu hoch: Dafür brauchst du „Riesenmast“ (Upgrades, Baustelle)');
  s.bauten.push(Object.assign(e3, { ebene: 3 })); s.umbau++;
  assert.equal(verbindung(s, kran).fehlt, 'Zu hoch: Dafür brauchst du „Hoher Mast“ (Upgrades, Baustelle)');
  // Beim Aufhängen steht es auch dabei
  const text = (ebene) => { s.bau = { baute: { id: 90, art: 'sammel' }, dreh: 0, alt: null }; const t = aufstellText(s, { ...stelleAmSteg(ebene, 'sammel', 3, GERUEST[ebene].aussen.z2), passt: true }); s.bau = null; return t; };
  assert.deepEqual([2, 3, 4, 5].map(text), ['An den Steg hängen (der Kran kommt heran)', 'An den Steg hängen (so hoch hebt der Kran erst mit „Hoher Mast“)', 'An den Steg hängen (so hoch hebt der Kran erst mit „Riesenmast“)', 'An den Steg hängen (so hoch braucht es einen zweiten Kran am Steg)']);
  s.gekauft.push('kran-2');
  assert.deepEqual(verbindung(s, kran).nach, [e3]);
  s.gekauft.push('kran-3');
  assert.deepEqual(verbindung(s, kran).nach.map((b) => b.ebene), [3, 4]);
  hebeAuf(s, e3); s.bau = null;
  // Kette: oben am Steg steht der zweite Kran neben der Sammelstation
  const zwei = oben(s, 4, 7.4, 0, 'kran'), e8 = oben(s, 8, 9.8);
  assert.deepEqual([verbindung(s, zwei).von, verbindung(s, zwei).nach], [e4, [e8]]);
  laufen(s, 90);
  assert.equal(e8.traeger, 10, 'vom Boden bis auf Ebene 8');
  s.gekauft.push('winde');
  unten.traeger = 20; s.gekauft.push('platz-1');
  laufen(s, 0.1);
  assert.equal(kran.menge, 20, 'die Dampfwinde hebt doppelt so viel');
  assert.equal(quellenBei(s, e4.x, e4.z).length, 0, 'Greifarme und Bänder gibt es nur am Boden');
});

test('Aufhängen: nur vorn und links am Steg, nur Sammelstation und Kran, und der Mast braucht Platz', () => {
  const s = spiel(bis(EBENEN)), sammel = { id: 1, art: 'sammel' }, kran = { id: 2, art: 'kran' };
  for (let e = 1; e <= EBENEN; e++) {
    const a = GERUEST[e].aussen, mx = (a.x1 + a.x2) / 2, mz = (a.z1 + a.z2) / 2;
    const vorn = stelleAmSteg(e, 'sammel', mx, a.z2), links = stelleAmSteg(e, 'sammel', a.x1, mz);
    assert.ok(vorn.z > a.z2 && vorn.dreh === 0 && passt(s, sammel, vorn.x, vorn.z, 0, e), `Ebene ${e} vorn`);
    assert.ok(links.x < a.x1 && links.dreh === 3 && passt(s, sammel, links.x, links.z, 3, e), `Ebene ${e} links`);
    assert.ok(!passt(s, sammel, a.x2 + 0.5, mz, 1, e) && !passt(s, sammel, mx, a.z1 - 0.5, 0, e), 'rechts und hinten nicht');
    // Nicht vor der Treppe zur nächsten Ebene und nicht über einem Brett
    for (const st of [vorn, links]) for (const b of GERUEST[e].bretter) { const o = alsStation({ ...sammel, ...st }); assert.ok(Math.abs(o.x - (b.x1 + b.x2) / 2) > (o.b + b.x2 - b.x1) / 2 || Math.abs(o.z - (b.z1 + b.z2) / 2) > (o.t + b.z2 - b.z1) / 2); }
  }
  assert.equal(warumNicht(s, { art: 'form' }, 2.1, -5.74, 0, 1), 'Das geht nur unten am Boden');
  const ganz = spiel(TURMTEILE.length), hoch = stelleAmSteg(ebeneNr(0, STEGE_JE), 'kran', 8, -21);
  assert.equal(warumNicht(ganz, kran, hoch.x, hoch.z, hoch.dreh, hoch.ebene), 'Höher geht es nicht mehr');
  assert.ok(passt(ganz, kran, stelleAmSteg(8, 'kran', 11, -13.5).x, stelleAmSteg(8, 'kran', 11, -13.5).z, 0, 8), 'auf Höhe der Etage schon');
  const noch = stelleAmSteg(5, 'sammel', 6.4, -10.7);
  assert.equal(warumNicht({ ...s, platziert: 700 }, sammel, noch.x, noch.z, 0, 5), 'So hoch reicht der Turm noch nicht');
  // Am Boden: nicht unter den Steg, und nicht unter eine hängende Station
  assert.equal(warumNicht(s, kran, 4, -9, 0), 'Der Mast braucht nach oben freien Platz');
  const e1 = oben(s, 1, 2.1);
  assert.equal(warumNicht(s, kran, e1.x, e1.z, 0), 'Der Mast braucht nach oben freien Platz');
  assert.ok(passt(s, sammel, 2, -4.7, 0), 'eine Sammelstation passt auch halb darunter');
  assert.ok(!passt(s, sammel, e1.x + 0.5, e1.z, 0, 1), 'zwei übereinander nicht');
  stelle(s, 'kran', MAST);
  assert.equal(warumNicht(s, sammel, 2.9, -5.74, 0, 1), 'Hier passt es nicht');
});

test('Aufhängen mit Q: auf dem Steg, mit Text, und Abbrechen bringt alles zurück', () => {
  const s = spiel(bis(2));
  stelle(s, 'sammel', UNTEN); stelle(s, 'kran', MAST);
  s.lager.push({ id: 1, art: 'form', zustand: 'leer', rest: 0 }, { id: 2, art: 'sammel', traeger: 4 });
  assert.equal(naechstesAusLager(s).art, 'form');
  Object.assign(s.figur, { x: 3, y: GERUEST[2].y, z: GERUEST[2].aussen.z2 - 0.4 });
  assert.equal(stegHier(s), 2);
  assert.equal(naechstesAusLager(s).art, 'sammel', 'oben kommt gleich das Richtige');
  assert.ok(beginneBau(s));
  assert.ok(!kannDrehen(s));
  const ort = zielOrtOben(s, 3.1, -7);
  assert.deepEqual([ort.passt, ort.ebene, aufstellText(s, ort)], [true, 2, 'An den Steg hängen (der Kran kommt heran)']);
  assert.equal(zielOrtOben(s, 9.6, -13).passt, false, 'rechts geht es nicht');
  assert.ok(stelleHin(s, ort));
  const b = s.bauten.at(-1);
  assert.deepEqual([b.ebene, b.traeger, s.lager.length], [2, 4, 1]);
  // Man läuft nicht hindurch, kommt vom Steg aus aber heran
  const st = alsStation(b), da = stationHier(s);
  assert.equal(da?.schluessel, st.schluessel);
  assert.equal(aktionAn(s, da).id, 'lager-nehmen');
  for (let i = 0; i < 40; i++) laufe(s, 0, 1, 0.05, hindernisseUeberall(s));
  assert.ok(s.figur.z < GERUEST[2].aussen.z2 && s.figur.y === GERUEST[2].y);
  schritt(s, 0.02, da, { klick: true });
  assert.deepEqual([s.hand, b.traeger], [{ art: 'traeger', menge: 1 }, 3]);
  // Von unten nicht
  Object.assign(s.figur, { x: 3, y: 0, z: -5.6 });
  assert.notEqual(stationHier(s)?.schluessel, st.schluessel);
  // Umstellen und abbrechen: hängt wieder dort
  assert.ok(hebeAuf(s, b));
  assert.equal(s.bauten.includes(b), false);
  brichBauAb(s);
  assert.deepEqual([b.ebene, b.traeger, s.bauten.includes(b)], [2, 3, true]);
  // Und unten hingestellt ist sie wieder eine gewöhnliche Station
  assert.ok(hebeAuf(s, b));
  const boden = zielOrt(s, -4, 5);
  assert.ok(stelleHin(s, boden));
  assert.equal(b.ebene, undefined);
});

test('Kran: Beim Umbauen und Speichern geht nichts verloren', () => {
  const s = spiel(bis(2)), unten = stelle(s, 'sammel', UNTEN, { traeger: 10 }), kran = stelle(s, 'kran', MAST), e2 = oben(s, 2, 3, 2);
  laufen(s, 4);
  assert.equal(kran.menge, 8, 'nur so viele, wie oben hineinpassen');
  const neu = entpacke(packe(s)), von = (art, ebene) => neu.bauten.find((b) => b.art === art && b.ebene === ebene);
  assert.deepEqual([von('sammel', undefined).traeger, von('sammel', 2).traeger, von('kran', undefined).menge], [10, 2, 0], 'was am Haken hing, liegt wieder unten');
  laufen(neu, 60);
  assert.equal(von('sammel', 2).traeger, 10, 'der geladene Kran arbeitet weiter');
  assert.equal(alleTraeger(neu), 12);
  // Die obere Station wird weggenommen, während er hebt
  hebeAuf(s, e2);
  laufen(s, 0.1);
  assert.deepEqual([unten.traeger, kran.menge, kran.hub], [10, 0, null]);
  brichBauAb(s);
  laufen(s, 4);
  assert.equal(kran.menge, 8);
  hebeAuf(s, kran);
  assert.equal(alleTraeger(s) + (kran.hand ? kran.menge : 0), 12, 'auch wenn man den Kran selbst umstellt');
  // Kaputte Angaben landen im Lager
  const krumm = JSON.parse(packe(spiel(bis(2))));
  krumm.bauten = [{ id: 5, art: 'sammel', x: 3, z: 40, dreh: 0, ebene: 2, traeger: 6 }, { id: 6, art: 'form', x: 3, z: -6.9, dreh: 0, ebene: 2 }];
  const heil = entpacke(JSON.stringify(krumm));
  assert.deepEqual(heil.bauten.filter((b) => b.ebene), []);
  assert.equal(heil.lager.find((b) => b.art === 'sammel').traeger, 6);
});

test('Kran: Der Pfeil schickt einen zur günstigsten Station, auch nach oben', () => {
  const s = spiel(600);
  const unten = stelle(s, 'sammel', UNTEN, { traeger: 10 });
  assert.equal(naechsterSchritt(s).ziel, `baute-${unten.id}`);
  const e2 = oben(s, 2, 3, 10), hier = (nr) => Object.assign(s.figur, { x: 3, y: GERUEST[nr].y, z: nr ? GERUEST[nr].aussen.z2 - 0.4 : -3 });
  hier(2);
  const weiter = naechsterSchritt(s);
  assert.deepEqual([weiter.ziel, weiter.text, weiter.am.ebene], [`baute-${e2.id}`, 'Hol Träger auf Ebene\u00a02', 2]);
  // Es ist oben gerade leer, aber der Kran ist unterwegs
  e2.traeger = 0;
  stelle(Object.assign(s, { figur: { ...s.figur, y: 0 } }), 'kran', MAST);
  laufen(s, 3);
  hier(2);
  assert.equal(naechsterSchritt(s).text, 'Warte auf den Kran');
});

test('Kran kaufen: erst der Bauplan, dann höchstens drei, jeder teurer', () => {
  const s = Object.assign(neuesSpiel(), { geld: 1e4, automatik: true });
  assert.ok(!kaufe(s, 'kran'));
  assert.ok(kaufe(s, 'transport-1') && kaufe(s, 'plan-kran'));
  for (const preis of [90, 110, 130]) { const vor = s.geld; assert.ok(kaufe(s, 'kran')); assert.equal(vor - s.geld, preis); }
  assert.ok(!kaufe(s, 'kran'));
  assert.ok(!kaufe(s, 'kran-3') && kaufe(s, 'kran-2') && kaufe(s, 'kran-3'));
  // Bänder gehen unten hindurch, der Kran selbst steht im Raster keinem im Weg
  assert.ok(bandZelle(s, 2.9, -3.9));
});
