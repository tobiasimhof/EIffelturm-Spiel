// Einlagern, verkaufen und am Förderband einrasten

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { formen, neuesSpiel } from '../src/regeln/spiel.js';
import { kaufe, koennen, preisVon } from '../src/regeln/ausbau.js';
import { anderesImLager, erloes, kannEinlagern, lagereEin, tauscheImLager, verkaufe } from '../src/regeln/abgeben.js';
import { beginneBau, brichBauAb, dreheBau, hebeAnlageAuf, hebeAuf, naechstesAusLager, stelleHin, zielOrt } from '../src/regeln/bauen.js';
import { strecken } from '../src/regeln/einrasten.js';
import { entpacke, packe } from '../src/regeln/speichern.js';
import { ANGEBOT } from '../src/daten/angebot.js';
import { JE_PFEILER } from '../src/daten/turm.js';

const reich = () => Object.assign(neuesSpiel(), { geld: 5000, automatik: true, warBeimHaendler: true, gekauft: ['transport-1', 'plan-ruehren', 'plan-walzen', 'plan-kran', 'rinne'] });
const gleich = (a, b) => Math.abs(a - b) < 1e-6;
// Ein gerades Band entlang x auf der Höhe z
const band = (z, von, bis, id = 900, mehr = {}) => ({ id, zellen: Array.from({ length: Math.round((bis - von) * 2) + 1 }, (_, i) => [von + i / 2, z]), ware: [], ...mehr });

test('Verkaufen: genau so viel zurück, wie das letzte Stück gekostet hat, für alles, was man kaufen und hinstellen kann', () => {
  const s = Object.assign(reich(), { platziert: 2 * JE_PFEILER }); // Alles darf man mehrmals kaufen
  for (const w of ANGEBOT.filter((x) => x.bringt)) {
    const vorher = s.geld, preise = [];
    const mal = Math.min(3, w.hoechstens);
    for (let i = 0; i < mal; i++) { preise.push(preisVon(s, w)); assert.ok(kaufe(s, w.id), w.id); }
    for (let i = 0; i < mal; i++) {
      assert.ok(beginneBau(s));
      assert.equal(erloes(s), preise.at(-1 - i), w.id);
      assert.ok(verkaufe(s));
      assert.equal(s.bau, null);
      assert.deepEqual(s.ereignisse.at(-1), { typ: 'verkauft', art: w.bringt, geld: preise.at(-1 - i) });
    }
    assert.equal(s.geld, vorher, `${w.id}: nichts gewonnen und nichts verloren`);
  }
  assert.deepEqual([s.lager.length, s.bauten.length], [0, 1]);
});

test('Verkaufen: die letzte Form und die großen Anlagen gibt man nicht her', () => {
  const s = reich();
  assert.equal(erloes(s), null, 'nichts in der Hand');
  assert.equal(verkaufe(s), false);
  hebeAuf(s, formen(s)[0]);
  assert.deepEqual([erloes(s), verkaufe(s), kannEinlagern(s)], [null, false, true], 'einlagern darf man sie');
  brichBauAb(s);
  hebeAnlageAuf(s, 'ofen');
  assert.deepEqual([erloes(s), kannEinlagern(s), lagereEin(s), verkaufe(s)], [null, false, false, false]);
});

test('Verkaufen: Was darin liegt oder daran hängt, bleibt erhalten', () => {
  const s = reich();
  s.bauten.push({ id: 50, art: 'form', x: 5, z: 3, dreh: 0, zustand: 'fertig', rest: 0 }, { id: 51, art: 'greifarm', x: 6, z: 3, dreh: 0, rest: 0, hand: 'traeger', menge: 2 },
    { id: 52, art: 'sammel', x: 0, z: 4, dreh: 0, traeger: 9 }, { id: 53, art: 'sammel', x: 2, z: 4, dreh: 0, traeger: 4 });
  const verkaufen = (id) => { hebeAuf(s, s.bauten.find((b) => b.id === id)); assert.ok(verkaufe(s)); };
  verkaufen(50);
  assert.equal(s.walzwerk.bloecke, 1, 'der Block liegt am Walzwerk');
  verkaufen(51);
  assert.equal(s.walzwerk.traeger, 2);
  assert.equal(koennen(s).platz, 10);
  verkaufen(52);
  assert.deepEqual([s.bauten.find((b) => b.id === 53).traeger, s.walzwerk.traeger], [10, 5], 'erst in die andere Sammelstation, der Rest ans Walzwerk');
});

