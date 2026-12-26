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
import { besteGuete, gueteBei, gueteVon, legeEinen, legeZu, lesGuete, merkeGuete, nimmEinen, nimmVon } from '../src/regeln/sorten.js';
import { offeneTeile } from '../src/regeln/turmbau.js';
import { inhaltVon, poliere, poliertSelbst, werke } from '../src/regeln/werke.js';
import { ANGEBOT, WARE } from '../src/daten/angebot.js';
import { FUNKELT_BIS, GELD } from '../src/daten/werte.js';
import { DT, ganzeAnlage, lass, stelle } from './oben.js';
import { spieleBis, stelleAllesAuf } from './bot.js';

const W = WARE.poliermaschine;
// Alle Träger, wo auch immer sie gerade sind: [alle, davon poliert, davon Glanzstücke]
function alle(s) {
  const orte = [s.walzwerk, ...s.bauten.filter((b) => b.traeger !== undefined), ...s.lager.filter((b) => b.traeger !== undefined), ...(s.bau ? [s.bau.baute] : []), s.aufzug.unten, s.aufzug.oben].map((o) => [o.traeger ?? 0, o.poliert ?? 0, o.glanz ?? 0]);
  const haende = [...s.bauten, s.hand].filter((o) => (o?.hand ?? o?.art) === 'traeger').map((o) => [o.menge ?? 1, o.poliert ?? 0, o.glanz ?? 0]);
  const einzeln = [...s.baender.flatMap((b) => b.ware).filter((w) => w.art === 'traeger').map((w) => w.guete), ...s.aufzug.kette.map((_, i) => s.aufzug.blank[i]), ...s.arbeiter.filter((a) => a.gang?.traegt).map((a) => a.gang.guete)].map((g) => [1, g === 1 ? 1 : 0, g === 2 ? 1 : 0]);
  for (const [n, p, g] of [...orte, ...haende]) assert.ok(p + g <= n && n >= 0, `${p} und ${g} von ${n}`);
  return [...orte, ...haende, ...einzeln].reduce((a, b) => a.map((w, i) => w + b[i]), [0, 0, 0]);
}
// Bei jedem Lauf derselbe Zufall
function mitZufall(f) { const echt = Math.random; let z = 7; Math.random = () => { z = (z * 1103515245 + 12345) % 2147483648; return z / 2147483648; }; try { return f(); } finally { Math.random = echt; } }

