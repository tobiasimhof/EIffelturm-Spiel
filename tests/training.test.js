// Der Trainingspark: Treffen, stärker werden, mehr tragen. Und: Es geht auch ganz ohne.

import test from 'node:test';
import assert from 'node:assert/strict';
import { offeneTeile, setzeEin } from '../src/regeln/turmbau.js';
import { neuesSpiel, schritt, aktionAn, hinweisAn, naechsterSchritt, formen } from '../src/regeln/spiel.js';
import { packe, entpacke } from '../src/regeln/speichern.js';
import { alsStation } from '../src/regeln/bauen.js';
import { brauchtXp, ausgelernt, HOECHSTENS, imGruenen, tragkraft, uebe, wertVon, zeigerOrt } from '../src/regeln/training.js';
import { STATIONEN as S } from '../src/daten/baustelle.js';
import { TRAINING } from '../src/daten/werte.js';
import { spieleBis } from './bot.js';

const DT = 1 / 60, H = S.hantel;
// Wartet, bis der Zeiger läuft und im grünen Bereich ist (oder weit genug daneben), und klickt dann
function stemme(s, treffen) {
  for (let i = 0; i < 1200; i++) {
    const u = s.uebung, bereit = u && u.sperre <= 0;
    if (bereit && (treffen ? imGruenen(u) : Math.abs(zeigerOrt(u) - u.mitte) > u.breit)) return schritt(s, DT, H, { klick: true });
    schritt(s, DT, H);
  }
  throw new Error('Der Zeiger kommt nie dort vorbei');
}
const warte = (s, sek, st = H) => { for (let i = 0; i < sek / DT; i++) schritt(s, DT, st); };

test('nur ein Treffer bringt XP, daneben gibt es nichts', () => {
  const s = neuesSpiel();
  assert.equal(aktionAn(s, H).id, 'stemmen');
  stemme(s, false);
  assert.deepEqual([s.staerke, s.ereignisse.at(-1).treffer], [{ stufe: 1, xp: 0 }, false]);
  stemme(s, true);
  assert.deepEqual([s.staerke.xp, s.ereignisse.at(-1).treffer, s.ereignisse.at(-1).xp], [2, true, 2]);
  stemme(s, false);
  assert.equal(s.staerke.xp, 2, 'ein Fehler nimmt auch nichts weg');
});

test('jeder Treffer macht den grünen Bereich schmaler und bringt mehr, ein Fehler macht ihn wieder breit', () => {
  const s = neuesSpiel(), breiten = [], xps = [];
  s.staerke.stufe = 4;
  warte(s, 0.1);
  for (let i = 0; i < 12; i++) { breiten.push(s.uebung.breit); xps.push(wertVon(s.uebung)); stemme(s, true); assert.equal(s.ereignisse.at(-1).xp, xps.at(-1), 'was im grünen Bereich steht, bekommt man auch'); }
  assert.deepEqual(xps, [2, 2, 2, 3, 3, 4, 4, 5, 5, 5, 5, 5]);
  assert.equal(breiten[0], TRAINING.breit);
  assert.ok(breiten.every((b, i) => !i || b < breiten[i - 1] || b === TRAINING.schmal), breiten.join());
  assert.equal(breiten.at(-1), TRAINING.schmal, 'schmaler wird er nicht');
  stemme(s, false);
  assert.deepEqual([s.uebung.breit, wertVon(s.uebung)], [TRAINING.breit, 2]);
  // Weggehen setzt ihn auch zurück, aber nicht die XP
  stemme(s, true);
  assert.ok(s.uebung.breit < TRAINING.breit);
  const { xp } = s.staerke;
  warte(s, 0.1, null);
  assert.equal(s.uebung, null);
  warte(s, 0.1);
  assert.deepEqual([s.uebung.breit, s.staerke.xp], [TRAINING.breit, xp]);
});

test('der grüne Bereich liegt immer ganz auf der Skala, und man hat Zeit, ihn zu sehen', () => {
  const s = neuesSpiel();
  let bisMitte = Infinity, lang = 0;
  for (let runde = 0; runde < 400; runde++) {
    s.staerke = { stufe: 1, xp: 0 };
    const treffer = runde % 7 !== 0 && runde % 11 !== 0;
    stemme(s, treffer);
    const u = { ...s.uebung };
    assert.ok(u.mitte - u.breit / 2 >= 0 && u.mitte + u.breit / 2 <= 1, JSON.stringify(u));
    assert.ok(!imGruenen(u), 'nie gleich unter dem Zeiger');
    let n = 0;
    while (Math.abs(zeigerOrt(u) - u.mitte) > 0.01) { u.phase += TRAINING.tempo / 240; n++; }
    if (!treffer) assert.ok(n / 240 > TRAINING.sperre, `nach einem Fehler ist er schon nach ${n / 240} s in der Mitte, da zählt noch kein Klick`);
    bisMitte = Math.min(bisMitte, n / 240); lang = Math.max(lang, n / 240);
  }
  assert.ok(bisMitte > 0.35, `nur ${bisMitte} s bis zur Mitte`);
  assert.ok(lang < 2.2, `${lang} s sind zu lang`);
});

