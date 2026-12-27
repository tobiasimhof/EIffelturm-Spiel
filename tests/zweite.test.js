// Die zweite Etage: Die Hebebühne macht Platz, darunter wachsen die Pfeiler zusammen, Leitern führen hinunter, und am Ende hält dort der Aufzug

import test from 'node:test';
import assert from 'node:assert/strict';
import { FASSUNG, laufenLassen, naechsterSchritt } from '../src/regeln/spiel.js';
import { hindernisseUeberall } from '../src/regeln/bauen.js';
import { buehneRuht, buehneWartet, fahre, haltHoehe, haltestellen, inKabine, istOffen } from '../src/regeln/aufzug.js';
import { kaufe } from '../src/regeln/ausbau.js';
import { ebeneVon, grund, laufe, stehtEbene } from '../src/regeln/klettern.js';
import { erreicht, obenHerum, platzVor, standplaetze, wegBis, zielAmTurm } from '../src/regeln/einsetzen.js';
import { laufweg } from '../src/regeln/monteur.js';
import { bodenHier, kannBand } from '../src/regeln/oben.js';
import { entpacke, packe } from '../src/regeln/speichern.js';
import { abschnittVon, brauchtAufzug, etageFertig, imBau, jePfeiler, machtPlatz, naechsteTeile, offeneTeile, setzeEin } from '../src/regeln/turmbau.js';
import { BUEHNEN, ETAGE_Y, KABINE, SCHACHT, TUER, ZWEI_Y as Y } from '../src/daten/aufzug.js';
import { TURM_MITTE as M, istHinten, istRechts } from '../src/daten/baustelle.js';
import { GERUEST, STEGE_JE, UEBER, ebeneNr } from '../src/daten/geruest.js';
import { ALLE_PFEILER, SCHAFT_AB, SCHAFT_TEILE, SCHRITTE, TURMTEILE } from '../src/daten/turm.js';
import { TURM_TEILE_ZIEL } from '../src/daten/werte.js';
import { AB, DT, ganzeAnlage, lass, oben, setze, spiel, stelle, stelleAuf } from './oben.js';

const ZWEI = SCHRITTE[3].davor, FELD = SCHRITTE[3].abschnitte.map((a) => a.bis), OBEN = BUEHNEN.find((b) => b.stufe === UEBER).y, OHNE = { gekauft: ['transport-1'] };
// n: so viele Teile der zweiten Etage sitzen an jedem Pfeiler
const stand = (n, mehr) => spiel(Array.isArray(n) ? n.map((x) => ZWEI - AB + x) : ZWEI - AB + n, mehr);
const mitBuehne = (n = 0, mehr) => { const s = oben(UEBER, mehr); return setze(s, ALLE_PFEILER.map((p) => ZWEI + (Array.isArray(n) ? n[p] : n))); };
const lauf = (s, [dx, dz], t = 1, springt = false) => { for (let i = 0; i < t * 60; i++) laufe(s, dx, dz, DT, hindernisseUeberall(s), springt); return s; };
function geh(s, [x, z], sek = 6, nah = 0.08) {
  const f = s.figur;
  for (let i = 0; i < sek * 60 && Math.hypot(x - f.x, z - f.z) > nah; i++) laufe(s, x - f.x, z - f.z, DT, hindernisseUeberall(s));
  return Math.hypot(x - f.x, z - f.z) <= nah;
}
const boden = (s, x, z, y = Y) => Math.abs(grund(s, M.x + x, M.z + z, y + 0.2).y - y) < 0.1;

test('Bauplan: 102 Teile je Pfeiler in zwei Feldern, und für den Schaft bleiben genau 1.326 Stücke zu 5 Trägern', () => {
  assert.deepEqual([SCHRITTE[3].je, FELD, SCHAFT_AB, TURM_TEILE_ZIEL - SCHAFT_TEILE], [102, [50, 102], ZWEI + 102, 5 * 1326]);
  // Alles liegt unter dem Boden und zwischen den Pfeilern. In der Mitte bleibt es frei
  for (const t of TURMTEILE.slice(SCHRITTE[3].ab, SCHAFT_TEILE)) for (const [x, y, z] of [t.von, t.bis]) {
    assert.ok(y < Y - 0.1 && y > Y - 1.2, `${y}`);
    assert.ok(Math.max(Math.abs(x - M.x), Math.abs(z - M.z)) > 3.4 && Math.max(Math.abs(x - M.x), Math.abs(z - M.z)) < 6.6);
  }
});

