// Der Schaft über der zweiten Etage: Stücke zu fünft, die Hebebühne steigt Ebene für Ebene mit, darunter hängt der Rundgang

import test from 'node:test';
import assert from 'node:assert/strict';
import { FASSUNG, aktionAn, hinweisAn, laufenLassen, naechsterSchritt, stationHier } from '../src/regeln/spiel.js';
import { beginneBau, hindernisseUeberall, zielOrtOben } from '../src/regeln/bauen.js';
import { buehneRuht, buehneWartet, haltHoehe, leiternAuf, rundgang } from '../src/regeln/aufzug.js';
import { ebeneVon, grund, laufe, stehtEbene } from '../src/regeln/klettern.js';
import { erreicht, platzVor, schaftWeg, standplaetze, wegZu, zielAmTurm } from '../src/regeln/einsetzen.js';
import { jeMinute, kommtNichtHin, laufweg } from '../src/regeln/monteur.js';
import { entpacke, packe } from '../src/regeln/speichern.js';
import { amSchaft, brauchtAufzug, etageFertig, fertig, imBau, jePfeiler, machtPlatz, naechsteTeile, offeneTeile, setzeStueck } from '../src/regeln/turmbau.js';
import { BUEHNEN, ETAGE_Y, KABINE, RUNDGANG, SCHACHT, ZWEI_Y as Y } from '../src/daten/aufzug.js';
import { TURM_MITTE as M, pfeilerBei } from '../src/daten/baustelle.js';
import { GERUEST, OBERSTE, STEGE_JE, UEBER, ebeneNr } from '../src/daten/geruest.js';
import { ABSCHNITTE, ALLE_PFEILER, SCHAFT, SCHAFT_AB, SCHAFT_TEILE, SCHRITTE, SPITZE_AB, STUECK, imStueck, TURMTEILE } from '../src/daten/turm.js';
import { TURM_TEILE_ZIEL } from '../src/daten/werte.js';
import { DT, ganzeAnlage, haenge, lass, oben, rad, setze, spiel, stelle, stelleAuf } from './oben.js';

const VOLL = SCHRITTE[4].ebenen, bisEbene = (k) => SCHAFT_AB + (k ? VOLL[k - 1] : 0); // so viele Teile sitzen, wenn k Ebenen des Schafts fertig sind
const hoch = (k) => SCHAFT.y(k + 1); // dort hält die Bühne, während an der k-ten Ebene (ab 0) gebaut wird
const alle = (n) => ALLE_PFEILER.map(() => n), steht = (s) => jePfeiler(s).every((n) => n >= SPITZE_AB); // der Schaft ist fertig, danach kommt die Spitze
// Alle Ecken haben k Ebenen fertig, die Bühne steht schon darüber. dazu: so viele Teile sitzen an jeder Ecke von der nächsten
function amBau(k, dazu = [0, 0, 0, 0], mehr) {
  const s = oben(UEBER, mehr);
  setze(s, dazu.map((n) => bisEbene(k) + n));
  s.aufzug.buehne = hoch(k); if (s.aufzug.nach === 'buehne') s.aufzug.y = hoch(k);
  laufenLassen(s, DT); s.ereignisse.length = 0;
  return s;
}
const lauf = (s, [dx, dz], t = 1, springt = false) => { for (let i = 0; i < t * 60; i++) laufe(s, dx, dz, DT, hindernisseUeberall(s), springt && !i); return s; };
function geh(s, [x, z], sek = 6, nah = 0.08) {
  const f = s.figur;
  for (let i = 0; i < sek * 60 && Math.hypot(x - f.x, z - f.z) > nah; i++) laufe(s, x - f.x, z - f.z, DT, hindernisseUeberall(s));
  return Math.hypot(x - f.x, z - f.z) <= nah;
}

