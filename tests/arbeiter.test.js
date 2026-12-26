// Arbeiter: einstellen, einsetzen, tauschen, ausbilden, und die Monteure am Turm

import test from 'node:test';
import assert from 'node:assert/strict';
import { aktionAn, laufenLassen, lohntBesuch, naechsterSchritt, neuesSpiel, schritt, stationHier } from '../src/regeln/spiel.js';
import { alleHindernisse, alleStationen, beginneBau, stationenUeberall, stelleHin, warumNicht } from '../src/regeln/bauen.js';
import { arbeiterAn, aufDerBank, besetzung, bildeAus, chanceFuer, darfEinstellen, entlasse, freiePlaetze, holeNeueLeute, inLehre, lageVon, leistbar, neueLeute, nimmMit, preisFuer, schubVon, stelleEin, tempoAn, warumNichtLernen } from '../src/regeln/arbeiter.js';
import { jeMinute, laufweg } from '../src/regeln/monteur.js';
import { standplaetze } from '../src/regeln/einsetzen.js';
import { stelleAmSteg } from '../src/regeln/aufhaengen.js';
import { lagereEin } from '../src/regeln/abgeben.js';
import { ANFANG } from '../src/daten/werte.js';
import { entpacke, packe } from '../src/regeln/speichern.js';
import { offeneTeile, setzeEin } from '../src/regeln/turmbau.js';
import { ARBEITER_AB, GRENZE, HINTER_DEM_ZAUN, spiegle } from '../src/daten/baustelle.js';
import { kaufe, lageVon as lageVonWare } from '../src/regeln/ausbau.js';
import { BERUFE, LEHRE, MARKT, NAMEN, SELTEN } from '../src/daten/arbeiter.js';
import { abstandZu } from '../src/regeln/bewegung.js';
import { WARE, WEGGEFALLEN } from '../src/daten/angebot.js';
import { GERUEST } from '../src/daten/geruest.js';
import { JE_PFEILER, TURMTEILE } from '../src/daten/turm.js';

const VORN = 16; // die vier Füße stehen schon
const spiel = (platziert = JE_PFEILER, mehr = {}) => Object.assign(neuesSpiel(), { platziert, automatik: true, gekauft: ['transport-1', 'plan-kran'], geld: 5000, warBeimHaendler: true, streik: { an: false, anteil: -99, wahl: 0, naechster: 0 }, ...mehr }); // streik: Hier kommt keiner dazwischen (streik.test.js)
let id = 200;
function stelle(s, art, ort, mehr = {}) {
  s.lager.unshift({ id: ++id, art, ...mehr });
  assert.ok(beginneBau(s));
  assert.equal(warumNicht(s, s.bau.baute, ort.x, ort.z, ort.dreh ?? 0, ort.ebene), null, art);
  assert.ok(stelleHin(s, ort));
  return s.bauten.at(-1);
}
const neu = (beruf, mehr = {}) => ({ id: ++id, beruf, selten: 'standard', stufe: 1, name: 'Luc', bart: true, platz: null, lernt: null, zurueck: null, ...mehr });
const station = (s, schluessel) => stationenUeberall(s).find((st) => st.schluessel === schluessel);
const laufen = (s, sek, dt = 1 / 30) => { for (let t = 0; t < sek; t += dt) laufenLassen(s, dt); };
const druecke = (s, st) => schritt(s, 1 / 60, st, { klick: true });

test('Den dritten Händler und die Ausbildung gibt es, sobald 500 Träger sitzen', () => {
  const s = spiel(ARBEITER_AB - 1), da = () => ['arbeiter', 'schule'].map((k) => !!station(s, k));
  laufen(s, 1);
  assert.deepEqual([da(), darfEinstellen(s), s.markt.leute.length], [[false, false], false, 0]);
  assert.ok(!alleHindernisse(s).some((o) => o.schluessel === 'schule'), 'und man stößt auch nicht dagegen');
  assert.equal(lageVonWare(s, WARE['lehre-2']), 'gesperrt');
  setzeEin(s, offeneTeile(s)[0]);
  laufen(s, 0.1);
  assert.equal(s.ereignisse.filter((e) => e.typ === 'arbeiter-da').length, 1, 'mit einer Meldung');
  assert.equal(lageVonWare(s, WARE['lehre-2']), 'kaufbar');
  for (const k of ['arbeiter', 'schule']) { const st = station(s, k); assert.ok(st.x + st.b / 2 < GRENZE.x2 && st.x - st.b / 2 > GRENZE.x1, `${k} steht auf dem ersten Bauplatz`); }
  assert.deepEqual([da(), darfEinstellen(s), s.markt.leute.length], [[true, true], true, MARKT.leute]);
  assert.ok(lohntBesuch(s).includes('arbeiter'));
  assert.equal(naechsterSchritt(s).ziel, 'arbeiter');
  druecke(s, station(s, 'arbeiter'));
  assert.ok(s.ereignisse.some((e) => e.typ === 'haendler' && e.haendler === 'arbeiter'));
  assert.notEqual(naechsterSchritt(s).ziel, 'arbeiter', 'der Hinweis kommt nur einmal');
});

