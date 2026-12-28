// Fernrohre auf der zweiten Etage: Sie stehen richtig, jeder Fund ist von einem aus zu sehen, zählt nur einmal und bleibt gespeichert

import test from 'node:test';
import assert from 'node:assert/strict';
import { TURM_MITTE as M } from '../src/daten/baustelle.js';
import { ZWEI_Y } from '../src/daten/aufzug.js';
import { BLICK, FERNROHRE, FUNDE } from '../src/daten/fernrohr.js';
import { GANZ, SCHRITTE } from '../src/daten/turm.js';
import { hindernisseUeberall } from '../src/regeln/bauen.js';
import { auge, entdecke, fernrohre, imRohr, offenVon, zielAuf } from '../src/regeln/fernrohr.js';
import { grund, laufe } from '../src/regeln/klettern.js';
import { entpacke, packe } from '../src/regeln/speichern.js';
import { aktionAn, neuesSpiel, stationHier } from '../src/regeln/spiel.js';

const mitTurm = (je) => { const s = neuesSpiel(); Object.assign(s, { platziert: je.reduce((a, b) => a + b), jePfeiler: je }); return s; };
const fertig = () => mitTurm(GANZ.map(() => SCHRITTE[4].davor));
const richtung = (nr, { dreh, neig }) => { const w = FERNROHRE[nr].w + dreh, c = Math.cos(neig); return [-Math.sin(w) * c, -Math.sin(neig), -Math.cos(w) * c]; };

test('Vier Fernrohre, sobald die zweite Etage steht. Man kommt heran, aber nicht hindurch', () => {
  assert.equal(fernrohre(mitTurm([2851, 2852, 2852, 2852].map((n) => n - 52))).length, 0);
  const s = fertig(); assert.equal(fernrohre(s).length, 4);
  for (const f of FERNROHRE) {
    // Einen Schritt davor, zur Turmmitte hin
    const [dx, dz] = [Math.sin(f.w), Math.cos(f.w)], x = f.x + dx * 0.7, z = f.z + dz * 0.7;
    assert.ok(Math.abs(grund(s, x, z, ZWEI_Y + 0.2).y - ZWEI_Y) < 0.1, `Boden vor Fernrohr ${f.nr}`);
    Object.assign(s.figur, { x, z, y: ZWEI_Y });
    const st = stationHier(s, { x, y: ZWEI_Y + 0.84, z, rx: -dx, ry: 0, rz: -dz });
    assert.equal(st.schluessel, `fernrohr-${f.nr}`); assert.equal(aktionAn(s, st).id, 'durchschauen');
    for (let i = 0; i < 90; i++) laufe(s, -dx, -dz, 1 / 60, hindernisseUeberall(s));
    assert.ok(Math.hypot(s.figur.x - f.x, s.figur.z - f.z) > 0.25, 'Es steht im Weg'); assert.ok(s.figur.y > ZWEI_Y - 0.1, 'Man fällt nicht hinunter');
    aktionAn(s, st).tu(s, st); assert.deepEqual(s.ereignisse.at(-1), { typ: 'fernrohr', nr: f.nr });
  }
});

test('Jeder Fund lässt sich mit seinen Fernrohren anpeilen, und keine zwei liegen übereinander', () => {
  assert.equal(FUNDE.length, 10); assert.equal(new Set(FUNDE.map((f) => f.id)).size, 10);
  for (const f of FUNDE) for (const nr of f.von) {
    const z = zielAuf(nr, f.ort);
    assert.ok(Math.abs(z.dreh) < BLICK.seite - 0.05 && z.neig > -BLICK.hoch && z.neig < BLICK.runter, `${f.id} von ${nr}: ${JSON.stringify(z)}`);
    for (const feld of [BLICK.nah, BLICK.anfang]) assert.equal(imRohr(nr, richtung(nr, z), feld)?.id, f.id, `${f.id} bei ${feld} Grad`);
    // Daneben zählt nicht
    assert.notEqual(imRohr(nr, richtung(nr, { ...z, dreh: z.dreh + 0.12 }), BLICK.anfang)?.id, f.id);
  }
  // Von jedem Fernrohr aus gibt es etwas zu sehen
  for (const { nr } of FERNROHRE) assert.ok(offenVon(neuesSpiel(), nr).length >= 2, `Fernrohr ${nr}`);
  for (const f of FUNDE) for (const nr of f.von) { const [x, , z] = auge(FERNROHRE[nr]); assert.ok(Math.hypot(f.ort[0] - x, f.ort[2] - z) > 20 && Math.hypot(f.ort[0] - M.x, f.ort[2] - M.z) < 130, f.id); }
});

test('Entdeckt ist entdeckt: zählt einmal, bringt kein Geld und bleibt im Spielstand', () => {
  const s = fertig(), geld = s.geld;
  assert.ok(entdecke(s, 'maler')); assert.ok(!entdecke(s, 'maler')); assert.ok(!entdecke(s, 'quatsch'));
  assert.equal(offenVon(s, 2).length, 1); assert.equal(s.geld, geld);
  assert.deepEqual(entpacke(packe(s)).entdeckt, ['maler']);
  for (const f of FUNDE) entdecke(s, f.id);
  assert.deepEqual(s.ereignisse.filter((e) => e.typ === 'entdeckt').map((e) => e.alle), [...Array(9).fill(false), true]);
  // Unsinn aus einer Datei fliegt hinaus
  assert.deepEqual(entpacke(JSON.stringify({ ...JSON.parse(packe(s)), entdeckt: ['frosch', 'frosch', 7, 'x'] })).entdeckt, ['frosch']);
});

test('Wer die zweite Etage schon hat, erfährt beim Laden davon', () => {
  const roh = (s, fassung) => { const r = JSON.parse(packe(s)); delete r.entdeckt; return entpacke(JSON.stringify({ ...r, fassung })).ereignisse.some((e) => e.typ === 'fernrohr-neu'); };
  assert.deepEqual([roh(fertig(), 31), roh(fertig(), 32), roh(neuesSpiel(), 31)], [true, false, false]);
});
