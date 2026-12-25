// Bandbrücken: über Bänder und Gießrinnen hinweg, unter Brücken durch, aufheben und speichern

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { laufenLassen, neuesSpiel } from '../src/regeln/spiel.js';
import { anschlussVon, bandAnfang, bandHier, bandHinweise, bandText, bandWeg, bandZelle, beginneBand, hebeBandAuf, legeBand, nimmZurueck, setzeAnfang, unterwegs, wegeVonArm } from '../src/regeln/transport.js';
import { lagen, teil, uebergaenge } from '../src/regeln/bruecke.js';
import { netz } from '../src/regeln/netz.js';
import { zellenPruefer } from '../src/regeln/bauen.js';
import { inhaltVon, werke } from '../src/regeln/werke.js';
import { entpacke, packe } from '../src/regeln/speichern.js';
import { BRUECKE } from '../src/daten/werte.js';
import { JE_PFEILER } from '../src/daten/turm.js';

const ALLES = ['ofen-2', 'ofen-3', 'ofen-4', 'ofen-5', 'ofen-6', 'plan-ruehren', 'plan-walzen', 'transport-1', 'rinne', 'lager-1', 'lager-2', 'band-1', 'schlag-5', 'platz-1', 'platz-2', 'platz-3'];
let id = 1;
const lager = (x, z) => ({ id: ++id, art: 'sammel', x, z, dreh: 0, traeger: 0 });
const arm = (x, z) => ({ id: ++id, art: 'greifarm', x, z, dreh: 0 });
const form = (x, z) => ({ id: ++id, art: 'form', x, z, dreh: 0, zustand: 'leer', rest: 0 });
const ofen = (x, z) => ({ id: ++id, art: 'ofen', x, z, dreh: 0, erz: 0, kohle: 0, fluessig: 0, schmilzt: 0, rest: 0 });
function spiel(bauten = [], anlagen = {}) {
  const s = Object.assign(neuesSpiel(), { platziert: 2 * JE_PFEILER, automatik: true, geld: 5000, warBeimHaendler: true, kenntArbeiter: true, mitArbeitern: true, naechsteId: 1000, gekauft: [...ALLES], bauten: [...bauten, form(12, 4.5)] }); // eine Form hat man immer, sonst gilt der Spielstand als kaputt
  Object.assign(s.figur, { x: 13, z: 5.8 });
  s.anlagen = { werkzeuge: { x: 12, z: -10, dreh: 0 }, upgrades: { x: 16, z: -10, dreh: 0 }, ...anlagen };
  return s;
}
function zieh(s, von, ...bis) {
  assert.ok(beginneBand(s, von.length === 3));
  setzeAnfang(s, bandAnfang(s, von[0], von[1]));
  for (const p of bis) if (s.bandbau) assert.ok(legeBand(s, s.bandbau.von, bandZelle(s, ...p, true), true), `bis ${p}`);
  s.bandbau = null;
  return s.baender.at(-1);
}
const RINNE = 'rinne';
const weg = (s, von, bis) => { beginneBand(s); setzeAnfang(s, bandAnfang(s, ...von)); const w = bandWeg(s, s.bandbau.von, bis, s.bandbau.band); s.bandbau = null; return w; };
const lauf = (s, sek, nebenbei = () => {}) => { for (let t = 0; t < sek; t += 0.05) { laufenLassen(s, 0.05); s.ereignisse.length = 0; s.streik.an = false; nebenbei(); } };
// Was immer gelten muss: je Stelle höchstens eins unten und eins oben, Auffahrten liegen frei und gerade, und die Höhe stimmt
function pruefe(s) {
  const zahl = new Map();
  for (const b of s.baender) b.zellen.forEach((c, i) => {
    const t = teil(b, i), hier = zahl.get(`${c}`) ?? zahl.set(`${c}`, { oben: 0, unten: 0, auffahrt: 0 }).get(`${c}`);
    hier[t === 'oben' ? 'oben' : 'unten']++;
    if (t === 'hinauf' || t === 'hinunter') hier.auffahrt++;
    if (t && i > 0 && i < b.zellen.length - 1) assert.deepEqual([b.zellen[i - 1][0] + b.zellen[i + 1][0], b.zellen[i - 1][1] + b.zellen[i + 1][1]], [2 * c[0], 2 * c[1]], 'auf einer Brücke geht es geradeaus');
    if (t === 'oben') assert.ok(i > 0 && i < b.zellen.length - 1 && !b.rinne, 'eine Brücke hat zwei Enden');
  });
  for (const [c, h] of zahl) assert.ok(h.unten <= 1 && h.oben <= 1 && !(h.auffahrt && h.oben), `${c}: ${JSON.stringify(h)}`);
  // Von einer Brücke zweigt nichts ab, und nichts mündet hinein
  for (const b of s.baender) {
    if (b.rinne) continue;
    const { vor, nach, seitlich } = anschlussVon(s, b);
    for (const c of [b.ab && vor, seitlich && nach]) if (c) for (const o of s.baender) o.zellen.forEach((d, i) => assert.ok(`${d}` !== `${c}` || !teil(o, i) || (teil(o, i) === 'oben' && lagen(s).get(`${c[0] * 2},${c[1] * 2}`)?.unten), 'kein Abzweig auf einer Brücke'));
  }
}

