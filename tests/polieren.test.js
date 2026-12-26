// Poliermaschinen: Kauf, polierte Träger auf dem ganzen Weg bis an den Turm, das Geld dafür und der Spielstand

import test from 'node:test';
import assert from 'node:assert/strict';
import { aktionAn, laufenLassen, neuesSpiel, schritt } from '../src/regeln/spiel.js';
import { grenzeVon, koennen, kaufe, lageVon, preisVon, stueckzahl } from '../src/regeln/ausbau.js';
import { hebeAuf, stationenUeberall } from '../src/regeln/bauen.js';
import { verkaufe } from '../src/regeln/abgeben.js';
import { hebeBandAuf } from '../src/regeln/transport.js';
import { entpacke, liesDatei, packe } from '../src/regeln/speichern.js';
import { stehBleiben } from '../src/regeln/arbeiter.js';
import { gueteVon, legeZu, lesGuete, merkeGuete, nimmVon } from '../src/regeln/sorten.js';
import { offeneTeile } from '../src/regeln/turmbau.js';
import { poliertSelbst, werke } from '../src/regeln/werke.js';
import { WARE } from '../src/daten/angebot.js';
import { GELD } from '../src/daten/werte.js';
import { DT, ganzeAnlage, lass, stelle } from './oben.js';
import { spieleBis, stelleAllesAuf } from './bot.js';

const W = WARE.poliermaschine;
// Alle Träger, wo auch immer sie gerade sind: [alle, davon poliert]
function alle(s) {
  const orte = [s.walzwerk, ...s.bauten.filter((b) => b.traeger !== undefined), ...s.lager.filter((b) => b.traeger !== undefined), ...(s.bau ? [s.bau.baute] : []), s.aufzug.unten, s.aufzug.oben].map((o) => [o.traeger ?? 0, o.poliert ?? 0]);
  const haende = [...s.bauten, s.hand].filter((o) => (o?.hand ?? o?.art) === 'traeger').map((o) => [o.menge ?? 1, o.poliert ?? 0]);
  const einzeln = [...s.baender.flatMap((b) => b.ware).filter((w) => w.art === 'traeger').map((w) => [1, w.poliert ? 1 : 0]), ...s.aufzug.kette.map((_, i) => [1, s.aufzug.blank[i] ? 1 : 0]), ...s.arbeiter.filter((a) => a.gang?.traegt).map((a) => [1, a.gang.poliert ? 1 : 0])];
  for (const [n, p] of [...orte, ...haende]) assert.ok(p <= n && n >= 0, `${p} von ${n}`);
  return [...orte, ...haende, ...einzeln].reduce((a, b) => [a[0] + b[0], a[1] + b[1]], [0, 0]);
}

test('Genommen wird zuerst, was poliert ist. Ohne polierte bleibt alles, wie es war', () => {
  const o = { traeger: 5 };
  legeZu(o, 3, 2); assert.deepEqual(o, { traeger: 8, poliert: 2 });
  assert.equal(nimmVon(o, 1), 1); assert.equal(nimmVon(o, 3), 1); assert.deepEqual(o, { traeger: 4 });
  legeZu(o, 1, true); legeZu(o, 1, false); assert.deepEqual(o, { traeger: 6, poliert: 1 });
});

test('Kauf: ab dem Automatisieren, 1.000 Geld, eine je Walzwerk, ohne sie hinzustellen', () => {
  const s = Object.assign(neuesSpiel(), { geld: 9000 });
  assert.equal(lageVon(s, W), 'gesperrt');
  s.automatik = true;
  assert.deepEqual([lageVon(s, W), preisVon(s, W), grenzeVon(s, W), poliertSelbst(s, werke(s, 'walzwerk')[0])], ['kaufbar', 1000, 1, false]);
  assert.ok(kaufe(s, 'poliermaschine'));
  assert.deepEqual([s.geld, s.polierer, stueckzahl(s, W), lageVon(s, W), s.lager.length, kaufe(s, 'poliermaschine')], [8000, 1, 1, 'voll', 0, false]);
  // Mit dem zweiten Walzwerk gibt es die zweite, zum gleichen Preis. Jede sitzt an ihrem eigenen
  s.bauten.push({ id: 90, art: 'walzwerk', x: 8, z: 4, dreh: 0, bloecke: 0, traeger: 0, lauf: 0 });
  const [eins, zwei] = werke(s, 'walzwerk');
  assert.deepEqual([lageVon(s, W), preisVon(s, W), poliertSelbst(s, eins), poliertSelbst(s, zwei)], ['kaufbar', 1000, true, false]);
  assert.ok(kaufe(s, 'poliermaschine')); assert.ok(poliertSelbst(s, zwei));
  assert.equal(entpacke(packe(s)).polierer, 2);
});

