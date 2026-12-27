// Der Aufzug in der Mitte: Kauf, Boden der Etage, Kabine, Hebebühne, Wegweiser und Spielstand

import test from 'node:test';
import assert from 'node:assert/strict';
import { FASSUNG, aktionAn, hinweisAn, laufenLassen, naechsterSchritt, neuesSpiel } from '../src/regeln/spiel.js';
import { alleHindernisse, aufzugPlatzFrei, beginneBau, hebeAuf, hindernisseUeberall, stationenUeberall, stelleHin, warumNicht, zelleFrei } from '../src/regeln/bauen.js';
import { buehneRuht, fahre, haltHoehe, haltestellen, inKabine, istOffen, kabineSteht, kannFahren, vorDerTuer } from '../src/regeln/aufzug.js';
import { kaufe, lageVon } from '../src/regeln/ausbau.js';
import { ebeneVon, grund, holz, laufe } from '../src/regeln/klettern.js';
import { zielAmTurm } from '../src/regeln/einsetzen.js';
import { entpacke, packe } from '../src/regeln/speichern.js';
import { jePfeiler, offeneTeile, setzeEin } from '../src/regeln/turmbau.js';
import { WARE } from '../src/daten/angebot.js';
import { AUFZUG_PLATZ, BAUFELD, BUEHNEN, ETAGE_Y, KABINE, LOCH, SCHACHT, TUER } from '../src/daten/aufzug.js';
import { TURM_MITTE as M } from '../src/daten/baustelle.js';
import { GERUEST, ebeneNr } from '../src/daten/geruest.js';
import { ALLE_PFEILER, SCHRITTE } from '../src/daten/turm.js';

const DT = 1 / 60, AB = SCHRITTE[2].davor, GEKAUFT = ['transport-1', 'plan-kran'];
const spiel = (je = 0, mehr = {}) => { const alle = Array.isArray(je) ? je.map((n) => AB + n) : ALLE_PFEILER.map(() => AB + je); return Object.assign(neuesSpiel(), { platziert: alle.reduce((a, b) => a + b), jePfeiler: alle, automatik: true, gekauft: [...GEKAUFT], geld: 9000, warBeimHaendler: true, kenntArbeiter: true, streik: { an: false, uhr: 0, naechster: 1e9 }, ereignisse: [] }, mehr); };
const mitAufzug = (je = 0, mehr = {}) => spiel(je, { gekauft: [...GEKAUFT, 'plan-aufzug', 'aufzug'], ...mehr });
const stelle = (s, x, z, y = 0) => { Object.assign(s.figur, { x: M.x + x, z: M.z + z, y }); delete s.figur.luft; return s; };
const lass = (s, t, [dx, dz] = [0, 0]) => { for (let i = 0; i < t * 60; i++) { laufe(s, dx, dz, DT, hindernisseUeberall(s)); laufenLassen(s, DT); } return s; };
const fertigGehoben = (s) => { while (s.aufzug.buehne !== BUEHNEN.findLast((b) => jePfeiler(s).every((n) => n >= b.ab)).y) laufenLassen(s, DT); return s; };
const setze = (s, je) => Object.assign(s, { jePfeiler: je, platziert: je.reduce((a, b) => a + b) });
const stufe = (n) => GERUEST[ebeneNr(0, n)].ab - AB; // so viele Träger über der Etage steht dieser Steg