test('Bauplan: 300 Stücke zu fünf Trägern je Ecke in 22 Ebenen, und für die Spitze bleiben 126', () => {
  const ende = SCHRITTE[5].ab;
  assert.deepEqual([SCHRITTE[4].je, SPITZE_AB, ende, TURM_TEILE_ZIEL - ende, VOLL.length], [1500, SCHAFT_AB + 1500, 17408, 126 * STUECK, 22]);
  assert.ok(VOLL.every((v, k) => (v - (VOLL[k - 1] ?? 0)) % STUECK === 0));
  assert.equal(ABSCHNITTE.filter((a) => a.name.startsWith('Schaft')).length, 88);
  assert.ok(ABSCHNITTE.every((a) => a.praemie > 0));
  for (let nr = SCHAFT_TEILE; nr < ende; nr++) {
    const t = TURMTEILE[nr], k = VOLL.findIndex((v) => (nr - SCHAFT_TEILE) % 1500 < v), stueck = imStueck(nr), innen = Math.max(...[t.von, t.bis].map(([x, , z]) => Math.max(Math.abs(x - M.x), Math.abs(z - M.z))));
    assert.ok(stueck.includes(nr) && stueck.every((n) => TURMTEILE[n].strang === t.strang && TURMTEILE[n].achse[0].every((w, i) => w === t.achse[0][i])));
    for (const [x, y, z] of [t.von, t.bis]) {
      // Jede Ebene bleibt unter den Balken der Bühne, innerhalb der Wand und weg vom Aufzugschacht
      assert.ok(y > SCHAFT.y(k) - 0.75 && y < SCHAFT.y(k + 1) - 0.33, `${nr}: ${y}`);
      assert.ok(Math.max(Math.abs(x - M.x), Math.abs(z - M.z)) < SCHAFT.halb(k) + 0.06, `${nr}`);
    }
    // Auch die Mitte eines schrägen Trägers bleibt weg vom Schacht
    for (let w = 0; w <= 1; w += 0.25) { const x = t.von[0] + (t.bis[0] - t.von[0]) * w - M.x, z = t.von[2] + (t.bis[2] - t.von[2]) * w - M.z; assert.ok(Math.max(Math.abs(x), Math.abs(z)) > SCHACHT + 0.12, `${nr}: ${x} ${z}`); }
    assert.ok(innen > SCHACHT + 0.12);
  }
  // Ganz oben ist er so schmal wie der echte: 10 Meter. Und genau so hoch
  assert.ok(Math.abs(SCHAFT.halb(22) - 1.6) < 1e-9 && Math.abs(SCHAFT.y(22) - 88.152) < 1e-6);
});

test('Hebebühne: Sie steigt, sobald alle vier Ecken eine Ebene fertig haben, und nimmt die Figur auf Bühne und Rundgang mit', () => {
  assert.deepEqual([BUEHNEN.at(-1).stufe, OBERSTE, BUEHNEN.at(-1).y], [38, 38, SCHAFT.y(22)]);
  for (const k of [0, 1, 9, 15, 20]) {
    const n = VOLL[k] - (VOLL[k - 1] ?? 0), s = amBau(k, [n, n, n - STUECK, n]);
    assert.deepEqual([buehneRuht(s), imBau(s), buehneWartet(s), machtPlatz(s)], [UEBER + k, [2], { stufe: UEBER + k + 1, fehlen: [2] }, false], `Ebene ${k}`);
    // Einmal steht man oben, einmal auf dem Rundgang ganz außen
    const auf = k ? RUNDGANG[k].aussen - 0.3 : 3;
    stelle(s, k % 2 ? 0 : 1.5, k % 2 ? 6 : auf, k % 2 ? hoch(k) : SCHAFT.y(k));
    const teil = offeneTeile(s, 2)[0];
    assert.equal(offeneTeile(s, 2).length, STUECK);
    assert.ok(setzeStueck(s, teil));
    assert.deepEqual([machtPlatz(s), imBau(s), offeneTeile(s).length, setzeStueck(s, imStueck(teil).at(-1) + 1)], [true, [], 0, false]);
    s.hand = { art: 'traeger', menge: 5 }; s.staerke.stufe = 5;
    assert.match(naechsterSchritt(s).text, /steigt eine Ebene höher/);
    lass(s, 4);
    assert.deepEqual([s.aufzug.buehne, buehneRuht(s), imBau(s)], [hoch(k + 1), UEBER + k + 1, [0, 1, 2, 3]]);
    if (k % 2) assert.equal(s.figur.y, hoch(k + 1));
    else if (k) assert.ok(Math.abs(s.figur.y - SCHAFT.y(k + 1)) < 1e-6 && !s.liegt, `Rundgang ${k}: ${JSON.stringify(s.figur)}`);
    else assert.equal(s.figur.y, Y, 'innen auf der zweiten Etage bleibt man stehen');
  }
});

