// Die Spitze: Mit der dritten Etage wird die Hebebühne abgebaut, darüber führt eine Treppe ohne Zaun hinauf bis zum Fahnenmast

import test from 'node:test';
import assert from 'node:assert/strict';
import { aktionAn, laufenLassen, naechsterSchritt, stationHier } from '../src/regeln/spiel.js';
import { beginneBau, hindernisseUeberall, nichtsHinstellen, zielOrtOben } from '../src/regeln/bauen.js';
import { fahre, haltHoehe, haltestellen, inKabine, istOffen, leiternAuf, rundgang } from '../src/regeln/aufzug.js';
import { ebeneVon, grund, laufe } from '../src/regeln/klettern.js';
import { erreicht, standplaetze, zielAmTurm } from '../src/regeln/einsetzen.js';
import { bodenHier, kannBand, lagerAufBuehne } from '../src/regeln/oben.js';
import { entpacke, packe } from '../src/regeln/speichern.js';
import { galerien, spitzeWeg, stockBis, stockHier } from '../src/regeln/spitze.js';
import { abschnittVon, fertig, imBau, jePfeiler, naechsteTeile, offeneTeile, setzeStueck, spitzeBis } from '../src/regeln/turmbau.js';
import { ETAGE_Y, KABINE, RUNDGANG, SCHACHT, TUER, ZWEI_Y } from '../src/daten/aufzug.js';
import { TURM_MITTE as M } from '../src/daten/baustelle.js';
import { GERUEST, OBERSTE, UEBER, ebeneNr } from '../src/daten/geruest.js';
import { DECKEL, STOCK } from '../src/daten/spitze.js';
import { ABSCHNITTE, ALLE_PFEILER, GANZ, SCHAFT, SCHRITTE, SPITZE, SPITZE_AB, STUECK, TURMTEILE, imStueck } from '../src/daten/turm.js';
import { TURM_TEILE_ZIEL } from '../src/daten/werte.js';
import { DT, ganzeAnlage, lass, oben, setze, stelle } from './oben.js';

const Y = SPITZE.y, VOLL = SCHRITTE[5].ebenen;
// So viele Abschnitte der Spitze sind an allen Ecken fertig. dazu: Teile an jeder Ecke von der nächsten
function amBau(k, dazu = [0, 0, 0, 0], mehr) {
  const s = oben(UEBER, mehr); setze(s, dazu.map((n) => SPITZE_AB + (k ? VOLL[k - 1] : 0) + n)); s.aufzug.buehne = Y;
  laufenLassen(s, DT); s.ereignisse.length = 0; s.staerke.stufe = 5;
  return s;
}
const lauf = (s, [dx, dz], t = 1, springt = false) => { for (let i = 0; i < t * 60; i++) laufe(s, dx, dz, DT, hindernisseUeberall(s), springt && !i); return s; };
const geh = (s, p, sek = 8, nah = 0.1) => { const f = s.figur; for (let i = 0; i < sek * 60 && Math.hypot(p.x - f.x, p.z - f.z) > nah; i++) { laufe(s, p.x - f.x, p.z - f.z, DT, hindernisseUeberall(s)); assert.ok(!f.luft, `fällt bei ${[f.x - M.x, f.y - Y, f.z - M.z].map((w) => w.toFixed(2))} auf dem Weg nach ${[p.x - M.x, p.z - M.z].map((w) => w.toFixed(2))}`); } return Math.hypot(p.x - f.x, p.z - f.z) <= nah; };

test('Bauplan: Mit der Spitze hat der Turm alle 18.038 Träger, 126 Stücke, und der Mast endet 312 Meter über dem Boden', () => {
  assert.deepEqual([TURMTEILE.length, TURM_TEILE_ZIEL, TURMTEILE.length - SCHRITTE[5].ab, SCHRITTE[5].je, SCHRITTE[6].je, GANZ], [18038, 18038, 126 * STUECK, 150, 30, [4532, 4502, 4502, 4502]]);
  assert.deepEqual(ABSCHNITTE.slice(-5).map((a) => [a.name, a.pfeiler]), [...['Dritte Etage', 'Kuppel, unterer Teil', 'Kuppel, oberer Teil', 'Laterne'].map((n) => [n, 3]), ['Fahnenmast', 0]]);
  const oberste = Math.max(...TURMTEILE.map((t) => Math.max(t.von[1], t.bis[1])));
  assert.ok(Math.abs(oberste - 312.27 * 0.32) < 1e-6, `${oberste}`);
  // Vorn bleibt der Weg aus dem Aufzug frei, und nirgends steckt etwas in der Kabine oder im Kopf des Schachts
  for (const t of TURMTEILE.slice(SCHRITTE[5].ab)) for (let w = 0; w <= 1; w += 0.1) {
    const [x, y, z] = t.von.map((v, i) => v + (t.bis[i] - v) * w), h = y - Y, a = Math.max(Math.abs(x - M.x), Math.abs(z - M.z));
    if (h < 3.6) assert.ok(a > SCHACHT + 0.12, `im Schacht: ${x - M.x} ${h} ${z - M.z}`);
    if (h > 0.05 && h < 1.7) assert.ok(Math.min(Math.abs(x - M.x), Math.abs(z - M.z)) > 0.95, `im Weg: ${x - M.x} ${h} ${z - M.z}`);
    if (h > 0) assert.ok(a < SPITZE.halb);
  }
});