test('Kauf: erst wenn die erste Etage ganz steht, erst der Bauplan, und nur mit freiem Platz in der Mitte', () => {
  const vorher = spiel([0, 0, -1, 0]);
  assert.deepEqual([lageVon(vorher, WARE['plan-aufzug']), lageVon(vorher, WARE.aufzug)], ['gesperrt', 'gesperrt']);
  const s = spiel();
  assert.deepEqual([lageVon(s, WARE['plan-aufzug']), lageVon(s, WARE.aufzug), WARE['plan-aufzug'].preis, WARE.aufzug.preis], ['kaufbar', 'gesperrt', 500, 1000]);
  // Was in der Mitte steht, bleibt stehen. Man räumt es selbst weg
  const davor = s.bauten.length;
  s.lager = [{ id: 77, art: 'sammel', traeger: 5 }]; assert.ok(beginneBau(s)); assert.ok(stelleHin(s, { x: M.x, z: M.z, dreh: 0 }));
  assert.ok(kaufe(s, 'plan-aufzug'));
  assert.deepEqual([aufzugPlatzFrei(s), lageVon(s, WARE.aufzug), kaufe(s, 'aufzug'), s.bauten.length], [false, 'gesperrt', false, davor + 1]);
  assert.ok(hebeAuf(s, s.bauten.at(-1)));
  assert.equal(warumNicht(s, s.bau.baute, M.x, M.z, 0), 'Hier ist der Platz für den Aufzug');
  assert.ok(stelleHin(s, { x: M.x + 5, z: M.z, dreh: 0 }));
  assert.deepEqual([aufzugPlatzFrei(s), zelleFrei(s, M.x, M.z), lageVon(s, WARE.aufzug)], [true, false, 'kaufbar']);
  assert.ok(kaufe(s, 'aufzug'));
  assert.deepEqual([s.geld, lageVon(s, WARE.aufzug), s.bauten.length, s.lager.length], [7500, 'gekauft', davor + 1, 0]);
  // Auch ein Förderband in der Mitte zählt als belegt
  const b = spiel(0, { gekauft: [...GEKAUFT, 'plan-aufzug'] });
  b.baender.push({ id: 5, zellen: [[AUFZUG_PLATZ.x, AUFZUG_PLATZ.z], [AUFZUG_PLATZ.x + 0.5, AUFZUG_PLATZ.z]], dinge: [] });
  assert.equal(aufzugPlatzFrei(b), false);
});

test('Boden in der Mitte: liegt, sobald alle vier fertig sind, lückenlos bis an den Schacht, und ein Geländer hält', () => {
  const da = (s, x, z) => Math.abs(grund(s, M.x + x, M.z + z, ETAGE_Y + 0.2).y - ETAGE_Y) < 0.01;
  assert.equal(da(spiel([0, 0, -1, 0]), 3, 3), false);
  for (const s of [spiel(), mitAufzug()]) {
    for (let x = -LOCH - 0.8; x <= LOCH + 0.8; x += 0.17) for (let z = -LOCH - 0.8; z <= LOCH + 0.8; z += 0.17) if (Math.max(Math.abs(x), Math.abs(z)) > SCHACHT + 0.01) assert.ok(da(s, x, z), `Lücke bei ${x} ${z}`);
    // Von jedem Pfeiler geht man quer hinüber, das innere Seil ist weg. Am Schacht hält das Geländer von allen Seiten
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      stelle(s, -dx * 8 + dz * 2, -dz * 8 + dx * 2, ETAGE_Y); lass(s, 5, [dx, dz]);
      const weit = (s.figur.x - M.x) * dx + (s.figur.z - M.z) * dz;
      assert.ok(weit > 7 && s.figur.y === ETAGE_Y, `quer hinüber: ${weit}`);
      if (s.gekauft.includes('aufzug') && dz === -1) continue; // vorn ist die Tür
      stelle(s, -dx * 3, -dz * 3, ETAGE_Y); lass(s, 3, [dx, dz]);
      assert.ok(Math.hypot(s.figur.x - M.x, s.figur.z - M.z) > SCHACHT && s.figur.y === ETAGE_Y, `am Schacht: ${JSON.stringify(s.figur)}`);
    }
  }
});