test('Mit dem letzten Träger an den Pfeilern macht die Hebebühne Platz. Erst wenn sie oben ist, geht es weiter', () => {
  const s = oben(16); setze(s, [ZWEI, ZWEI, ZWEI - 1, ZWEI]);
  assert.deepEqual([buehneWartet(s), machtPlatz(s), imBau(s)], [{ stufe: UEBER, fehlen: [2] }, false, [2]]);
  stelle(s, 0, 5, s.aufzug.buehne);
  assert.ok(setzeEin(s, offeneTeile(s)[0]));
  assert.deepEqual(s.ereignisse.filter((e) => ['schritt-fertig', 'ebene'].includes(e.typ)), [{ typ: 'schritt-fertig', nr: 2 }], 'über der zweiten Etage gibt es keinen Steg');
  s.hand = { art: 'traeger', menge: 2 };
  assert.deepEqual([machtPlatz(s), imBau(s), offeneTeile(s), abschnittVon(s, 0), setzeEin(s, SCHRITTE[3].ab)], [true, [], [], null, false]);
  assert.match(naechsterSchritt(s).text, /Hebebühne macht Platz/);
  lass(s, 1); assert.ok(s.aufzug.buehne > Y && s.figur.y === s.aufzug.buehne && machtPlatz(s));
  lass(s, 3);
  assert.deepEqual([s.aufzug.buehne, s.figur.y, buehneRuht(s), machtPlatz(s), imBau(s), buehneWartet(s)], [OBEN, OBEN, UEBER, false, [0, 1, 2, 3], { stufe: UEBER + 1, fehlen: [0, 1, 2, 3] }]);
  assert.deepEqual(ALLE_PFEILER.map((p) => [offeneTeile(s, p).length, abschnittVon(s, p).name]), ALLE_PFEILER.map(() => [50, 'Zweite Etage, Feld 1']));
  assert.ok(s.ereignisse.some((e) => e.typ === 'buehne-steigt' && e.stufe === UEBER && !e.zuerst));
  // Wer keinen Aufzug hat, baut gleich weiter
  assert.deepEqual(imBau(stand(0, OHNE)), [0, 1, 2, 3]);
});

