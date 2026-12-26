// Die erste Etage: An allen vier Pfeilern zugleich, der Boden wächst mit, und oben kommt man von einem zum anderen

import test from 'node:test';
import assert from 'node:assert/strict';
import { laufenLassen, naechsterSchritt, neuesSpiel } from '../src/regeln/spiel.js';
import { alleHindernisse, beginneBau, stelleHin, warumNicht } from '../src/regeln/bauen.js';
import { obenFrei, stelleAmSteg } from '../src/regeln/aufhaengen.js';
import { ebeneVon, grund, holz, laufe, stehtEbene } from '../src/regeln/klettern.js';
import { bisZurBaustelle, erreicht, obenHerum, platzVor, standplaetze, wegBis, zielAmTurm } from '../src/regeln/einsetzen.js';
import { laufweg } from '../src/regeln/monteur.js';
import { entpacke, packe } from '../src/regeln/speichern.js';
import { abschnittVon, fertigeAbschnitte, imBau, istGesetzt, jePfeiler, naechsteTeile, offenBis, offeneTeile, pfeilerFertig, pfeilerHier, setzeEin } from '../src/regeln/turmbau.js';
import { TURM_MITTE, pfeilerBei, spiegle } from '../src/daten/baustelle.js';
import { ARME, EBENEN, ETAGENBODEN, ETAGENSTEG, ETAGE_AB, GERUEST } from '../src/daten/geruest.js';
import { ABSCHNITTE, ALLE_PFEILER, ETAGE, JE_PFEILER, TURMTEILE, pfeilerVon } from '../src/daten/turm.js';

const DT = 1 / 60, FELD = 50, FERTIG = JE_PFEILER + 250;
const fertig = (s) => jePfeiler(s).every((n) => n === FERTIG); // die Etage steht, mehr noch nicht
const spiel = (je = [0, 0, 0, 0], mehr = {}) => { const alle = je.map((n) => JE_PFEILER + n); return Object.assign(neuesSpiel(), { platziert: alle.reduce((a, b) => a + b), jePfeiler: alle, automatik: true, gekauft: ['transport-1', 'plan-kran'], geld: 5000, warBeimHaendler: true, kenntArbeiter: true, streik: { an: false, anteil: 0, wahl: 0, naechster: 20 }, ...mehr }); };
const oben = (s, x, z) => Object.assign(s.figur, { x, z, y: ETAGE.y });
const Y = ETAGE.y, M = TURM_MITTE;
let id = 100;
function haenge(s, p, mehr = {}) {
  const e = GERUEST[ETAGENSTEG(p)], ort = stelleAmSteg(e.nr, 'sammel', (e.aussen.x1 + e.aussen.x2) / 2, e.pfeiler > 1 ? e.aussen.z1 : e.aussen.z2);
  s.lager.unshift({ id: ++id, art: 'sammel', traeger: 0, ...mehr }); assert.ok(beginneBau(s)); assert.ok(stelleHin(s, ort));
  return s.bauten.at(-1);
}

