// Das Wasserrad: Bänder auf der Etage und der Hebebühne, Kette, Sammelstationen auf der Bühne, Monteure, Steigen und Spielstand

import test from 'node:test';
import assert from 'node:assert/strict';
import { DT, haenge, lass, oben, quelle, rad, setze, spiel, stelle, stelleAuf, stufe, ziehe } from './oben.js';
import { FASSUNG, aktionAn, hinweisAn, laufenLassen, naechsterSchritt } from '../src/regeln/spiel.js';
import { alsStation, aufzugPlatzFrei, beginneBau, brichBauAb, dreheBau, hebeAuf, hindernisseUeberall, kannDrehen, stationenUeberall, stelleHin, zelleFrei, zielOrtOben } from '../src/regeln/bauen.js';
import { bandAnfang, bandHier, bandHinweise, bandText, bandZelle, beginneBand, hebeBandAuf, legeBand, setzeAnfang } from '../src/regeln/transport.js';
import { bodenHier, bodenHoehe, kannBand, lagerAufBuehne, platzNeben, quellenOben } from '../src/regeln/oben.js';
import { radStationen, radWeg } from '../src/regeln/rad.js';
import { OBEN, aufZelle } from '../src/regeln/raster.js';
import { anschluesse } from '../src/regeln/anschluss.js';
import { kaufe, koennen, lageVon } from '../src/regeln/ausbau.js';
import { lagereEin } from '../src/regeln/abgeben.js';
import { laufe } from '../src/regeln/klettern.js';
import { laufweg } from '../src/regeln/monteur.js';
import { platzVor, wegZu } from '../src/regeln/einsetzen.js';
import { verbindung } from '../src/regeln/kran.js';
import { entpacke, packe } from '../src/regeln/speichern.js';
import { jePfeiler } from '../src/regeln/turmbau.js';
import { hatSymbol } from '../src/oberflaeche/symbole.js';
import { WARE } from '../src/daten/angebot.js';
import { BAUFELD, BUEHNEN, ETAGE_Y, RAD, SCHACHT } from '../src/daten/aufzug.js';
import { TURM_MITTE as M, pfeilerBei } from '../src/daten/baustelle.js';
import { GERUEST, ebeneNr } from '../src/daten/geruest.js';
import { ALLE_PFEILER, SCHRITTE } from '../src/daten/turm.js';
import { BAND } from '../src/daten/werte.js';

const AB = SCHRITTE[2].davor;

test('Raster oben: Bandstücke passen lückenlos auf den Boden, aber nicht in den Schacht, auf Treppen oder in die Pfeiler', () => {
  const s = oben(), y = (b) => bodenHoehe(s, b);
  assert.deepEqual([y('etage'), y('buehne'), y(undefined)], [ETAGE_Y, BUEHNEN[0].y, 0]);
  // Rund um den Schacht, vor allen Stellen am Wasserrad
  for (const boden of ['etage', 'buehne']) for (const [dx, dz] of RAD.zellen) assert.ok(zelleFrei(s, ...aufZelle(M.x + dx, M.z + dz, boden)), `${boden} ${dx} ${dz}`);
  assert.equal(zelleFrei(s, ...aufZelle(M.x, M.z, 'etage')), false);
  // Mitten im Pfeiler ist der Boden ein Brett höher
  const { innen } = GERUEST[ebeneNr(0, 8)];
  assert.equal(zelleFrei(s, ...aufZelle((innen.x1 + innen.x2) / 2, (innen.z1 + innen.z2) / 2, 'etage')), false);
  for (const p of ALLE_PFEILER) for (const st of [8, 9]) { const t = GERUEST[ebeneNr(p, st)].treppe; assert.equal(zelleFrei(s, ...aufZelle((t.x1 + t.x2) / 2, (t.z1 + t.z2) / 2, 'etage')), false); }
  // Auf der Bühne gilt nur, wo sie auf jeder Ebene breit genug ist
  assert.ok(zelleFrei(s, ...aufZelle(M.x + 1.75, M.z + 7.75, 'buehne')) && zelleFrei(s, ...aufZelle(M.x + 7.75, M.z + 0.75, 'buehne')));
  assert.equal(zelleFrei(s, ...aufZelle(M.x + 3, M.z + 8, 'buehne')), false);
  for (const b of BUEHNEN) assert.ok(BAUFELD.every((f) => (f.t <= b.halb && f.b <= b.lang) || (f.b <= b.halb && f.t <= b.lang) || f === BAUFELD[2]));
  // Ohne Aufzug gibt es oben nichts zu bauen
  const ohne = spiel(0, { gekauft: ['transport-1'] });
  assert.equal(zelleFrei(ohne, ...aufZelle(M.x + 3, M.z, 'etage')), false);
  assert.deepEqual([radStationen(ohne), quellenOben(ohne), bodenHier(stelle(ohne, 3, 0, ETAGE_Y))], [[], [], undefined]);
});