test('Ein Band über das andere ziehen: Es entsteht eine Brücke, und beide bringen ihre Träger ans Ziel', () => {
  const rechts = lager(9, -1.25), unten = lager(6.5, 2.75), s = spiel([arm(3.95, -1.5), rechts, unten]);
  zieh(s, [4.5, -1.5], [8, -1.5]);
  const quer = weg(s, [6, -3.5], [6, 0.5]);
  assert.deepEqual([quer.geht, quer.zellen.length, quer.hoch, quer.preis], [true, 9, [4], 9], 'jedes Stück kostet gleich viel');
  const s2 = s, geld = s2.geld;
  beginneBand(s2); setzeAnfang(s2, bandAnfang(s2, 6, -3.5));
  assert.match(bandText(s2, [6, 0.5], bandWeg(s2, s2.bandbau.von, [6, 0.5])), /mit Brücke$/);
  assert.match(bandText(s2, [6, -2], bandWeg(s2, s2.bandbau.von, [6, -2])), /Zeig dahinter, dann gibt es eine Brücke/);
  s2.bandbau = null;
  const band = zieh(s2, [6, -3.5], [6, 0.5]);
  assert.deepEqual([band.hoch, geld - s2.geld, teil(band, 3), teil(band, 4), teil(band, 5), teil(band, 6)], [[4], 9, 'hinauf', 'oben', 'hinunter', null]);
  pruefe(s2);
  // Was oben fährt, bleibt oben, was unten fährt, unten
  Object.assign(band, { ware: [{ art: 'traeger', ort: 0 }] });
  lauf(s2, 60, () => { s2.walzwerk.traeger = 10; });
  assert.ok(rechts.traeger > 10 && unten.traeger === 0 && band.ware.length === 1 && band.ware[0].ort > 7.99, JSON.stringify([rechts.traeger, unten.traeger, band.ware]));
});

