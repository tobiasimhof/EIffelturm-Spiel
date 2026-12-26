// Jeder Monteur auf der Hebebühne hat seinen eigenen Pfeiler, und es gibt höchstens vier

import test from 'node:test';
import assert from 'node:assert/strict';
import { laufenLassen, neuesSpiel } from '../src/regeln/spiel.js';
import { arbeiterNr, besetzung, freiePlaetze, genugDavon, leistbar, neueLeute, nimmMit, preisFuer, stelleEin, vollerPreis } from '../src/regeln/arbeiter.js';
import { brichBauAb, hebeAuf, stelleHin, zielOrtOben } from '../src/regeln/bauen.js';
import { verteile } from '../src/regeln/monteur.js';
import { entpacke, packe } from '../src/regeln/speichern.js';
import { jePfeiler } from '../src/regeln/turmbau.js';
import { MONTEUR } from '../src/daten/arbeiter.js';
import { TURM_MITTE as M, pfeilerBei } from '../src/daten/baustelle.js';
import { ALLE_PFEILER } from '../src/daten/turm.js';
import { AB, DT, haenge, oben, setze, spiel, stelle, stelleAuf, stufe } from './oben.js';

let id = 700;
const monteur = (b, mehr = {}) => ({ id: ++id, beruf: 'monteur', selten: 'standard', stufe: 1, name: `M${id}`, bart: true, platz: b && `baute-${b.id}`, lernt: null, zurueck: null, ...mehr });
const ruhig = (s) => { s.streik.anteil = 0; s.streik.an = false; for (const a of s.arbeiter) delete a.streik; };
const lauf = (s, sek, voll = []) => { for (let t = 0; t < sek; t += 0.1) { for (const b of voll) b.traeger = 20; laufenLassen(s, 0.1); ruhig(s); s.ereignisse.length = 0; } };

test('Egal wo die vier Stationen stehen: Jeder Monteur baut an einem anderen Pfeiler', () => {
  for (const orte of [[[-1.2, 7.6], [1.2, 7.6], [-1.2, 6], [1.2, 6]], [[-7.6, 0.8], [-5.6, 0.8], [-1.2, 7.6], [-1.2, 5.4]], [[-7.6, 0.4], [7.6, 0.4], [-5.4, 0.4], [5.4, 0.4]], [[1.2, -7.6], [1.2, -5.4], [7.6, -0.8], [5.4, -0.8]]]) {
    const s = oben(10), lager = orte.map(([x, z]) => stelleAuf(s, x, z, 0, 10)); s.arbeiter = lager.map((b) => monteur(b));
    const wo = JSON.stringify(orte), vorher = jePfeiler(s); verteile(s);
    assert.deepEqual(s.arbeiter.map((a) => a.pfeiler).sort(), ALLE_PFEILER, wo);
    const wahl = s.arbeiter.map((a) => a.pfeiler); lauf(s, 90, lager);
    assert.deepEqual(s.arbeiter.map((a) => a.pfeiler), wahl, 'und dabei bleibt es');
    assert.ok(jePfeiler(s).every((n, p) => n > vorher[p] + 2), `${wo}: ${jePfeiler(s).map((n, p) => n - vorher[p])}`);
  }
});

test('Zuerst der nächste Pfeiler. Ist er schon besetzt, der nächste freie', () => {
  const s = oben(10), a = stelleAuf(s, -7.6, 0.8, 0, 5), b = stelleAuf(s, -5.4, 0.8, 0, 5); s.arbeiter = [monteur(a)];
  verteile(s); assert.equal(s.arbeiter[0].pfeiler, 0);
  // Links vorn ist besetzt, also links hinten: Der liegt näher als die beiden rechts
  s.arbeiter.push(monteur(b)); verteile(s); assert.deepEqual(s.arbeiter.map((x) => x.pfeiler), [0, 2]);
  // Wer schon baut, behält seinen, auch wenn ein anderer jetzt näher dran wäre, und auch nach dem Laden
  s.arbeiter = [s.arbeiter[1], s.arbeiter[0]]; verteile(s); assert.deepEqual(s.arbeiter.map((x) => x.pfeiler), [2, 0]);
  const t = entpacke(packe(s)); verteile(t); assert.deepEqual(t.arbeiter.map((x) => x.pfeiler), [2, 0]);
  // Steht seine Station woanders, sucht er neu
  assert.ok(hebeAuf(s, a)); verteile(s); lauf(s, 0.2); assert.equal(s.arbeiter[1].pfeiler, undefined);
  stelle(s, 3, 3, s.aufzug.buehne); s.bau.dreh = 0; const ort = zielOrtOben(s, M.x + 1.2, M.z + 7.6); assert.ok(ort.passt); assert.ok(stelleHin(s, ort));
  verteile(s); assert.deepEqual(s.arbeiter.map((x) => x.pfeiler), [2, 1]);
  // Nimmt man ihn mit, ist sein Pfeiler wieder frei
  s.hand = null; assert.ok(nimmMit(s, s.arbeiter[0].id)); assert.equal(s.arbeiter[0].pfeiler, undefined); brichBauAb(s);
});