test('Reichen alle vier Pfeiler bis zur ersten Etage, geht es an allen zugleich weiter, vorher an keinem', () => {
  const s = Object.assign(spiel(), { platziert: 4 * JE_PFEILER - 1, jePfeiler: [1500, 1500, 1499, 1500] });
  assert.deepEqual([imBau(s), abschnittVon(s, 3), offenBis(s, 0)], [[2], null, 1500]);
  assert.equal(setzeEin(s, 4 * JE_PFEILER), false, 'die Etage fängt noch keiner an');
  setzeEin(s, offeneTeile(s)[0]);
  assert.deepEqual([imBau(s), pfeilerFertig(s), fertig(s), offenBis(s, 0)], [[0, 1, 2, 3], 4, false, FERTIG]);
  assert.deepEqual(s.ereignisse.filter((e) => /fertig/.test(e.typ)).map((e) => e.typ), ['pfeiler-fertig'], 'die neue Meldung kommt erst mit der Etage');
  for (const p of ALLE_PFEILER) {
    assert.deepEqual([offeneTeile(s, p).length, naechsteTeile(s, p).size, abschnittVon(s, p).name], [FELD, 6, 'Erste Etage, Feld 1']);
    for (const nr of offeneTeile(s, p)) assert.ok(pfeilerVon(nr) === p && ['von', 'bis'].every((w) => pfeilerBei(TURMTEILE[nr][w][0] - (p % 2 ? -1e-6 : 1e-6), TURMTEILE[nr][w][2] + (p > 1 ? -1e-6 : 1e-6)) === p));
  }
  // Jeder an seinem, die anderen bleiben, wie sie sind. Danach ist an diesem Pfeiler Schluss, bis alle so weit sind
  for (let i = 0; i < 250; i++) assert.ok(setzeEin(s, offeneTeile(s, 1).at(-1)));
  assert.deepEqual([jePfeiler(s), imBau(s), offeneTeile(s, 1), fertigeAbschnitte(s)], [[1500, FERTIG, 1500, 1500], [0, 2, 3], [], 105]);
  assert.deepEqual(s.ereignisse.filter((e) => e.typ === 'abschnitt').slice(-5).map((e) => [e.abschnitt.nr, e.praemie]), [[26, 90], [27, 95], [28, 95], [29, 100], [30, 120]]);
  for (const p of [0, 2, 3]) while (jePfeiler(s)[p] < FERTIG) setzeEin(s, offeneTeile(s, p)[0]);
  assert.ok(fertig(s));
  assert.deepEqual(s.ereignisse.filter((e) => e.typ === 'schritt-fertig').map((e) => e.nr), [1], 'genau einmal, wenn alle fertig sind');
  assert.equal(ABSCHNITTE.filter((a) => a.voll <= FERTIG).length, 120);
});

test('Der Boden wächst Feld für Feld mit, am Ende hält ein Seil. Zum Schluss auch in der Mitte, bis auf den Schacht', () => {
  const weite = (n) => { const s = spiel([n, 0, 0, 0]); let x = 13; while (grund(s, x + 0.05, -16, Y + 0.2).y > Y - 0.01) x += 0.05; return x; };
  const w = [0, 50, 100, 150, 200, 250].map(weite);
  assert.ok(Math.abs(w[0] - w[1]) < 0.01, 'das erste Feld liegt noch unter dem Steg');
  for (let i = 2; i < 6; i++) assert.ok(w[i] - w[i - 1] > 0.85 && w[i] - w[i - 1] < 1.4, `${w}`);
  assert.ok(Math.abs(w[5] - M.x) < 0.2, 'bis genau zur Mitte');
  // Zu Fuß bleibt man am Seil stehen, egal wie weit der Boden ist
  for (const n of [0, 100, 150, 200, 250]) {
    const s = spiel([n, 0, 0, 0]); oben(s, 13, -16);
    for (let i = 0; i < 300; i++) laufe(s, 1, 0, DT, alleHindernisse(s));
    assert.ok(s.figur.y === Y && s.figur.x > weite(n) - 0.5, `${n}: ${JSON.stringify(s.figur)}`);
  }
  // Ist einer fertig, liegt ein Bohlensteg zum Nachbarn. Sind es beide, ist überall Boden
  for (const [n, z, drueben] of [[0, -17.7, true], [130, -17.7, true], [200, -17.7, true], [0, -15.5, false], [200, -20.5, false], [250, -15.5, true]]) {
    const s = spiel([250, n, 0, 0]); oben(s, 13, z);
    for (let i = 0; i < 400 && s.figur.x < spiegle(13); i++) laufe(s, 1, 0, DT, alleHindernisse(s));
    assert.ok(s.figur.x >= spiegle(13) === drueben && Math.abs(s.figur.y - Y) < 1e-9, `${n} bei ${z}: ${JSON.stringify(s.figur)}`);
    const zurueck = spiel([n, 250, 0, 0]); oben(zurueck, 13, z);
    for (let i = 0; i < 400 && zurueck.figur.x < spiegle(13); i++) laufe(zurueck, 1, 0, DT, alleHindernisse(zurueck));
    assert.equal(zurueck.figur.x >= spiegle(13), drueben, `andersherum ${n} bei ${z}: ${JSON.stringify(zurueck.figur)}`);
  }
  const s = spiel([250, 250, 0, 0]); oben(s, spiegle(13), -17.7);
  assert.deepEqual([ebeneVon(s).nr, pfeilerHier(s)], [ETAGENSTEG(1), 3], 'jetzt zählt er zum zweiten, zu bauen gibt es am nächsten beim vierten');
  // Alles fertig: rundherum Boden, auch in den Pfeilern. In der Mitte bleiben 2 × 2 frei, vorher 10 × 10
  const alle = spiel([250, 250, 250, 250]);
  for (const [x, z] of [[9.8, -17.8], [M.x, -18], [27, -17.8], [M.x, -35], [10, M.z], [27.4, M.z]]) assert.ok(Math.abs(grund(alle, x, z, Y + 0.2).y - Y) < 0.1, `Boden bei ${x} ${z}`);
  const fast = spiel([250, 250, 249, 250]);
  for (const dx of [-4.8, 0, 4.8]) for (const dz of [-4.8, 0, 4.8]) assert.deepEqual([grund(fast, M.x + dx, M.z + dz, Y + 0.2).y, grund(alle, M.x + dx, M.z + dz, Y + 0.2).y], [0, dx || dz ? Y : 0]);
  // Nirgends eine Lücke zwischen den Stücken, und jeder Rand hat ein Seil
  const boeden = holz(alle).filter((e) => e.y === Y || e.stufe === EBENEN).flatMap((e) => e.flaechen), da = (x, z) => boeden.some((f) => x >= f.x1 && x <= f.x2 && z >= f.z1 && z <= f.z2);
  for (let x = 6; x <= M.x; x += 0.21) for (const z of [-13.9, -14.5, -21.5]) assert.ok(da(x, z), `Lücke bei ${x} ${z}`);
});