test('Auf welchem Boden steht man, und wo darf man Bänder ziehen?', () => {
  const s = oben(12);
  assert.deepEqual([bodenHier(stelle(s, 3, 0, ETAGE_Y)), kannBand(s)], ['etage', true]);
  assert.deepEqual([bodenHier(stelle(s, 1.5, 3, s.aufzug.buehne)), kannBand(s)], ['buehne', true]);
  s.aufzug.y = ETAGE_Y; assert.deepEqual([bodenHier(stelle(s, 0, 0.5, ETAGE_Y)), kannBand(s)], [undefined, false]); // in der Kabine
  assert.deepEqual([bodenHier(stelle(s, 30, 0, 0)), kannBand(s)], [undefined, true]);
  const { bahn, y } = GERUEST[ebeneNr(0, 5)]; Object.assign(s.figur, { x: bahn.x1, z: bahn.z1, y });
  assert.deepEqual([bodenHier(s), kannBand(s)], [undefined, false]);
});

test('Etage: Ein Band fängt direkt an der Sammelstation am Steg an, führt zum Wasserrad und füllt den Trog', () => {
  for (const p of ALLE_PFEILER) for (const nr of [0, 1]) {
    const s = spiel(), b = haenge(s, p, 20, nr), [q] = quelle(s, 'sammel');
    assert.ok(q.anfaenge.length >= 2, `Pfeiler ${p}, Seite ${nr}`);
    const band = ziehe(s, q, rad(s, 'unten'));
    assert.deepEqual(bandHinweise(s), []);
    lass(s, 40);
    assert.equal(b.traeger, 0);
    assert.equal(s.aufzug.unten.traeger, 10, 'ohne Bühne dreht sich das Rad noch nicht, und der Trog fasst nur so viel');
    assert.equal(band.ware.length, 10); // der Rest wartet auf dem Band
    assert.ok(band.zellen.every((c) => c[2] === 'etage'));
  }
});

test('Von allen vier Pfeilern gleichzeitig: Jeder findet einen Platz am Wasserrad', () => {
  const s = oben(), lager = ALLE_PFEILER.map((p) => haenge(s, p, 10));
  for (const b of lager) ziehe(s, quellenOben(s).find((q) => q.st.baute === b), rad(s, 'unten'));
  assert.deepEqual(bandHinweise(s), []);
  lass(s, 100);
  assert.deepEqual(lager.map((b) => b.traeger), [0, 0, 0, 0]);
  assert.equal(s.aufzug.oben.traeger, 10); // mehr passt oben nicht hin, die Kette hält an
  const alle = () => s.aufzug.oben.traeger + s.aufzug.unten.traeger + s.aufzug.kette.length + s.baender.reduce((n, b) => n + b.ware.length, 0);
  assert.equal(alle(), 40);
  const vorher = [...s.aufzug.kette]; lass(s, 5); assert.deepEqual(s.aufzug.kette, vorher);
  s.aufzug.oben.traeger = 0; lass(s, 10); assert.ok(s.aufzug.oben.traeger >= 4);
});

test('Zwei Bänder an einer Sammelstation bekommen gleich viel', () => {
  const s = spiel(), b = haenge(s, 0, 20), a = ziehe(s, quelle(s, 'sammel')[0], rad(s, 'unten')), c = ziehe(s, quelle(s, 'sammel')[0], rad(s, 'unten'));
  s.gekauft.push('plan-aufzug');
  while (b.traeger) laufenLassen(s, DT);
  const da = (x) => x.ware.length;
  assert.ok(Math.abs(da(a) - da(c)) <= 20 && da(a) + da(c) + s.aufzug.unten.traeger === 20);
});