test('Am Walzwerk: Von Hand gewalzt oder mit Motor, alles auf dem Tisch ist poliert, auch was schon dalag', () => {
  const s = Object.assign(neuesSpiel(), { automatik: true }); s.walzwerk.traeger = 2;
  laufenLassen(s, DT); assert.equal(s.walzwerk.poliert, undefined);
  s.polierer = 1; laufenLassen(s, DT); assert.deepEqual([s.walzwerk.traeger, s.walzwerk.poliert], [2, 2]);
  const st = stationenUeberall(s).find((x) => x.schluessel === 'walzwerk');
  aktionAn(s, st).tu(s, st, koennen(s)); assert.deepEqual([s.hand, s.walzwerk.poliert], [{ art: 'traeger', menge: 1, poliert: 1 }, 1]);
});

test('Geld: 2 für einen polierten, 1 für jeden anderen, von Hand wie vom Monteur', () => {
  const s = ganzeAnlage(10, 5); s.arbeiter = []; stelle(s, -6, 5.2, s.aufzug.buehne);
  const teile = offeneTeile(s, 0); s.hand = { art: 'traeger', menge: 3, poliert: 1 }; s.geld = 0; s.ereignisse.length = 0;
  for (let i = 0; i < 3; i++) { const st = { art: 'turm', schluessel: 'turm', teil: teile[i] }; aktionAn(s, st).tu(s, st, koennen(s)); }
  const gab = s.ereignisse.filter((e) => e.typ === 'platziert');
  assert.deepEqual([gab.map((e) => e.geld), gab.map((e) => !!e.poliert), s.geld, s.hand], [[GELD.poliert, 1, 1], [true, false, false], 4, null]);
  const t = ganzeAnlage(10, 5); for (const b of t.bauten) if (b.traeger) b.poliert = b.traeger;
  for (const w of [t.aufzug.unten, t.aufzug.oben]) if (w.traeger) w.poliert = w.traeger;
  t.ereignisse.length = 0; lass(t, 40);
  const e = t.ereignisse.filter((x) => x.typ === 'platziert' && x.von); assert.ok(e.length > 6 && e.at(-1).geld === 2);
});

test('Am Turm merkt sich das Spiel zu jedem Teil, ob es poliert ist, auch nach dem Laden', () => {
  const o = { guete: '' };
  merkeGuete(o, 5, 0); assert.equal(o.guete, ''); // lauter normale brauchen keinen Platz
  merkeGuete(o, 3, 1); merkeGuete(o, 1, 1); merkeGuete(o, 3, 0); assert.deepEqual([o.guete, gueteVon(o, 1), gueteVon(o, 3), gueteVon(o, 17000)], ['0100', 1, 0, 0]);
  assert.deepEqual([undefined, 7, '01x9\n1101', '0000'].map((roh) => lesGuete(roh, 7, (teil) => teil !== 5)), ['', '', '0100001', '']);
  assert.equal(lesGuete('11111', 3, () => true), '111');

  // Von Hand und vom Monteur, bunt gemischt
  const s = ganzeAnlage(10, 5); stelle(s, -6, 5.2, s.aufzug.buehne); s.ereignisse.length = 0;
  for (const b of [...s.bauten, s.aufzug.unten, s.aufzug.oben]) if (b.traeger > 3) b.poliert = Math.floor(b.traeger / 2);
  const war = new Map(), merke = () => { for (const e of s.ereignisse.splice(0)) if (e.typ === 'platziert') war.set(e.teil, e.poliert ? 1 : 0); };
  s.hand = { art: 'traeger', menge: 4, poliert: 2 };
  for (let i = 0; i < 4; i++) { const st = { art: 'turm', schluessel: 'turm', teil: offeneTeile(s, 0)[0] }; aktionAn(s, st).tu(s, st, koennen(s)); }
  merke(); assert.deepEqual([...war.values()], [1, 1, 0, 0]);
  for (let i = 0; i < 90; i++) { lass(s, 1); merke(); }
  const alle = [...war.values()], blank = alle.filter(Boolean).length; assert.ok(blank > 8 && alle.length - blank > 8, `${blank} von ${alle.length}`);
  for (const x of [s, entpacke(packe(s)), liesDatei(packe(s)).stand]) {
    for (const [teil, g] of war) assert.equal(gueteVon(x, teil), g, `Teil ${teil}`);
    assert.equal([...x.guete].filter((z) => z === '1').length, blank);
  }
  // Was noch gar nicht sitzt, kann nicht poliert sein
  assert.equal(entpacke(JSON.stringify({ ...JSON.parse(packe(s)), guete: '1'.repeat(20000) })).guete.replaceAll('0', '').length, s.platziert);
});