test('Einlagern: liegt im Lager mit Inhalt, frisch Gekauftes kommt trotzdem zuerst, und es bleibt gespeichert', () => {
  const s = reich();
  s.bauten.push({ id: 52, art: 'sammel', x: 0, z: 4, dreh: 0, traeger: 9 });
  s.umbau = 0;
  hebeAuf(s, s.bauten.at(-1));
  assert.ok(lagereEin(s));
  assert.equal(s.ereignisse.at(-1).typ, 'eingelagert');
  assert.deepEqual([s.bauten.length, s.lager.length, s.bau], [1, 1, null]);
  assert.deepEqual([s.lager[0].weg, s.lager[0].x, s.lager[0].traeger], [true, undefined, 9]);
  const t = entpacke(packe(s));
  assert.deepEqual([t.lager.length, t.lager[0].weg, t.lager[0].traeger], [1, true, 9]);
  kaufe(s, 'greifarm');
  assert.equal(naechstesAusLager(s).art, 'greifarm', 'das Neue zuerst');
  assert.ok(beginneBau(s));
  assert.equal(kannEinlagern(s), true, 'auch Neues darf man weglegen');
  lagereEin(s);
  // Aus dem Lager genommen: „Doch nicht“ legt es zurück, mehr braucht es nicht
  beginneBau(s);
  assert.equal(kannEinlagern(s), false);
  brichBauAb(s);
  assert.equal(s.lager.every((b) => b.weg), true);
  // Wieder aufgestellt ist es ganz normal da
  while (s.bau?.baute.art !== 'sammel') if (s.bau) tauscheImLager(s); else beginneBau(s);
  assert.ok(stelleHin(s, zielOrt(s, 0, 4)));
  assert.deepEqual([s.bauten.at(-1).traeger, 'weg' in s.bauten.at(-1)], [9, false]);
});

test('Im Lager wechseln: B geht alle Arten durch, dieselbe Art kommt nicht zweimal hintereinander', () => {
  const s = reich();
  for (const id of ['form', 'form', 'greifarm', 'sammel']) kaufe(s, id);
  beginneBau(s);
  const arten = [s.bau.baute.art];
  for (let i = 0; i < 5; i++) { assert.ok(tauscheImLager(s)); arten.push(s.bau.baute.art); }
  assert.deepEqual([...new Set(arten)].sort(), ['form', 'greifarm', 'sammel']);
  assert.ok(arten.every((a, i) => !i || a !== arten[i - 1]), arten.join());
  assert.equal(s.lager.length, 3, 'es geht keins verloren');
  brichBauAb(s);
  // Beim Umstellen gibt es nichts zu wechseln
  hebeAuf(s, formen(s)[0]);
  assert.deepEqual([anderesImLager(s), tauscheImLager(s)], [null, false]);
  brichBauAb(s);
  s.lager = s.lager.filter((b) => b.art === 'form');
  beginneBau(s);
  assert.equal(tauscheImLager(s), false, 'sonst liegt nichts da');
});

test('Förderband in geraden Stücken: jede Ecke trennt', () => {
  const b = { zellen: [[0, 0], [0.5, 0], [1, 0], [1, 0.5], [1, 1]] };
  assert.deepEqual(strecken([b]), [{ achse: 'x', w: 0, von: -0.25, bis: 1.25 }, { achse: 'z', w: 1, von: -0.25, bis: 1.25 }]);
  assert.deepEqual(strecken([{ zellen: [[0, 0]] }]), []);
});