test('Angebot: Seltenheit nach Chance, mindestens einer passt, und gebrauchte Berufe kommen öfter', () => {
  const s = spiel();
  for (let i = 0; i < 4; i++) stelle(s, 'form', { x: 14 + i * 2, z: 4 });
  const wie = {}, was = {}, n = 4000;
  for (let i = 0; i < n; i++) {
    const leute = neueLeute(s);
    assert.equal(leute.length, 3);
    assert.equal(new Set(leute.map((l) => l.name)).size, 3, 'keine zwei mit demselben Namen');
    assert.ok(leute.some((l) => freiePlaetze(s, l.beruf).length));
    for (const l of leute) { wie[l.selten] = (wie[l.selten] ?? 0) + 1; was[l.beruf] = (was[l.beruf] ?? 0) + 1; }
  }
  for (const [k, w] of Object.entries(SELTEN)) assert.ok(Math.abs((wie[k] / (3 * n)) * 100 - w.chance[0]) < 1.6, `${k} ${wie[k] / (3 * n)}`);
  assert.ok(was.kuehlen > was.ofen && was.ofen > 2 * was.kran, JSON.stringify(was));
  assert.equal(new Set(NAMEN.map(([n2]) => n2)).size, NAMEN.length);
  // Nach drei Minuten kommen andere
  laufen(s, 1);
  const erst = s.markt.leute;
  laufen(s, MARKT.neu - 3, 0.5);
  assert.equal(s.markt.leute, erst);
  laufen(s, 4);
  assert.notEqual(s.markt.leute, erst);
});

test('Zeitungsanzeigen: Seltene Leute melden sich öfter, mit der zweiten alle acht Minuten jemand Mythisches', () => {
  const s = spiel(JE_PFEILER, { geld: 6000 }), arten = Object.keys(SELTEN), summe = () => arten.reduce((a, k) => a + chanceFuer(s, k), 0);
  // So viele Minuten vergehen im Schnitt, bis jemand Mythisches dasteht
  const alle = () => MARKT.neu / 60 / (1 - (1 - chanceFuer(s, 'mythisch') / 100) ** MARKT.leute);
  assert.deepEqual([summe(), Math.round(alle()), lageVonWare(s, WARE['anzeige-1']), lageVonWare(s, WARE['anzeige-2'])], [100, 34, 'kaufbar', 'gesperrt']);
  assert.ok(kaufe(s, 'anzeige-1')); assert.deepEqual([s.geld, summe(), Math.round(alle())], [4500, 100, 15]);
  assert.ok(kaufe(s, 'anzeige-2')); assert.deepEqual([s.geld, summe(), Math.round(alle())], [500, 100, 8]);
  let mythisch = 0; const n = 4000;
  for (let i = 0; i < n; i++) mythisch += neueLeute(s).filter((l) => l.selten === 'mythisch').length;
  assert.ok(Math.abs((mythisch / (3 * n)) * 100 - SELTEN.mythisch.chance[2]) < 1.6);
  assert.equal(lageVonWare(Object.assign(neuesSpiel(), { geld: 9000, automatik: true }), WARE['anzeige-1']), 'gesperrt', 'erst mit den Arbeitern');
  assert.deepEqual(entpacke(packe(s)).gekauft.filter((id) => /anzeige/.test(id)), ['anzeige-1', 'anzeige-2']);
});