test('Wer den Aufzug nicht hat, kommt am Schaft nicht weiter, und das Spiel sagt warum', () => {
  const s = spiel(0, { gekauft: ['transport-1', 'plan-kran'], hand: { art: 'traeger', menge: 5 } }); setze(s, alle(SCHAFT_AB)); s.staerke.stufe = 5;
  assert.deepEqual([brauchtAufzug(s), imBau(s), offeneTeile(s), fertig(s)], [true, [], [], false]);
  assert.match(naechsterSchritt(s).text, /brauchst du den Aufzug/); assert.equal(naechsterSchritt(s).ziel, 'upgrades');
  s.gekauft.push('plan-aufzug'); assert.equal(naechsterSchritt(s).ziel, 'werkzeuge');
  s.gekauft.push('aufzug'); lass(s, 8);
  assert.deepEqual([brauchtAufzug(s), imBau(s), s.aufzug.buehne], [false, [0, 1, 2, 3], hoch(0)]);
});

test('Rundgang: rundherum Bohlen, innen und außen hält das Seil, und Leitern führen an jeder Ecke hinauf und hinunter', () => {
  for (const k of [1, 6, 12, 21]) {
    const s = amBau(k), r = rundgang(s), y = SCHAFT.y(k), mitte = r.form.innen + 0.45;
    assert.ok(Math.abs(r.y - y) < 1e-6 && r.form.k === k);
    for (let w = -mitte; w <= mitte; w += 0.2) for (const [x, z] of [[w, mitte], [w, -mitte], [mitte, w], [-mitte, w]]) assert.ok(Math.abs(grund(s, M.x + x, M.z + z, y + 0.2).y - y) < 1e-6, `Lücke bei ${x} ${z}`);
    // Einmal herum, dann gegen die Seile
    stelle(s, -mitte, mitte, y);
    for (const [x, z] of [[mitte, mitte], [mitte, -mitte], [-mitte, -mitte], [-mitte, mitte]]) assert.ok(geh(s, [M.x + x, M.z + z], 9) && s.figur.y === y, `Ebene ${k}: ${JSON.stringify(s.figur)}`);
    for (const [x, z, d] of [[0, mitte, [0, 1]], [0, mitte, [0, -1]], [mitte, 0, [1, 0]], [mitte, 0, [-1, 0]], [-mitte, -mitte, [-1, -1]]]) { stelle(s, x, z, y); lauf(s, d, 1.5); assert.equal(s.figur.y, y, `Ebene ${k}, ${d}`); }
    for (const p of ALLE_PFEILER) {
      const e = GERUEST[ebeneNr(p, UEBER + k)], leitern = leiternAuf(s, e);
      assert.equal(leitern.length, k > 16 ? 1 : 2, 'ganz oben ist nur noch Platz für eine');
      for (const t of leitern) for (const tempo of [1, 10]) {
        s.tempo.stufe = tempo;
        // Auch schräg daneben kommt man hinauf: Die Leiter fängt einen
        for (const neben of [0, 0.45, -0.45]) {
          const [rx, rz] = t.richtung, wo = `Ebene ${k}, Ecke ${p + 1}, Tempo ${tempo}, ${neben} daneben`;
          stelle(s, t.fuss[0] - M.x + rz * neben, t.fuss[1] - M.z + rx * neben, y);
          lauf(s, [rx, rz], 2.2 / (1 + 0.1 * tempo));
          assert.ok(Math.abs(s.figur.y - hoch(k)) < 1e-6, `${wo}, hinauf: ${JSON.stringify(s.figur)}`);
          stelle(s, t.kopf[0] - M.x + rz * neben * 0.8, t.kopf[1] - M.z + rx * neben * 0.8, hoch(k));
          for (let i = 0; i < 150 && s.figur.y > y; i++) { laufe(s, -rx, -rz, DT, hindernisseUeberall(s)); if (s.figur.y > y) assert.ok(!s.figur.luft, `${wo}: fällt`); }
          assert.equal(s.figur.y, y, `${wo}, hinunter: ${JSON.stringify(s.figur)}`);
        }
      }
    }
  }
});