test('Klick für Klick: erst bis vor das andere Band, dann dahinter. Letztes Stück zurück nimmt die ganze Brücke mit', () => {
  const s = spiel();
  zieh(s, [4, 0], [8, 0]);
  beginneBand(s); setzeAnfang(s, bandAnfang(s, 6, -2));
  assert.ok(legeBand(s, s.bandbau.von, [6, -0.5]));
  const { band } = s.bandbau;
  assert.ok(legeBand(s, s.bandbau.von, [6, 0.5]));
  assert.deepEqual([band.zellen.at(-1), band.hoch], [[6, 0.5], [4]]);
  assert.equal(bandWeg(s, s.bandbau.von, [6.5, 0.5], band).zellen.length > 2, true, 'am Fuß der Brücke geht es erst geradeaus');
  assert.ok(legeBand(s, s.bandbau.von, [6.5, 1]));
  assert.deepEqual(band.zellen.slice(-3), [[6, 0.5], [6, 1], [6.5, 1]]);
  pruefe(s);
  nimmZurueck(s); nimmZurueck(s);
  assert.deepEqual([band.zellen.length, band.hoch], [6, [4]]);
  const geld = s.geld;
  nimmZurueck(s);
  assert.deepEqual([band.zellen.length, band.hoch, s.geld - geld], [4, [], 2], 'keine halbe Brücke');
  s.bandbau = null;
  pruefe(s);
});

test('Über mehrere Bänder nebeneinander, auch mit einer Lücke. Zu breit geht nicht, und um ein kurzes Hindernis läuft es herum', () => {
  const s = spiel();
  for (const z of [0, 0.5, 1.5]) zieh(s, [3, z], [9, z]);
  const w = weg(s, [6, -2], [6, 3]);
  assert.deepEqual([w.hoch, w.zellen.length], [[4, 5, 6, 7], 11]);
  zieh(s, [6, -2], [6, 3]);
  pruefe(s);
  const breit = spiel();
  for (let i = 0; i <= BRUECKE.lang; i++) zieh(breit, [3, i / 2], [9, i / 2]);
  assert.deepEqual(weg(breit, [6, -2], [6, 4]).hoch, [], 'außen herum');
  const kurz = spiel();
  zieh(kurz, [6, 0], [7, 0]);
  assert.deepEqual(weg(kurz, [6, -1], [6, 1]).hoch, [], 'am Ende eines Bands geht es vorbei');
});

test('Keine Brücke über Ecken, Abzweige, Enden und andere Brücken. Auf einer Brücke zweigt nichts ab', () => {
  const s = spiel();
  zieh(s, [4, 0], [8, 0]); // gerade
  zieh(s, [6, 0], [6, 2]); // zweigt ab
  for (const x of [4, 6, 8]) assert.ok(!weg(s, [x, -2], [x === 6 ? 5.5 : x, 1]).zellen.some((c) => c[0] === x && c[1] === 0), `bei ${x}`);
  const band = zieh(s, [7, -2], [7, 2]);
  assert.deepEqual(band.hoch, [4]);
  // Zeigt man auf die Brücke, zweigt man davor ab. Aufheben kann man sie nur ganz
  beginneBand(s);
  for (const z of [-0.5, 0, 0.5]) assert.deepEqual(bandAnfang(s, 7, z).zelle, [7, -1], `${z}`);
  s.bandbau = null;
  assert.deepEqual([bandHier(s, [7, 0], 0).band === band, bandHier(s, [7, 0], 0).nr, bandHier(s, [7, 0.5], 0).nr, bandHier(s, [7, 1], 0).nr], [true, 4, 4, 6]);
  // Ein drittes Band führt nicht über die Brücke, aber unter ihr liegt schon eins: Es muss daneben hinüber
  const drittes = weg(s, [7.5, -2], [7.5, 2]);
  assert.deepEqual([drittes.geht, drittes.hoch], [true, [4]]);
  assert.ok(!weg(s, [4, 0.5], [9, 0.5]).zellen.some((c) => c[0] === 7 && Math.abs(c[1]) <= 0.5));
  pruefe(s);
});