test('Genommen wird zuerst das Beste. Ohne polierte bleibt alles, wie es war', () => {
  const o = { traeger: 5 };
  legeZu(o, 3, { poliert: 2, glanz: 1 }); assert.deepEqual(o, { traeger: 8, poliert: 2, glanz: 1 });
  assert.deepEqual([0, 3, 4, 5, 6, 7].map((i) => gueteBei(o, i)), [0, 0, 0, 1, 1, 2], 'die besten liegen oben');
  assert.deepEqual([nimmVon(o, 2), nimmVon(o, 3), nimmVon(o)], [{ poliert: 1, glanz: 1 }, { poliert: 1 }, {}]); assert.deepEqual(o, { traeger: 2 });
  for (const g of [1, 0, 2, 1, undefined]) legeEinen(o, g); assert.deepEqual(o, { traeger: 7, poliert: 2, glanz: 1 });
  assert.deepEqual([besteGuete(o), nimmEinen(o), nimmEinen(o), nimmEinen(o), nimmEinen(o), besteGuete(o), besteGuete(null)], [2, 2, 1, 1, 0, 0, 0]);
  const h = { menge: 0 }; legeEinen(h, 2, 'menge'); assert.deepEqual([h, nimmEinen(h, 'menge'), h], [{ menge: 0 }, 2, { menge: 0 }]);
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

test('Geld: 30 für ein Glanzstück, 2 für einen polierten, 1 für jeden anderen, von Hand wie vom Monteur', () => {
  const s = ganzeAnlage(10, 5); s.arbeiter = []; stelle(s, -6, 5.2, s.aufzug.buehne);
  const teile = offeneTeile(s, 0); s.hand = { art: 'traeger', menge: 4, poliert: 1, glanz: 1 }; s.geld = 0; s.ereignisse.length = 0;
  for (let i = 0; i < 4; i++) { const st = { art: 'turm', schluessel: 'turm', teil: teile[i] }; aktionAn(s, st).tu(s, st, koennen(s)); }
  const gab = s.ereignisse.filter((e) => e.typ === 'platziert');
  assert.deepEqual([gab.map((e) => e.geld), gab.map((e) => e.guete), s.geld, s.hand], [[30, 2, 1, 1], [2, 1, undefined, undefined], 34, null]);
  const t = ganzeAnlage(10, 5); for (const b of t.bauten) if (b.traeger) Object.assign(b, { glanz: 1, poliert: b.traeger - 1 });
  for (const w of [t.aufzug.unten, t.aufzug.oben]) if (w.traeger) w.poliert = w.traeger;
  t.ereignisse.length = 0; lass(t, 60);
  // Erst setzen sie ein, was sie schon trugen, dann jeder sein Glanzstück, dann die polierten
  const e = t.ereignisse.filter((x) => x.typ === 'platziert' && x.von).map((x) => x.geld); assert.deepEqual(e.slice(0, 10), [1, 1, 1, 1, 30, 30, 30, 30, 2, 2]);
});

test('Am Turm merkt sich das Spiel zu jedem Teil, ob es poliert ist, auch nach dem Laden', () => {
  const o = { guete: '' };
  merkeGuete(o, 5, 0); assert.equal(o.guete, ''); // lauter normale brauchen keinen Platz
  merkeGuete(o, 3, 1); merkeGuete(o, 1, 1); merkeGuete(o, 3, 0); assert.deepEqual([o.guete, gueteVon(o, 1), gueteVon(o, 3), gueteVon(o, 17000)], ['0100', 1, 0, 0]);
  assert.deepEqual([undefined, 7, '01x9\n1101', '0000'].map((roh) => lesGuete(roh, 7, (teil) => teil !== 5)), ['', '', '0100001', '']);
  assert.equal(lesGuete('12131', 4, () => true), '121');

  // Von Hand und vom Monteur, bunt gemischt
  const s = ganzeAnlage(10, 5); stelle(s, -6, 5.2, s.aufzug.buehne); s.ereignisse.length = 0;
  for (const b of [...s.bauten, s.aufzug.unten, s.aufzug.oben]) if (b.traeger > 3) Object.assign(b, { glanz: 1, poliert: 3 });
  const war = new Map(), merke = () => { for (const e of s.ereignisse.splice(0)) if (e.typ === 'platziert') war.set(e.teil, e.guete ?? 0); };
  s.hand = { art: 'traeger', menge: 4, poliert: 1, glanz: 1 };
  for (let i = 0; i < 4; i++) { const st = { art: 'turm', schluessel: 'turm', teil: offeneTeile(s, 0)[0] }; aktionAn(s, st).tu(s, st, koennen(s)); }
  merke(); assert.deepEqual([...war.values()], [2, 1, 0, 0]);
  for (let i = 0; i < 110; i++) { lass(s, 1); merke(); }
  const je = [0, 1, 2].map((g) => [...war.values()].filter((x) => x === g).length); assert.ok(je[0] > 8 && je[1] > 8 && je[2] > 3, `${je}`);
  for (const x of [s, entpacke(packe(s)), liesDatei(packe(s)).stand]) {
    for (const [teil, g] of war) assert.equal(gueteVon(x, teil), g, `Teil ${teil}`);
    assert.deepEqual(['1', '2'].map((g) => [...x.guete].filter((z) => z === g).length), je.slice(1));
  }
  // Was noch gar nicht sitzt, kann nicht poliert sein
  assert.equal(entpacke(JSON.stringify({ ...JSON.parse(packe(s)), guete: '1'.repeat(20000) })).guete.replaceAll('0', '').length, s.platziert);
});

test('Unterwegs geht nichts verloren: Bänder, Wasserrad, Stationen, Monteure, Hand, Verkaufen, Aufheben und Laden', () => {
  let s = ganzeAnlage(10, 20);
  for (const b of s.bauten) if (b.art === 'sammel' && !b.boden) legeZu(b, 10, { poliert: 6, glanz: 3 });
  legeZu(s.bauten.find((b) => b.boden), 4, { poliert: 3, glanz: 1 });
  const da0 = alle(s), weg = [0, 0, 0]; assert.ok(da0[0] > 60 && da0[1] === 27 && da0[2] === 13, `${da0}`);
  const pruefe = (wo) => { for (const e of s.ereignisse) if (e.typ === 'platziert') { weg[0]++; if (e.guete) weg[e.guete]++; } s.ereignisse.length = 0; assert.deepEqual(alle(s).map((n, i) => n + weg[i]), da0, wo); };
  s.ereignisse.length = 0;
  const da = { kette: () => s.aufzug.blank.includes(2), band: () => s.baender.some((b) => b.ware.some((w) => w.guete === 2)), monteur: () => s.arbeiter.some((x) => x.gang?.guete === 2) }, gesehen = new Set();
  for (let i = 0; i < 60; i++) {
    lass(s, 1); pruefe(`nach ${i} s`);
    for (const [k, f] of Object.entries(da)) if (f()) gesehen.add(k);
    if (i === 12) { s = entpacke(packe(s)); s.ereignisse.length = 0; pruefe('geladen'); } // mittendrin
  }
  assert.deepEqual([[...gesehen].sort(), weg[1] + weg[2] > 3], [['band', 'kette', 'monteur'], true]);
  s.aufzug.unten.traeger += 6; legeZu(s.aufzug.oben, 5, { poliert: 2, glanz: 3 }); da0[0] += 11; da0[1] += 2; da0[2] += 3; lass(s, 2); pruefe('neue Träger');
  hebeBandAuf(s, s.baender.find((b) => b.ware.some((w) => w.guete))); pruefe('Band weg');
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
  const mit = alt({ fassung: 25, polierer: 1, guete: undefined }); assert.deepEqual([mit.ereignisse.map((e) => e.typ), mit.guete, alt({ fassung: 25 }).ereignisse, alt({ polierer: 1 }).ereignisse], [['blank-neu', 'glueck-neu'], '', [], []]);
  assert.deepEqual([26, 27].map((fassung) => alt({ fassung, polierer: 1 }).ereignisse.map((e) => e.typ)), [['glueck-neu'], []]);
  const w = alt({ polierer: 99, hand: { art: 'traeger', menge: 3, poliert: 9, glanz: 1 }, walzwerk: { traeger: 1, poliert: -4, glanz: 'x' } });
  assert.deepEqual([w.polierer, w.hand, w.walzwerk.poliert, w.walzwerk.glanz], [4, { art: 'traeger', menge: 3, poliert: 2, glanz: 1 }, undefined, undefined]);
  // Bis v0.44.0 stand an einem einzelnen Träger „poliert: true“, auf der Kette nur true oder false
  const band = roh.baender.find((b) => b.zellen.length > 1), an = { ...band, ware: [{ art: 'traeger', ort: 1, poliert: true }, { art: 'traeger', ort: 0, guete: 7 }] };
  const v = alt({ fassung: 26, baender: [an], aufzug: { ...roh.aufzug, kette: [3, 2, 1], blank: [true, false, 5] } });
  assert.deepEqual([v.baender[0].ware.map((x) => x.guete), v.aufzug.blank], [[1, undefined], [1, 0, 0]]);
  assert.equal(liesDatei(JSON.stringify({ ...roh, fassung: 99 })).fehler, 'neu');
  schritt(w, DT, null);
});

test('Glück: sechs Stufen beim Händler für Upgrades, erst mit einer Poliermaschine, zusammen 30.000', () => {
  const s = Object.assign(neuesSpiel(), { geld: 40000, automatik: true }), stufen = ANGEBOT.filter((w) => w.wirkt?.glueck);
  assert.ok(stufen.every((w) => lageVon(s, w) === 'gesperrt')); assert.equal(koennen(s).glueck, 0);
  kaufe(s, 'poliermaschine'); s.geld = 30000;
  const war = stufen.map((w, i) => { assert.ok(stufen.slice(i + 1).every((x) => lageVon(s, x) === 'gesperrt')); const preis = preisVon(s, w); assert.ok(kaufe(s, w.id), w.id); return [koennen(s).glueck, preis]; });
  assert.deepEqual(war, [[0.01, 1000], [0.05, 2000], [0.15, 3000], [0.35, 5000], [0.65, 8000], [1, 11000]]);
  assert.equal(s.geld, 0); assert.deepEqual(entpacke(packe(s)).gekauft.filter((id) => WARE[id].wirkt?.glueck).length, 6);
});

test('Glück entscheidet beim Polieren, für jeden Träger einmal. Funkeln nur, solange es selten ist', () => mitZufall(() => {
  const st = { art: 'walzwerk', schluessel: 'walzwerk' }, oft = (glueck, n = 20000) => { const s = Object.assign(neuesSpiel(), { polierer: 1 }); s.walzwerk.traeger = n; poliere(s, st, glueck); return s; };
  for (const g of [0, 0.01, 0.05, 0.15, 0.35, 0.65, 1]) {
    const s = oft(g), w = inhaltVon(s, st), anteil = (w.glanz ?? 0) / 20000;
    assert.ok(Math.abs(anteil - g) < 0.012 && (g > 0 || !w.glanz) && (g < 1 || !w.poliert), `${g}: ${anteil}`); assert.equal((w.glanz ?? 0) + (w.poliert ?? 0), 20000);
    const e = s.ereignisse.filter((x) => x.typ === 'glanzstueck'); assert.equal(e.length, g ? 1 : 0); if (g) assert.deepEqual([e[0].menge, e[0].funkelt, e[0].erstes, s.kenntGlanz], [w.glanz, g <= FUNKELT_BIS, true, true]);
    // Wer länger liegt, bekommt keine zweite Gelegenheit
    s.ereignisse.length = 0; for (let i = 0; i < 50; i++) poliere(s, st, 1); assert.deepEqual([inhaltVon(s, st).glanz, s.ereignisse.length], [w.glanz, 0]);
    legeZu(w, 1); poliere(s, st, 1); assert.deepEqual([w.glanz, s.ereignisse[0].erstes], [Math.round(anteil * 20000) + 1, !g]);
  }
  // Ohne Poliermaschine hilft kein Glück
  const ohne = neuesSpiel(); ohne.walzwerk.traeger = 9; poliere(ohne, st, 1); assert.deepEqual(ohne.walzwerk.glanz, undefined);
  assert.equal(entpacke(packe(oft(1, 3))).kenntGlanz, true);
}));

test('Mit Goldenem Händchen kommen aus der Fabrik nur noch Glanzstücke am Turm an', () => {
  const s = Object.assign(neuesSpiel(), { geld: 1e5, automatik: true, warBeimHaendler: true, platziert: 640 });
  for (const id of ['walze-2', 'walze-3', 'walze-4', 'walze-5', 'ofen-2', 'ofen-3', 'plan-ruehren', 'plan-walzen', 'transport-1', ...Array(6).fill('greifarm'), 'sammel', 'form', 'form', 'form', 'form', 'ruehrmaschine', 'walzmotor', 'poliermaschine', ...[1, 2, 3, 4, 5, 6].map((n) => `glueck-${n}`)]) assert.ok(kaufe(s, id), id);
  stelleAllesAuf(s);
  spieleBis((x) => x.platziert >= 652, { s, dt: 1 / 20 });
  assert.deepEqual([[...s.guete].filter((z) => z === '2').length, s.guete.includes('1')], [s.platziert - 640, false]);
});