test('Neue Leute sofort: kostet 50, und die Uhr fängt von vorn an', () => {
  const s = spiel(JE_PFEILER, { geld: 120 }); laufen(s, 40);
  const erst = s.markt.leute; s.ereignisse.length = 0;
  assert.ok(s.markt.rest < MARKT.neu - 30 && holeNeueLeute(s));
  assert.deepEqual([s.geld, s.markt.rest, s.markt.leute.length, s.ereignisse.map((e) => e.typ)], [70, MARKT.neu, MARKT.leute, ['neue-leute']]);
  assert.notEqual(s.markt.leute, erst);
  assert.ok(holeNeueLeute(s)); const jetzt = s.markt.leute;
  assert.deepEqual([holeNeueLeute(s), s.geld, s.markt.leute === jetzt], [false, 20, true]);
  assert.equal(holeNeueLeute(Object.assign(neuesSpiel(), { geld: 500 })), false, 'vor dem 500. Träger gibt es noch niemanden');
});

test('Einstellen, hintragen, einsetzen: Die Maschine läuft schneller, tauschen geht mit einem Druck', () => {
  const s = spiel(JE_PFEILER, { schonEingestellt: ['ofen'] });
  s.markt = { rest: 99, leute: [neu('ofen'), neu('ofen', { selten: 'premium', name: 'Colette' }), neu('kuehlen')].map(({ beruf, selten, name, bart }) => ({ beruf, selten, name, bart })) };
  assert.deepEqual(s.markt.leute.map((l) => preisFuer(s, l)), [150, 300, 50]);
  const a = stelleEin(s, 0);
  assert.equal(s.geld, 4850);
  assert.equal(stelleEin(s, 0), null, 'jeden nur einmal');
  assert.deepEqual([s.hand.art, s.hand.menge], ['arbeiter', 1]);
  // An der falschen Maschine sagt das Spiel, wohin er gehört
  const walze = station(s, 'walzwerk'), ofen = station(s, 'ofen');
  assert.equal(aktionAn(s, walze), null);
  assert.equal(naechsterSchritt(s).ziel, 'ofen');
  assert.equal(aktionAn(s, ofen).text, 'Luc hier einsetzen');
  druecke(s, ofen);
  assert.deepEqual([s.hand, arbeiterAn(s, 'ofen').id, tempoAn(s, 'ofen')], [null, a, 1.2]);
  // Tauschen: Der Bessere kommt hinein, der andere in die Hand
  const b = stelleEin(s, 1);
  assert.match(aktionAn(s, ofen).text, /^Tauschen: Colette \(Stufe 1\) statt Luc \(Stufe 1\)$/);
  druecke(s, ofen);
  assert.deepEqual([arbeiterAn(s, 'ofen').id, s.hand.wer], [b, [a]]);
  druecke(s, station(s, 'schule')); // Bank oder Lehre
  assert.equal(s.hand, null);
  // Mit vollen Händen wartet der Nächste auf der Bank
  s.hand = { art: 'erz', menge: 1 };
  const c = stelleEin(s, 2);
  assert.deepEqual([s.hand.art, aufDerBank(s).map((x) => x.id).includes(c)], ['erz', true]);
  assert.ok(!nimmMit(s, c));
  s.hand = null;
  assert.ok(nimmMit(s, c) && entlasse(s, c));
  assert.deepEqual([s.hand, s.arbeiter.length, s.geld], [null, 2, 4500]);
});

test('Jede Maschine wird genau um den Schub ihres Arbeiters schneller', () => {
  const dauer = (mit, vorbereiten, bis) => { const s = spiel(); vorbereiten(s, mit); let t = 0; while (!bis(s) && t < 60) { laufenLassen(s, 0.01); t += 0.01; } return t; };
  const faelle = {
    ofen: [(s, mit) => { Object.assign(s.ofen, { schmilzt: 1, rest: ANFANG.schmelzen }); if (mit) s.arbeiter = [neu('ofen', { ...mit, platz: 'ofen' })]; }, (s) => s.ofen.fluessig > 0, ANFANG.schmelzen],
    form: [(s, mit) => { const f = s.bauten[0]; Object.assign(f, { zustand: 'kuehlt', rest: ANFANG.abkuehlen }); if (mit) s.arbeiter = [neu('kuehlen', { ...mit, platz: `baute-${f.id}` })]; }, (s) => s.bauten[0].zustand === 'fertig', ANFANG.abkuehlen],
  };
  for (const [name, [vorbereiten, bis, sekunden]] of Object.entries(faelle)) {
    assert.ok(Math.abs(dauer(null, vorbereiten, bis) - sekunden) < 0.05, name);
    for (const selten of Object.keys(SELTEN)) for (const stufe of [1, 5]) {
      const mit = { selten, stufe };
      assert.ok(Math.abs(dauer(mit, vorbereiten, bis) - sekunden / (1 + schubVon(mit))) < 0.05, `${name} ${selten} ${stufe}`);
    }
  }
  // Auch von Hand walzt man schneller
  const s = spiel(), zeit = () => { Object.assign(s.walzwerk, { bloecke: 1, traeger: 0 }); const st = station(s, 'walzwerk'); let t = 0; while (!s.walzwerk.traeger && t < 20) { schritt(s, 0.01, st, { haelt: true }); t += 0.01; } return t; };
  const ohne = zeit();
  s.arbeiter = [neu('walzwerk', { platz: 'walzwerk', stufe: 5 })];
  assert.ok(Math.abs(zeit() - ohne / 2) < 0.1);
  assert.deepEqual(Object.values(SELTEN).map((w) => [w.schub[0], w.schub[4]]), [[0.2, 1], [0.3, 1.3], [0.4, 1.6], [0.5, 2]]);
});