test('Unterwegs geht nichts verloren: Bänder, Wasserrad, Stationen, Monteure, Hand, Verkaufen, Aufheben und Laden', () => {
  let s = ganzeAnlage(10, 20);
  for (const b of s.bauten) if (b.art === 'sammel' && !b.boden) legeZu(b, 10, 9);
  legeZu(s.bauten.find((b) => b.boden), 4, 4);
  let [n0, p0] = alle(s); assert.ok(n0 > 60 && p0 === 40, `${n0} ${p0}`);
  let weg = [0, 0];
  const pruefe = (wo) => { for (const e of s.ereignisse) if (e.typ === 'platziert') { weg = [weg[0] + 1, weg[1] + (e.poliert ? 1 : 0)]; } s.ereignisse.length = 0; const [n, p] = alle(s); assert.deepEqual([n + weg[0], p + weg[1]], [n0, p0], wo); };
  s.ereignisse.length = 0;
  const da = { kette: () => s.aufzug.blank.includes(true), band: () => s.baender.some((b) => b.ware.some((w) => w.poliert)), monteur: () => s.arbeiter.some((x) => x.gang?.poliert) }, gesehen = new Set();
  for (let i = 0; i < 60; i++) {
    lass(s, 1); pruefe(`nach ${i} s`);
    for (const [k, f] of Object.entries(da)) if (f()) gesehen.add(k);
    if (i === 12) { s = entpacke(packe(s)); s.ereignisse.length = 0; pruefe('geladen'); } // mittendrin
  }
  assert.deepEqual([[...gesehen].sort(), weg[1] > 3], [['band', 'kette', 'monteur'], true]);
  s.aufzug.unten.traeger += 6; legeZu(s.aufzug.oben, 5, 5); n0 += 11; p0 += 5; lass(s, 2); pruefe('neue Träger');
  hebeBandAuf(s, s.baender.find((b) => b.ware.some((w) => w.poliert))); pruefe('Band weg');
  stehBleiben(s, s.arbeiter.find((a) => a.gang) ?? s.arbeiter[0]); pruefe('Monteur bleibt stehen');
  assert.ok(hebeAuf(s, s.bauten.find((b) => b.boden && b.traeger))); pruefe('umstellen'); assert.ok(verkaufe(s)); pruefe('verkauft');
});

test('Die Fabrik poliert von allein, und mit Greifarm und Kran kommt es oben an', () => {
  const s = Object.assign(neuesSpiel(), { geld: 1e5, automatik: true, warBeimHaendler: true, platziert: 640 });
  for (const id of ['walze-2', 'walze-3', 'walze-4', 'walze-5', 'ofen-2', 'ofen-3', 'plan-ruehren', 'plan-walzen', 'transport-1', ...Array(6).fill('greifarm'), 'sammel', 'form', 'form', 'form', 'form', 'ruehrmaschine', 'walzmotor', 'poliermaschine']) kaufe(s, id);
  stelleAllesAuf(s);
  const gab = [], merke = s.ereignisse.push; s.ereignisse.push = function mit(e) { if (e.typ === 'platziert') gab.push(e.geld); return merke.call(this, e); }; // der Bot räumt sie sonst weg
  spieleBis((x) => x.platziert >= 660, { s, dt: 1 / 20 });
  assert.ok(gab.length === 20 && gab.every((g) => g === 2), `${gab}`);
});

test('Spielstände: Wer schon automatisiert, erfährt von der Maschine. Unsinn wird gerade gerückt', () => {
  const s = ganzeAnlage(10, 2), roh = JSON.parse(packe(s)), alt = (mehr) => entpacke(JSON.stringify({ ...roh, ...mehr }));
  assert.deepEqual([alt({ fassung: 23 }).ereignisse.map((e) => e.typ), alt({}).ereignisse, alt({ fassung: 23, polierer: undefined }).polierer], [['polier-neu'], [], 0]);
  // Wer schon poliert, erfährt, dass man es jetzt am Turm sieht. Was bis dahin saß, bleibt braun
  const mit = alt({ fassung: 25, polierer: 1, guete: undefined }); assert.deepEqual([mit.ereignisse.map((e) => e.typ), mit.guete, alt({ fassung: 25 }).ereignisse, alt({ polierer: 1 }).ereignisse], [['blank-neu'], '', [], []]);
  const w = alt({ polierer: 99, hand: { art: 'traeger', menge: 2, poliert: 9 }, walzwerk: { traeger: 1, poliert: -4 } });
  assert.deepEqual([w.polierer, w.hand, w.walzwerk.poliert], [4, { art: 'traeger', menge: 2, poliert: 2 }, undefined]);
  assert.equal(liesDatei(JSON.stringify({ ...roh, fassung: 99 })).fehler, 'neu');
  schritt(w, DT, null);
});