test('Der Boden wächst Feld für Feld, Seile halten davor, und am Ende liegt er überall bis auf den Schacht', () => {
  // So weit reicht der Boden vom ersten Pfeiler nach rechts
  const weite = (n) => { const s = mitBuehne([n, 0, 0, 0]); let x = -2.5; while (boden(s, x + 0.05, 7.5)) x += 0.05; return x; }, w = [0, ...FELD].map(weite);
  assert.ok(Math.abs(w[0] + 2.05) < 0.11 && w[1] - w[0] > 0.4 && w[1] < -1.4 && Math.abs(w[2]) < 0.2, `${w}`);
  for (const n of [0, ...FELD]) for (const p of ALLE_PFEILER) for (const arm of [0, 1]) {
    const s = mitBuehne(ALLE_PFEILER.map((q) => (q === p ? n : 0))), ix = istRechts(p) ? -1 : 1, iz = istHinten(p) ? 1 : -1;
    // Auf dem Steg los, zur Mitte hin: einmal dort, wo der Bohlensteg hinkommt, einmal daneben
    for (const quer of [3.2, 5.2, 7.5]) {
      stelle(s, arm ? -ix * quer : -ix * 2.6, arm ? -iz * 2.6 : -iz * quer, Y); lauf(s, arm ? [0, iz] : [ix, 0], 1.3); // nicht weiter: Hinter dem Steg des Nachbarn ist sein Pfeiler noch offen
      assert.ok(s.figur.y === Y && !s.liegt, `${n} an ${p + 1}, Arm ${arm} bei ${quer}: ${JSON.stringify(s.figur)}`);
    }
  }
  // Ist einer fertig, kommt man über den Bohlensteg zum Nachbarn
  for (const [n, quer, drueben] of [[0, 5.2, true], [60, 5.2, true], [0, 7.5, false], [102, 7.5, true]]) {
    const s = mitBuehne([102, n, 0, 0]); stelle(s, -2.6, quer, Y); lauf(s, [1, 0], 1.5);
    assert.deepEqual([s.figur.x > M.x + 2.07, s.figur.y], [drueben, Y], `${n} bei ${quer}: ${JSON.stringify(s.figur)}`);
  }
  // Alles fertig: überall Boden, auch in den Pfeilern und in der Mitte. Vorher ist die Mitte offen
  for (const mehr of [undefined, OHNE]) {
    const s = mehr ? stand(102, mehr) : mitBuehne(102), fast = mehr ? stand([102, 102, 101, 102], mehr) : mitBuehne([102, 102, 101, 102]);
    assert.deepEqual([etageFertig(s, 1), etageFertig(fast, 1), brauchtAufzug(s)], [true, false, !!mehr]);
    for (let x = -8.2; x < 8.3; x += 0.41) for (let z = -8.2; z < 8.3; z += 0.41) if (Math.max(Math.abs(x), Math.abs(z)) > SCHACHT + 0.12) assert.ok(boden(s, x, z), `Lücke bei ${x} ${z}`);
    assert.ok(!boden(fast, 0, 1.5) && !boden(fast, 1.5, 0) && !boden(s, 0, -0.5));
    // Rundherum hält das Geländer, nur an Treppen und Brettern ist es offen. In den Schacht fällt man nicht
    for (const [x, z] of [[0, 7], [0, -7], [7.7, 0], [-7.7, 0], [7.6, 7.6], [-7.6, -7.6]]) for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { stelle(s, x, z, Y); lauf(s, [dx, dz], 6); assert.ok(Math.abs(s.figur.y - Y) < 0.1, `von ${x} ${z} nach ${dx} ${dz}: ${JSON.stringify(s.figur)}`); }
  }
});

test('Seile am Steg hängen erst, wenn die Bühne weg ist: Bis dahin geht man einfach hinüber', () => {
  const s = oben(16); setze(s, ALLE_PFEILER.map(() => ZWEI));
  stelle(s, -2.6, 5.2, Y); lauf(s, [1, 0], 1);
  assert.ok(s.figur.x > M.x - 1 && s.figur.y === Y);
  const t = lass(s, 5); stelle(t, -2.6, 5.2, Y); lauf(t, [1, 0], 2);
  assert.ok(t.figur.x < M.x - 2.2 && t.figur.y === Y, JSON.stringify(t.figur));
});