test('Das Wasserrad hebt 150, 300 und 600 Träger in der Minute, fünf an jedem Haken, und es dreht sich erst mit der Bühne', () => {
  for (const [gekauft, je] of [[[], 150], [['rad-2'], 300], [['rad-2', 'rad-3'], 600]]) {
    const s = oben(); s.gekauft = [...s.gekauft, ...gekauft];
    assert.equal(koennen(s).rad, je);
    s.aufzug.unten.traeger = 5000; lass(s, 40); s.aufzug.oben.traeger = 0;
    let n = 0;
    for (let i = 0; i < 60 * 60; i++) { laufenLassen(s, DT); n += s.aufzug.oben.traeger; s.aufzug.oben.traeger = 0; }
    assert.ok(Math.abs(n - je) <= RAD.buendel, `${je}: ${n}`);
    // An jedem Haken hängen fünf
    assert.ok(Math.abs(s.aufzug.kette.length - (RAD.buendel * radWeg(s)) / RAD.abstand) <= RAD.buendel);
    const haken = Map.groupBy(s.aufzug.kette, (l) => l); assert.ok([...haken.values()].every((h) => h.length === RAD.buendel));
  }
  // Sind es weniger, wartet kein Haken: Was da ist, fährt sofort mit. Und das Beste zuerst
  const s = oben(); s.aufzug.unten = { traeger: 7, glanz: 1, poliert: 2 }; lass(s, 4.2);
  assert.deepEqual([[...Map.groupBy(s.aufzug.kette, (l) => l).values()].map((h) => h.length), s.aufzug.blank, s.aufzug.unten.traeger], [[5, 2], [2, 1, 1, 0, 0, 0, 0], 0]);
  // Passt oben nicht mehr alles hinein, bleibt der Rest am Haken hängen, bis Platz ist
  s.aufzug.oben.traeger = koennen(s).platz - 3; lass(s, 60); assert.deepEqual([s.aufzug.oben.traeger, s.aufzug.kette.length], [koennen(s).platz, 4]);
  s.aufzug.oben = { traeger: 0 }; lass(s, 10); assert.deepEqual([s.aufzug.oben.traeger, s.aufzug.kette], [4, []]);
  const ohne = spiel(); ohne.aufzug.unten.traeger = 5; lass(ohne, 10);
  assert.deepEqual([ohne.aufzug.unten.traeger, ohne.aufzug.kette, rad(ohne, 'oben')], [5, [], undefined]);
});

test('Ausbau: 500 und 1000 Geld, nacheinander', () => {
  const s = spiel();
  assert.deepEqual([WARE['rad-2'].preis, WARE['rad-3'].preis, lageVon(s, WARE['rad-2']), lageVon(s, WARE['rad-3'])], [500, 1000, 'kaufbar', 'gesperrt']);
  assert.ok(kaufe(s, 'rad-2') && kaufe(s, 'rad-3')); assert.equal(s.geld, 7500);
  assert.equal(lageVon(spiel(0, { gekauft: ['transport-1'] }), WARE['rad-2']), 'gesperrt');
});

test('Alles, was es zu kaufen gibt, hat ein Bild', () => {
  assert.deepEqual(Object.keys(WARE).filter((id) => !hatSymbol(id)), []);
});