test('Das Band darunter aufheben: Die Brücke bleibt stehen, und ein neues passt wieder darunter durch', () => {
  const s = spiel(), unten = zieh(s, [4, 0], [8, 0]), oben = zieh(s, [6, -2], [6, 2]);
  const geld = s.geld;
  assert.ok(hebeBandAuf(s, unten));
  assert.deepEqual([s.geld - geld, oben.hoch, s.baender.length], [9, [4], 1]);
  const neu = weg(s, [4, 0], [8, 0]);
  assert.deepEqual([neu.zellen.length, neu.hoch, neu.heben], [9, [], []]);
  zieh(s, [4, 0], [8, 0]);
  pruefe(s);
  assert.ok(hebeBandAuf(s, oben, 4));
  assert.deepEqual([oben.zellen.length, oben.hoch], [4, []]);
  pruefe(s);
});

test('Gießrinnen: Ein Band führt darüber. Liegt das Band schon da, hebt es sich über die neue Rinne', () => {
  for (const zuerst of ['rinne', 'band']) {
    const a = form(-0.9, 1.2), s = spiel([a]);
    s.ofen.fluessig = 3;
    const legeRinne = () => zieh(s, [-3, 0, RINNE], [0, 0]), legeDasBand = () => zieh(s, [-2, -4], [-2, 3]);
    a.x = -0.5; a.z = 0.85;
    let band;
    if (zuerst === 'rinne') { legeRinne(); band = legeDasBand(); } else { band = legeDasBand(); legeRinne(); }
    assert.deepEqual([band.hoch, band.zellen.length], [[8], 15], zuerst);
    pruefe(s);
    band.ware = [{ art: 'erz', ort: 0 }];
    lauf(s, 8);
    assert.ok(a.zustand !== 'leer', `${zuerst}: Das Eisen kommt unten an`);
    assert.ok(band.ware[0].ort > 13.99, `${zuerst}: Das Erz kommt oben hinüber`);
  }
  // Eine Rinne führt nie über ein Band. Wo es sich nicht heben lässt, geht sie außen herum
  const s = spiel();
  zieh(s, [-2, -0.5], [-2, 0.5]);
  assert.ok(!weg(s, [-1, 0], [0, 0]).hoch.length);
  const rinne = zieh(s, [-3, 0, RINNE], [-1, 0]);
  assert.ok(!rinne.hoch && !s.baender[0].hoch && !rinne.zellen.some((c) => c[0] === -2 && Math.abs(c[1]) <= 0.5));
});

// Erz und Kohle auf eigenen Bändern: Die Kohle führt vor jedem Ofen über das Erz
function getrennt() {
  const Zz = [-4.25, -1.25, 1.75, 4.75];
  const s = spiel([{ id: 5, art: 'ruehrmaschine', x: -5.01, z: -0.75, dreh: 0, nr: 0 }, ...Zz.filter((z) => z !== -1.25).map((z) => ofen(-3.75, z))], { ofen: { x: -3.75, z: -1.25, dreh: 0 }, erz: { x: -7.75, z: -9.5, dreh: 0 }, kohle: { x: -9.25, z: -6.25, dreh: 0 } });
  zieh(s, [-5.5, -10], [-5.5, 4.5], [-5, 4.5]);
  for (const z of Zz.slice(0, -1)) zieh(s, [-5.5, z - 0.25], [-5, z - 0.25]);
  zieh(s, [-7, -7], [-7, 3.5], [-3.5, 3.5]);
  for (const z of Zz.slice(0, -1)) zieh(s, [-7, z - 1.25], [-3.5, z - 1.25]);
  s.bauten.push(arm(-6.05, -10), arm(-6.05, -9), arm(-7.55, -7), arm(-7.55, -6));
  s.umbau++;
  return s;
}
test('Vier Öfen mit getrennten Bändern für Erz und Kohle: mit Brücken kurze Wege, und alle bekommen gleich viel', () => {
  const s = getrennt();
  assert.deepEqual([s.baender.filter((b) => b.hoch?.length).length, bandHinweise(s)], [4, []]);
  assert.ok(s.baender.reduce((n, b) => n + b.zellen.length, 0) < 90);
  pruefe(s);
  const oefen = werke(s, 'ofen'), eisen = oefen.map(() => 0);
  lauf(s, 60);
  lauf(s, 180, () => oefen.forEach((o, i) => { eisen[i] += inhaltVon(s, o).fluessig; inhaltVon(s, o).fluessig = 0; }));
  assert.ok(Math.min(...eisen) >= 32 && Math.max(...eisen) - Math.min(...eisen) <= 16, `${eisen}`);
});