test('Leitern: an jeder Ecke hinauf und hinunter, die Seile der Bühne sind nur dort offen, und einen Kran hängt man hier nicht auf', () => {
  const s = mitBuehne(0);
  for (const p of ALLE_PFEILER) for (const tempo of [1, 5, 10]) {
    const e = GERUEST[ebeneNr(p, UEBER)], t = e.leiter, wo = `an ${p + 1}, Tempo ${tempo}`; s.tempo.stufe = tempo;
    assert.deepEqual([stehtEbene(s, e.nr), Math.sign(t.fuss[0] - M.x), Math.sign(t.fuss[1] - M.z)], [true, istRechts(p) ? 1 : -1, istHinten(p) ? -1 : 1]);
    stelle(s, t.fuss[0] - M.x, t.fuss[1] - M.z, Y); assert.equal(ebeneVon(s).nr, e.unter);
    assert.ok(geh(s, t.kopf, 3) && s.figur.y === OBEN && !s.figur.luft, `${wo}, hinauf: ${JSON.stringify(s.figur)}`); assert.equal(ebeneVon(s).nr, e.nr);
    let halb = false;
    for (let i = 0; i < 240 && Math.hypot(t.fuss[0] - s.figur.x, t.fuss[1] - s.figur.z) > 0.08; i++) { laufe(s, t.fuss[0] - s.figur.x, t.fuss[1] - s.figur.z, DT, hindernisseUeberall(s)); halb ||= ebeneVon(s).treppe === t; assert.ok(!s.figur.luft, `${wo}: fällt`); }
    assert.ok(halb && s.figur.y === Y, `${wo}, hinunter: ${JSON.stringify(s.figur)}`);
  }
  // Überall sonst hält das Seil
  for (const [x, z, d] of [[0, 6, [1, 0]], [0, 6, [-1, 0]], [0, -5, [1, 0]], [5, 0, [0, 1]], [-5, 0, [0, -1]], [0, 7.5, [0, 1]], [7.5, 0, [1, 0]]]) { stelle(s, x, z, OBEN); lauf(s, d, 3); assert.equal(s.figur.y, OBEN, `${x} ${z} ${d}`); }
  // Springt man darüber, landet man auf dem Steg, und es passiert nichts
  s.tempo.stufe = 1; stelle(s, -1.7, 6, OBEN); lauf(s, [-1, 0], 0.25, true); lauf(s, [0, 0], 1.5); assert.deepEqual([s.figur.y, s.liegt], [Y, 0]);
  // Ohne Bühne gibt es weder Leiter noch diese Ebene, auch nicht mitten im höchsten Sprung
  const ohne = stand(0, { ...OHNE, hand: { art: 'traeger', menge: 1 } }); ohne.sprung.stufe = 10; stelle(ohne, -2.6, 5.2, Y);
  let hoch = 0;
  for (let i = 0; i < 90; i++) { laufe(ohne, 0, 0, DT, hindernisseUeberall(ohne), i === 0); hoch = Math.max(hoch, ohne.figur.y); assert.equal(GERUEST[ebeneVon(ohne).nr].stufe, STEGE_JE); zielAmTurm(ohne); }
  assert.ok(hoch > OBEN && ohne.figur.y === Y);
});

test('Jedes Teil erreicht man von Boden, der schon liegt. Monteure kommen über die Leitern hin und zurück', () => {
  const s = mitBuehne(0), lager = [[-1.2, 7.4, 0], [1.2, -5.4, 0], [-4.9, 1.4, 0], [6.4, -0.7, 1]].map(([x, z, d]) => stelleAuf(s, x, z, d));
  let leitern = 0;
  for (let n = 0; n < 408; n++) {
    const p = n % 4;
    for (const teil of naechsteTeile(s, p).values()) {
      const orte = standplaetze(teil).filter((o) => stehtEbene(s, o.ebene));
      assert.ok(orte.some((o) => GERUEST[o.ebene].stufe === STEGE_JE), `Teil ${teil}`);
      for (const ort of orte) {
        const y = GERUEST[ort.ebene].y;
        assert.ok(erreicht({ x: ort.x, z: ort.z, y }, teil) && GERUEST[ort.ebene].pfeiler === p, `Teil ${teil} von ${JSON.stringify(ort)}`);
        assert.ok(Math.abs(grund(s, ort.x, ort.z, y + 0.2).y - y) < 0.1, `Teil ${teil}: kein Boden bei ${JSON.stringify(ort)}`);
        if (n % 23) continue;
        for (const b of lager) {
          const von = platzVor(b), hin = laufweg(s, von, ort), zurueck = laufweg(s, ort, von), l = wegBis(von, { nr: von.ebene, treppe: false, frei: von.frei }, ort, s);
          leitern += hin.some((q) => Math.abs(q.x - GERUEST[ebeneNr(p, UEBER)].leiter.start[0]) < 0.01 && Math.abs(q.z - GERUEST[ebeneNr(p, UEBER)].leiter.start[1]) < 0.01);
          assert.ok(Math.abs(hin.at(-1).l - l) < 3 && Math.abs(zurueck.at(-1).l - l) < 4, `${hin.at(-1).l} ${zurueck.at(-1).l} ${l}`);
          for (const weg of [hin, zurueck]) for (let i = 1; i < weg.length; i++) for (let j = 0; j <= 6; j++) {
            const [u, v] = [weg[i - 1], weg[i]], [x, h, z] = ['x', 'y', 'z'].map((w) => u[w] + ((v[w] - u[w]) * j) / 6);
            assert.ok(Math.abs(grund(s, x, z, h + 0.45).y - h) < 0.45, `kein Boden bei ${[x - M.x, h, z - M.z].map((w) => w.toFixed(2))} auf dem Weg von ${b.x - M.x} ${b.z - M.z} zu ${JSON.stringify(ort)}`);
          }
        }
      }
    }
    assert.ok(setzeEin(s, [...naechsteTeile(s, p).values()][0]));
  }
  assert.ok(leitern > 100 && etageFertig(s, 1));
  assert.deepEqual(s.ereignisse.filter((e) => e.typ === 'abschnitt').map((e) => e.praemie).sort((a, b) => a - b), [90, 90, 90, 90, 120, 120, 120, 120]);
  assert.deepEqual(s.ereignisse.filter((e) => e.typ === 'schritt-fertig').map((e) => e.nr), [3]);
  // Darüber geht es gleich weiter
  assert.deepEqual([imBau(s), abschnittVon(s, 0).name], [[0, 1, 2, 3], 'Schaft, Stück 1 von 22']);
});