test('Mit voller Sprungkraft springt man vom Rundgang auf die Hebebühne, und hinunterspringen kostet nichts', () => {
  for (const k of [1, 8, 21]) {
    const s = amBau(k), g = BUEHNEN.at(-1).halb, an = Math.max(g, RUNDGANG[k].innen + 0.2) + 0.2; s.sprung.stufe = 10; s.tempo.stufe = 5;
    stelle(s, -g - 0.35, an, SCHAFT.y(k)); s.tempo.stufe = 1;
    for (let i = 0; i < 90; i++) laufe(s, s.figur.y > SCHAFT.y(k) + 1.9 || i > 24 ? 1 : 0, 0, DT, hindernisseUeberall(s), i === 0);
    assert.equal(s.figur.y, hoch(k), `Ebene ${k}: ${JSON.stringify(s.figur)}`);
    stelle(s, -g + 0.3, an, hoch(k)); lauf(s, [-1, 0], 0.4, true); lauf(s, [0, 0], 2);
    assert.deepEqual([Math.abs(s.figur.y - SCHAFT.y(k)) < 1e-6, s.liegt], [true, 0], JSON.stringify(s.figur));
  }
});

test('Jedes Stück erreicht man vom Rundgang aus, Monteure haben überall Holz unter den Füßen, und ihr Weg ist so lang wie gerechnet', () => {
  for (let k = 0; k < 22; k++) {
    const s = amBau(k), y = SCHAFT.y(k), lager = (k % 4 ? [[-1.2, 7.4, 0]] : [[-1.2, 7.4, 0], [1.2, -5.4, 0], [-4.9, 1.4, 0], [6.4, -0.7, 1]]).map(([x, z, d]) => stelleAuf(s, x, z, d));
    for (const p of ALLE_PFEILER) for (const teil of offeneTeile(s, p).filter((nr) => imStueck(nr)[0] === nr)) {
      const orte = standplaetze(teil);
      assert.ok(orte.length, `Stück ${teil} auf Ebene ${k}`);
      for (const ort of orte) {
        assert.ok(stehtEbene(s, ort.ebene) && erreicht({ x: ort.x, z: ort.z, y }, teil) && GERUEST[ort.ebene].y === y, `Stück ${teil} von ${JSON.stringify(ort)}`);
        assert.ok(!erreicht({ x: ort.x, z: ort.z, y: hoch(k) }, teil), 'von der Bühne aus nicht');
        assert.ok(Math.abs(grund(s, ort.x, ort.z, y + 0.2).y - y) < 0.1);
        for (const b of lager) {
          const von = platzVor(b);
          for (const [a, z] of [[von, ort], [ort, von]]) {
            const weg = laufweg(s, a, z), w = schaftWeg(s, a, z);
            assert.ok(Math.abs(weg.at(-1).l - w.d) < 0.02 && w.leiter, `${weg.at(-1).l} ${w.d}`);
            assert.ok(Math.hypot(weg.at(-1).x - z.x, weg.at(-1).z - z.z) < 1e-6);
            if (teil % 3) continue;
            for (let i = 1; i < weg.length; i++) for (let j = 0; j <= 5; j++) {
              const [u, v] = [weg[i - 1], weg[i]], [x, h, zz] = ['x', 'y', 'z'].map((q) => u[q] + ((v[q] - u[q]) * j) / 5);
              assert.ok(Math.abs(grund(s, x, zz, h + 0.45).y - h) < 0.45, `Ebene ${k}: kein Boden bei ${[x - M.x, h, zz - M.z].map((q) => q.toFixed(2))}`);
            }
          }
        }
      }
    }
  }
});