test('Kabine: kommt von selbst, fährt hinauf und hinunter, die Tür ist nur offen, wo sie steht', () => {
  const s = stelle(mitAufzug(), 0, 5);
  assert.equal(vorDerTuer(s), null);
  lass(s, 1.6, [0, -1]);
  assert.ok(inKabine(s) && s.figur.y === KABINE.boden, JSON.stringify(s.figur));
  const knoepfe = stationenUeberall(s).filter((st) => st.art === 'knopf');
  assert.deepEqual(knoepfe.map((k) => [k.halt, aktionAn(s, k)?.text ?? null]), [['boden', null], ['etage', 'Fahr zur ersten Etage'], ['buehne', null]]);
  assert.match(hinweisAn(s, knoepfe[2]), /Ebene 10/);
  assert.deepEqual([kannFahren(s, 'buehne'), kannFahren(s, 'boden'), fahre(s, 'etage')], [false, false, true]);
  let t = 0;
  while (!kabineSteht(s)) { const y = s.figur.y; lass(s, DT, [0, 1]); t += DT; assert.ok(inKabine(s) && s.figur.y === s.aufzug.y && s.figur.y >= y, 'unterwegs steigt niemand aus'); assert.ok(t < 10); }
  assert.ok(t > 2 && t < 6, `die Fahrt dauert ${t.toFixed(1)} s`);
  assert.deepEqual([s.figur.y, s.ereignisse.filter((e) => /kabine/.test(e.typ)).map((e) => e.typ)], [ETAGE_Y, ['kabine-los', 'kabine-da']]);
  lass(s, 1, [0, 1]);
  assert.ok(!inKabine(s) && s.figur.y === ETAGE_Y && s.figur.z > M.z + SCHACHT);
  // Auf der Etage lässt man sie stehen und springt hinunter: Unten kommt sie, sobald man vor der Tür steht
  stelle(s, TUER.x - M.x, TUER.z - M.z + 0.5, 0);
  assert.equal(istOffen(s, 'boden'), false);
  lass(s, 1, [0, -1]);
  assert.ok(!inKabine(s) && s.figur.z > M.z + SCHACHT && s.figur.y === 0, 'solange sie nicht da ist, bleibt die Tür zu');
  lass(s, 6);
  assert.ok(istOffen(s, 'boden'));
  // Umentscheiden während der Fahrt geht
  lass(s, 0.6, [0, -1]); fahre(s, 'etage'); lass(s, 1); fahre(s, 'boden'); lass(s, 5);
  assert.ok(inKabine(s) && s.figur.y === KABINE.boden && kabineSteht(s));
});

test('In den Schacht fällt man nie: von allen Seiten, auf jeder Höhe, auch springend mit der höchsten Sprungkraft', () => {
  const s = mitAufzug(stufe(10)); fertigGehoben(s); s.sprung.stufe = 10; s.tempo.stufe = 10;
  let saat = 3; const zufall = () => (saat = (saat * 16807) % 2147483647) / 2147483647;
  for (const y of [0, ETAGE_Y, BUEHNEN[0].y]) for (let n = 0; n < 40; n++) {
    const w = zufall() * 7; stelle(s, Math.cos(w) * 2.6, Math.sin(w) * 2.6, y);
    for (let i = 0; i < 90; i++) { const r = w + Math.PI + (zufall() - 0.5) * 1.6; laufe(s, Math.cos(r), Math.sin(r), DT, hindernisseUeberall(s), zufall() < 0.1); laufenLassen(s, DT); }
    const f = s.figur;
    assert.ok(inKabine(s) || (Math.max(Math.abs(f.x - M.x), Math.abs(f.z - M.z)) >= SCHACHT && f.y > y - 0.05), `${y}: ${JSON.stringify([f.x - M.x, f.z - M.z, f.y])}`);
  }
  // Auch nicht, wer von einem Steg eine oder zwei Ebenen höher zur Mitte springt
  setze(s, [stufe(12), stufe(12), stufe(12), stufe(10)].map((n) => AB + n)); lass(s, 0.1); assert.equal(buehneRuht(s), 10);
  for (const n of [11, 12]) for (const p of [0, 1, 2]) for (const ab of [0.2, 0.5, 0.8, 1.2]) {
    const e = GERUEST[ebeneNr(p, n)], qx = p % 2 ? 1 : -1, qz = p > 1 ? -1 : 1, x = qx * ((qx > 0 ? e.aussen.x1 - M.x : M.x - e.aussen.x2) + ab), z = qz * ((qz > 0 ? e.aussen.z1 - M.z : M.z - e.aussen.z2) + ab);
    stelle(s, x, z, e.y);
    for (let i = 0; i < 260; i++) { const { x: fx, z: fz } = s.figur; laufe(s, M.x - fx, M.z - fz, DT, hindernisseUeberall(s), i === 6); }
    assert.ok((inKabine(s) || Math.max(Math.abs(s.figur.x - M.x), Math.abs(s.figur.z - M.z)) >= SCHACHT) && s.figur.y === s.aufzug.buehne, `von Ebene ${n} an ${p + 1}: ${JSON.stringify(s.figur)}`);
  }
});