test('Speichern: Brücken bleiben, was darauf fährt auch, und Unsinn schadet nicht', () => {
  const s = getrennt();
  lauf(s, 40);
  const da = unterwegs(s), neu = entpacke(packe(s));
  assert.deepEqual(neu.baender.map((b) => [b.zellen, b.hoch ?? []]), s.baender.map((b) => [b.zellen, b.hoch ?? []]));
  assert.deepEqual([unterwegs(neu).erz, unterwegs(neu).kohle, bandHinweise(neu)], [da.erz, da.kohle, []]);
  pruefe(neu);
  for (const hoch of ['viel', [0], [99], [1.5], [-1, 2], [null], {}, [2, 4], [6]]) {
    const roh = JSON.parse(packe(s));
    const b = (roh.stand ?? roh).baender.find((o) => o.hoch?.length === 1 && o.zellen.length === 7);
    b.hoch = hoch;
    const wieder = entpacke(JSON.stringify(roh));
    assert.ok(wieder && wieder.baender.length === s.baender.length, JSON.stringify(hoch));
    lauf(wieder, 2);
  }
});

test('Kreuz und quer mit Brücken: Bei 16 zufälligen Netzen geht nichts verloren, nichts hängt in der Luft, und am Ende kommt alles an', () => {
  let zufall = 7, bruecken = 0, darunter = 0;
  const wuerfel = (n) => { zufall = (zufall * 1103515245 + 12345) % 2147483648; return Math.floor(zufall / 7) % n; };
  for (let runde = 0; runde < 16; runde++) {
    const s = spiel([arm(3.95, -1.5), ...[[9, -1.25], [6.5, 2.75], [3, 2.75], [10, 1.75]].slice(0, 1 + wuerfel(4)).map(([x, z]) => lager(x, z))]);
    s.walzwerk.traeger = 60;
    const gesamt = () => s.walzwerk.traeger + unterwegs(s).traeger + s.bauten.reduce((n, b) => n + (b.traeger ?? 0), 0);
    for (let i = 0; i < 25; i++) {
      const rinne = wuerfel(4) === 0, geld = s.geld + s.baender.reduce((n, b) => n + b.zellen.length * (b.rinne ? 2 : 1), 0);
      beginneBand(s, rinne);
      const auf = s.baender[wuerfel(s.baender.length || 1)], von = rinne && wuerfel(2) ? [-3, 0] : auf && wuerfel(3) ? auf.zellen[wuerfel(auf.zellen.length)] : [-1 + wuerfel(24) / 2, -4 + wuerfel(16) / 2];
      setzeAnfang(s, bandAnfang(s, ...von));
      for (let k = 0; k < 1 + wuerfel(3) && s.bandbau?.von; k++) {
        const ziel = wuerfel(3) === 0 ? s.bauten[1 + wuerfel(s.bauten.length - 2)] : { x: -1 + wuerfel(26) / 2, z: -4 + wuerfel(18) / 2 }, bis = bandZelle(s, ziel.x, ziel.z, true);
        if (bis) legeBand(s, s.bandbau.von, bis, wuerfel(2) > 0);
      }
      if (s.bandbau && wuerfel(4) === 0) nimmZurueck(s);
      s.bandbau = null;
      if (s.baender.length && wuerfel(5) === 0) { const b = s.baender[wuerfel(s.baender.length)]; hebeBandAuf(s, b, wuerfel(2) * wuerfel(b.zellen.length)); }
      pruefe(s);
      assert.equal(s.geld + s.baender.reduce((n, b) => n + b.zellen.length * (b.rinne ? 2 : 1), 0), geld, 'das Geld stimmt');
      for (let t = 0; t < 3; t += 0.1) { laufenLassen(s, 0.1); s.ereignisse.length = 0; }
      assert.equal(gesamt(), 60, `Runde ${runde}, Schritt ${i}`);
    }
    bruecken += s.baender.reduce((n, b) => n + (b.hoch?.length ? 1 : 0), 0);
    darunter += [...lagen(s).values()].filter((o) => o.oben && o.unten).length;
    const neu = entpacke(packe(s));
    assert.deepEqual(neu.baender.map((b) => [b.zellen, b.hoch ?? []]), s.baender.map((b) => [b.zellen, b.hoch ?? []]), 'gespeichert wie gebaut');
    if (wegeVonArm(s, s.bauten[0]).length) { for (let t = 0; t < 200; t += 0.1) { laufenLassen(s, 0.1); s.ereignisse.length = 0; } assert.equal(s.walzwerk.traeger, 0, `Runde ${runde}`); }
  }
  assert.ok(bruecken > 15 && darunter > 15, `${bruecken} Bänder mit Brücken, ${darunter} Kreuzungen`);
});