test('Jedes Teil der Etage erreicht man vom Boden, der schon liegt. Monteure und Figur laufen denselben Weg', () => {
  const s = spiel();
  s.hand = { art: 'traeger', menge: 1 };
  for (let n = 0; n < 1000; n++) {
    const p = n % 4, e = GERUEST[ETAGENSTEG(p)];
    for (const teil of naechsteTeile(s, p).values()) for (const ort of standplaetze(teil)) {
      const y = GERUEST[ort.ebene].y;
      assert.ok(erreicht({ x: ort.x, z: ort.z, y }, teil), `Teil ${teil} von ${JSON.stringify(ort)}`);
      if (ort.ebene === e.nr) assert.ok(Math.abs(grund(s, ort.x, ort.z, y + 0.2).y - y) < 1e-6, `Teil ${teil}: kein Boden bei ${ort.x} ${ort.z}`);
      if (n % 37) continue;
      const von = { ebene: e.nr, x: e.bahn.x1, z: (e.bahn.z1 + e.bahn.z2) / 2 }, weg = laufweg(s, von, ort), hier = { nr: e.nr, treppe: false };
      for (const q of weg) assert.ok(Math.abs(grund(s, q.x, q.z, q.y + 0.05).y - q.y) < 0.12 || ort.ebene !== e.nr, `in der Luft: ${JSON.stringify(q)}`);
      assert.ok(Math.abs(weg.at(-1).l - wegBis(von, hier, ort, s)) < 2, `${weg.at(-1).l} ${wegBis(von, hier, ort, s)}`);
    }
    oben(s, (e.aussen.x1 + e.aussen.x2) / 2, (e.aussen.z1 + e.aussen.z2) / 2);
    const z = zielAmTurm(s);
    assert.equal(z.pfeiler, p);
    assert.ok(setzeEin(s, z.teil));
  }
  assert.ok(fertig(s));
});

