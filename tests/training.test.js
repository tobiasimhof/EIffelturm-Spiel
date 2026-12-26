// Der Trainingspark: Hantel, Laufband und Sprungglocke. Und: Es geht auch ganz ohne.

import test from 'node:test';
import assert from 'node:assert/strict';
import { offeneTeile, setzeEin } from '../src/regeln/turmbau.js';
import { neuesSpiel, schritt, aktionAn, hinweisAn, naechsterSchritt, formen } from '../src/regeln/spiel.js';
import { packe, entpacke } from '../src/regeln/speichern.js';
import { alleHindernisse, alleStationen, alsStation } from '../src/regeln/bauen.js';
import { laufe } from '../src/regeln/klettern.js';
import { GERUEST } from '../src/daten/geruest.js';
import { TURMTEILE } from '../src/daten/turm.js';
import { brauchtXp, ausgelernt, fussspuren, hoechstens, imGruenen, lauftempo, sprunghoehe, tragkraft, uebe, wertVon, zeigerOrt, zeigerTempo } from '../src/regeln/training.js';
import { GRENZE, STATIONEN as S } from '../src/daten/baustelle.js';
import { FIGUR, HANTEL, LAUFBAND, SPRUNG, TRAINING } from '../src/daten/werte.js';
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
  assert.equal(aktionAn(s, H).id, 'ueben');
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
  for (let i = 0; i < 18; i++) { breiten.push(s.uebung.breit); xps.push(wertVon(s.uebung)); stemme(s, true); assert.equal(s.ereignisse.at(-1).xp, xps.at(-1), 'was im grünen Bereich steht, bekommt man auch'); }
  assert.deepEqual(xps, [2, 2, 2, 3, 3, 4, 4, 5, 6, 7, 8, 9, 10, 11, 12, 12, 12, 12]);
  assert.equal(breiten[0], HANTEL.breit);
  assert.ok(breiten.every((b, i) => !i || b < breiten[i - 1] || b === HANTEL.schmal), breiten.join());
  assert.equal(breiten.at(-1), HANTEL.schmal, 'schmaler wird er nicht');
  stemme(s, false);
  assert.deepEqual([s.uebung.breit, wertVon(s.uebung)], [HANTEL.breit, 2]);
  // Weggehen setzt ihn auch zurück, aber nicht die XP
  stemme(s, true);
  assert.ok(s.uebung.breit < HANTEL.breit);
  const { xp } = s.staerke;
  warte(s, 0.1, null);
  assert.equal(s.uebung, null);
  warte(s, 0.1);
  assert.deepEqual([s.uebung.breit, s.staerke.xp], [HANTEL.breit, xp]);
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
    while (Math.abs(zeigerOrt(u) - u.mitte) > 0.01) { u.phase += zeigerTempo(u) / 240; n++; }
    if (!treffer) assert.ok(n / 240 > TRAINING.sperre, `nach einem Fehler ist er schon nach ${n / 240} s in der Mitte, da zählt noch kein Klick`);
    bisMitte = Math.min(bisMitte, n / 240); lang = Math.max(lang, n / 240);
  }
  assert.ok(bisMitte > 0.35, `nur ${bisMitte} s bis zur Mitte`);
  assert.ok(lang < 2.2, `${lang} s sind zu lang`);
});