test('Spielstände bis v0.13.0: Auch nach dem Umzug liegen nie zwei Bänder am Boden übereinander', () => {
  let zufall = 5, baender = 0;
  const wuerfel = (n) => { zufall = (zufall * 1103515245 + 12345) % 2147483648; return Math.floor(zufall / 7) % n; };
  const stelle = () => [-6 + wuerfel(28) / 2, -5 + wuerfel(20) / 2];
  for (let runde = 0; runde < 100; runde++) {
    const s = Object.assign(neuesSpiel(), { gekauft: ['transport-1', 'lager-1'], automatik: true, platziert: 300, geld: 50, naechsteId: 400 }), belegt = new Set();
    for (let i = 0; i < 6; i++) { const [x, z] = stelle(); s.bauten.push({ id: 200 + i, art: 'greifarm', x, z, dreh: 0 }); }
    for (let i = 0; i < 7; i++) {
      let c = stelle();
      const zellen = [], [dx, dz] = [[0.5, 0], [0, 0.5], [-0.5, 0], [0, -0.5]][wuerfel(4)];
      for (let n = 3 + wuerfel(9); n > 0 && !belegt.has(`${c}`); n--) { belegt.add(`${c}`); zellen.push(c); c = [c[0] + dx, c[1] + dz]; }
      if (zellen.length) s.baender.push({ id: 300 + i, zellen, ware: [] });
    }
    const roh = JSON.parse(packe(s));
    delete (roh.stand ?? roh).anlagen;
    const neu = entpacke(JSON.stringify(roh));
    baender += neu.baender.length;
    pruefe(neu);
  }
  assert.ok(baender > 300, `${baender}`);
});

test('Direkt neben dem anderen Band anfangen: Schon das erste Stück ist die Auffahrt', () => {
  const oben = { id: 3, art: 'sammel', x: 6.5, z: -1.75, dreh: 0, traeger: 5 }, unten = lager(6.5, 1.25), s = spiel([arm(6.5, -1.05), oben, unten]);
  zieh(s, [3, 0], [9, 0]);
  const quer = weg(s, [6.5, -0.5], [6.5, 0.5]);
  assert.deepEqual([quer.geht, quer.zellen, quer.hoch, quer.preis], [true, [[6.5, -0.5], [6.5, 0], [6.5, 0.5]], [1], 3]);
  const band = zieh(s, [6.5, -0.5], [6.5, 0.5]);
  assert.deepEqual([band.hoch, teil(band, 0), teil(band, 1), teil(band, 2)], [[1], 'hinauf', 'oben', 'hinunter']);
  pruefe(s);
  // Der Greifarm legt gleich auf die Auffahrt, und es kommt drüben an
  lauf(s, 40);
  assert.deepEqual([oben.traeger, unten.traeger], [0, 5]);
  assert.deepEqual(entpacke(packe(s)).baender[1].hoch, [1], 'gespeichert bleibt es so');
  // Ein Abzweig steigt nicht auf dem Band an, von dem er abgeht, sondern mit seinem ersten eigenen Stück. Dafür muss dort Platz sein
  const t = spiel();
  zieh(t, [3, 0], [9, 0]); zieh(t, [3, 1], [9, 1]);
  assert.deepEqual(weg(t, [6, 0], [6, 2]).hoch, [2]);
  assert.deepEqual(zieh(t, [6, 0], [6, 2]).hoch, [1]);
  pruefe(t);
});