test('Einsetzen: Ein Träger reicht für ein ganzes Stück aus fünf Teilen, und er bringt so viel Geld wie überall', () => {
  const s = amBau(3), teil = offeneTeile(s, 0)[0], ort = standplaetze(teil)[0]; s.geld = 0;
  s.staerke.stufe = 1; stelle(s, ort.x - M.x, ort.z - M.z, SCHAFT.y(3));
  // Das Beste zuerst: ein Glanzstück für 30, ein polierter für 2, ein normaler für 1. Das ganze Stück bekommt seine Farbe
  s.hand = { art: 'traeger', menge: 3, poliert: 1, glanz: 1 };
  for (const [n, geld, guete] of [[1, 30, 2], [2, 2, 1], [3, 1, 0]]) {
    const st = stationHier(s), aktion = aktionAn(s, st), vorher = s.geld; s.ereignisse.length = 0;
    assert.equal(aktion.text, n < 3 ? `Träger einsetzen (noch ${4 - n})` : 'Träger einsetzen');
    aktion.tu(s, st);
    const sitzt = imStueck(st.teil), da = s.ereignisse.filter((e) => e.typ === 'platziert');
    assert.deepEqual([s.hand?.menge ?? 0, s.geld - vorher, da.length, da.filter((e) => !e.mit).map((e) => e.geld), sitzt.map((nr) => Number(s.guete[nr] ?? 0))], [3 - n, geld, 5, [geld], Array(5).fill(guete)]);
    assert.equal(jePfeiler(s)[0], bisEbene(3) + 5 * n); assert.ok(!offeneTeile(s, 0).some((nr) => sitzt.includes(nr)));
  }
  // Auch mit Stärke 1 schickt einen niemand zum Training
  s.hand = { art: 'traeger', menge: 1 }; assert.equal(naechsterSchritt(s).ziel, 'turm');
});

test('Hinweis und Pfeil: vom Boden bis zum Stück und weiter, bis die Ebene steht', () => {
  for (const k of [0, 4, 21]) {
    const s = amBau(k); s.staerke.stufe = 5; s.tempo.stufe = 5; s.hand = { art: 'traeger', menge: 5 };
    stelle(s, 0, 0.5, KABINE.boden); Object.assign(s.aufzug, { y: KABINE.boden, nach: 'boden' });
    assert.equal(naechsterSchritt(s).text, k ? 'Fahr zur Hebebühne: Taste 4' : naechsterSchritt(s).text); if (!k) assert.match(naechsterSchritt(s).text, /^Fahr zur (Hebebühne: Taste 4|zweiten Etage: Taste 3)$/);
    for (const [x, z, y] of [[0, 12, 0], [-2.6, 5.2, Y], [-6, 6, ETAGE_Y]]) { stelle(s, x, z, y); assert.ok(naechsterSchritt(s).am, `Ebene ${k} von ${x} ${z} ${y}: ${JSON.stringify(naechsterSchritt(s))}`); }
    stelle(s, 0, 6.5, hoch(k)); s.aufzug.nach = 'boden';
    assert.match(naechsterSchritt(s).text, k ? /hinunter auf den Rundgang/ : /hinunter auf die zweite Etage/);
    // Nur dem Pfeil nach: Mit leeren Händen geht es zurück nach oben
    const n = VOLL[k] - (VOLL[k - 1] ?? 0), lager = stelleAuf(s, 1.2, 6.4, 0, 0);
    setze(s, [n - 10, n - 5, n, n - 5].map((x) => bisEbene(k) + x)); s.gesetzt = []; stelle(s, 0, 4, hoch(k));
    let gesetzt = 0, i = 0;
    for (; i < 60 * 120 && !machtPlatz(s) && !steht(s); i++) {
      lager.traeger = 25;
      const f = s.figur;
      if (!s.hand) { const st = stationHier(s); if (st?.baute === lager) { s.hand = { art: 'traeger', menge: 5 }; continue; } }
      const z = s.hand ? zielAmTurm(s) : naechsterSchritt(s).am ?? wegZu(s, lager);
      if (s.hand && z.teil !== null && !z.hinauf && erreicht(f, z.teil)) { assert.ok(setzeStueck(s, z.teil)); s.hand = null; gesetzt++; continue; }
      const { nr, treppe } = ebeneVon(s), [px, , pz] = schaftWeg(s, { ebene: nr, x: f.x, z: f.z }, z, treppe || null).punkte[0], da = { x: px, z: pz }, t = z.leiter && leiternAuf(s, GERUEST[ebeneNr(pfeilerBei(z.punkt.x, z.punkt.z), UEBER + k)]).find((l) => Math.hypot((z.hinauf > 0 ? l.fuss : l.kopf)[0] - f.x, (z.hinauf > 0 ? l.fuss : l.kopf)[1] - f.z) < 0.15);
      if (t) { assert.ok(geh(s, z.hinauf > 0 ? t.kopf : t.fuss, 3)); continue; }
      laufe(s, da.x - f.x, da.z - f.z, DT, hindernisseUeberall(s));
    }
    assert.deepEqual([gesetzt, k === 21 ? steht(s) : machtPlatz(s)], [4, true], `Ebene ${k}: ${gesetzt} nach ${i / 60} s, ${JSON.stringify(s.figur)}`);
  }
});