test('Laden: „Am Turm geht es weiter!“ kommt nur bei alten Spielständen, die dort am Ende waren, und nie an einer Stelle, zu der es keinen Text gibt', () => {
  const lade = (i, fassung) => {
    const s = amBau(0); setze(s, ALLE_PFEILER.map(() => SCHRITTE[i].davor));
    const roh = JSON.parse(packe(s)); if (fassung) roh.fassung = fassung;
    return entpacke(JSON.stringify(roh)).ereignisse.filter((x) => x.typ === 'neu-oben').map((x) => x.nr);
  };
  for (let i = 1; i < SCHRITTE.length; i++) assert.deepEqual(lade(i), [], `Stand von heute, alle vier vor Schritt ${i}`);
  // [Schritt, letzte Fassung, in der dort Schluss war]. Spitze und Fahnenmast kamen zusammen, vor dem Mast war nie Schluss
  for (const [i, fassung] of [[1, 19], [2, 20], [3, 27], [4, 28], [5, 29]]) assert.deepEqual([lade(i, fassung), lade(i, fassung + 1)], [[i], []], `Schritt ${i}`);
});

test('Die dritte Etage baut man noch vom Rundgang aus. Steht sie, wird die Hebebühne abgebaut, und nichts geht verloren', () => {
  const s = ganzeAnlage(16, 3); setze(s, ALLE_PFEILER.map((p) => SPITZE_AB + VOLL[0] - (p === 2 ? STUECK : 0))); s.aufzug.buehne = Y; laufenLassen(s, DT);
  assert.deepEqual([imBau(s), abschnittVon(s, 2).name, rundgang(s).form.k, stockBis(s)], [[2], 'Dritte Etage', 21, 0]);
  const zahl = () => s.aufzug.oben.traeger + lagerAufBuehne(s).reduce((n, b) => n + b.traeger, 0) + s.baender.filter((b) => b.zellen[0][2] === 'buehne').reduce((n, b) => n + b.ware.length, 0) + s.arbeiter.filter((a) => a.gang?.traegt).length;
  s.arbeiter.forEach((a) => { a.gang = undefined; }); s.aufzug.kette = []; s.aufzug.blank = []; s.aufzug.unten.traeger = 0;
  const davor = zahl(), geld = s.geld, stationen = lagerAufBuehne(s).length, etage = s.baender.filter((b) => b.zellen[0][2] === 'etage').length;
  assert.ok(davor > 20 && stationen === 4);
  // Wer gerade auf dem Rundgang steht, steht danach auf der Etage
  stelle(s, RUNDGANG[21].aussen - 0.3, 1, SCHAFT.y(21));
  assert.ok(setzeStueck(s, offeneTeile(s, 2)[0])); s.ereignisse.length = 0; const nachher = s.geld; laufenLassen(s, 0);
  assert.deepEqual([s.aufzug.abgebaut, s.figur.y, s.figur.luft, lagerAufBuehne(s).length, s.lager.filter((b) => b.art === 'sammel').length, s.baender.filter((b) => b.zellen[0][2] === 'buehne').length, s.baender.length], [true, Y, undefined, 0, 4, 0, etage]);
  assert.equal(s.aufzug.oben.traeger, davor, 'alle Träger liegen im Trog');
  const e = s.ereignisse.find((x) => x.typ === 'dritte-etage'); assert.deepEqual([e.stationen, e.leute, e.geld > 0, s.geld], [4, 4, true, nachher + e.geld]); assert.ok(geld < s.geld);
  assert.ok(s.arbeiter.every((a) => a.platz === null));
  assert.deepEqual([rundgang(s), leiternAuf(s, GERUEST[ebeneNr(0, OBERSTE)]), bodenHier(s), kannBand(s), imBau(s)], [null, [], undefined, false, [0, 1, 2, 3]]);
  lass(s, 30); assert.equal(s.figur.y, Y);
  // Hinstellen kann man hier nichts mehr
  assert.ok(nichtsHinstellen(s) && beginneBau(s)); assert.match(naechsterSchritt(s).text, /Hier oben stellt man nichts mehr hin/); assert.ok(!zielOrtOben(s, s.figur.x, s.figur.z).passt);
});