test('Fängt ein Band mit der Auffahrt an, schließt davor nur geradeaus eins an', () => {
  const s = spiel([lager(6.5, 2.25)]);
  zieh(s, [3, 0], [9, 0]);
  const quer = zieh(s, [6.5, -0.5], [6.5, 1.5]);
  assert.deepEqual(quer.hoch, [1]);
  const seite = zieh(s, [3, -0.5], [6, -0.5]);
  assert.deepEqual([seite.zellen.at(-1), anschlussVon(s, seite).nach], [[6, -0.5], [6, 0]], 'von der Seite nur auf das Band darunter');
  hebeBandAuf(s, seite);
  const davor = zieh(s, [6.5, -3], [6.5, -1]);
  assert.deepEqual([anschlussVon(s, davor).nach, anschlussVon(s, quer).vor], [[6.5, -0.5], [6.5, -1]]);
  davor.ware = [{ art: 'traeger', ort: 0 }];
  lauf(s, 10);
  assert.equal(s.bauten[0].traeger, 1);
  pruefe(s);
});

test('Geht keine Brücke, steht der Grund da', () => {
  const s = spiel(), warum = (von, bis) => uebergaenge(s, netz(s), false).warumNicht(von, bis, zellenPruefer(s));
  zieh(s, [3, 0], [9, 0]); zieh(s, [6, 0], [6, 2], [8, 2]); zieh(s, [4, -2], [4, 2]);
  for (const [von, bis, grund] of [
    [[6, -1], [6, 1], 'über einen Abzweig führt keine Brücke'], [[6.5, 1], [7.5, 1], null], [[3, -1], [3, 1], 'über das Ende eines Bands führt keine Brücke'],
    [[5, 2], [7, 2], 'über eine Kurve führt keine Brücke'], [[2, 0], [2, 1], null], [[4.5, 2], [3.5, 2], 'über das Ende eines Bands führt keine Brücke'],
    [[3.5, -0.5], [5, -0.5], 'über eine Brücke führt keine zweite'], [[5.5, 1], [6, 1], 'dahinter fehlt ein freies Stück'], [[6, -0.5], [6, 1.5], 'über einen Abzweig führt keine Brücke'],
  ]) assert.equal(warum(von, bis), grund, `${von} nach ${bis}`);
  // Fünf Bänder nebeneinander sind zu breit. Das Band läuft außen herum, und dabei steht, warum
  const breit = spiel();
  for (let i = 0; i <= BRUECKE.lang; i++) zieh(breit, [3, i / 2], [9, i / 2]);
  beginneBand(breit); setzeAnfang(breit, bandAnfang(breit, 6, -2));
  assert.match(bandText(breit, [6, 4], bandWeg(breit, breit.bandbau.von, [6, 4])), /^Bis hier: kostet \d+\. Außen herum: Eine Brücke führt über höchstens 4 Bänder$/);
  assert.match(bandText(breit, [6, 1], { zellen: [], geht: false, grund: 'weg', darum: 'über eine Kurve führt keine Brücke' }), /^Hier ist kein Weg frei: Über eine Kurve führt keine Brücke$/);
});