test('Ausbildung: kostet nur Zeit, die Maschine läuft so lange ohne ihn, danach geht er von selbst zurück', () => {
  const s = spiel(), a = neu('ofen', { platz: 'ofen' }), b = neu('walzwerk', { platz: 'walzwerk' });
  s.arbeiter = [a, b];
  assert.ok(bildeAus(s, a.id));
  assert.deepEqual([lageVon(s, a), tempoAn(s, 'ofen'), s.geld, freiePlaetze(s, 'ofen').length], ['lehre', 1, 5000, 0]);
  assert.equal(warumNichtLernen(s, b), 'Der Lehrplatz ist besetzt');
  laufen(s, LEHRE.dauer[0] - 1, 0.1);
  assert.equal(a.stufe, 1);
  laufen(s, 1.2, 0.1);
  assert.deepEqual([a.stufe, a.platz, tempoAn(s, 'ofen')], [2, 'ofen', 1.4]);
  assert.ok(s.ereignisse.some((e) => e.typ === 'ausgelernt' && e.wer === a.id));
  // Hat inzwischen jemand anders den Platz, wartet er auf der Bank
  assert.ok(bildeAus(s, a.id));
  s.arbeiter.push(neu('ofen', { platz: 'ofen' }));
  laufen(s, LEHRE.dauer[1] + 1, 0.1);
  assert.deepEqual([a.stufe, a.platz, lageVon(s, a)], [3, null, 'bank']);
  // Bis Stufe 5, dann ist Schluss. Mit mehr Lehrplätzen lernen zwei zugleich
  s.gekauft.push('lehre-2');
  for (let i = 0; i < 2; i++) { assert.ok(bildeAus(s, a.id)); if (!i) assert.ok(bildeAus(s, b.id)); laufen(s, 250, 0.25); }
  assert.deepEqual([a.stufe, b.stufe, inLehre(s).length], [5, 2, 0]);
  assert.ok(!bildeAus(s, a.id));
  assert.equal(LEHRE.dauer.reduce((x, y) => x + y), 600, 'zehn Minuten bis ganz oben');
});

test('Wird eine Maschine verkauft oder eingelagert, sitzt ihr Arbeiter auf der Bank. Umstellen kann man sie mit ihm', () => {
  const s = spiel(), f = stelle(s, 'form', { x: 16, z: 4 }), a = neu('kuehlen', { platz: `baute-${f.id}` });
  s.arbeiter = [a];
  s.lager.unshift(s.bauten.splice(s.bauten.indexOf(f), 1)[0]);
  assert.ok(beginneBau(s) && stelleHin(s, { x: 18, z: 4, dreh: 0 }));
  assert.equal(arbeiterAn(s, `baute-${f.id}`), a);
  s.bau = { baute: s.bauten.splice(s.bauten.indexOf(f), 1)[0], dreh: 0 };
  assert.ok(lagereEin(s));
  assert.equal(lageVon(s, a), 'bank');
});