test('Hebebühne: wartet auf den langsamsten Pfeiler, steigt auf jede Ebene und nimmt mit, wer darauf steht', () => {
  const s = mitAufzug([stufe(12), stufe(10), stufe(16), stufe(10) - 1]);
  lass(s, 2);
  assert.deepEqual([s.aufzug.buehne, haltHoehe(s, 'buehne'), buehneRuht(s)], [0, null, 0]);
  stelle(s, 2.5, 2.5, ETAGE_Y);
  setze(s, s.jePfeiler.with(3, s.jePfeiler[3] + 1));
  lass(s, 2);
  assert.ok(s.aufzug.buehne > ETAGE_Y + 1 && s.figur.y === s.aufzug.buehne && !buehneRuht(s), 'sie steigt langsam, und die Figur steht darauf');
  fertigGehoben(s); lass(s, 0.1);
  assert.deepEqual([buehneRuht(s), s.figur.y, s.ereignisse.filter((e) => /buehne/.test(e.typ)).map((e) => [e.typ, e.stufe])], [10, BUEHNEN[0].y, [['buehne-steigt', 10], ['buehne-da', 10]]]);
  // Oben geht man zu Fuß auf jeden der vier Stege, und das Geländer hält ganz außen
  for (const p of ALLE_PFEILER) {
    const { bahn: b, aussen: a, y } = GERUEST[ebeneNr(p, 10)], qx = a.x1 > M.x ? 1 : -1, qz = a.z1 > M.z ? 1 : -1;
    stelle(s, qx * 2, qz * 2, y); lass(s, 1.2, [0.7 * qx, 0.7 * qz]);
    assert.deepEqual([ebeneVon(s).nr, s.figur.y], [ebeneNr(p, 10), y], `Pfeiler ${p + 1}`);
    assert.ok(Math.hypot(s.figur.x - M.x, s.figur.z - M.z) > 4.5 && b);
  }
  for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { stelle(s, dx * 6 + dz * 1.6, dz * 6 + dx * 1.6, BUEHNEN[0].y); lass(s, 4, [dx, dz]); assert.ok(Math.abs(s.figur.y - BUEHNEN[0].y) < 0.01, 'außen hält das Seil'); }
  // Haben alle vier den nächsten Steg, geht es eine Ebene höher. Sind sie schon weiter, gleich bis zum langsamsten
  setze(s, [stufe(12), stufe(13), stufe(16), stufe(11)].map((n) => AB + n));
  fertigGehoben(s);
  assert.equal(buehneRuht(s), 11);
  setze(s, [stufe(14), stufe(13), stufe(16), stufe(15)].map((n) => AB + n));
  fertigGehoben(s);
  assert.equal(buehneRuht(s), 13);
});