test('Vier Monteure bauen den Schaft von der Bühne aus fertig, jeder trägt einen Träger für ein ganzes Stück', () => {
  const s = ganzeAnlage(16, 2); setze(s, alle(bisEbene(0))); const auf = s.bauten.filter((b) => b.boden), vorher = auf.map((b) => [b.x, b.z]), zeiten = [];
  lass(s, 36); assert.equal(buehneRuht(s), UEBER);
  let t = 0, letzte = 0, ebenen = 1;
  for (; t < 3600 && !steht(s); t += 0.05) {
    for (const b of auf) b.traeger = 25;
    laufenLassen(s, 0.05);
    const ruht = buehneRuht(s);
    if (ruht >= UEBER + ebenen) { zeiten.push(t - letzte); letzte = t; ebenen++; }
    assert.ok(jePfeiler(s).every((n) => (n - SCHAFT_AB) % STUECK === 0));
    if (Math.round(t * 20) % 9) continue;
    for (const a of s.arbeiter) { const o = a.gang?.ort; if (o && ruht) assert.ok(Math.abs(grund(s, o.x, o.z, o.y + 0.45).y - o.y) < 0.45, `${a.name}: ${o.x - M.x} ${o.y} ${o.z - M.z}`); }
  }
  console.log(`   vier einfache Monteure mit vollen Stationen brauchen für den Schaft ${(t / 60).toFixed(1)} Minuten, die erste Ebene ${zeiten[0].toFixed(0)} s, die vorletzte ${zeiten.at(-1).toFixed(0)} s`);
  assert.ok(steht(s), JSON.stringify([t, jePfeiler(s), s.aufzug.buehne]));
  assert.deepEqual([auf.map((b) => [b.x, b.z]), auf.every((b) => b.y === hoch(21)), s.aufzug.buehne, s.platziert, imBau(s), fertig(s)], [vorher, true, hoch(21), SCHRITTE[5].ab, [0, 1, 2, 3], false]);
});