test('Man spricht einen Arbeiter an, wenn man genau auf ihn schaut. Sonst ist die Maschine gemeint', () => {
  const s = spiel(), form = s.bauten[0], a = neu('kuehlen', { platz: `baute-${form.id}` });
  s.arbeiter = [a];
  Object.assign(s.figur, { x: form.x, z: form.z + 0.9, y: 0 });
  const auge = 1.05, blick = (x, y, z) => { const v = [x - s.figur.x, y - auge, z - s.figur.z], l = Math.hypot(...v); return { x: s.figur.x, y: auge, z: s.figur.z, rx: v[0] / l, ry: v[1] / l, rz: v[2] / l }; };
  const { ort } = BERUFE.kuehlen;
  assert.equal(stationHier(s, blick(form.x + ort.x, ort.y + 0.25, form.z + ort.z))?.schluessel, `arbeiter-${a.id}`);
  assert.equal(stationHier(s, blick(form.x - 0.2, 0.15, form.z))?.schluessel, `baute-${form.id}`);
  s.hand = { art: 'erz', menge: 1 };
  assert.notEqual(stationHier(s, blick(form.x + ort.x, ort.y + 0.25, form.z + ort.z))?.art, 'arbeiter', 'mit vollen Händen arbeitet man an der Maschine');
});

test('Monteur: holt einzeln, läuft über die Treppen und setzt von selbst ein', () => {
  const s = spiel(JE_PFEILER + VORN, { geld: 0 }), lager = stelle(s, 'sammel', { x: spiegle(3), z: -5 }, { traeger: 20 }), a = neu('monteur', { platz: `baute-${lager.id}` });
  s.arbeiter = [a];
  const soll = jeMinute(s, a);
  assert.ok(soll > 8 && soll < 22, `rechnerisch ${soll}`);
  let weit = 0, vorher = null;
  for (let t = 0; t < 60; t += 1 / 30) {
    laufenLassen(s, 1 / 30);
    const o = a.gang?.ort;
    if (o && vorher) weit = Math.max(weit, Math.hypot(o.x - vorher.x, o.y - vorher.y, o.z - vorher.z));
    vorher = o ? { ...o } : null;
  }
  const gesetzt = s.platziert - JE_PFEILER - VORN;
  console.log(`   Stufe 1 am zweiten Pfeiler: ${gesetzt} Träger in einer Minute (gerechnet ${soll.toFixed(1)})`);
  assert.ok(gesetzt >= 8 && gesetzt <= 16);
  assert.ok(weit < 0.12, `springt nicht: höchstens ${weit.toFixed(3)} je Bild`);
  assert.equal(lager.traeger, 20 - gesetzt - (a.gang?.traegt ? 1 : 0), 'es geht keiner verloren');
  assert.equal(s.geld, s.ereignisse.reduce((x, e) => x + (e.geld ?? 0), 0));
  assert.ok(s.ereignisse.filter((e) => e.typ === 'platziert').every((e) => e.von), 'man sieht, dass es der Monteur war');
  // Kommt man ihm zuvor, geht er mit seinem Träger weiter zur nächsten Stelle
  let t = 0;
  while (a.gang?.phase !== 'hin' && t++ < 3000) laufenLassen(s, 1 / 30);
  const { teil } = a.gang;
  assert.ok(setzeEin(s, teil));
  const summe = s.platziert + lager.traeger + 1;
  laufen(s, 20);
  assert.equal(s.platziert + lager.traeger + (a.gang?.traegt ? 1 : 0), summe);
  // Leeres Lager: Er wartet
  lager.traeger = 0; laufen(s, 20);
  assert.equal(a.gang, undefined);
});

test('Monteur: ausgebildet schneller, je näher desto besser, mehrere kommen sich nicht in die Quere', () => {
  const lauf = (z, leute, bis = JE_PFEILER + VORN, ebene = 0) => {
    const s = spiel(bis, { geld: 0 });
    s.arbeiter = leute.map(([selten, stufe], i) => { const ort = ebene ? stelleAmSteg(ebene, 'sammel', (GERUEST[ebene].aussen.x1 + GERUEST[ebene].aussen.x2) / 2, GERUEST[ebene].aussen.z2) : { x: spiegle(3) + i * 2, z }; return neu('monteur', { selten, stufe, platz: `baute-${stelle(s, 'sammel', ort, { traeger: 400 }).id}` }); });
    laufen(s, 60, 0.05);
    return s.platziert - bis;
  };
  const erst = lauf(-5, [['standard', 1]]), voll = lauf(-5, [['standard', 5]]), mythisch = lauf(-5, [['mythisch', 5]]), weit = lauf(0, [['standard', 1]]), zwei = lauf(-5, [['standard', 1], ['standard', 1]]);
  console.log(`   je Minute: Stufe 1 ${erst}, Stufe 5 ${voll}, Mythisch 5 ${mythisch}, fünf Schritte weiter weg ${weit}, zu zweit ${zwei}`);
  assert.ok(erst >= 8 && erst <= 15 && voll >= 16 && voll <= 24 && mythisch >= 25 && mythisch <= 36, `${erst} ${voll} ${mythisch}`);
  assert.ok(weit < erst * 0.8 && zwei > erst * 1.6);
  // Hoch oben: vom Boden dauert es lange, von einer Station am Steg nicht
  const hoch = JE_PFEILER + GERUEST[11].ab + 20, unten = lauf(-5, [['standard', 1]], hoch), oben = lauf(0, [['standard', 1]], hoch, 11);
  console.log(`   auf Steg 3: vom Boden aus ${unten}, von der Station am Steg ${oben}`);
  assert.ok(oben > unten * 2 && unten >= 1);
});