test('Hebebühne: Sammelstationen hinstellen, drehen und vom Wasserrad aus mit Bändern füllen', () => {
  const s = oben(), orte = [[1.2, 7.6, 0], [-1.2, 7.6, 0], [1.2, -7.6, 0], [-1.2, -7.6, 0], [7.6, 0.8, 1], [-7.6, -0.8, 1]];
  const alle = orte.map((o) => stelleAuf(s, ...o));
  assert.deepEqual(alle.map((b) => pfeilerBei(b.x, b.z)), [1, 0, 3, 2, 1, 2]);
  for (const b of alle) assert.deepEqual([b.boden, b.y, GERUEST[b.ebene].stufe, GERUEST[b.ebene].pfeiler], ['buehne', s.aufzug.buehne, 10, pfeilerBei(b.x, b.z)]);
  for (const b of alle.slice(0, 4)) ziehe(s, quelle(s, 'radoben')[0], alsStation(b));
  assert.deepEqual(bandHinweise(s), []);
  s.aufzug.oben.traeger = 40; lass(s, 30);
  // Gleichmäßig verteilt: Alle vier sind voll geworden
  assert.deepEqual(alle.slice(0, 4).map((b) => b.traeger), [10, 10, 10, 10]);
  // Man läuft darum herum, nicht hindurch
  const [b] = alle; stelle(s, b.x - M.x, b.z - M.z - 1.2, s.aufzug.buehne);
  for (let i = 0; i < 120; i++) laufe(s, 0, 1, DT, hindernisseUeberall(s));
  assert.ok(s.figur.z < b.z - 0.5 || Math.abs(s.figur.x - b.x) > 0.6);
  // Hier geht es nicht: vor der Tür, zu weit außen, auf einer anderen
  s.lager.unshift({ id: s.naechsteId++, art: 'sammel', traeger: 0 }); stelle(s, 1.5, 2, s.aufzug.buehne); beginneBau(s);
  for (const [x, z] of [[0, 1.6], [3.2, 9], [1.2, 7.6]]) assert.equal(zielOrtOben(s, M.x + x, M.z + z).passt && Math.hypot(zielOrtOben(s, M.x + x, M.z + z).x - M.x - x, zielOrtOben(s, M.x + x, M.z + z).z - M.z - z) < 0.3, false);
  assert.ok(kannDrehen(s)); dreheBau(s); assert.equal(s.bau.dreh % 4, 1);
  assert.ok(brichBauAb(s) !== false);
  // Der Kran von unten kümmert sich nicht um sie
  s.bauten.push({ id: 900, art: 'kran', x: M.x + 12, z: M.z + 12, dreh: 0 }); assert.ok(verbindung(s, s.bauten.at(-1)).nach.every((x) => !x.boden));
});

test('Alles fährt mit: Stationen, Bänder und Arbeiter behalten ihren Platz, wenn die Bühne steigt', () => {
  const s = oben(), b = stelleAuf(s, 1.2, 7.6), band = ziehe(s, quelle(s, 'radoben')[0], alsStation(b)), ort = [b.x, b.z], zellen = band.zellen.map((c) => [...c]);
  setze(s, ALLE_PFEILER.map(() => AB + stufe(12)));
  s.lager.unshift({ id: s.naechsteId++, art: 'sammel', traeger: 0 }); stelle(s, 1.5, 2, s.aufzug.buehne); assert.ok(beginneBau(s));
  laufenLassen(s, DT); lass(s, 1);
  assert.equal(b.y, s.aufzug.buehne); assert.ok(b.y > BUEHNEN[0].y && b.y < BUEHNEN[1].y);
  assert.equal(stationenUeberall(s).find((st) => st.baute === b).y, b.y);
  stelle(s, 1.5, 2, s.aufzug.buehne); assert.equal(zielOrtOben(s, M.x - 1.2, M.z + 7).warum, 'Warte, bis die Hebebühne steht');
  brichBauAb(s);
  for (const n of [12, 13, 14, 15, 16]) {
    setze(s, ALLE_PFEILER.map(() => AB + stufe(n))); lass(s, 8);
    assert.deepEqual([[b.x, b.z], GERUEST[b.ebene].stufe, b.y, band.zellen], [ort, n, BUEHNEN.find((x) => x.stufe === n).y, zellen]);
    s.aufzug.oben.traeger = 5; b.traeger = 0; lass(s, 12); assert.ok(b.traeger >= 5, `Ebene ${n}`);
  }
});

