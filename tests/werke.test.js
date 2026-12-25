// Weitere Öfen und Walzwerke: kaufen, hinstellen, eigener Vorrat, Bänder und Rinnen für mehrere, Arbeiter, Speichern

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { aktionAn, hinweisAn, laufenLassen, neuesSpiel, schritt } from '../src/regeln/spiel.js';
import { kaufe, koennen, lageVon, preisVon } from '../src/regeln/ausbau.js';
import { alleVon, beginneBau, hebeAuf, stationenUeberall, stelleHin, warumNicht } from '../src/regeln/bauen.js';
import { bandAnfang, bandHinweise, bandText, bandWeg, bandZelle, beginneBand, hebeBandAuf, legeBand, setzeAnfang } from '../src/regeln/transport.js';
import { lagereEin, verkaufe } from '../src/regeln/abgeben.js';
import { freiePlaetze, tempoAn } from '../src/regeln/arbeiter.js';
import { inhaltVon, werke } from '../src/regeln/werke.js';
import { entpacke, packe } from '../src/regeln/speichern.js';
import { WARE } from '../src/daten/angebot.js';
import { JE_PFEILER } from '../src/daten/turm.js';

const OFEN = WARE['noch-ein-ofen'], WALZWERK = WARE['noch-ein-walzwerk'];
const ALLES = ['schlag-5', ...[2, 3, 4, 5, 6].map((n) => `ofen-${n}`), ...[2, 3, 4, 5].map((n) => `walze-${n}`), 'plan-ruehren', 'plan-walzen', 'transport-1', 'rinne', 'lager-1', 'lager-2', 'plan-kran', 'platz-1'];
const spiel = (mehr = {}) => Object.assign(neuesSpiel(), { platziert: 2 * JE_PFEILER, geld: 1e5, automatik: true, warBeimHaendler: true, kenntArbeiter: true, gekauft: [...ALLES], bauten: [], naechsteId: 100, ...mehr });
const abseits = (s) => Object.assign(s.figur, { x: 13, z: 5.8, y: 0 });
// Stellt etwas hin wie im Spiel, genau dort. Es muss passen
function stelle(s, art, x, z, dreh = 0, mehr = {}) {
  abseits(s);
  if (art === 'ofen' || art === 'walzwerk') assert.ok(kaufe(s, `noch-ein-${art}`)); else s.lager.push({ id: s.naechsteId++, art, ...(art === 'form' ? { zustand: 'leer', rest: 0 } : art === 'sammel' ? { traeger: 0 } : {}) });
  s.lager.unshift(s.lager.pop());
  assert.ok(beginneBau(s));
  assert.equal(warumNicht(s, s.bau.baute, x, z, dreh), null, `${art} auf ${x}, ${z}`);
  assert.ok(stelleHin(s, { x, z, dreh }));
  return Object.assign(s.bauten.at(-1), mehr);
}
function zieh(s, rinne, von, ...bis) {
  assert.ok(beginneBand(s, rinne));
  setzeAnfang(s, bandAnfang(s, ...von));
  for (const p of bis) if (s.bandbau) assert.ok(legeBand(s, s.bandbau.von, bandZelle(s, ...p, true)), `bis ${p}`); // am Eingang ist es fertig
  s.bandbau = null;
  return s.baender.at(-1);
}
const stationVon = (s, b) => stationenUeberall(s).find((st) => st.baute === b);
const warte = (s, sek, nebenbei = () => {}) => { for (let t = 0; t < sek; t += 0.05) { laufenLassen(s, 0.05); nebenbei(); } };
const mach = (s, st, id) => { assert.equal(aktionAn(s, st)?.id, id); schritt(s, 0.02, st, { klick: true }); assert.ok(s.ereignisse.some((e) => e.id === id), id); };

test('Kaufen: der zweite nach dem ersten Pfeiler, bis zu vier nach dem zweiten, jeder teurer', () => {
  const s = spiel({ platziert: JE_PFEILER - 1 });
  assert.deepEqual([lageVon(s, OFEN), lageVon(s, WALZWERK)], ['gesperrt', 'gesperrt']);
  s.platziert = JE_PFEILER;
  const kaufeAlle = (w) => { const preise = []; while (lageVon(s, w) === 'kaufbar') { preise.push(preisVon(s, w)); assert.ok(kaufe(s, w.id)); } return preise; };
  assert.deepEqual([kaufeAlle(OFEN), kaufeAlle(WALZWERK), lageVon(s, OFEN)], [[500], [400], 'voll']);
  s.platziert = 2 * JE_PFEILER;
  assert.deepEqual([kaufeAlle(OFEN), kaufeAlle(WALZWERK), lageVon(s, OFEN), lageVon(s, WALZWERK)], [[900, 1400], [700, 1000], 'voll', 'voll']);
  assert.deepEqual(s.lager.map((b) => b.art).sort(), ['ofen', 'ofen', 'ofen', 'walzwerk', 'walzwerk', 'walzwerk']);
});