test('Laufwege: von jeder Station kommt ein Monteur an jede Stelle, ohne Sprünge und nicht durch Hohes', () => {
  const s = spiel(2 * JE_PFEILER - 1), von = { ebene: 0, x: 24.5, z: 0.8 };
  for (let teil = JE_PFEILER; teil < 2 * JE_PFEILER; teil += 37) for (const p of standplaetze(teil)) {
    const weg = laufweg(s, von, p);
    assert.ok(Math.hypot(weg.at(-1).x - p.x, weg.at(-1).z - p.z) < 0.05, `Träger ${teil}`);
    assert.ok(Math.abs(weg.at(-1).y - (p.ebene ? GERUEST[p.ebene].y : weg.at(-1).y)) < 0.01);
    for (let i = 1; i < weg.length; i++) assert.ok(weg[i].l >= weg[i - 1].l && Number.isFinite(weg[i].l));
  }
  // Der Ofen steht im Weg: außen herum
  const quer = laufweg(s, { ebene: 0, x: -6.5, z: -1.4 }, { ebene: 0, x: 0, z: -1.4 }), ofen = station(s, 'ofen');
  for (const p of quer) assert.ok(Math.abs(p.x - ofen.x) >= ofen.b / 2 || Math.abs(p.z - ofen.z) >= ofen.t / 2, JSON.stringify(p));
  assert.ok(TURMTEILE.length > JE_PFEILER);
});

test('Speichern: Arbeiter behalten ihre Maschine, Getragenes geht nicht verloren', () => {
  const s = spiel(), lager = stelle(s, 'sammel', { x: 24.5, z: 0 }, { traeger: 5 }), form = stelle(s, 'form', { x: 16, z: 4 });
  s.arbeiter = [neu('ofen', { platz: 'ofen', selten: 'super', stufe: 3 }), neu('kuehlen', { platz: `baute-${form.id}` }), neu('monteur', { platz: `baute-${lager.id}`, name: 'Colette', bart: false }), neu('walzwerk', { lernt: 40, zurueck: 'walzwerk' }), neu('kran')];
  s.hand = { art: 'arbeiter', menge: 1, wer: [s.arbeiter[4].id] };
  laufen(s, 2.5);
  assert.ok(s.arbeiter[2].gang.traegt);
  const t = entpacke(packe(s)), wo = (x, beruf) => { const a = x.arbeiter.find((y) => y.beruf === beruf), b = x.bauten.find((y) => `baute-${y.id}` === a.platz); return b ? [b.art, b.x] : a.platz; };
  for (const b of Object.keys(BERUFE)) if (b !== 'greifarm') assert.deepEqual(wo(t, b), wo(s, b), b);
  assert.equal(t.bauten.find((b) => b.art === 'sammel').traeger, 5, 'der getragene Träger liegt wieder dabei');
  assert.deepEqual(t.arbeiter.map((a) => [a.selten, a.stufe, a.name, a.bart]), s.arbeiter.map((a) => [a.selten, a.stufe, a.name, a.bart]));
  assert.deepEqual([t.hand, lageVon(t, t.arbeiter[4]), Math.round(t.arbeiter[3].lernt), t.arbeiter[3].zurueck], [null, 'bank', Math.round(s.arbeiter[3].lernt), 'walzwerk']);
  assert.deepEqual(t.markt.leute, s.markt.leute);
  // Kaputte Einträge stören nicht
  const roh = JSON.parse(packe(s));
  roh.arbeiter.push({ beruf: 'koch' }, null, { ...roh.arbeiter[0], platz: 'ofen' }, { ...roh.arbeiter[0], platz: 7, lernt: 'x', stufe: 99 });
  const u = entpacke(JSON.stringify(roh));
  assert.deepEqual([u.arbeiter.length, u.arbeiter.filter((a) => a.platz === 'ofen').length, u.arbeiter.at(-1).stufe], [7, 1, 5]);
});