test('Monteure auf der Bühne: neben ihrer Station, geradeaus zur Baustelle und zurück', () => {
  const s = oben();
  for (const [x, z, d] of [[1.2, 7.6, 0], [-1.2, -7.6, 0], [7.6, 0.8, 1], [-4.8, 0.8, 0]]) {
    const b = stelleAuf(s, x, z, d, 10), p = platzVor(b), e = GERUEST[b.ebene], st = alsStation(b);
    for (const f of BUEHNEN) { // auf jeder Ebene steht er auf dem Holz der Bühne, und der Weg führt auf den Steg
      const q = platzNeben({ ...b, ebene: ebeneNr(e.pfeiler, f.stufe) }), steg = GERUEST[q.ebene];
      assert.ok([...f.flaechen, ...steg.flaechen].some((r) => q.x > r.x1 && q.x < r.x2 && q.z > r.z1 && q.z < r.z2), `Platz ${x} ${z} Ebene ${f.stufe}`);
      assert.ok(Math.abs(q.x - st.x) > st.b / 2 || Math.abs(q.z - st.z) > st.t / 2);
      assert.ok(q.frei);
    }
    const weg = laufweg(s, p, { ebene: b.ebene, x: e.bahn.x1, z: e.bahn.z1 }), zurueck = laufweg(s, { ebene: b.ebene, x: e.bahn.x1, z: e.bahn.z1 }, p);
    assert.ok(weg.every((q) => Math.abs(q.y - e.y) < 0.2)); assert.ok(Math.hypot(zurueck.at(-1).x - p.x, zurueck.at(-1).z - p.z) < 1e-6);
    assert.ok(Math.abs(weg.at(-1).l - zurueck.at(-1).l) < 1.5);
  }
  const b = s.bauten.find((x) => x.boden), a = { id: 500, beruf: 'monteur', selten: 'standard', stufe: 1, name: 'Luc', bart: true, platz: `baute-${b.id}`, lernt: null, zurueck: null };
  s.arbeiter = [a];
  const vorher = s.platziert; lass(s, 60);
  assert.ok(s.platziert > vorher + 2); assert.ok(jePfeiler(s)[pfeilerBei(b.x, b.z)] > AB + stufe(10));
});

test('Bevor sie steigt, wartet die Bühne auf ihre Monteure. Danach geht es oben weiter', () => {
  const s = oben(), b = stelleAuf(s, 1.2, 7.6, 0, 10), p = pfeilerBei(b.x, b.z);
  s.arbeiter = [{ id: 500, beruf: 'monteur', selten: 'standard', stufe: 1, name: 'Luc', bart: true, platz: `baute-${b.id}`, lernt: null, zurueck: null }];
  while (s.arbeiter[0].gang?.phase !== 'hin') laufenLassen(s, DT);
  setze(s, ALLE_PFEILER.map(() => AB + stufe(12))); s.umbau++;
  laufenLassen(s, DT); assert.ok(s.aufzug.wartet > 0); assert.equal(s.aufzug.buehne, BUEHNEN[0].y);
  let t = 0; while (s.aufzug.buehne === BUEHNEN[0].y && t < 60) { laufenLassen(s, DT); t += DT; }
  assert.ok(t < 31, `${t}`); assert.equal(s.arbeiter[0].gang, undefined); assert.equal(s.arbeiter[0].platz, `baute-${b.id}`);
  assert.ok(s.ereignisse.some((e) => e.typ === 'buehne-steigt' && e.stufe === 12));
  const n = jePfeiler(s)[p], traeger = b.traeger; lass(s, 1); assert.equal(s.arbeiter[0].gang, undefined); assert.equal(b.traeger, traeger);
  lass(s, 60); assert.ok(jePfeiler(s)[p] > n + 2);
});

test('Von Hand: unten in den Trog legen, oben herausnehmen, und was der Hinweis dazu sagt', () => {
  const s = oben(); stelle(s, 1.5, -0.5, ETAGE_Y); s.hand = { art: 'traeger', menge: 3 };
  const tu = (st) => { const a = aktionAn(s, st); a.tu(s, st, koennen(s)); return a; };
  s.staerke.stufe = 5; assert.equal(tu(rad(s, 'unten')).id, 'ablegen'); assert.deepEqual([s.aufzug.unten.traeger, s.hand], [3, null]);
  assert.match(hinweisAn(s, rad(s, 'unten')), /hebt bis zu 150 Träger in der Minute/);
  s.aufzug.oben.traeger = 4; assert.equal(tu(rad(s, 'oben')).id, 'lager-nehmen'); assert.deepEqual([s.aufzug.oben.traeger, s.hand], [0, { art: 'traeger', menge: 4 }]);
  s.hand = { art: 'erz', menge: 1 }; assert.match(hinweisAn(s, rad(s, 'oben')), /nur Träger/);
  assert.match(hinweisAn(spiel(), rad(spiel(), 'unten')), /sobald es die Hebebühne gibt/);
});