test('Öfen stehen nur auf dem ersten Bauplatz, Walzwerke überall. Umstellen und einlagern behält den Inhalt', () => {
  const s = spiel();
  assert.match(warumNicht(s, { id: 1, art: 'ofen' }, 24.25, 0.25, 0) ?? '', /nur auf dem ersten Bauplatz/);
  assert.equal(warumNicht(s, { id: 1, art: 'walzwerk' }, 24.25, 0, 0), null);
  const ofen = stelle(s, 'ofen', 2.25, 3.25, 0, { erz: 7, kohle: 3 });
  assert.equal(alleVon(s, 'ofen').length, 2);
  assert.deepEqual(werke(s, 'ofen').map((w) => w.schluessel), ['ofen', `baute-${ofen.id}`]);
  assert.ok(hebeAuf(s, ofen));
  assert.equal(werke(s, 'ofen').length, 1, 'in der Hand steht er still');
  assert.ok(stelleHin(s, { x: 5.25, z: 3.25, dreh: 1 }));
  assert.deepEqual([ofen.erz, ofen.kohle, ofen.x], [7, 3, 5.25]);
  hebeAuf(s, ofen);
  assert.ok(lagereEin(s));
  assert.ok(s.lager.includes(ofen) && ofen.erz === 7);
});

test('Verkaufen: voller Preis zurück, und was darin lag, liegt danach im ersten', () => {
  const s = spiel(), ofen = stelle(s, 'ofen', 2.25, 3.25, 0, { erz: 7, kohle: 3, fluessig: 2, schmilzt: 4 }), walze = stelle(s, 'walzwerk', 6.25, 3, 0, { bloecke: 2, traeger: 3 }), geld = s.geld;
  hebeAuf(s, ofen); assert.ok(verkaufe(s));
  hebeAuf(s, walze); assert.ok(verkaufe(s));
  assert.equal(s.geld, geld + 900);
  assert.deepEqual([s.ofen.erz, s.ofen.kohle, s.ofen.fluessig + s.ofen.schmilzt, s.walzwerk.bloecke, s.walzwerk.traeger], [7, 3, 6, 2, 3]);
  assert.deepEqual([preisVon(s, OFEN), preisVon(s, WALZWERK)], [500, 400]);
});

test('Jeder hat seinen eigenen Vorrat und läuft von allein, auch von Hand gefüllt', () => {
  const s = spiel(), ofen = stelle(s, 'ofen', 2.25, 3.25), walze = stelle(s, 'walzwerk', 6.25, 3), am = stationVon(s, ofen);
  s.hand = { art: 'erz', menge: 5 };
  mach(s, am, 'einwerfen');
  s.hand = { art: 'kohle', menge: 5 };
  mach(s, am, 'einwerfen');
  warte(s, 0.1);
  assert.deepEqual([s.ofen.erz, s.ofen.kohle, ofen.schmilzt], [0, 0, 5], 'er fängt ohne Rührmaschine daneben an');
  warte(s, koennen(s).schmelzen);
  assert.ok(ofen.fluessig === 5 && s.ofen.fluessig === 0);
  const fertig = s.ereignisse.find((e) => e.typ === 'geschmolzen');
  assert.equal(fertig.werk.baute, ofen, 'gemeldet wird der richtige Ofen');
  stelle(s, 'form', -0.9, 0.5);
  mach(s, am, 'herauslassen');
  assert.deepEqual([s.hand.art, s.hand.menge, ofen.fluessig], ['kelle', 1, 4], 'so viel, wie Formen frei sind');
  s.hand = { art: 'block', menge: 3 };
  mach(s, stationVon(s, walze), 'auflegen');
  warte(s, 12);
  assert.deepEqual([walze.bloecke, walze.traeger, s.walzwerk.traeger], [0, 3, 0], 'ohne Walzmotor daneben');
  assert.equal(aktionAn(s, stationVon(s, walze)).id, 'traeger-nehmen');
});