test('Ältere Spielstände: Die Verbesserungen für das Tempo sind weg, das Geld kommt genau einmal zurück', () => {
  const s = spiel(1366, { geld: 1000 });
  const roh = { ...JSON.parse(packe(s)), fassung: 17, gekauft: ['transport-1', 'plan-kran', ...Object.keys(WEGGEFALLEN)] };
  delete roh.arbeiter; delete roh.markt;
  const t = entpacke(JSON.stringify(roh));
  assert.equal(Object.values(WEGGEFALLEN).reduce((a, b) => a + b), 755);
  assert.deepEqual([t.geld, t.gekauft, t.arbeiter, t.ereignisse], [1755, ['transport-1', 'plan-kran'], [], [{ typ: 'erstattet', geld: 755 }]]);
  const u = entpacke(packe(t));
  assert.deepEqual([u.geld, u.ereignisse.length], [1755, 0]);
});

test('Ältere Spielstände mit fertigem ersten Pfeiler: Der neue Stand weicht dem aus, was dort schon steht', () => {
  const s = spiel(JE_PFEILER + 20);
  s.anlagen = {};
  for (const [x, z] of [[12, -0.6], [12.4, -4.2]]) s.bauten.push({ id: ++id, art: 'form', x, z, dreh: 0, zustand: 'leer', rest: 0 });
  const roh = { ...JSON.parse(packe(s)), fassung: 17 };
  const t = entpacke(JSON.stringify(roh)), formen = t.bauten.filter((b) => b.art === 'form' && b.x > 11);
  assert.equal(formen.length, 2);
  for (const k of ['arbeiter', 'schule']) { const st = station(t, k); assert.ok(formen.every((f) => Math.abs(f.x - st.x) >= (1.5 + st.b) / 2 - 0.05 || Math.abs(f.z - st.z) >= (0.7 + st.t) / 2 - 0.05), k); }
  assert.equal(alleStationen(t).filter((st) => ['arbeiter', 'schule'].includes(st.schluessel)).length, 2);
  assert.deepEqual(besetzung(t).map((b) => b.beruf), Object.keys(BERUFE));
});

test('Steht auf dem Platz der neuen Stände schon etwas, rücken sie weiter, und nichts wird weggeräumt', () => {
  const s = spiel(ARBEITER_AB - 1);
  s.baender = [{ id: ++id, zellen: Array.from({ length: 8 }, (_, i) => [10 + i / 2, -3]), ware: [] }];
  stelle(s, 'sammel', { x: 12, z: -0.6 }); stelle(s, 'form', { x: 12.4, z: -4.4 });
  const vorher = JSON.stringify([s.bauten.map((b) => [b.art, b.x, b.z]), s.baender, s.geld]);
  s.platziert = ARBEITER_AB;
  laufen(s, 0.1);
  assert.equal(JSON.stringify([s.bauten.map((b) => [b.art, b.x, b.z]), s.baender, s.geld]), vorher);
  const orte = ['arbeiter', 'schule'].map((k) => station(s, k));
  for (const st of orte) assert.ok(Math.hypot(st.x - 12, st.z + 2) < 6, `${st.schluessel} steht in der Nähe (${st.x}, ${st.z})`);
  // Steht man selbst gerade dort, rückt man zur Seite
  for (const [x, z] of [[12, -0.6], [12.4, -4.2]]) {
    const u = spiel(ARBEITER_AB); Object.assign(u.figur, { x, y: 0, z }); laufen(u, 0.1);
    assert.ok(alleHindernisse(u).every((o) => abstandZu(o, u.figur.x, u.figur.z).d > 0.2), `niemand steckt fest (${x}, ${z})`);
  }
  const t = entpacke(packe(s));
  assert.deepEqual(['arbeiter', 'schule'].map((k) => [station(t, k).x, station(t, k).z]), orte.map((st) => [st.x, st.z]), 'und nach dem Laden immer noch');
  laufen(t, 0.1);
  assert.ok(!t.ereignisse.some((e) => e.typ === 'arbeiter-da'), 'die Meldung kommt nur einmal');
});