test('Steht eine Station vor einer Leiter, bleibt die weg, und niemand läuft durch sie hindurch', () => {
  const s = amBau(5), e = GERUEST[ebeneNr(0, UEBER + 5)], [vorn] = e.leitern, b = stelleAuf(s, -1.4, vorn.kopf[1] - M.z, 0);
  assert.deepEqual(leiternAuf(s, e), [e.leitern[1]]);
  const w = schaftWeg(s, platzVor(b), standplaetze(offeneTeile(s, 0)[0])[0]); assert.ok(w && w.leiter !== vorn);
  // Sie stehen dort, wo der Rundgang liegt, und nur auf der Höhe, auf der die Bühne gerade hält
  for (const q of GERUEST) if (q.imSchaft && q.stufe !== UEBER + 5) assert.deepEqual(leiternAuf(s, q), []);
  // Unterwegs steht keine
  s.aufzug.buehne += 0.5; assert.deepEqual(leiternAuf(s, e), []);
});

test('Wasserrad: Es hebt auch bis unter die Spitze', () => {
  const s = ganzeAnlage(16, 2); setze(s, alle(bisEbene(20))); s.aufzug.buehne = hoch(20); s.arbeiter = []; laufenLassen(s, DT);
  for (const b of s.bauten.filter((x) => x.boden)) b.traeger = 0;
  Object.assign(s.aufzug, { kette: [], blank: [] }); s.aufzug.unten.traeger = 20; s.aufzug.oben.traeger = 0; s.baender = []; s.umbau++;
  for (const b of s.bauten.filter((x) => !x.boden && x.art === 'sammel')) b.traeger = 0;
  lass(s, 175); // so lange sind sie auch mit dem langsamsten Rad höchstens unterwegs
  assert.deepEqual([rad(s, 'oben').inhalt.traeger, s.aufzug.kette.length], [10, 10], 'der Trog ist voll, der Rest wartet auf der Kette');
  assert.equal(haltHoehe(s, 'buehne'), hoch(20));
});

test('Spielstände: Aus v0.46.0 geht es gleich weiter, mitten im Schaft bleibt alles, wie es war, und Unsinn wird geradegerückt', () => {
  const s = ganzeAnlage(16, 1); setze(s, alle(SCHAFT_AB)); for (const b of s.bauten) if (b.boden) b.traeger = 0; s.baender = []; s.umbau++; lass(s, 36); setze(s, alle(SCHAFT_AB));
  const alt = entpacke(JSON.stringify({ ...JSON.parse(packe(s)), fassung: 28 }));
  assert.deepEqual([alt.ereignisse, imBau(alt), etageFertig(alt, 1), amSchaft(alt)], [[{ typ: 'neu-oben', nr: 4 }, { typ: 'fernrohr-neu' }], [0, 1, 2, 3], true, true]);
  assert.deepEqual(entpacke(JSON.stringify({ ...JSON.parse(packe(s)), fassung: FASSUNG })).ereignisse, []);
  const t = amBau(7), b = stelleAuf(t, 1.2, 6.4, 0, 9); for (const p of [0, 0, 1, 3]) setzeStueck(t, offeneTeile(t, p).at(-1), null, p ? 1 : 2);
  stelle(t, -RUNDGANG[7].innen - 0.6, 0, SCHAFT.y(7));
  t.arbeiter = [{ id: 900, beruf: 'monteur', selten: 'standard', stufe: 1, name: 'Luc', bart: true, platz: `baute-${b.id}`, lernt: null, zurueck: null }]; lass(t, 0.5);
  assert.deepEqual([b.traeger, t.arbeiter[0].gang.traegt], [8, true]);
  const da = entpacke(packe(t));
  assert.deepEqual([jePfeiler(da), da.gesetzt.toSorted(), da.guete, da.aufzug.buehne, da.figur.y, da.bauten.find((x) => x.boden).traeger], [jePfeiler(t), t.gesetzt.toSorted(), t.guete, hoch(7), SCHAFT.y(7), 9]);
  // Bis v0.49.0 trug er fünf auf einmal: Beim Laden liegen alle wieder in seiner Station
  const frueher = JSON.parse(packe(t)); frueher.arbeiter[0].gang.stueck = [2, 1, 0, 0, 0]; frueher.bauten.find((x) => x.boden).traeger = 4;
  const wieder = entpacke(JSON.stringify(frueher)).bauten.find((x) => x.boden); assert.deepEqual([wieder.traeger, wieder.glanz, wieder.poliert], [9, 1, 1]);
  assert.ok(jeMinute(t, t.arbeiter[0]) > 3);
  // Unsinn: halbe Stücke, eine Ecke zu weit, krumme Anzahl
  const roh = JSON.parse(packe(t)), je = (liste, mehr) => { const u = entpacke(JSON.stringify({ ...roh, jePfeiler: liste, platziert: liste.reduce((a, c) => a + c), ...mehr })); return u; };
  for (const u of [je([bisEbene(7) + 3, bisEbene(7), bisEbene(7), bisEbene(7)]), je([bisEbene(9), bisEbene(7), bisEbene(7), bisEbene(7)]), je(alle(bisEbene(7)), { platziert: 4 * bisEbene(7) + 13 }), je(alle(bisEbene(7)), { gesetzt: [SCHAFT_TEILE + VOLL[6] + 2] })]) {
    lass(u, 60); // so weit fährt die Bühne, falls sie muss
    assert.ok(jePfeiler(u).every((n) => (n - SCHAFT_AB) % STUECK === 0) && imBau(u).length > 0, `${jePfeiler(u)}`);
    for (const p of imBau(u)) assert.ok(setzeStueck(u, [...naechsteTeile(u, p).values()][0]));
  }
});