test('Ein Band teilt sich: Beide Öfen bekommen gleich viel. Ist einer voll, geht alles zum anderen', () => {
  const s = spiel(), ofen = stelle(s, 'ofen', -3.25, 3.25, 1);
  stelle(s, 'greifarm', -5.5, 0.5);
  zieh(s, false, [-5, 0], [-4.5, -1.5]);
  zieh(s, false, [-5, -0.5], [-7.5, -0.5], [-7.5, 5], [-5, 5], [-5, 3], [-4.5, 3]); // der Ast läuft hinten um den Erzhaufen
  s.ofen.schmilzt = ofen.schmilzt = 1; s.ofen.rest = ofen.rest = 1e6; // beide schmelzen, darum bleibt alles liegen
  warte(s, 90);
  assert.ok(s.ofen.erz > 10 && Math.abs(s.ofen.erz - ofen.erz) <= 6, `${s.ofen.erz} und ${ofen.erz}`);
  s.ofen.erz = koennen(s).lager; ofen.erz = 0;
  warte(s, 60);
  assert.ok(s.ofen.erz <= koennen(s).lager + 3, 'nur was schon unterwegs war, kommt noch an');
  assert.ok(ofen.erz > 20, `${ofen.erz}`);
});

// Alle Öfen übereinander, links davon ein Band, an dem beide Haufen liegen
function gemischt(...z) {
  const s = spiel({ anlagen: { ofen: { x: -3.75, z: -1.25, dreh: 0 }, erz: { x: -7.75, z: -9.5, dreh: 0 }, kohle: { x: -7.75, z: -6.25, dreh: 0 } } });
  s.gekauft.push('band-1');
  const oefen = [stationenUeberall(s).find((st) => st.schluessel === 'ofen'), ...z.map((w) => stationVon(s, stelle(s, 'ofen', -3.75, w)))];
  zieh(s, false, [-5.5, -10], [-5.5, 3], [-5, 3.5]);
  for (const w of [-1.25, ...z]) if (w < 3) zieh(s, false, [-5.5, w - 0.25], [-5, w - 0.25]);
  return { s, oefen };
}

test('Erz und Kohle auf einem Band: Alle vier Öfen bekommen von Anfang an beides, und keiner sagt, dass ihm etwas fehlt', () => {
  const { s, oefen } = gemischt(-3.75, 1.25, 3.75);
  assert.ok(bandHinweise(s).filter((h) => h.text === 'Hier fehlen Erz und Kohle').length === 4, 'noch ohne Greifarme');
  for (const z of [-10, -9]) stelle(s, 'greifarm', -6.05, z);
  assert.equal(bandHinweise(s).filter((h) => h.text === 'Hier fehlt noch Kohle').length, 4);
  for (const z of [-7, -6]) stelle(s, 'greifarm', -6.05, z);
  assert.deepEqual(bandHinweise(s), []);
  // Beim Ziehen steht dabei, dass das Erz auf das Band mit der Kohle darf. Bei Erz zu Erz steht nichts
  hebeBandAuf(s, s.baender[0]);
  zieh(s, false, [-5.5, -7], [-5.5, 3], [-5, 3.5]);
  const text = (von) => { beginneBand(s); setzeAnfang(s, bandAnfang(s, ...von)); const c = bandZelle(s, -5.5, -7, true), aus = bandText(s, c, bandWeg(s, s.bandbau.von, c)); return [aus, c]; };
  assert.deepEqual(text([-5.5, -10]), ['Bis zum anderen Band: kostet 6. Erz und Kohle dürfen auf dasselbe Band', [-5.5, -7.5]]);
  assert.ok(legeBand(s, s.bandbau.von, [-5.5, -7.5], true));
  assert.deepEqual([bandHinweise(s), s.bandbau], [[], null]);
  const da = oefen.map(() => ({ erz: 0, kohle: 0 }));
  warte(s, 60, () => { for (const e of s.ereignisse) if (e.typ === 'angekommen' && e.art in da[0]) da[oefen.findIndex((o) => o.schluessel === e.station.schluessel)][e.art]++; s.ereignisse.length = 0; });
  for (const d of da) assert.ok(Math.min(d.erz, d.kohle) >= 3 && Math.max(d.erz, d.kohle) <= 3 * Math.min(d.erz, d.kohle), JSON.stringify(da));
});