test('der Zeiger bleibt nie stehen, weder nach einem Treffer noch nach einem Fehler', () => {
  const s = neuesSpiel();
  for (const treffen of [true, true, false, true, false, false, true]) {
    stemme(s, treffen);
    for (let i = 0; i < 40; i++) { const { phase } = s.uebung; schritt(s, DT, H); assert.ok(Math.abs(s.uebung.phase - phase - TRAINING.tempo * DT) < 1e-9); }
  }
});

test('dauernd klicken lohnt sich nicht, und kurz nach einem Fehler zählt kein Klick', () => {
  const s = neuesSpiel();
  stemme(s, true);
  stemme(s, false);
  const { xp } = s.staerke;
  for (let i = 0; i < 10; i++) assert.equal(schritt(s, DT, H, { klick: true }), true, 'der Klick ist verbraucht und wirkt nicht nach');
  assert.equal(s.staerke.xp, xp);
  const drueckt = neuesSpiel(), zielt = neuesSpiel();
  for (let i = 0; i < 60 / DT; i++) schritt(drueckt, DT, H, { klick: i % 9 === 0 });
  while (zielt.spielzeit < 60) stemme(zielt, true);
  const punkte = (x) => TRAINING.staerke.slice(0, x.staerke.stufe - 1).reduce((a, b) => a + b, 0) + x.staerke.xp;
  assert.ok(punkte(drueckt) < punkte(zielt) * 0.3, `${punkte(drueckt)} gegen ${punkte(zielt)}`);
});

test('der Stift meldet den Klick erst beim Abheben: Es zählt der Moment des Aufsetzens', () => {
  const s = neuesSpiel();
  warte(s, TRAINING.anfang + 0.05);
  while (!imGruenen(s.uebung)) schritt(s, DT, H);
  while (imGruenen(s.uebung)) schritt(s, DT, H);
  warte(s, 0.06); // jetzt ist er knapp vorbei
  assert.ok(!imGruenen(s.uebung));
  const t = structuredClone(s);
  schritt(s, DT, H, { klick: true });
  assert.equal(s.staerke.xp, 0);
  schritt(t, DT, H, { klick: true, vor: 0.12 });
  assert.equal(t.staerke.xp, 2);
  const u = structuredClone(neuesSpiel());
  warte(u, TRAINING.anfang + 0.05);
  while (imGruenen(u.uebung) === false) schritt(u, DT, H);
  stemme(u, true);
  uebe(u, DT, true, 0.9);
  assert.equal(u.ereignisse.at(-1).treffer, false, 'gezählt wird höchstens, seit es den grünen Bereich gibt: nicht mit dem Zeiger von vorhin');
});

test('Stärke 1 bis 5: jede Stufe trägt eins mehr, dann ist Schluss', () => {
  const s = neuesSpiel(), dauer = [];
  assert.deepEqual([tragkraft(s), HOECHSTENS], [1, 5]);
  while (!ausgelernt(s)) {
    const { stufe } = s.staerke, seit = s.spielzeit, vorher = s.staerke.xp, noetig = brauchtXp(s);
    let xp = vorher;
    while (s.staerke.stufe === stufe) { stemme(s, true); xp += s.ereignisse.findLast((e) => e.typ === 'gestemmt').xp; }
    if (!ausgelernt(s)) assert.equal(s.staerke.xp, xp - noetig, 'was übrig ist, zählt für die nächste Stufe');
    assert.equal(tragkraft(s), stufe + 1);
    assert.ok(s.ereignisse.some((e) => e.typ === 'staerker' && e.stufe === stufe + 1));
    dauer.push(s.spielzeit - seit);
  }
  console.log(`   Sekunden je Stufe, wenn jeder Schlag sitzt: ${dauer.map((d) => d.toFixed(0)).join(', ')}`);
  assert.ok(dauer.every((d, i) => d > 8 && d < 60));
  assert.ok(TRAINING.staerke.every((x, i, a) => !i || (x / a[i - 1] > 1.2 && x / a[i - 1] < 1.4)), 'jede Stufe braucht etwa 1,3-mal so viel');
  assert.equal(aktionAn(s, H), null);
  assert.equal(hinweisAn(s, H), 'Stärker geht es nicht: Du trägst 5 auf einmal');
  assert.equal(s.staerke.xp, 0);
});