test('Weniger als vier: Bleibt ein Pfeiler ohne Monteur zu weit zurück, baut dort einer weiter. So steigt die Bühne trotzdem', () => {
  const s = oben(10), lager = [[-1.2, 7.6], [1.2, 7.6]].map(([x, z]) => stelleAuf(s, x, z, 0, 10)); s.arbeiter = lager.map((b) => monteur(b, { stufe: 5, selten: 'mythisch' }));
  const war = new Set();
  for (let i = 0; i < 90 && s.aufzug.buehne < 25; i++) { lauf(s, 30, lager); for (const a of s.arbeiter) war.add(a.pfeiler); const je = jePfeiler(s); assert.ok(Math.max(...je) - Math.min(...je) < MONTEUR.zurueck + 25, `${je}`); }
  assert.ok(s.aufzug.buehne > 25, 'Ebene 11'); assert.deepEqual([...war].sort(), ALLE_PFEILER);
  // Ist ein Pfeiler fertig, hilft sein Monteur bei den anderen
  const t = oben(14), dort = [[-1.2, 7.6], [1.2, 7.6], [-1.2, -7.6], [1.2, -7.6]].map(([x, z]) => stelleAuf(t, x, z, 0, 10)); t.arbeiter = dort.map((b) => monteur(b));
  setze(t, [1000, stufe(14), stufe(14), stufe(14)].map((n) => AB + n)); lauf(t, 40, dort);
  assert.ok(t.arbeiter.every((a) => a.pfeiler > 0) && jePfeiler(t).slice(1).every((n) => n > AB + stufe(14)));
});

test('An einem Steg oder am Boden bleibt er an diesem Pfeiler. Der zählt dann als besetzt', () => {
  const s = oben(10), hoch = haenge(s, 0, 10), auf = stelleAuf(s, -7.6, 0.8, 0, 10); s.arbeiter = [monteur(auf), monteur(hoch)];
  verteile(s); verteile(s); assert.deepEqual(s.arbeiter.map((a) => a.pfeiler), [2, 0]);
  const t = Object.assign(neuesSpiel(), { platziert: 600 }); t.bauten.push({ id: 90, art: 'sammel', x: 6, z: -5, dreh: 0, traeger: 5 }, { id: 91, art: 'sammel', x: 8, z: -5, dreh: 0, traeger: 5 });
  t.arbeiter = [monteur({ id: 90 }), monteur({ id: 91 })]; verteile(t); assert.deepEqual(t.arbeiter.map((a) => a.pfeiler), [0, 0], 'am ersten Pfeiler bauen beide zusammen');
});

test('Höchstens vier Monteure: Dann steht keiner mehr im Angebot, und einstellen geht nicht', () => {
  const s = spiel(0, { geld: 9000 }); s.bauten.push(...[0, 1, 2, 3, 4, 5].map((i) => ({ id: 80 + i, art: 'sammel', x: 6 + i * 2, z: 4, dreh: 0, traeger: 0 })));
  s.markt = { rest: 99, leute: [0, 1, 2].map(() => ({ beruf: 'monteur', selten: 'super', name: 'Luc', bart: true })) };
  s.arbeiter = [1, 2, 3].map((i) => monteur(s.bauten.find((b) => b.id === 80 + i)));
  const zeile = () => besetzung(s).find((b) => b.beruf === 'monteur');
  assert.deepEqual([genugDavon(s, 'monteur'), zeile().alle, zeile().frei, freiePlaetze(s, 'monteur').length, leistbar(s)], [false, 4, 1, 3, true]);
  assert.ok(stelleEin(s, 0) !== null); const geld = s.geld;
  assert.deepEqual([stelleEin(s, 1), s.geld, s.arbeiter.length, genugDavon(s, 'monteur'), leistbar(s)], [null, geld, 4, true, false]);
  for (let i = 0; i < 300; i++) assert.ok(neueLeute(s).every((l) => l.beruf !== 'monteur'));
  assert.ok(arbeiterNr(s, s.arbeiter[3].id) && preisFuer(s, s.markt.leute[1]) > 0);
});

test('Wer in einem älteren Spielstand mehr hat, behält die besten vier und bekommt für die anderen den vollen Preis zurück', () => {
  const s = oben(10); s.geld = 100; const lager = [[-1.2, 7.6], [1.2, 7.6], [-1.2, -7.6]].map(([x, z]) => stelleAuf(s, x, z, 0, 4));
  s.arbeiter = [monteur(lager[0], { selten: 'standard', stufe: 1 }), monteur(lager[1], { selten: 'mythisch', stufe: 5 }), monteur(null, { selten: 'premium', stufe: 1 }), monteur(lager[2], { selten: 'super', stufe: 4 }), monteur(null, { selten: 'super', stufe: 3 }), monteur(null, { selten: 'premium', stufe: 3 })];
  const t = entpacke(packe(s));
  assert.deepEqual(t.arbeiter.map((a) => `${a.selten} ${a.stufe}`).sort(), ['mythisch 5', 'premium 3', 'super 3', 'super 4']);
  const gab = vollerPreis(s.arbeiter[0]) + vollerPreis(s.arbeiter[2]); assert.equal(t.geld, 100 + gab);
  assert.deepEqual(t.ereignisse.filter((e) => e.typ === 'monteure-weg'), [{ typ: 'monteure-weg', zahl: 2, geld: gab }]);
  assert.deepEqual(entpacke(packe(t)).ereignisse, []); laufenLassen(t, DT);
  assert.ok(pfeilerBei(lager[0].x, lager[0].z) === 0);
});