test('Hinweise führen Schritt für Schritt: Band auf der Etage, Station auf der Bühne, Band oben', () => {
  const s = oben(); stelle(s, 3, 0, ETAGE_Y); s.staerke.stufe = 5;
  const h = haenge(s, 0, 0);
  assert.match(naechsterSchritt(s).text, /Sammelstation am Steg zum Wasserrad/); assert.equal(naechsterSchritt(s).ziel, 'rad-unten');
  beginneBand(s); assert.equal(naechsterSchritt(s).text, 'Fang an einer Sammelstation am Steg an');
  assert.ok(anschluesse(s).some((a) => a.boden === 'etage' && a.text === 'Band hier anfangen'));
  s.bandbau = null; ziehe(s, quelle(s, 'sammel')[0], rad(s, 'unten'));
  assert.doesNotMatch(naechsterSchritt(s).text, /Wasserrad/);
  stelle(s, 1.5, 3, s.aufzug.buehne); s.lager = [{ id: 700, art: 'sammel', traeger: 0 }];
  assert.match(naechsterSchritt(s).text, /Stell eine Sammelstation auf die Hebebühne/);
  beginneBau(s); assert.match(naechsterSchritt(s).text, /Platz auf der Hebebühne/); brichBauAb(s); s.lager = [];
  const b = stelleAuf(s, 1.2, 7.6); stelle(s, 1.5, 3, s.aufzug.buehne);
  assert.deepEqual(naechsterSchritt(s), { ziel: `baute-${b.id}`, text: 'Zieh ein Band vom Wasserrad zu dieser Sammelstation: Taste B' });
  ziehe(s, quelle(s, 'radoben')[0], alsStation(b));
  s.aufzug.oben.traeger = 6; assert.equal(naechsterSchritt(s).ziel, 'rad-oben');
  b.traeger = 8; assert.equal(naechsterSchritt(s).text, 'Hol Träger auf der Hebebühne');
  assert.equal(wegZu(s, b).drueben, false);
  // Von unten aus führt der Weg dorthin durch den Aufzug
  stelle(s, 0, 3, 0); assert.match(wegZu(s, b).text ?? '', /Aufzug/);
  assert.equal(h.ebene, ebeneNr(0, 8));
});

test('Band ziehen wie mit der Maus: Zeigen auf die Station reicht, falsche Stellen erklären sich, und das Geld kommt zurück', () => {
  const s = oben(), h = haenge(s, 1, 5); stelle(s, 6, 8, ETAGE_Y);
  assert.ok(beginneBand(s, true)); assert.equal(s.bandbau.rinne, false);
  const anfang = bandAnfang(s, h.x, h.z, 'etage'); assert.ok(anfang); setzeAnfang(s, anfang);
  assert.match(bandText({ ...s, bandbau: { von: null, band: null, rinne: false } }, anfang.zelle, { zellen: [anfang.zelle], geht: true }), /an der Sammelstation anfangen/);
  const ziel = bandZelle(s, M.x + 0.4, M.z - 0.5, true, 'etage'), geld = s.geld;
  assert.ok(rad(s, 'unten').rein.some((e) => e.zelle.join() === ziel.join()));
  assert.ok(legeBand(s, anfang.zelle, ziel)); assert.equal(s.bandbau, null); // am Eingang ist es von selbst fertig
  const band = s.baender.at(-1); assert.equal(s.geld, geld - band.zellen.length * BAND.preis);
  assert.equal(bandHier(s, band.zellen[3], 0).band, band); assert.equal(bandHier(s, band.zellen[3].slice(0, 2), 0), null); // vom Boden aus trifft man es nicht
  s.bandbau = null; lass(s, 6); const da = band.ware.length, unten = s.aufzug.unten.traeger; assert.ok(da > 0);
  hebeBandAuf(s, band); assert.deepEqual([s.geld, s.baender.length, s.aufzug.unten.traeger], [geld, 0, unten + da]);
  // Ein Band ohne Station davor sagt, was fehlt
  s.baender.push({ id: 800, zellen: [aufZelle(M.x + 3, M.z, 'etage'), aufZelle(M.x + 3.5, M.z, 'etage')], ware: [] }); s.umbau++;
  assert.deepEqual(bandHinweise(s).map((x) => [x.text, x.boden]).slice(0, 1), [['Das Band muss an einer Sammelstation am Steg anfangen', 'etage']]);
  // Am Boden stört das niemanden
  assert.ok(aufzugPlatzFrei(spiel()));
});