test('Ein Haufen hinter dem ersten Abzweig: Der Ofen davor sagt, was ihm fehlt. Bei nur einem Ofen steht nichts da', () => {
  const { s } = gemischt(1.25);
  stelle(s, 'greifarm', -6.05, -10);
  s.anlagen = { ...s.anlagen, kohle: { x: -7.75, z: 0.25, dreh: 0 } }; s.umbau++;
  stelle(s, 'greifarm', -6.05, 0.25);
  assert.deepEqual(bandHinweise(s).filter((h) => /Hier fehlt/.test(h.text)).map((h) => [h.x, h.z, h.text]), [[-5, -1.5, 'Hier fehlt noch Kohle']]);
  const eins = gemischt().s;
  stelle(eins, 'greifarm', -6.05, -10);
  assert.ok(!bandHinweise(eins).some((h) => /Hier fehl/.test(h.text)));
});

test('Zwei Gießrinnen: Jede bekommt ihr Eisen aus dem Ofen, an dem sie anfängt, und gibt es dorthin zurück', () => {
  const s = spiel(), ofen = stelle(s, 'ofen', -3.25, 3.25, 1);
  const hinten = zieh(s, true, [-3, 0], [-2, -4]), vorn = zieh(s, true, [-2, 3], [1, 3]);
  const a = stelle(s, 'form', -0.9, -2.5), b = stelle(s, 'form', 0, 1.9, 1);
  s.ofen.fluessig = 1; ofen.fluessig = 1;
  warte(s, 0.4);
  assert.deepEqual([s.ofen.fluessig, ofen.fluessig, hinten.ware.length, vorn.ware.length], [0, 0, 1, 1]);
  hebeBandAuf(s, vorn, 0);
  assert.deepEqual([s.ofen.fluessig, ofen.fluessig], [0, 1], 'aufgehoben: zurück in den eigenen Ofen');
  warte(s, 8);
  assert.ok(a.zustand !== 'leer' && b.zustand === 'leer');
  zieh(s, true, [-2, 3], [1, 3]);
  warte(s, 8);
  assert.notEqual(b.zustand, 'leer');
});

// Zwei Öfen, zwei Walzwerke, zwei Rinnen. zwei: false lässt die gekauften weg
function fabrik(zwei) {
  const s = spiel();
  stelle(s, 'ruehrmaschine', -4.51, -0.75, 0, { nr: 0 }); stelle(s, 'walzmotor', 3.41, -1.9, 0, { nr: 0 });
  if (zwei) stelle(s, 'ofen', -3.25, 3.25, 1);
  stelle(s, 'greifarm', -5.5, 0.5); zieh(s, false, [-5, 0], [-4.5, -1.5]);
  stelle(s, 'greifarm', -5.4, -3.4); zieh(s, false, [-5, -3], [-3, -2.5]);
  zieh(s, true, [-3, 0], [-2, -4]);
  for (const z of [-1.5, -2.5, -3.5]) stelle(s, 'form', -0.9, z);
  stelle(s, 'greifarm', 0.4, -2.5); zieh(s, false, [1, -2.5], [1.6, -1.5]);
  stelle(s, 'sammel', 4.2, -3.5); stelle(s, 'greifarm', 4, -2.4);
  if (!zwei) return s;
  stelle(s, 'greifarm', -5.4, 2.2); zieh(s, false, [-5, 3], [-4.5, 3]);
  stelle(s, 'greifarm', -8.4, -3.4); zieh(s, false, [-9, -3], [-9, 4.5], [-3.5, 4.5]);
  zieh(s, true, [-2, 3], [2, 3]);
  for (const x of [-0.5, 0.5, 1.5]) { stelle(s, 'form', x, 1.9, 1); stelle(s, 'form', x, 4.1, 1); }
  stelle(s, 'walzwerk', 5.25, 3);
  stelle(s, 'greifarm', 0, 0.6); zieh(s, false, [0.5, 0.5], [3, 0.5], [3, 3], [3.95, 3]);
  stelle(s, 'greifarm', 0.5, 5.4); zieh(s, false, [1, 5], [3, 5], [3, 3]);
  stelle(s, 'sammel', 8.5, 3.75); stelle(s, 'greifarm', 6.9, 3);
  return s;
}
const jeMinute = (s) => { let n = 0; const lager = s.bauten.filter((b) => b.art === 'sammel'), leere = () => { for (const l of lager) { n += l.traeger; l.traeger = 0; } s.ereignisse.length = 0; }; warte(s, 120, leere); n = 0; warte(s, 240, leere); return n / 4; };