test('Auf jeder Ebene passt die Bühne genau zwischen die Stege, und die Treppen bleiben frei', () => {
  for (const b of BUEHNEN) {
    const s = mitAufzug(b.ab - AB); fertigGehoben(s);
    const teile = holz(s).filter((e) => Math.abs(e.y - b.y) < 1e-6).flatMap((e) => e.flaechen).filter((f) => Math.abs(f.y - b.y) < 1e-6), drin = (x, z) => teile.some((f) => x > f.x1 - 1e-6 && x < f.x2 + 1e-6 && z > f.z1 - 1e-6 && z < f.z2 + 1e-6);
    // Vom Schacht bis zur Außenkante der Stege keine Lücke, außer an den Treppen
    let luecken = 0;
    for (let x = -b.lang + 0.05; x < b.lang; x += 0.13) for (let z = -b.halb + 0.05; z < b.halb; z += 0.13) if (Math.max(Math.abs(x), Math.abs(z)) > SCHACHT) for (const [u, v] of [[x, z], [z, x]]) if (!drin(M.x + u, M.z + v)) luecken++;
    assert.equal(luecken > 0, [10, 13, 14].includes(b.stufe), `${b.stufe}: ${luecken}`);
    // Keine Öffnung reicht in die Baufläche: Was dort steht, passt auf jeder Ebene
    for (const f of BAUFELD) for (let x = -f.b + 0.02; x < f.b; x += 0.11) for (let z = -f.t + 0.02; z < f.t; z += 0.11) if (Math.max(Math.abs(x), Math.abs(z)) > SCHACHT) assert.ok(drin(M.x + x, M.z + z), `Baufläche auf ${b.stufe}: ${x} ${z}`);
    // Beim Heraufgehen stößt man nicht an: Über der Treppe ist frei
    for (const p of ALLE_PFEILER) for (const k of [b.stufe, b.stufe + 1]) {
      const e = GERUEST[ebeneNr(p, k)], t = e?.treppe;
      if (!t || k > 16) continue;
      const w = mitAufzug(ALLE_PFEILER.map(() => Math.max(b.ab, e.ab) - AB)); w.aufzug.buehne = b.y;
      if (buehneRuht(w) !== b.stufe) continue;
      Object.assign(w.figur, { x: t.fuss[0], z: t.fuss[1], y: t.y1 });
      for (let i = 0; i < 400 && w.figur.y < t.y2 - 0.02; i++) laufe(w, t.richtung[0], t.richtung[1], DT, hindernisseUeberall(w));
      assert.ok(w.figur.y > t.y2 - 0.1, `Treppe auf ${k} an ${p + 1}: ${JSON.stringify(w.figur)}`);
    }
  }
});

test('Wer beim Steigen auf der Bühne steht, bleibt darauf, auch ganz am Rand und in der offenen Kabine', () => {
  for (const [von, nach] of [[10, 11], [11, 12], [12, 13], [13, 14], [14, 15], [15, 16], [10, 16]]) for (const [x, z] of [[0, 0.99], [3, 0], [0, 99], [99, 0], [-99, 0.6], [0.6, -99]]) {
    const a = BUEHNEN.find((b) => b.stufe === von), s = mitAufzug(a.ab - AB); fertigGehoben(s);
    const k = (v) => Math.max(-a.lang + 0.3, Math.min(a.lang - 0.3, v));
    if (z === 0.99) { s.aufzug.y = a.y; s.aufzug.nach = 'buehne'; stelle(s, 0, 0.5, a.y); assert.ok(inKabine(s)); } else stelle(s, k(x), k(z), a.y);
    const b = BUEHNEN.find((q) => q.stufe === nach);
    setze(s, ALLE_PFEILER.map(() => b.ab));
    fertigGehoben(s); lass(s, 0.2);
    assert.ok(Math.abs(s.figur.y - b.y) < 0.01, `${von} bis ${nach} bei ${x} ${z}: ${JSON.stringify(s.figur)}`);
  }
});