test('der Zeiger bleibt nie stehen. Mit jedem Treffer läuft er schneller, nach einem Fehler wieder langsam', () => {
  const s = neuesSpiel(), tempi = [];
  for (let i = 0; i < 18; i++) { warte(s, 0.02); tempi.push(zeigerTempo(s.uebung)); stemme(s, true); }
  assert.equal(tempi[0], HANTEL.tempo); assert.ok(tempi.every((v, i) => !i || v > tempi[i - 1] || v === HANTEL.schnellster), tempi.join()); assert.equal(tempi.at(-1), HANTEL.schnellster);
  // Bei zwölf XP ist er am schnellsten, und dann bleiben für einen Treffer immer noch 0,1 Sekunden
  assert.ok(HANTEL.schmal / HANTEL.schnellster >= 0.1 - 1e-9);
  for (const treffen of [true, true, false, true, false, false, true]) {
    stemme(s, treffen);
    if (!treffen) assert.equal(zeigerTempo(s.uebung), HANTEL.tempo);
    for (let i = 0; i < 40; i++) { const { phase } = s.uebung; schritt(s, DT, H); assert.ok(Math.abs(s.uebung.phase - phase - zeigerTempo(s.uebung) * DT) < 1e-9); }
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
  const punkte = (x) => TRAINING.xp.staerke.slice(0, x.staerke.stufe - 1).reduce((a, b) => a + b, 0) + x.staerke.xp;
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
  uebe(u, DT, 'staerke', { klick: true, vor: 0.9 });
  assert.equal(u.ereignisse.at(-1).treffer, false, 'gezählt wird höchstens, seit es den grünen Bereich gibt: nicht mit dem Zeiger von vorhin');
});

test('Stärke 1 bis 16: jede Stufe trägt eins mehr, dann ist Schluss', () => {
  const s = neuesSpiel(), dauer = [];
  assert.deepEqual([tragkraft(s), hoechstens('staerke'), hoechstens('tempo'), hoechstens('sprung')], [1, 16, 10, 10]);
  while (!ausgelernt(s)) {
    const { stufe } = s.staerke, seit = s.spielzeit, vorher = s.staerke.xp, noetig = brauchtXp(s);
    let xp = vorher;
    while (s.staerke.stufe === stufe) { stemme(s, true); xp += s.ereignisse.findLast((e) => e.typ === 'geuebt').xp; }
    if (!ausgelernt(s)) assert.equal(s.staerke.xp, xp - noetig, 'was übrig ist, zählt für die nächste Stufe');
    assert.equal(tragkraft(s), stufe + 1);
    assert.ok(s.ereignisse.some((e) => e.typ === 'gelernt' && e.stufe === stufe + 1));
    dauer.push(s.spielzeit - seit);
  }
  console.log(`   Sekunden je Stufe, wenn jeder Schlag sitzt: ${dauer.map((d) => d.toFixed(0)).join(', ')}`);
  assert.ok(dauer.every((d, i) => d > 5 && d < 60));
  for (const [was, xp] of Object.entries(TRAINING.xp)) assert.ok(xp.every((x, i) => !i || (x > xp[i - 1] && x / xp[i - 1] < 1.4)), `${was}: jede Stufe braucht etwas mehr`);
  // Die zweite Hälfte: fünf Minuten ohne einen Fehler, mit ein paar Fehlern etwa zehn
  const zweite = dauer.slice(7).reduce((a, b) => a + b); assert.ok(zweite > 240 && zweite < 360, `${zweite} s`);
  assert.equal(aktionAn(s, H), null);
  assert.equal(hinweisAn(s, H), 'Stärker geht es nicht: Du trägst 16 auf einmal');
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

// ---- Laufband

const L = S.laufband, G = S.glocke;
// Klickt beim nächsten Schritt, versatz: so viele Sekunden zu spät
function renne(s, versatz = 0) {
  for (let i = 0; i < 2000; i++) {
    const u = s.uebung;
    if (u && u.sperre <= 0 && u.ort >= u.nr + versatz / u.takt && u.ort < u.nr + versatz / u.takt + 0.05) return schritt(s, DT, L, { klick: true });
    schritt(s, DT, L);
  }
  throw new Error('Es kommt kein Schritt');
}
const letzte = (s) => s.ereignisse.findLast((e) => e.typ === 'geuebt');

test('Laufband: im Takt klicken bringt XP, jeder Treffer macht es schneller, ein Fehler wieder langsam', () => {
  const s = neuesSpiel(), takte = [];
  assert.equal(aktionAn(s, L).text, 'Drück bei jedem Schritt');
  for (let i = 0; i < 14; i++) { renne(s); assert.ok(letzte(s).treffer); assert.equal(letzte(s).xp, LAUFBAND.treffer[Math.min(i, LAUFBAND.treffer.length - 1)]); takte.push(s.uebung.takt); }
  assert.ok(takte.every((t, i) => !i || t < takte[i - 1] || t === LAUFBAND.kuerzester), takte.join());
  assert.equal(takte.at(-1), LAUFBAND.kuerzester);
  const { xp } = s.tempo;
  renne(s, LAUFBAND.kuerzester * 0.45); // zwischen zwei Schritten
  assert.deepEqual([letzte(s).treffer, s.tempo.xp, s.uebung.serie], [false, xp, 0]);
  schritt(s, DT, L);
  assert.equal(s.uebung.takt, LAUFBAND.takt);
  assert.deepEqual([s.staerke, s.sprung], [{ stufe: 1, xp: 0 }, { stufe: 1, xp: 0 }], 'jeder Wert hat sein eigenes Level');
});

test('Laufband: ein verpasster Schritt beendet die Serie, bloßes Danebenstehen tut nichts', () => {
  const s = neuesSpiel();
  warte(s, 6, L);
  assert.deepEqual(s.ereignisse, []);
  renne(s); renne(s);
  s.ereignisse.length = 0;
  warte(s, 3, L);
  assert.deepEqual([s.ereignisse.length, s.uebung.serie, s.tempo.xp], [1, 0, 2]);
  // Zweimal auf denselben Schritt zählt nicht
  renne(s);
  assert.equal(schritt(s, DT, L, { klick: true }), true);
  assert.equal(letzte(s).treffer, false);
  // Was man sieht, stimmt mit dem überein, was zählt
  const t = neuesSpiel();
  for (let i = 0; i < 900; i++) {
    schritt(t, DT, L);
    const spuren = fussspuren(t.uebung);
    assert.ok(spuren.length <= 5 && spuren.every((x) => x.ort > -0.2 && x.ort <= 1.05));
    const nah = spuren.find((x) => Math.abs(x.ort - LAUFBAND.ziel) < LAUFBAND.breit * LAUFBAND.abstand - 0.01);
    if (nah && !nah.vorbei && t.uebung.sperre <= 0) { const v = structuredClone(t); schritt(v, DT, L, { klick: true }); assert.ok(letzte(v).treffer, 'die Spur ist im Grünen, also zählt der Klick'); }
  }
});

test('Laufband: Der Stift meldet den Klick erst beim Abheben, auch wenn die Spur schon vorbei ist', () => {
  const s = neuesSpiel();
  renne(s); // Serie läuft
  while (s.uebung.ort < s.uebung.nr + LAUFBAND.breit + 0.05) schritt(s, DT, L);
  schritt(s, DT, L, { klick: true, vor: 0.15 });
  assert.deepEqual([letzte(s).treffer, s.uebung.serie], [true, 2]);
});

test('Tempo 1 bis 10: jede Stufe läuft man 8 % schneller, dauernd klicken lohnt sich nicht', () => {
  const s = neuesSpiel(), dauer = [];
  while (!ausgelernt(s, 'tempo')) { const { stufe } = s.tempo, seit = s.spielzeit; while (s.tempo.stufe === stufe) renne(s); dauer.push(s.spielzeit - seit); }
  console.log(`   Laufband, Sekunden je Stufe, wenn jeder Schritt sitzt: ${dauer.map((d) => d.toFixed(0)).join(', ')}`);
  assert.ok(dauer.every((d) => d > 12 && d < 70));
  assert.ok(Math.abs(lauftempo(s) / FIGUR.tempo - 1.72) < 1e-9);
  assert.equal(aktionAn(s, L), null);
  assert.equal(hinweisAn(s, L), 'Schneller geht es nicht');
  // Wirklich gelaufen
  const weit = (x) => { x.figur.x = -2; x.figur.z = 5; for (let i = 0; i < 60; i++) laufe(x, 1, 0, DT, []); return x.figur.x + 2; };
  assert.ok(Math.abs(weit(s) / weit(neuesSpiel()) - 1.72) < 0.01);
  const drueckt = neuesSpiel(), zielt = neuesSpiel();
  for (let i = 0; i < 40 / DT; i++) schritt(drueckt, DT, L, { klick: i % 9 === 0 });
  while (zielt.spielzeit < 40) renne(zielt);
  const punkte = (x) => TRAINING.xp.tempo.slice(0, x.tempo.stufe - 1).reduce((a, b) => a + b, 0) + x.tempo.xp;
  assert.ok(punkte(drueckt) < punkte(zielt) * 0.3, `${punkte(drueckt)} gegen ${punkte(zielt)}`);
});

// ---- Sprungglocke

const dort = (s) => { Object.assign(s.figur, { x: G.x, z: G.z - 1.1 }); return s; };
const zeit = (s, taste) => { laufe(s, 0, 0, DT, []); return schritt(s, DT, G, taste); };
// Hält, bis die Kraft im grünen Bereich ist (oder darunter oder darüber), lässt los und wartet auf die Landung. Gibt die Höhe zurück
function springe(s, wie = 'gut') {
  let hoch = 0;
  const soll = () => ({ gut: s.uebung.mitte, kurz: s.uebung.mitte - s.uebung.breit, lang: 2 })[wie];
  zeit(s, {});
  for (let i = 0; i < 400 && !(s.uebung.kraft !== null && s.uebung.kraft >= Math.min(1, soll())); i++) zeit(s, { haelt: true, klick: i === 0 });
  zeit(s, {});
  for (let i = 0; i < 200 && s.figur.luft; i++) { zeit(s, {}); hoch = Math.max(hoch, s.figur.y); }
  return hoch;
}

test('Sprungglocke: halten und im Grünen loslassen. Man springt wirklich so hoch, wie man kann', () => {
  const s = dort(neuesSpiel());
  assert.equal(aktionAn(s, G).text, 'Halten und im Grünen loslassen');
  assert.ok(Math.abs(springe(s) - 0.65) < 0.03);
  assert.deepEqual([letzte(s).treffer, s.sprung.xp], [true, SPRUNG.treffer[0]]);
  const breit = s.uebung.breit;
  assert.ok(breit < SPRUNG.breit);
  for (const wie of ['kurz', 'lang']) {
    assert.ok(Math.abs(springe(s, wie) - SPRUNG.daneben) < 0.03, 'nur ein kleiner Hüpfer');
    assert.deepEqual([letzte(s).treffer, s.uebung.zuviel, s.sprung.xp, s.uebung.breit], [false, wie === 'lang', SPRUNG.treffer[0], SPRUNG.breit]);
  }
  // Nur kurz getippt ist zu kurz. Der Stift meldet das Halten später: Die Zeit davor zählt mit
  warte(s, 0.7, G);
  zeit(s, { klick: true });
  assert.equal(letzte(s).treffer, false);
  for (let i = 0; i < 100; i++) zeit(s, {});
  zeit(s, { klick: true, haelt: true, vor: 0.23 });
  assert.ok(Math.abs(s.uebung.kraft - 0.23 / SPRUNG.dauer) < 0.02);
});

test('Sprungkraft 1 bis 10: Bretter mit rotem Rand erreicht man ab Stufe 3', () => {
  const s = dort(neuesSpiel()), dauer = [];
  for (let stufe = 1; stufe <= 10; stufe++) {
    assert.equal(sprunghoehe(s), SPRUNG.hoch[stufe - 1]);
    const seit = s.spielzeit;
    while (s.sprung.stufe === stufe && !ausgelernt(s, 'sprung')) springe(s);
    if (stufe < 10) dauer.push(s.spielzeit - seit);
  }
  console.log(`   Sprungglocke, Sekunden je Stufe, wenn jeder Sprung sitzt: ${dauer.map((d) => d.toFixed(0)).join(', ')}`);
  assert.ok(dauer.every((d) => d > 12 && d < 110));
  assert.equal(hinweisAn(s, G), 'Höher geht es nicht');
  // Anlauf nehmen und auf das rote Brett springen, auf jeder Ebene
  const schafft = (stufe, e, b) => {
    const x = neuesSpiel(), hindernisse = alleHindernisse(x), ziel = { x: (b.x1 + b.x2) / 2, z: (b.z1 + b.z2) / 2 };
    x.platziert = TURMTEILE.length; x.sprung.stufe = stufe;
    const unten = GERUEST[e.unter];
    for (const vor of [0.5, 0.7, 0.9]) {
      Object.assign(x.figur, { x: e.pfeiler ? b.x1 - vor : b.x2 + vor, z: ziel.z, y: unten.y }); delete x.figur.luft;
      for (let i = 0; i < 90; i++) { const dx = ziel.x - x.figur.x, dz = ziel.z - x.figur.z, nah = Math.hypot(dx, dz) < 0.08; laufe(x, nah ? 0 : dx, nah ? 0 : dz, DT, hindernisse, i === 0); }
      if (Math.abs(x.figur.y - b.y) < 0.01) return true;
    }
    return false;
  };
  let bretter = 0;
  for (const e of GERUEST) for (const b of e.bretter.filter((x) => x.schwer)) {
    bretter++;
    assert.deepEqual([1, 2, 3, 4, 5, 7, 10].map((stufe) => schafft(stufe, e, b)), [false, false, true, true, true, true, true], `Ebene ${e.nr}`);
  }
  assert.ok(bretter > 0);
});

test('ältere Spielstände: neue Geräte bekommen einen freien Platz, nichts anderes rückt', () => {
  const alt = (mehr) => entpacke(JSON.stringify({ version: 4, fassung: 16, geld: 12, platziert: 300, gekauft: ['walze-2', 'transport-1'], bauten: [{ art: 'form', x: -0.9, z: -1.2 }], lager: [], baender: [], anlagen: {}, ...mehr }));
  const frei = alt({});
  assert.deepEqual([frei.anlagen, frei.tempo, frei.sprung], [{}, { stufe: 1, xp: 0 }, { stufe: 1, xp: 0 }]);
  // Dort stehen schon der Ofen, eine Form und ein Band
  const voll = { anlagen: { ofen: { x: 10.75, z: 4.75, dreh: 0 } }, bauten: [{ art: 'form', x: -0.9, z: -1.2 }, { art: 'form', x: 12.9, z: 5.2 }], baender: [{ zellen: [[13, 3], [13, 3.5], [13, 4]], ware: [] }] };
  const s = alt(voll);
  assert.deepEqual(s.anlagen.ofen, voll.anlagen.ofen, 'der Ofen bleibt stehen');
  assert.deepEqual([s.bauten.length, s.lager.length, s.baender.length, s.geld], [2, 0, 1, 12]);
  const st = alleStationen(s);
  for (const id of ['laufband', 'glocke']) {
    const g = st.find((x) => x.schluessel === id);
    assert.ok(s.anlagen[id] && g.x > GRENZE.x1 && g.x < GRENZE.x2);
    for (const o of st) if (o !== g) assert.ok(Math.abs(o.x - g.x) >= (o.r ?? o.b / 2) + g.b / 2 || Math.abs(o.z - g.z) >= (o.r ?? o.t / 2) + g.t / 2, `${id} und ${o.schluessel}`);
  }
  assert.deepEqual(entpacke(packe(s)).anlagen, s.anlagen);
  const t = entpacke(packe(Object.assign(neuesSpiel(), { tempo: { stufe: 3, xp: 7 }, sprung: { stufe: 19, xp: 0 } })));
  assert.deepEqual([t.tempo, t.sprung], [{ stufe: 3, xp: 7 }, { stufe: 10, xp: 0 }]);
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
  assert.deepEqual(alt({ staerke: { stufe: 99, xp: -4 } }).staerke, { stufe: 16, xp: 0 }, 'Unsinn wird begrenzt');
  assert.deepEqual(alt({ staerke: { stufe: 2, xp: 9999 } }).staerke, { stufe: 2, xp: brauchtXp({ staerke: { stufe: 2 } }) - 1 });
  // Wo jetzt der Park ist, standen eine Form und ein Band
  const s = alt({ automatik: true, gekauft: ['walze-2', 'transport-1'], bauten: [{ art: 'form', x: -0.9, z: -1.2 }, { art: 'form', x: H.x, z: H.z }], baender: [{ zellen: [[8, 4], [8, 4.5], [8, 5]], ware: [] }, { zellen: [[2, -3], [2, -3.5], [2, -4]], ware: [] }] });
  assert.deepEqual([s.bauten.length, s.lager.length, s.baender.length, s.geld], [2, 1, 1, 15]);
  assert.deepEqual(s.ereignisse, []);
  assert.equal(entpacke(packe(s)).geld, 15, 'nur einmal');
});

test('Wer vor v0.43.0 schon ausgelernt hatte, erfährt, dass es weitergeht. Seine Stufen bleiben', () => {
  const alt = (mehr) => entpacke(JSON.stringify({ ...JSON.parse(packe(neuesSpiel())), fassung: 24, ...mehr })), neu = (s) => s.ereignisse.some((e) => e.typ === 'training-neu');
  const s = alt({ staerke: { stufe: 8, xp: 0 } });
  assert.deepEqual([s.staerke, ausgelernt(s), brauchtXp(s), neu(s)], [{ stufe: 8, xp: 0 }, false, TRAINING.xp.staerke[7], true]);
  assert.deepEqual([neu(alt({ tempo: { stufe: 5, xp: 0 } })), neu(alt({ staerke: { stufe: 7, xp: 3 } })), neu(entpacke(packe(s)))], [true, false, false]);
});

test('Mit Tempo 10 und Sprungkraft 10 springt man über keine Maschine und landet nie mittendrin', () => {
  const s = neuesSpiel(), alle = alleHindernisse(s); s.tempo.stufe = 10; s.sprung.stufe = 10;
  for (let i = 0; i < 20000; i++) {
    const w = Math.floor(i / 70) * 2.4;
    laufe(s, Math.sin(w), Math.cos(w), 1 / 30, alle, i % 9 === 0);
    if (s.figur.y > 0.7) continue; // auf dem Sockel oder in der Luft
    for (const o of alle) if (o.art !== 'stein' && o.art !== 'form') assert.ok(o.r ? Math.hypot(s.figur.x - o.x, s.figur.z - o.z) >= o.r : Math.abs(s.figur.x - o.x) >= o.b / 2 || Math.abs(s.figur.z - o.z) >= o.t / 2, `steckt in ${o.name ?? o.schluessel}`);
  }
});