test('Dritte Etage: Boden überall bis auf den Schacht, außen hält das Seil, und der Aufzug hält dort statt an der Hebebühne', () => {
  const s = amBau(1);
  for (let x = -3.2; x <= 3.2; x += 0.2) for (let z = -3.2; z <= 3.2; z += 0.2) if (Math.max(Math.abs(x), Math.abs(z)) > SCHACHT + 0.12) assert.ok(Math.abs(grund(s, M.x + x, M.z + z, Y + 0.2).y - Y) < 1e-6, `${x} ${z}`);
  for (const [x, z] of [[2.7, 0], [-2.7, 0], [0, 2.7], [0, -2.7], [2.7, 2.7]]) for (const d of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1]]) { stelle(s, x, z, Y); lauf(s, d, 2); assert.equal(s.figur.y, Y, `${x} ${z} ${d}`); }
  assert.deepEqual([haltestellen(s).map((h) => h.id), haltHoehe(s, 'drei'), haltHoehe(s, 'buehne')], [['boden', 'etage', 'zwei', 'drei'], Y, null]);
  stelle(s, 0, 0.5, KABINE.boden); Object.assign(s.aufzug, { y: KABINE.boden, nach: 'boden' }); laufenLassen(s, DT);
  for (const [id, y] of [['drei', Y], ['zwei', ZWEI_Y], ['drei', Y], ['etage', ETAGE_Y], ['drei', Y]]) { assert.ok(inKabine(s) && fahre(s, id), id); lass(s, 20); assert.deepEqual([s.figur.y, istOffen(s, id)], [y, true], id); }
  lauf(s, [0, 1], 0.6); assert.ok(s.figur.y === Y && s.figur.z > TUER.z - 0.1);
  // Davor fuhr er zur Hebebühne. Wer dorthin unterwegs war, kommt trotzdem an
  const t = oben(UEBER); setze(t, ALLE_PFEILER.map(() => SPITZE_AB + VOLL[0])); t.aufzug.buehne = Y; Object.assign(t.aufzug, { y: 60, nach: 'buehne' }); lass(t, 12); assert.deepEqual([t.aufzug.nach, t.aufzug.y], ['drei', Y]);
});

test('Treppe ohne Zaun: Jedes Stockwerk kommt, wenn der Abschnitt darunter fertig ist. Man kommt überall hinauf und hinunter, ohne zu fallen', () => {
  assert.deepEqual([1, 2, 3, 4].map((k) => stockBis(amBau(k))), [0, 1, 2, 3]);
  for (const bis of [1, 2, 3]) for (const tempo of [1, 10]) {
    const s = amBau(bis + 1); s.tempo.stufe = tempo;
    for (let von = 0; von <= bis; von++) for (let nach = 0; nach <= bis; nach++) for (const [ecke, dort] of [[1, 1], [-1, 1], [1, -1]]) {
      const p = { x: M.x + (STOCK[nach].r - 0.02) * ecke, z: M.z + STOCK[nach].r * dort * 0.9, stock: nach }, w0 = { x: M.x + STOCK[von].r, z: M.z + STOCK[von].r * 0.9 };
      stelle(s, w0.x - M.x, w0.z - M.z, Y + STOCK[von].h); assert.equal(stockHier(s), von);
      for (const q of spitzeWeg(s, s.figur, p).punkte) assert.ok(geh(s, q), `von ${von} nach ${nach}, Tempo ${tempo}: ${JSON.stringify([s.figur.x - M.x, s.figur.y - Y, s.figur.z - M.z])} nach ${q.x - M.x} ${q.z - M.z}`);
      assert.ok(Math.abs(s.figur.y - Y - STOCK[nach].h) < 1e-6, `${von} nach ${nach}: ${s.figur.y - Y}`);
    }
  }
  // Ohne Geländer fällt man wirklich, erst auf die Etage, mit Anlauf und Sprung bis ganz hinunter auf die zweite
  const s = amBau(2); stelle(s, 2.7, 0, Y + STOCK[1].h); lauf(s, [1, 0], 0.13); lauf(s, [0, 0], 2); assert.deepEqual([s.figur.y, s.liegt], [Y, 0]);
  stelle(s, 2.7, 0, Y + STOCK[1].h); s.tempo.stufe = 5; lauf(s, [1, 0], 1, true); lauf(s, [0, 0], 8); assert.ok(Math.abs(s.figur.y - ZWEI_Y) < 0.2, `${s.figur.y}`);
  // Die Galerien liegen da, wo man steht, und lassen den Aufzug in Ruhe
  for (const e of galerien(amBau(4))) if (e.y !== DECKEL.y) for (const f of e.flaechen) assert.ok(f.x2 < M.x - 0.7 || f.x1 > M.x + 0.7 || f.z2 < M.z - 0.7 || f.z1 > M.z + 0.7);
});