test('Wegweiser: Der Pfeil führt über Aufzug, Etage und Bühne, wenn das kürzer ist, und in der Kabine zum richtigen Knopf', () => {
  const s = stelle(mitAufzug(stufe(14) - 1), 0, 8); fertigGehoben(s);
  s.hand = { art: 'traeger', menge: 3 };
  assert.match(naechsterSchritt(s).text, /Geh zum Aufzug in der Mitte/);
  // Wer dem Pfeil folgt, kommt mit Laufen und einer Fahrt bis zur Stelle
  let faehrt = 0, mitte = 0;
  for (let i = 0; i < 60 * 60 && !(zielAmTurm(s)?.teil !== null && !zielAmTurm(s)?.drueben && Math.hypot(zielAmTurm(s).x - s.figur.x, zielAmTurm(s).z - s.figur.z) < 0.4 && Math.abs(GERUEST[zielAmTurm(s).ebene].y - s.figur.y) < 0.1); i++) {
    const n = naechsterSchritt(s), am = n.am;
    if (inKabine(s)) {
      const nr = /Taste (\d)/.exec(n.text)?.[1];
      if (nr) { faehrt++; assert.ok(fahre(s, haltestellen(s)[nr - 1].id)); }
      lass(s, DT, /Steig aus/.test(n.text) ? [0, 1] : [0, 0]); mitte++;
      continue;
    }
    const zx = /Aufzug/.test(n.text) && Math.hypot(M.x - s.figur.x, TUER.z - s.figur.z) < 0.3 ? M.x : am.punkt.x, zz = zx === M.x && s.figur.z < TUER.z + 0.3 ? M.z + 0.5 : am.punkt.z, d = Math.hypot(zx - s.figur.x, zz - s.figur.z) || 1;
    if (mitte && GERUEST[am.ebene]) break; // oben angekommen, ab hier gehen die Stege wie immer
    lass(s, DT, [(zx - s.figur.x) / d, (zz - s.figur.z) / d]);
  }
  assert.deepEqual([faehrt, buehneRuht(s)], [1, 13]);
  assert.ok(Math.abs(s.figur.y - BUEHNEN.find((b) => b.stufe === 13).y) < 0.1, JSON.stringify([s.figur, naechsterSchritt(s).text]));
  // Ohne Aufzug bleibt alles beim Alten
  const ohne = stelle(spiel(stufe(14) - 1), 0, 8); ohne.hand = { art: 'traeger', menge: 3 };
  assert.doesNotMatch(naechsterSchritt(ohne).text, /Aufzug|Bühne/);
});

test('Spielstand: Kabine und Bühne machen weiter, wo sie waren, niemand fällt durch, und ein alter Stand erfährt vom Bauplan', () => {
  const neu = (s) => entpacke(packe(s)), s = stelle(mitAufzug(stufe(10)), 0, 0.5, KABINE.boden);
  lass(s, 1.5); fahre(s, 'etage'); lass(s, 1.2);
  const t = neu(s);
  assert.deepEqual([t.aufzug.y, t.aufzug.nach, t.aufzug.buehne, t.figur.y, inKabine(t)], [s.aufzug.y, 'etage', s.aufzug.buehne, s.figur.y, true]);
  lass(t, 6); assert.deepEqual([t.figur.y, istOffen(t, 'etage')], [ETAGE_Y, true]);
  const oben = stelle(mitAufzug(stufe(10)), 3, 0, ETAGE_Y); lass(oben, 2);
  const u = neu(oben); assert.equal(u.figur.y, u.aufzug.buehne);
  lass(u, 10); assert.equal(u.figur.y, BUEHNEN[0].y);
  // Unsinn im Spielstand
  for (const aufzug of [null, 7, { y: 1e9, nach: 'mond', buehne: 'x' }, { y: -4, nach: 'buehne', buehne: 900 }]) {
    const w = entpacke(JSON.stringify({ ...JSON.parse(packe(mitAufzug())), aufzug }));
    assert.deepEqual([w.aufzug.y, w.aufzug.nach, w.aufzug.buehne], [KABINE.boden, 'boden', 0]);
  }
  const alt = (fassung, x) => entpacke(JSON.stringify({ ...JSON.parse(packe(x)), fassung })).ereignisse.map((e) => e.typ);
  assert.deepEqual([alt(21, spiel()), alt(FASSUNG, spiel()), alt(21, spiel([0, 0, -1, 0]))], [['aufzug-neu'], [], []]);
});

test('Am Boden geht man um den Aufzug herum, und Bauen bleibt dort gesperrt', () => {
  const s = mitAufzug();
  assert.ok(alleHindernisse(s).some((o) => o.art === 'aufzug'));
  assert.equal(zelleFrei(s, M.x, M.z + 1.5), false);
  assert.ok(zelleFrei(s, M.x, M.z + 3) && zelleFrei(s, M.x + 2, M.z));
  while (offeneTeile(s, 0).length && jePfeiler(s)[0] < AB + 3) setzeEin(s, offeneTeile(s, 0)[0]);
});