test('Tragen: ohne Training genau ein Block und ein Träger, das Spiel sagt warum', () => {
  const s = neuesSpiel();
  s.lager.push({ id: 9, art: 'form' });
  const zweite = { id: 9, art: 'form', x: 3, z: 3, dreh: 0, zustand: 'fertig', rest: 0 };
  s.lager = []; s.bauten.push(zweite);
  formen(s)[0].zustand = 'fertig';
  const [a, b] = formen(s).map(alsStation);
  schritt(s, DT, a, { klick: true });
  assert.deepEqual(s.hand, { art: 'block', menge: 1 });
  assert.ok(s.ereignisse.some((e) => e.typ === 'zu-schwer'), 'der zweite Block bleibt liegen: Hinweis auf den Park');
  assert.equal(aktionAn(s, b), null, 'der zweite Block geht nicht');
  assert.equal(hinweisAn(s, b), 'Mehr als 1 Block kannst du nicht tragen. Training macht dich stärker');
  assert.equal(naechsterSchritt(s).ziel, 'walzwerk', 'erst wegbringen, was man trägt');
  assert.equal(hinweisAn(s, H), 'Zum Trainieren brauchst du freie Hände');
  // Mit Stärke 2 geht der zweite, und beim Walzwerk nimmt man zwei von drei Trägern
  s.staerke.stufe = 2;
  assert.equal(aktionAn(s, b).text, 'Noch einen Block dazunehmen');
  s.hand = null;
  s.walzwerk.traeger = 3;
  assert.equal(aktionAn(s, S.walzwerk).text, '2 von 3 Trägern nehmen');
  schritt(s, DT, S.walzwerk, { klick: true });
  assert.deepEqual([s.hand, s.walzwerk.traeger], [{ art: 'traeger', menge: 2 }, 1]);
  assert.equal(hinweisAn(s, S.walzwerk), 'Mehr als 2 Träger kannst du nicht tragen. Training macht dich stärker');
});

test('das Spiel zeigt den Weg zum Park genau einmal und drängt nicht', () => {
  const s = neuesSpiel();
  s.gekauft = ['walze-2'];
  assert.notEqual(naechsterSchritt(s).ziel, 'hantel', 'am Anfang noch nicht');
  s.walzwerk.traeger = 2;
  schritt(s, DT, S.walzwerk, { klick: true });
  assert.equal(s.ereignisse.filter((e) => e.typ === 'zu-schwer').length, 1);
  s.hand = null;
  setzeEin(s, offeneTeile(s)[0]);
  assert.equal(naechsterSchritt(s).ziel, 'hantel');
  schritt(s, DT, S.walzwerk, { klick: true });
  s.hand = null;
  setzeEin(s, offeneTeile(s)[0]);
  assert.notEqual(naechsterSchritt(s).ziel, 'hantel', 'wer nicht hingeht, wird nicht weiter geschickt');
  s.ereignisse.length = 0;
  s.walzwerk.traeger = 2;
  schritt(s, DT, S.walzwerk, { klick: true });
  assert.ok(!s.ereignisse.some((e) => e.typ === 'zu-schwer'));
});

test('ohne ein einziges Training geht alles weiter, bis zum Automatisieren und danach', () => {
  const kaeufe = [];
  const s = spieleBis((x) => x.automatik && x.platziert >= 400, { kauft: true, kaeufe, maxSekunden: 4 * 3600, dt: 1 / 20, trainiert: false });
  assert.deepEqual(s.staerke, { stufe: 1, xp: 0 });
  const abstand = kaeufe.map((k, i) => k.min - (kaeufe[i - 1]?.min ?? 0));
  console.log(`   ohne Training: 400 Träger nach ${(s.spielzeit / 60).toFixed(0)} min, längste Pause ${Math.max(...abstand).toFixed(1)} min`);
  // Freiwillig, aber es lohnt sich: Ohne Training läuft man für jeden Träger einzeln zum Turm
  assert.ok(s.spielzeit < 100 * 60 && Math.max(...abstand) < 10.5);
});

test('alte Spielstände: Wer schon automatisieren darf, behält 5. Im Weg Stehendes geht nicht verloren', () => {
  const alt = (mehr) => entpacke(JSON.stringify({ version: 4, geld: 12, platziert: 300, gekauft: ['walze-2'], bauten: [{ art: 'form', x: -0.9, z: -1.2 }], lager: [], baender: [], ...mehr }));
  assert.deepEqual(alt({ automatik: true }).staerke, { stufe: 5, xp: 0 });
  assert.deepEqual(alt({}).staerke, { stufe: 1, xp: 0 });
  assert.deepEqual(alt({ hand: { art: 'traeger', menge: 4 } }).hand, { art: 'traeger', menge: 4 }, 'was man trägt, behält man');
  assert.deepEqual(alt({ staerke: { stufe: 99, xp: -4 } }).staerke, { stufe: 5, xp: 0 }, 'Unsinn wird begrenzt');
  assert.deepEqual(alt({ staerke: { stufe: 2, xp: 9999 } }).staerke, { stufe: 2, xp: brauchtXp({ staerke: { stufe: 2 } }) - 1 });
  // Wo jetzt der Park ist, standen eine Form und ein Band
  const s = alt({ automatik: true, gekauft: ['walze-2', 'transport-1'], bauten: [{ art: 'form', x: -0.9, z: -1.2 }, { art: 'form', x: H.x, z: H.z }], baender: [{ zellen: [[8, 4], [8, 4.5], [8, 5]], ware: [] }, { zellen: [[2, -3], [2, -3.5], [2, -4]], ware: [] }] });
  assert.deepEqual([s.bauten.length, s.lager.length, s.baender.length, s.geld], [2, 1, 1, 15]);
  assert.deepEqual(s.ereignisse, []);
  assert.equal(entpacke(packe(s)).geld, 15, 'nur einmal');
});