test('Alte Spielstände: Wer Arbeiter schon hatte, behält ihre Stände hinter dem Zaun. Die anderen bekommen sie beim Laden', () => {
  const ort = (s, k) => { const { x, z } = station(s, k); return [x, z]; }, alt = (s) => { const roh = { ...JSON.parse(packe(s)), fassung: 18 }; delete roh.mitArbeitern; return JSON.stringify(roh); };
  // Der erste Pfeiler steht: Alles bleibt, auch was man selbst verschoben hat
  const s = entpacke(alt(spiel(JE_PFEILER + 100)));
  assert.deepEqual([ort(s, 'arbeiter'), ort(s, 'schule')], [[HINTER_DEM_ZAUN.arbeiter.x, HINTER_DEM_ZAUN.arbeiter.z], [HINTER_DEM_ZAUN.schule.x, HINTER_DEM_ZAUN.schule.z]]);
  laufen(s, 0.1);
  assert.ok(!s.ereignisse.some((e) => e.typ === 'arbeiter-da'));
  assert.deepEqual(ort(entpacke(packe(s)), 'schule'), [HINTER_DEM_ZAUN.schule.x, HINTER_DEM_ZAUN.schule.z], 'auch beim nächsten Laden');
  const mitte = entpacke(alt(spiel(2 * JE_PFEILER, { anlagen: { arbeiter: { x: 18, z: -20, dreh: 1 } } })));
  assert.deepEqual([ort(mitte, 'arbeiter'), ort(mitte, 'schule')], [[18, -20], [HINTER_DEM_ZAUN.schule.x, HINTER_DEM_ZAUN.schule.z]]);
  // Mitten im ersten Pfeiler: Sie kommen sofort, mit der Meldung
  const halb = entpacke(alt(spiel(900)));
  assert.ok(ort(halb, 'arbeiter')[0] < GRENZE.x2 && !halb.mitArbeitern);
  laufen(halb, 0.1);
  assert.ok(halb.mitArbeitern && halb.ereignisse.some((e) => e.typ === 'arbeiter-da'));
  // Noch davor: Dort darf man einen Händler hinstellen, und er bleibt beim Laden stehen
  const frueh = spiel(200, { anlagen: { upgrades: { x: 12, z: -0.6, dreh: 0 } } });
  const wieder = entpacke(packe(frueh));
  assert.deepEqual(wieder.anlagen, frueh.anlagen);
  wieder.platziert = ARBEITER_AB;
  laufen(wieder, 0.1);
  assert.deepEqual(wieder.anlagen.upgrades, { x: 12, z: -0.6, dreh: 0 });
  assert.ok(Math.abs(ort(wieder, 'arbeiter')[0] - 12) >= 2 || Math.abs(ort(wieder, 'arbeiter')[1] + 0.6) >= 1.1);
});

test('Der erste in jedem Beruf kostet 50, egal wie selten. Entlassen und neu einstellen hilft nicht', () => {
  const s = spiel(ARBEITER_AB, { geld: 50 }), wer = (beruf, selten) => ({ beruf, selten, name: 'Luc', bart: true });
  s.markt = { rest: 99, leute: [wer('ofen', 'mythisch'), wer('ofen', 'standard'), wer('greifarm', 'standard')] };
  assert.deepEqual(s.markt.leute.map((l) => preisFuer(s, l)), [50, 50, 50]);
  assert.ok(leistbar(s));
  const a = stelleEin(s, 0);
  assert.deepEqual([s.geld, s.schonEingestellt], [0, ['ofen']]);
  assert.deepEqual([wer('ofen', 'standard'), wer('ofen', 'mythisch'), wer('monteur', 'super')].map((l) => preisFuer(s, l)), [150, 1200, 50], 'jeder andere Beruf ist noch günstig');
  assert.equal(stelleEin(s, 1), null, 'der zweite kostet voll');
  entlasse(s, a);
  assert.equal(preisFuer(s, wer('ofen', 'standard')), 150);
  assert.equal(preisFuer(entpacke(packe(s)), wer('ofen', 'standard')), 150, 'auch nach dem Laden');
  // Ältere Spielstände: Berufe, die man schon hat, zählen
  const alt = JSON.parse(packe(spiel(JE_PFEILER, { arbeiter: [neu('monteur')] }))); delete alt.schonEingestellt;
  const t = entpacke(JSON.stringify(alt));
  assert.deepEqual([t.schonEingestellt, preisFuer(t, wer('monteur', 'standard')), preisFuer(t, wer('ofen', 'standard'))], [['monteur'], 150, 50]);
});