test('Vier Monteure bauen die Etage von der Bühne aus fertig, jeder an seinem Pfeiler, und niemand steht in der Luft', () => {
  const s = ganzeAnlage(16, 5); setze(s, ALLE_PFEILER.map(() => ZWEI));
  const auf = s.bauten.filter((b) => b.boden), vorher = auf.map((b) => [b.x, b.z]);
  let bis = 0;
  for (; bis < 60 * 60 && !etageFertig(s, 1); bis += 0.05) {
    for (const b of auf) b.traeger = 25;
    laufenLassen(s, 0.05);
    if (Math.round(bis * 20) % 7) continue;
    for (const a of s.arbeiter) { const o = a.gang?.ort; if (o && buehneRuht(s)) assert.ok(Math.abs(grund(s, o.x, o.z, o.y + 0.45).y - o.y) < 0.45, `${a.name}: ${o.x - M.x} ${o.y} ${o.z - M.z}`); }
    if (jePfeiler(s).every((n) => n > ZWEI && n < SCHAFT_AB)) assert.deepEqual(s.arbeiter.map((a) => a.pfeiler).sort(), [0, 1, 2, 3]);
  }
  console.log(`   vier einfache Monteure brauchen für die zweite Etage ${(bis / 60).toFixed(1)} Minuten`);
  assert.ok(etageFertig(s, 1) && bis < 60 * 25);
  assert.deepEqual([auf.map((b) => [b.x, b.z]), auf.every((b) => b.y === OBEN && GERUEST[b.ebene].stufe === UEBER)], [vorher, true]);
  // Neben der Station steht jeder auf der Bühne, auch wenn sie ganz am Rand steht
  for (const [x, z, d] of [[-1.4, 5.2, 0], [1.4, -6.2, 0], [4.9, 1.4, 0], [-5.4, -1.4, 0]]) { const t = mitBuehne(0), o = platzVor(stelleAuf(t, x, z, d)); assert.ok(boden(t, o.x - M.x, o.z - M.z, OBEN), `${x} ${z}: ${o.x - M.x} ${o.z - M.z}`); }
});