test('Einrasten am Förderband: Formen stehen dicht daran, mit Platz für einen Greifarm oder genau gegenüber', () => {
  const s = reich();
  s.bauten = [];
  s.baender = [band(2, -3, 4)];
  const nimm = (art, dreh = 0) => { s.lager = [{ id: s.naechsteId++, art, ...(art === 'form' ? { zustand: 'leer', rest: 0 } : {}) }]; beginneBau(s); if (dreh) dreheBau(s); };
  const ziel = (x, z) => { const o = zielOrt(s, x, z); assert.ok(o.passt, `${x} ${z}: ${o.warum}`); return o; };
  nimm('form');
  // Dicht am Bandrand (2 + 0,25), halbe Tiefe 0,35. Mit Greifarm dazwischen 0,61 weiter
  assert.ok(gleich(ziel(0.3, 2.75).z, 2.6));
  assert.ok(gleich(ziel(0.3, 3.1).z, 3.21));
  assert.equal(ziel(0.3, 3.1).linien.length, 1, 'eine Linie am Band entlang');
  assert.ok(gleich(ziel(0.3, 0.9).z, 0.79), 'auf der anderen Seite genauso');
  brichBauAb(s);
  nimm('form', 1);
  assert.ok(gleich(ziel(0.3, 3.5).z, 3.61), 'quer gestellt zählt die lange Seite');
  brichBauAb(s);
  // Eine Reihe steht schon, etwas schief zum Band: Gegenüber rastet es im selben Abstand und auf derselben Höhe ein
  for (const x of [-1.47, 0.33]) s.bauten.push({ id: s.naechsteId++, art: 'form', x, z: 0.71, dreh: 0, zustand: 'leer', rest: 0 });
  nimm('form');
  const g = ziel(0.45, 3.2);
  assert.deepEqual([g.x, g.z, g.linien.length], [0.33, 3.29, 2]);
  assert.ok(stelleHin(s, g));
  // Der Abstand der Reihe drüben gilt auch hier, wo gegenüber noch keine steht
  nimm('form');
  const weiter = ziel(2.0, 3.35);
  assert.ok(gleich(weiter.x, 2.13) && gleich(weiter.z, 3.29), JSON.stringify([weiter.x, weiter.z]));
  // Frei bauen schaltet alles aus
  s.freiBauen = true;
  const frei = ziel(2.22, 3.18);
  assert.deepEqual([frei.x, frei.z, frei.linien], [2.2, 3.2, []]);
});

test('Einrasten am Förderband: Greifarme stehen am Bandrand, mitten vor der Form und einander gegenüber', () => {
  const s = reich();
  s.baender = [band(2, -3, 4)];
  s.bauten = [[1, 0.33, 0.79], [2, 0.33, 3.21], [3, -1.47, 3.21]].map(([id, x, z]) => ({ id, art: 'form', x, z, dreh: 0, zustand: 'leer', rest: 0 }));
  const stelle = (x, z) => { s.lager = [{ id: s.naechsteId++, art: 'greifarm' }]; beginneBau(s); const o = zielOrt(s, x, z); assert.ok(o.passt, `${x} ${z}: ${o.warum}`); return o; };
  const a = stelle(0.5, 2.6);
  assert.deepEqual([a.x, a.z], [0.33, 2.5], 'dicht am Band, mitten vor der Form');
  assert.ok(stelleHin(s, a));
  const b = stelle(0.2, 1.4);
  assert.deepEqual([b.x, b.z], [0.33, 1.5], 'genau gegenüber');
  assert.ok(stelleHin(s, b));
  // An einer Gießrinne hat ein Greifarm nichts verloren, eine Form schon
  s.baender = [band(2, -3, 4, 900, { rinne: true })];
  const c = stelle(-1.4, 2.65);
  assert.ok(c.z > 2.4 && !c.linien.some(([v, w]) => gleich(v[0], -3.25) && gleich(w[0], 4.25)));
  s.freiBauen = true;
  assert.deepEqual([zielOrt(s, -1.62, 2.52).x, zielOrt(s, -1.62, 2.52).z], [-1.6, 2.5], 'frei gebaut, solange er dort etwas erreicht');
});