test('Jedes Stück erreicht man vom richtigen Stockwerk, und am Ende sitzt der letzte der 18.038 Träger', () => {
  const s = amBau(0);
  for (let n = 0; n < 126; n++) {
    const p = imBau(s)[n % imBau(s).length], teil = [...naechsteTeile(s, p).values()][0], orte = standplaetze(teil), bis = spitzeBis(s);
    assert.ok(orte.length, `Stück ${teil}`);
    for (const o of orte) {
      const y = bis ? Y + STOCK[o.stock].h : SCHAFT.y(21);
      assert.equal(o.stock, bis ? bis - 1 : undefined);
      assert.ok(erreicht({ x: o.x, z: o.z, y }, teil) && Math.abs(grund(s, o.x, o.z, y + 0.1).y - y) < 1e-6, `Stück ${teil} von ${o.x - M.x} ${o.z - M.z}`);
    }
    assert.ok(setzeStueck(s, teil)); laufenLassen(s, DT);
  }
  assert.deepEqual([fertig(s), s.platziert, imBau(s), zielAmTurm(s), jePfeiler(s)], [true, 18038, [], null, GANZ]);
  assert.deepEqual(s.ereignisse.filter((e) => e.typ === 'schritt-fertig').map((e) => e.nr), [5, 6]);
  assert.match(naechsterSchritt(s).text, /Der Turm steht/);
});

test('Nur dem Hinweis nach: vom Boden mit dem Aufzug hinauf, Träger aus dem Trog, die Treppe hinauf, bis der Mast steht', () => {
  const s = amBau(1, [25, 25, 30, 25]); s.tempo.stufe = 5; s.aufzug.oben.traeger = 500; stelle(s, 0, 0.5, KABINE.boden); Object.assign(s.aufzug, { y: KABINE.boden, nach: 'boden' });
  assert.equal(naechsterSchritt(s).text, 'Fahr zur dritten Etage: Taste 4'); s.hand = { art: 'traeger', menge: 5 }; assert.equal(naechsterSchritt(s).text, 'Fahr zur dritten Etage: Taste 4');
  fahre(s, 'drei'); lass(s, 20); lauf(s, [0, 1], 0.5);
  const texte = new Set(); let stuecke = 0, i = 0;
  // Schon ziemlich weit: Von jedem Abschnitt fehlt noch etwas
  const vor = () => { const k = spitzeBis(s), ziel = SPITZE_AB + VOLL[k] - STUECK; if (k > 1 && k < 4 && jePfeiler(s).every((n) => n < ziel)) setze(s, ALLE_PFEILER.map(() => ziel)); };
  for (; i < 60 * 400 && !fertig(s); i++) {
    vor(); const n = naechsterSchritt(s), f = s.figur; texte.add(n.text);
    const st = stationHier(s);
    if (!s.hand && n.ziel === 'rad-oben' && st?.schluessel === 'rad-oben') { aktionAn(s, st).tu(s, st, {}); assert.equal(s.hand.menge, 5); continue; }
    const z = s.hand ? zielAmTurm(s) : null;
    if (z && !z.hinauf && erreicht(f, z.teil)) { assert.ok(setzeStueck(s, z.teil)); s.hand = null; stuecke++; laufenLassen(s, DT); continue; }
    const ziel = z ?? { x: M.x - 1.5, z: M.z - 0.5, stock: 0 }, p = spitzeWeg(s, f, ziel).punkte.find((q) => Math.hypot(q.x - f.x, q.z - f.z) > 0.12) ?? ziel;
    laufe(s, p.x - f.x, p.z - f.z, DT, hindernisseUeberall(s)); laufenLassen(s, DT); assert.ok(!f.luft, `fällt: ${JSON.stringify([f.x - M.x, f.y - Y, f.z - M.z])}`);
  }
  assert.ok(fertig(s), JSON.stringify([jePfeiler(s), s.figur, naechsterSchritt(s)])); assert.ok(stuecke >= 14);
  for (const t of ['Geh die Treppe hinauf. Vorsicht, sie hat kein Geländer', 'Kletter die letzte Leiter hinauf', 'Du baust selbst: Nimm Träger am Wasserrad', 'Setz den Fahnenmast ein: Schau auf die weiße Stelle', 'Der Turm steht! Genieß die Aussicht.']) assert.ok(texte.has(t) || naechsterSchritt(s).text === t, `${t} fehlt: ${[...texte]}`);
});