test('Aufzug: Mit der Etage kommt eine Haltestelle dazu, die Tasten zählen von unten nach oben, und man steigt dort aus', () => {
  const namen = (s) => haltestellen(s).map((h) => h.id), fast = mitBuehne([102, 102, 101, 102]);
  assert.deepEqual([namen(fast), haltHoehe(fast, 'zwei')], [['boden', 'etage', 'buehne'], null]);
  stelle(fast, 0, 0.5, OBEN); Object.assign(fast.aufzug, { y: OBEN, nach: 'buehne' }); assert.ok(inKabine(fast) && !fahre(fast, 'zwei'));
  const s = mitBuehne(102);
  assert.deepEqual([namen(s), haltestellen(s).map((h) => haltHoehe(s, h.id))], [['boden', 'etage', 'zwei', 'buehne'], [KABINE.boden, ETAGE_Y, Y, OBEN]]);
  stelle(s, 0, 0.5, KABINE.boden); lass(s, 1);
  for (const [id, y] of [['zwei', Y], ['buehne', OBEN], ['zwei', Y], ['etage', ETAGE_Y], ['zwei', Y]]) { assert.ok(fahre(s, id)); lass(s, 9); assert.deepEqual([s.figur.y, istOffen(s, id)], [y, true], id); }
  lauf(s, [0, 1], 1); assert.ok(s.figur.y === Y && s.figur.z > TUER.z);
  // Hier baut man nichts hin, und Bänder gibt es keine
  assert.deepEqual([bodenHier(s), kannBand(s)], [undefined, false]);
  // Ruft man die Kabine nicht, ist die Tür zu
  s.aufzug.nach = 'boden'; stelle(s, 0, 4, Y); s.aufzug.y = KABINE.boden;
  for (let i = 0; i < 200; i++) laufe(s, 0, -1, DT, hindernisseUeberall(s));
  assert.ok(s.figur.y === Y && s.figur.z > M.z + SCHACHT, JSON.stringify(s.figur));
  lass(s, 9); assert.ok(istOffen(s, 'zwei'), 'sie kommt von selbst');
  const t = entpacke(packe(s)); assert.deepEqual([t.aufzug.nach, t.aufzug.y, t.figur.y, t.aufzug.buehne], ['zwei', Y, Y, OBEN]);
  // Aus einem kaputten Stand kommt niemand an eine Etage, die es noch nicht gibt
  assert.equal(entpacke(JSON.stringify({ ...JSON.parse(packe(fast)), aufzug: { ...fast.aufzug, nach: 'zwei', y: Y } })).aufzug.nach, 'boden');
});

test('Hinweis und Pfeil führen hinunter zur Baustelle und zum nächsten Pfeiler', () => {
  const s = mitBuehne(0); s.hand = { art: 'traeger', menge: 3 }; stelle(s, -1.2, 6, OBEN);
  assert.equal(naechsterSchritt(s).text, 'Steig die Leiter hinunter zum ersten Pfeiler');
  const am = zielAmTurm(s), t = GERUEST[ebeneNr(0, UEBER)].leiter;
  assert.ok(Math.hypot(am.punkt.x - t.kopf[0], am.punkt.z - t.kopf[1]) < 0.01, JSON.stringify(am));
  assert.ok(geh(s, t.kopf) && geh(s, t.fuss)); assert.match(naechsterSchritt(s).text, /Setz die Träger am Turm ein/);
  // Vom Boden aus mit dem Aufzug zur Bühne: Taste 3, denn die Etage gibt es noch nicht
  stelle(s, 0, 0.5, KABINE.boden); Object.assign(s.aufzug, { y: KABINE.boden, nach: 'boden' });
  assert.equal(naechsterSchritt(s).text, 'Fahr zur Hebebühne: Taste 3');
  // Hier fertig: Liegt der Bohlensteg, geht es gleich hinüber, sonst über die Bühne
  const u = mitBuehne([102, 0, 102, 102]); u.hand = { art: 'traeger', menge: 1 }; stelle(u, -2.6, 5.2, Y);
  assert.equal(naechsterSchritt(u).text, 'Hier ist alles dran: Geh oben hinüber zum zweiten Pfeiler');
  const von = { ebene: ebeneNr(0, STEGE_JE), x: M.x - 2.6, z: M.z + 5.2 }, dort = { ebene: ebeneNr(1, STEGE_JE), x: M.x + 2.6, z: M.z + 5.2 }, w = obenHerum(u, von, { nr: von.ebene, treppe: false }, dort);
  assert.deepEqual([w.stufe, w.etappen.length > 0 && w.d < 8, laufweg(u, von, dort).every((q) => q.y === Y)], [STEGE_JE, true, true]);
  // Wer dem Pfeil folgt, baut alles fertig
  const b = mitBuehne([92, 90, 96, 88]); b.tempo.stufe = 5; stelle(b, 0, 6, OBEN);
  for (let i = 0; i < 60 * 240 && !etageFertig(b, 1); i++) {
    b.hand = { art: 'traeger', menge: 2 };
    const z = zielAmTurm(b), f = b.figur;
    if (z.teil !== null && erreicht(f, z.teil) && Math.abs(f.y - Y) < 0.1) { setzeEin(b, z.teil); continue; }
    const da = z.hinauf || z.drueben || z.text ? z.punkt : z, d = Math.hypot(da.x - f.x, da.z - f.z), leiter = GERUEST.filter((e) => e.stufe === UEBER).map((e) => e.leiter).find((l) => Math.hypot(l.kopf[0] - f.x, l.kopf[1] - f.z) < 0.15 || Math.hypot(l.fuss[0] - f.x, l.fuss[1] - f.z) < 0.15);
    if (d < 0.15 && leiter) { geh(b, f.y > Y + 1 ? leiter.fuss : leiter.kopf, 3); continue; }
    laufe(b, da.x - f.x, da.z - f.z, DT, hindernisseUeberall(b)); laufenLassen(b, DT);
  }
  assert.ok(etageFertig(b, 1), JSON.stringify([jePfeiler(b), b.figur, zielAmTurm(b)]));
});