test('Oben herum: Ist die Etage verbunden, geht es über sie zum anderen Pfeiler, sonst über den Boden', () => {
  const von = { ebene: ETAGENSTEG(0), x: 9.5, z: GERUEST[ETAGENSTEG(0)].bahn.z2 }, hier = { nr: von.ebene, treppe: false };
  const platz = (p) => { const { bahn: b } = GERUEST[ETAGENSTEG(p)]; return { ebene: ETAGENSTEG(p), x: (b.x1 + b.x2) / 2, z: b.z1 }; };
  const s = spiel([200, 200, 250, 0]);
  assert.equal(obenHerum(s, von, hier, platz(1))?.etappen.filter((e) => e.gerade).length ?? null, null, 'zum zweiten fehlt noch der Boden');
  assert.ok(wegBis(von, hier, platz(1), s) > 150);
  assert.ok(wegBis(von, hier, platz(2), s) < 40);
  // Schräg gegenüber: über den Nachbarn, der schon verbunden ist, egal auf welcher Seite
  for (const je of [[250, 250, 0, 250], [250, 0, 250, 250], [250, 0, 0, 250], [0, 250, 0, 0], [100, 120, 250, 160], [250, 250, 250, 250]]) {
    const x = spiel(je), w = obenHerum(x, von, hier, platz(3)), weg = laufweg(x, von, platz(3));
    assert.equal(w.etappen.filter((e) => e.gerade).length, 2);
    assert.ok(w.d < 50 && Math.abs(weg.at(-1).l - w.d) < 2 && weg.every((q) => Math.abs(q.y - Y) < 0.01), `${w.d}`);
    for (let i = 1; i < weg.length; i++) for (let k = 0; k <= 10; k++) { const a = weg[i - 1], b = weg[i], px = a.x + (b.x - a.x) * k / 10, pz = a.z + (b.z - a.z) * k / 10; assert.ok(Math.abs(grund(x, px, pz, Y + 0.2).y - Y) < 0.1, `kein Boden bei ${px} ${pz}`); }
  }
  // Von weiter unten lohnt es sich nicht hinauf
  const tief = { ebene: 1, x: 5, z: GERUEST[1].bahn.z2 }, alle = spiel([250, 250, 250, 250]);
  const unten = laufweg(alle, tief, { ebene: ETAGENSTEG(1) - EBENEN + 1, x: 32, z: GERUEST[EBENEN + 1].bahn.z2 });
  assert.ok(unten.some((q) => q.y === 0) && Math.max(...unten.map((q) => q.y)) < 3);
});

test('Hinweise: Ist der eigene Pfeiler fertig, zeigt der Pfeil den kürzeren Weg zum nächsten', () => {
  const s = Object.assign(spiel([0, 0, -900, 0]), { hand: { art: 'traeger', menge: 2 } });
  oben(s, 9.5, -14.3);
  assert.match(naechsterSchritt(s).text, /^Hier ist alles dran: Geh hinunter und hinüber zum dritten Pfeiler$/);
  // An der Etage geht es oben hinüber
  const t = spiel([250, 249, 250, 250], { hand: { art: 'traeger', menge: 2 } });
  oben(t, 9.5, -14.3);
  const z = zielAmTurm(t);
  assert.deepEqual([z.pfeiler, z.drueben, z.etage, z.hinauf], [1, true, true, 0]);
  assert.ok(z.punkt.x > 20 && z.punkt.y > Y, 'der Pfeil steht drüben am Rand des anderen Stegs');
  assert.equal(naechsterSchritt(t).text, 'Hier ist alles dran: Geh oben hinüber zum zweiten Pfeiler');
  // Vom Steg darunter erst hinauf
  Object.assign(t.figur, { x: 9, z: GERUEST[7].bahn.z2, y: GERUEST[7].y });
  assert.equal(naechsterSchritt(t).text, 'Hier ist alles dran: Geh hinauf und oben hinüber zum zweiten Pfeiler');
});