test('Umstellen und Einlagern: Eine Station von der Bühne lässt sich überall wieder aufstellen', () => {
  const s = oben(), b = stelleAuf(s, 1.2, 7.6, 0, 4);
  assert.ok(hebeAuf(s, b)); assert.deepEqual([b.boden, b.ebene, b.y], [undefined, undefined, undefined]);
  brichBauAb(s); assert.deepEqual([b.boden, b.y, lagerAufBuehne(s).length], ['buehne', s.aufzug.buehne, 1]);
  hebeAuf(s, b); assert.ok(lagereEin(s)); assert.deepEqual([s.lager.length, lagerAufBuehne(s).length, b.boden, b.y], [1, 0, undefined, undefined]);
  stelle(s, 20, 0, 0); s.lager[0].weg = undefined; assert.ok(beginneBau(s)); assert.ok(stelleHin(s, { x: M.x + 5, z: M.z, dreh: 0 })); assert.equal(b.boden, undefined);
});

test('Spielstand: Bänder, Stationen, Kette und Tröge oben sind nach dem Laden wieder da', () => {
  const s = oben(12), h = haenge(s, 2, 8), b = stelleAuf(s, -1.2, 7.6, 0, 3);
  ziehe(s, quelle(s, 'sammel')[0], rad(s, 'unten')); ziehe(s, quelle(s, 'radoben')[0], alsStation(b));
  s.aufzug.unten.traeger = 9; lass(s, 9);
  const t = entpacke(packe(s)), kern = (x) => [x.baender.map((q) => [q.zellen, q.ware.map((w) => w.art)]), x.aufzug.kette, x.aufzug.lauf, x.aufzug.unten, x.aufzug.oben, x.bauten.filter((q) => q.art === 'sammel').map((q) => [q.x, q.z, q.dreh, q.ebene, q.boden, q.y, q.traeger])];
  assert.deepEqual(kern(t), kern(s)); assert.ok(s.aufzug.kette.length > 0);
  assert.deepEqual(bandHinweise(t), []);
  lass(t, 30); assert.ok(t.bauten.find((q) => q.boden).traeger > 3);
  // Mitten beim Umstellen gespeichert: Sie steht wieder dort
  stelle(s, 0, 4, s.aufzug.buehne); hebeAuf(s, b); const u = entpacke(packe(s)); assert.deepEqual(lagerAufBuehne(u).map((q) => [q.x, q.z, q.y]), [[s.bau.alt.x, s.bau.alt.z, s.aufzug.buehne]]); brichBauAb(s);
  // Unsinn landet im Lager oder fällt weg
  const roh = JSON.parse(packe(s)); roh.bauten.find((q) => q.boden).x += 5; roh.baender[0].zellen[2] = [1, 2, 'etage']; roh.aufzug.kette = [1e9, 'x', -3, 2]; roh.aufzug.unten = 7;
  const w = entpacke(JSON.stringify(roh)); assert.deepEqual([lagerAufBuehne(w).length, w.lager.length, w.baender.length, w.aufzug.kette, w.aufzug.unten.traeger], [0, 1, 1, [2], 0]);
  assert.equal(h.ebene, ebeneNr(2, 8));
  // Wer den Aufzug schon hatte, erfährt vom Wasserrad
  const alt = (fassung) => entpacke(JSON.stringify({ ...JSON.parse(packe(spiel())), fassung })).ereignisse.map((e) => e.typ);
  assert.deepEqual([alt(22), alt(FASSUNG)], [['rad-neu'], []]);
  const uralt = JSON.parse(packe(spiel())); uralt.fassung = 22; uralt.aufzug = { y: 0.1, nach: 'boden', buehne: 0 }; const v = entpacke(JSON.stringify(uralt)); lass(v, 1); assert.deepEqual(v.aufzug.kette, []);
});

test('Maße: Der Trog liegt im Schacht hinter der Kabine, und seine Bandstücke liegen im Raster daneben', () => {
  const { x, z, b, t } = RAD.trog;
  assert.ok(Math.abs(x) + b / 2 <= SCHACHT && z + t / 2 <= 0 && z - t / 2 >= -SCHACHT);
  for (const [dx, dz] of RAD.zellen) { const c = aufZelle(M.x + dx, M.z + dz, 'etage'); assert.ok(Math.hypot(c[0] - M.x - dx, c[1] - M.z - dz) < 1e-9); }
  assert.ok(Number.isFinite(OBEN.x));
});