test('Spielstände: Bis v0.45.0 war hier Schluss. Es geht gleich weiter, und die Bühne fährt von selbst hinauf', () => {
  const s = ganzeAnlage(16, 1); setze(s, ALLE_PFEILER.map(() => ZWEI)); stelle(s, -2.6, 5.2, Y);
  const alt = (fassung, x = s) => entpacke(JSON.stringify({ ...JSON.parse(packe(x)), fassung })), neu = alt(27);
  assert.deepEqual([neu.ereignisse, alt(FASSUNG).ereignisse, neu.aufzug.buehne, neu.bauten.filter((b) => b.boden).length], [[{ typ: 'neu-oben', nr: 3 }], [], Y, 4]);
  lass(neu, 36);
  assert.deepEqual([neu.aufzug.buehne, neu.figur.y, imBau(neu)], [OBEN, Y, [0, 1, 2, 3]]);
  // Mitten drin: Teile, Bühne und Stationen bleiben, wie sie sind
  const t = neu; for (const p of [0, 2, 2]) setzeEin(t, offeneTeile(t, p).at(-1));
  const da = entpacke(packe(t));
  assert.deepEqual([jePfeiler(da), da.gesetzt.toSorted(), da.aufzug.buehne, da.bauten.filter((b) => b.boden).map((b) => [b.x, b.z, b.y, b.ebene])], [jePfeiler(t), t.gesetzt.toSorted(), OBEN, t.bauten.filter((b) => b.boden).map((b) => [b.x, b.z, b.y, b.ebene])]);
  // Unsinn: Etage angefangen, obwohl ein Pfeiler noch nicht so weit ist
  assert.deepEqual(jePfeiler(entpacke(JSON.stringify({ ...JSON.parse(packe(s)), platziert: 11040, jePfeiler: [2790, 2790, 2790, 2670] }))), [2790, 2750, 2750, 2750]);
});

test('Wer den Aufzug erst jetzt kauft: Die Bühne fährt gleich über der zweiten Etage aus, nicht durch sie hindurch', () => {
  for (const n of [0, 60, 102]) {
    const s = stand(n, { gekauft: ['transport-1', 'plan-kran', 'plan-aufzug'], geld: 5000 }); stelle(s, 5, 40, 0);
    assert.ok(kaufe(s, 'aufzug')); laufenLassen(s, DT);
    assert.ok(s.aufzug.buehne > Y && s.aufzug.buehne < Y + 0.1);
    lass(s, 4); assert.deepEqual([s.aufzug.buehne, machtPlatz(s)], [OBEN, false]);
  }
});