test('Der zweite Ofen und das zweite Walzwerk bringen fast doppelt so viele Träger', () => {
  const s = fabrik(true);
  assert.deepEqual(bandHinweise(s), []);
  const eins = jeMinute(fabrik(false)), zwei = jeMinute(s);
  console.log(`   ein Ofen ${eins} Träger je Minute, zwei Öfen ${zwei}`);
  assert.ok(eins <= 25 && zwei >= 45 && zwei >= 1.9 * eins, `${eins} und ${zwei}`);
});

test('Arbeiter: Jeder Ofen und jedes Walzwerk hat einen eigenen Platz, und schneller wird nur der eigene', () => {
  const s = spiel(), ofen = stelle(s, 'ofen', 2.25, 3.25), walze = stelle(s, 'walzwerk', 6.25, 3);
  s.bauten.push({ id: 90, art: 'ruehrmaschine', x: -4.51, z: -0.75, dreh: 0, nr: 0 });
  assert.deepEqual([freiePlaetze(s, 'ofen').map((p) => p.schluessel), freiePlaetze(s, 'walzwerk').map((p) => p.schluessel)], [['ofen', `baute-${ofen.id}`], ['walzwerk', `baute-${walze.id}`]]);
  s.arbeiter = [{ id: 91, beruf: 'ofen', selten: 'mythisch', stufe: 5, name: 'Luc', bart: true, platz: `baute-${ofen.id}`, lernt: null, zurueck: null }];
  assert.ok(tempoAn(s, `baute-${ofen.id}`) > 1 && tempoAn(s, 'ofen') === 1);
  Object.assign(ofen, { erz: 8, kohle: 8 }); Object.assign(s.ofen, { erz: 8, kohle: 8 });
  warte(s, 0.2);
  assert.ok(ofen.schmilzt === 8 && s.ofen.schmilzt === 8);
  warte(s, 8);
  assert.deepEqual([ofen.schmilzt, s.ofen.schmilzt], [0, 8]);
});

test('Ein leerer gekaufter Ofen sagt, was ihm fehlt', () => {
  const s = spiel(), ofen = stelle(s, 'ofen', 2.25, 3.25), walze = stelle(s, 'walzwerk', 6.25, 3);
  s.hand = { art: 'traeger', menge: 1 };
  assert.ok(hinweisAn(s, stationVon(s, ofen)).length > 10);
  assert.ok(hinweisAn(s, stationVon(s, walze)).length > 10);
});

test('Speichern und Laden: jeder behält seinen Inhalt, Eisen aus einer Rinne kommt in den eigenen Ofen zurück', () => {
  const s = spiel(), ofen = stelle(s, 'ofen', -3.25, 3.25, 1, { erz: 7, kohle: 3 }), walze = stelle(s, 'walzwerk', 5.25, 3, 0, { bloecke: 2, traeger: 3 });
  zieh(s, true, [-2, 3], [1, 3]);
  stelle(s, 'form', 0, 1.9, 1);
  ofen.fluessig = 1;
  warte(s, 0.3);
  assert.equal(ofen.fluessig, 0);
  s.ofen.erz = 1;
  const neu = entpacke(packe(s)), da = (art) => neu.bauten.find((b) => b.art === art);
  assert.deepEqual([da('ofen').erz + da('ofen').schmilzt, da('ofen').fluessig, neu.ofen.erz, neu.ofen.fluessig], [ofen.erz + ofen.schmilzt, 1, 1, 0]);
  assert.deepEqual([da('walzwerk').bloecke, da('walzwerk').traeger], [walze.bloecke, walze.traeger]);
  // Kaputte Zahlen werden geheilt
  const roh = JSON.parse(packe(s));
  Object.assign(roh.bauten.find((b) => b.art === 'ofen'), { erz: 'viel', rest: -4, dauer: null });
  const heil = entpacke(JSON.stringify(roh)).bauten.find((b) => b.art === 'ofen');
  assert.deepEqual([heil.erz, heil.rest], [0, 0]);
  // Ein alter Stand hat keine gekauften Öfen und läuft einfach weiter
  const alt = entpacke(packe(spiel({ ofen: { erz: 4, kohle: 4, fluessig: 0, schmilzt: 8, rest: 3, dauer: 5 } })));
  assert.deepEqual([werke(alt, 'ofen').length, inhaltVon(alt, werke(alt, 'ofen')[0]).schmilzt, alt.ofen.rest], [1, 8, 3]);
});