test('Auf dem Rundgang stellt man nichts hin, das Spiel schickt einen auf die Hebebühne', () => {
  const s = amBau(6); s.lager.unshift({ id: s.naechsteId++, art: 'sammel', traeger: 0 });
  stelle(s, -RUNDGANG[6].innen - 0.5, 1, SCHAFT.y(6)); assert.ok(beginneBau(s));
  assert.match(naechsterSchritt(s).text, /Auf dem Rundgang ist kein Platz/);
  const ort = zielOrtOben(s, s.figur.x - 1, s.figur.z); assert.deepEqual([ort.passt, /auf die Hebebühne/.test(ort.warum)], [false, true]);
  stelle(s, 0, 5, hoch(6)); assert.match(naechsterSchritt(s).text, /Platz auf der Hebebühne/); assert.ok(zielOrtOben(s, M.x + 1.2, M.z + 6.4).passt);
});

test('Ein Monteur, dessen Station nicht auf der Hebebühne steht, wartet im Schaft, und die anderen übernehmen seine Ecke', () => {
  const s = amBau(5), unten = haenge(s, 0, 25), oben = [[-1.2, 7.4], [1.2, -7.4]].map(([x, z]) => stelleAuf(s, x, z, 0, 25));
  s.arbeiter = [unten, ...oben].map((b, i) => ({ id: 900 + i, beruf: 'monteur', selten: 'standard', stufe: 1, name: 'Luc', bart: true, platz: `baute-${b.id}`, lernt: null, zurueck: null, pfeiler: i }));
  const vorher = jePfeiler(s);
  for (let t = 0; t < 60 * 60 * 8 && !machtPlatz(s); t++) { for (const b of oben) b.traeger = 25; laufenLassen(s, DT); }
  assert.deepEqual([unten.traeger, s.arbeiter[0].gang, s.arbeiter[0].pfeiler, kommtNichtHin(s, s.arbeiter[0]), kommtNichtHin(s, s.arbeiter[1]), jeMinute(s, s.arbeiter[0])], [25, undefined, undefined, true, false, 0]);
  assert.ok(machtPlatz(s) && jePfeiler(s).every((n, p) => n > vorher[p]), `${jePfeiler(s)}`);
  // Am ersten Stück kommt er noch über die zweite Etage hin
  const t = amBau(0), b = haenge(t, 0, 25); t.arbeiter = [{ ...s.arbeiter[0], platz: `baute-${b.id}` }]; lass(t, 60);
  assert.ok(!kommtNichtHin(t, t.arbeiter[0]) && jePfeiler(t)[0] > SCHAFT_AB);
});