test('Leerer Trog: Der Hinweis sagt, dass man warten muss, und unten läuft die Fabrik weiter', () => {
  const s = amBau(2); s.aufzug.oben.traeger = 0; stelle(s, -1.6, 1.6, Y);
  assert.equal(naechsterSchritt(s).text, 'Warte, bis das Wasserrad Träger bringt');
  stelle(s, 0, 12, 0); assert.ok(!/Warte, bis das Wasserrad/.test(naechsterSchritt(s).text));
  s.aufzug.oben.traeger = 30; assert.ok(naechsterSchritt(s).am && naechsterSchritt(s).ziel === 'rad-oben');
  // Ein einziger reicht. Mit leeren Händen geht es zurück zum Trog, auch von oben
  s.aufzug.oben.traeger = 1; stelle(s, 2.7, 0, Y + STOCK[1].h); s.hand = { art: 'traeger', menge: 1 }; assert.equal(naechsterSchritt(s).ziel, 'turm');
  s.hand = null; const n = naechsterSchritt(s); assert.deepEqual([n.ziel, n.am.hinauf], ['rad-oben', -1]);
  assert.equal(ebeneVon(s).nr, ebeneNr(1, OBERSTE));
});

test('Spielstände: Aus v0.47 geht es weiter, mitten an der Spitze bleibt alles, und eine vergessene Bühne wird beim Laden abgebaut', () => {
  const v47 = ganzeAnlage(16, 2); setze(v47, ALLE_PFEILER.map(() => SPITZE_AB)); v47.aufzug.buehne = Y; laufenLassen(v47, DT);
  const alt = entpacke(JSON.stringify({ ...JSON.parse(packe(v47)), fassung: 29 }));
  assert.deepEqual([alt.ereignisse, imBau(alt), lagerAufBuehne(alt).length, !!alt.aufzug.abgebaut], [[{ typ: 'neu-oben', nr: 5 }, { typ: 'fernrohr-neu' }], [0, 1, 2, 3], 4, false]);
  const s = amBau(3, [5, 0, 10, 0], { hand: null }); s.aufzug.oben.traeger = 77; stelle(s, 1.3, 1.3, Y + STOCK[2].h); offeneTeile(s);
  const t = entpacke(packe(s));
  assert.deepEqual([jePfeiler(t), t.gesetzt.toSorted(), t.figur.y, t.aufzug.abgebaut, t.aufzug.oben.traeger, stockHier(t)], [jePfeiler(s), s.gesetzt.toSorted(), Y + STOCK[2].h, true, 77, 2]);
  // Die Bühne ist noch voll, obwohl die Etage schon steht
  const roh = JSON.parse(packe(v47)); Object.assign(roh, { jePfeiler: ALLE_PFEILER.map(() => SPITZE_AB + VOLL[0]), platziert: 4 * (SPITZE_AB + VOLL[0]), gesetzt: [] });
  const u = entpacke(JSON.stringify(roh)); assert.deepEqual([lagerAufBuehne(u).length, u.baender.some((b) => b.zellen[0][2] === 'buehne'), u.lager.filter((b) => b.art === 'sammel').length, u.arbeiter.every((a) => a.platz === null)], [0, false, 4, true]); lass(u, 1);
  // Alles fertig, und Unsinn: der Mast an der falschen Ecke
  const f = entpacke(JSON.stringify({ ...roh, jePfeiler: GANZ, platziert: 18038 })); assert.ok(fertig(f)); lass(f, 1);
  assert.deepEqual(jePfeiler(entpacke(JSON.stringify({ ...roh, jePfeiler: [4502, 4507, 4502, 4502], platziert: 18013 }))), [4507, 4502, 4502, 4502]);
});