test('Monteure bauen die Etage an ihrem Pfeiler und helfen danach drüben, ohne hinunterzugehen', () => {
  const s = spiel([250, 240, 250, 250]), lager = haenge(s, 0, { traeger: 10 });
  s.arbeiter = [{ id: ++id, beruf: 'monteur', selten: 'standard', name: 'Luc', bart: true, stufe: 3, platz: `baute-${lager.id}`, lernt: null, zurueck: null }];
  assert.ok(bisZurBaustelle(s, lager) < 45);
  let tief = Infinity;
  for (let i = 0; i < 200 * 20 && lager.traeger + (s.arbeiter[0].gang ? 1 : 0); i++) { laufenLassen(s, 0.05); tief = Math.min(tief, s.arbeiter[0].gang?.ort?.y ?? Infinity); }
  assert.deepEqual([jePfeiler(s), lager.traeger], [[FERTIG, FERTIG, FERTIG, FERTIG], 0]);
  assert.ok(tief > Y - 0.05, `war unten: ${tief}`);
});

test('Alte Spielstände: Wer mit allen vier fertig war, baut gleich weiter, und nichts verrutscht', () => {
  const s = spiel([0, 0, 0, 0]), lager = haenge(s, 0, { traeger: 12 }), roh = JSON.parse(packe(s)), alt = (mehr) => entpacke(JSON.stringify({ ...roh, fassung: 19, ...mehr }));
  // Der oberste Steg war vorn schmaler: Was dort hing, rückt mit
  const b = roh.bauten.find((x) => x.id === lager.id); b.z -= 0.45;
  const neu = alt({});
  assert.deepEqual([neu.platziert, jePfeiler(neu), imBau(neu), neu.gesetzt], [6000, [1500, 1500, 1500, 1500], [0, 1, 2, 3], []]);
  const da = neu.bauten.find((x) => x.art === 'sammel' && x.ebene);
  assert.ok(da && Math.abs(da.z - lager.z) < 1e-9 && Math.abs(da.x - lager.x) < 1e-9 && da.traeger === 12, JSON.stringify(neu.lager));
  assert.deepEqual(neu.ereignisse, [{ typ: 'neu-oben', nr: 1 }]);
  assert.deepEqual(entpacke(packe(neu)).ereignisse, [], 'die Nachricht kommt nur einmal');
  assert.ok(istGesetzt(neu, 5999) && !istGesetzt(neu, 6000));
  // Mitten drin: jeder Pfeiler behält seinen Stand
  const mitten = spiel([60, 0, 120, 250]);
  setzeEin(mitten, offeneTeile(mitten, 0).at(-1));
  const wieder = entpacke(packe(mitten));
  assert.deepEqual([jePfeiler(wieder), wieder.gesetzt.toSorted(), wieder.platziert], [[1561, 1500, 1620, 1750], mitten.gesetzt.toSorted(), 6431]);
  // Unsinn: Etage angefangen, obwohl ein Pfeiler fehlt
  assert.deepEqual(jePfeiler(alt({ platziert: 6000, jePfeiler: [1750, 1500, 1500, 1250] })), [1500, 1500, 1500, 1500]);
  assert.deepEqual(jePfeiler(alt({ platziert: 6300, jePfeiler: null })), [1750, 1550, 1500, 1500]);
});

test('Über der Etage kommt kein Kranseil durch, und unter ihr hat kein Mast Platz', () => {
  const s = spiel(), alle = spiel([250, 250, 250, 250]), kran = { id: 1, art: 'kran' };
  assert.ok(obenFrei(s, M.x - 1, -18, 0, 21) && !obenFrei(alle, M.x - 1, -18, 0, 21));
  for (const x of [s, alle]) assert.equal(warumNicht(x, kran, M.x, -18, 0), 'Der Mast braucht nach oben freien Platz');
  assert.equal(warumNicht(alle, kran, M.x, -11, 0), null, 'davor geht es');
  assert.equal(ARME.length, 8);
  for (const a of ARME) assert.ok(ETAGENBODEN.some((e) => e.pfeiler === a.pfeiler) && ARME.some((b) => b.pfeiler === a.nach && b.nach === a.pfeiler && b.laengs === a.laengs));
  assert.equal(ETAGE_AB, FERTIG);
  for (const p of ALLE_PFEILER) assert.ok(stehtEbene(s, ETAGENSTEG(p)) && platzVor({ x: 0, z: 0, dreh: 0, ebene: ETAGENSTEG(p) }).ebene === ETAGENSTEG(p));
});
