// Über der ersten Etage: offene Seiten zur Turmmitte, Leitern von der Hebebühne hinauf und gerade Wege für Monteure

import test from 'node:test';
import assert from 'node:assert/strict';
import { hindernisseUeberall } from '../src/regeln/bauen.js';
import { ebeneVon, grund, laufe } from '../src/regeln/klettern.js';
import { platzVor, standplaetze, wegBis, zielAmTurm } from '../src/regeln/einsetzen.js';
import { laufweg } from '../src/regeln/monteur.js';
import { aufBauflaeche, warumNichtAufBuehne } from '../src/regeln/oben.js';
import { laufenLassen, naechsterSchritt } from '../src/regeln/spiel.js';
import { BUEHNEN, VOR_LEITERN } from '../src/daten/aufzug.js';
import { TURM_MITTE as M, istHinten, istRechts } from '../src/daten/baustelle.js';
import { EBENEN, GERUEST, ebeneNr } from '../src/daten/geruest.js';
import { ALLE_PFEILER, TURMTEILE } from '../src/daten/turm.js';
import { AB, DT, lass, oben, setze, spiel, stelle, stelleAuf, stufe } from './oben.js';

const LEITERN = GERUEST.filter((e) => e.leiter && !e.schwebt), lauf = (s, [dx, dz], t = 1, springt = false) => { for (let i = 0; i < t * 60; i++) laufe(s, dx, dz, DT, hindernisseUeberall(s), springt); return s; };
// Läuft geradeaus dorthin und bleibt stehen
function geh(s, [x, z], sek = 6, nah = 0.08) {
  const f = s.figur;
  for (let i = 0; i < sek * 60 && Math.hypot(x - f.x, z - f.z) > nah; i++) laufe(s, x - f.x, z - f.z, DT, hindernisseUeberall(s));
  return Math.hypot(x - f.x, z - f.z) <= nah;
}

// Auf der Bühne eine Ebene unter dieser Leiter. Nur an ihrem Pfeiler steht der nächste Steg schon, sonst stiege die Bühne gleich
const unterLeiter = ({ pfeiler: p, stufe: n }) => { const s = oben(n - 1); setze(s, ALLE_PFEILER.map((q) => AB + stufe(q === p ? n : n - 1))); lass(s, 0.1); return s; };

test('Leitern gibt es an jedem Pfeiler dort, wo die nächste Treppe außen steht, an der Ecke zur Turmmitte', () => {
  assert.deepEqual(LEITERN.map((e) => [e.pfeiler, e.stufe]).sort((a, b) => a[0] - b[0] || a[1] - b[1]), ALLE_PFEILER.flatMap((p) => [[p, 11], [p, 12], [p, 15], [p, 16]]));
  for (const { leiter: t, pfeiler: p } of LEITERN) {
    const weit = [t.fuss[0] - M.x, t.fuss[1] - M.z];
    assert.deepEqual([Math.sign(weit[0]), Math.sign(weit[1])], [istRechts(p) ? 1 : -1, istHinten(p) ? -1 : 1]);
    assert.ok(Math.hypot(...weit) < 5 && Math.abs(weit[1]) > 1.3, JSON.stringify(weit)); // am Schacht kommt man vorbei
  }
});

test('Man kommt jede Leiter hinauf und hinunter, von der Bühne und vom Steg aus', () => {
  for (const e of LEITERN) for (const vomSteg of [false, true]) for (const tempo of [1, 5]) {
    const { leiter: t, pfeiler: p, stufe: n, unter, nr } = e, s = unterLeiter(e), wo = `Leiter auf ${n} an ${p + 1}, ${vomSteg ? 'vom Steg' : 'von der Bühne'}, Tempo ${tempo}`; s.tempo.stufe = tempo;
    if (vomSteg) { stelle(s, t.neben[0][0] - M.x, t.neben[0][1] - M.z, t.y1); assert.ok(geh(s, t.neben[1]) && geh(s, t.fuss), `${wo}: ${JSON.stringify(s.figur)}`); } else stelle(s, t.fuss[0] - M.x, t.fuss[1] - M.z, t.y1);
    assert.deepEqual([ebeneVon(s).nr, s.figur.y], [unter, t.y1], wo);
    let i = 0, halb = false;
    for (; i < 400 && !(ebeneVon(s).nr === nr && Math.hypot(t.kopf[0] - s.figur.x, t.kopf[1] - s.figur.z) < 0.1); i++) { laufe(s, t.kopf[0] - s.figur.x, t.kopf[1] - s.figur.z, DT, hindernisseUeberall(s)); assert.ok(!s.figur.luft, `${wo}: fällt`); halb ||= ebeneVon(s).treppe === t; }
    assert.ok(i < 200 && halb && Math.abs(s.figur.y - t.y2) < 1e-6, `${wo}: ${i} ${JSON.stringify(s.figur)}`);
    assert.ok(geh(s, t.fuss) && s.figur.y === t.y1 && !s.liegt, `${wo}, hinunter: ${JSON.stringify(s.figur)}`);
  }
  // Auch bei nur 15 Bildern je Sekunde
  const { leiter: t } = LEITERN[0], s = unterLeiter(LEITERN[0]); stelle(s, t.fuss[0] - M.x, t.fuss[1] - M.z, t.y1);
  for (let i = 0; i < 60; i++) laufe(s, t.kopf[0] - s.figur.x, t.kopf[1] - s.figur.z, 1 / 15, hindernisseUeberall(s));
  assert.equal(s.figur.y, t.y2);
});

test('Die Leiter gehört zur Bühne: Steigt sie auf diese Ebene, ist die alte weg, und niemand hängt in der Luft', () => {
  const e = LEITERN.find((x) => x.pfeiler === 0 && x.stufe === 11), { leiter: t } = e, s = unterLeiter(e), mitte = [t.start[0] + t.richtung[0] * 0.18, t.start[1]];
  assert.ok(Math.abs(grund(s, ...mitte, t.y2).y - (t.y1 + t.y2) / 2) < 0.02);
  stelle(s, mitte[0] - M.x, mitte[1] - M.z, (t.y1 + t.y2) / 2);
  setze(s, ALLE_PFEILER.map(() => AB + stufe(11)));
  for (let i = 0; i < 60 * 6; i++) { laufe(s, 0, 0, DT, hindernisseUeberall(s)); laufenLassen(s, DT); }
  assert.deepEqual([s.aufzug.buehne, s.figur.y, s.liegt], [e.y, e.y, 0]);
  assert.equal(grund(s, ...mitte, e.y - 0.5).y < t.y1 + 0.01, true, 'unter der Bühne steht keine Leiter mehr');
});

test('Sprungkraft 10: Von der Bühne springt man auf den nächsten Steg. Mit weniger geht es nicht, und durch einen Boden kommt man nie', () => {
  // Hinstellen, hochspringen und oben nach vorn: So macht es ein Spieler
  const versuche = (s, x, z, nach) => { stelle(s, x - M.x, z - M.z, s.aufzug.buehne); for (let i = 0; i < 100; i++) { const vor = s.figur.y > s.aufzug.buehne + 2.06 || !s.figur.luft && i > 5; laufe(s, vor ? nach[0] - s.figur.x : 0, vor ? nach[1] - s.figur.z : 0, DT, hindernisseUeberall(s), i === 2); } return s.figur.y; };
  for (const n of [11, 12, 14, 15, 16]) for (const p of ALLE_PFEILER) { // zum 13. Steg führt genau dort die Treppe hinauf
    const e = GERUEST[ebeneNr(p, n)], s = oben(n - 1); setze(s, ALLE_PFEILER.map((q) => AB + stufe(q === p ? n : n - 1))); lass(s, 0.1);
    const kante = istRechts(p) ? e.aussen.x1 : e.aussen.x2, zurMitte = istRechts(p) ? -1 : 1, z = istHinten(p) ? e.aussen.z2 - 1.3 : e.aussen.z1 + 1.3, wo = `Ebene ${n} an ${p + 1}`;
    for (const [sprung, soll] of [[5, false], [9, false], [10, true]]) { s.sprung.stufe = sprung; assert.equal(versuche(s, kante + zurMitte * 0.35, z, [kante - zurMitte * 0.4, z]) === e.y, soll, `${wo}, Sprungkraft ${sprung}: ${JSON.stringify(s.figur)}`); }
    // Direkt darunter stößt man mit dem Kopf an, die Füße kommen nie höher als eine Körpergröße unter den Boden
    stelle(s, kante - zurMitte * 0.3 - M.x, z - M.z, s.aufzug.buehne); let hoch = 0;
    for (let i = 0; i < 80; i++) { laufe(s, 0, 0, DT, hindernisseUeberall(s), i === 2); hoch = Math.max(hoch, s.figur.y); }
    assert.ok(hoch > e.y - 1.02 && hoch <= e.y - 1 + 1e-9 && s.figur.y === s.aufzug.buehne, `${wo}: ${hoch}`);
  }
});

test('Zur Turmmitte hängt über der ersten Etage kein Seil mehr, außen halten sie weiter', () => {
  for (const e of GERUEST.filter((q) => q.stufe > EBENEN && !q.schwebt)) {
    const { aussen: a, pfeiler: p } = e, s = spiel(stufe(16), { gekauft: ['transport-1'] }), mx = (a.x1 + a.x2) / 2 - M.x, mz = (a.z1 + a.z2) / 2 - M.z, ix = istRechts(p) ? -1 : 1, iz = istHinten(p) ? 1 : -1;
    const hin = (x, z) => { const y = GERUEST[e.nr].y; stelle(s, x, z, y); return s; }, kante = { x: (ix > 0 ? a.x2 : a.x1) - M.x, z: (iz > 0 ? a.z2 : a.z1) - M.z }, weg = { x: (ix > 0 ? a.x1 : a.x2) - M.x, z: (iz > 0 ? a.z1 : a.z2) - M.z };
    // Zur Mitte: An beiden Seiten kommt man über die Kante. Vorn und links hängt noch ein Seil
    hin(kante.x - ix * 0.5, mz); lauf(s, [ix, 0], 0.5); assert.ok((s.figur.x - M.x - kante.x) * ix > 0, `Ebene ${e.stufe} an ${p + 1}, Seite`);
    hin(mx, kante.z - iz * 0.5); lauf(s, [0, iz], 0.5); assert.ok((s.figur.z - M.z - kante.z) * iz > 0, `Ebene ${e.stufe} an ${p + 1}, hinten`);
    assert.ok(e.seile.some((q) => !q.schraeg && Math.abs(q.x1 - q.x2) < 1e-9 && Math.abs(q.x1 - M.x - weg.x) < 1e-6) && e.seile.some((q) => !q.schraeg && Math.abs(q.z1 - q.z2) < 1e-9 && Math.abs(q.z1 - M.z - weg.z) < 1e-6));
  }
  // Von Ebene 11 springt man einfach auf die Bühne hinunter
  const e = GERUEST[ebeneNr(0, 11)], s = unterLeiter(e); stelle(s, e.aussen.x2 - 0.4 - M.x, e.aussen.z2 - 1.5 - M.z, e.y); lauf(s, [1, 0], 1.5);
  assert.deepEqual([s.figur.y, s.liegt], [BUEHNEN[0].y, 0]);
});

test('Monteure auf der Bühne: Unter jedem Schritt ist Holz, sie nehmen die Leitern, und die gerechnete Länge stimmt', () => {
  for (const n of [10, 11, 12, 13, 14, 15]) {
    // An jedem Pfeiler einmal ist der nächste Steg schon da, an den anderen fehlt noch ein Träger
    const s = oben(n), hoch = n % 4; setze(s, ALLE_PFEILER.map((q) => AB + stufe(n + 1) - (q === hoch ? 0 : 1)));
    let leitern = 0;
    for (const [x, z, d] of [[-1.2, 7.4, 0], [1.2, -5.4, 0], [-4.9, 1.4, 0], [6.4, -0.7, 1]]) {
      const b = stelleAuf(s, x, z, d), p = platzVor(b), hier = { nr: p.ebene, treppe: false, frei: p.frei };
      for (const q of ALLE_PFEILER) for (let teil = TURMTEILE.findIndex((t, nr) => standplaetze(nr).some((o) => o.ebene === ebeneNr(q, n + 1))), k = 0; k < 6 && teil < TURMTEILE.length; teil += 23, k++) for (const ziel of standplaetze(teil).filter((o) => GERUEST[o.ebene]?.pfeiler === q).filter((o) => GERUEST[o.ebene]?.stufe === n || (q === hoch && GERUEST[o.ebene]?.stufe === n + 1))) {
        const hin = laufweg(s, p, ziel), zurueck = laufweg(s, ziel, p), l = wegBis(p, hier, ziel, s);
        leitern += hin.some((o) => LEITERN.some(({ leiter: t }) => Math.hypot(o.x - t.start[0], o.z - t.start[1]) < 0.01));
        assert.ok(Math.abs(hin.at(-1).l - l) < 3, `Ebene ${n}: ${hin.at(-1).l} ${l}`);
        assert.ok(Math.abs(zurueck.at(-1).l - hin.at(-1).l) < 4, `zurück ${zurueck.at(-1).l} ${hin.at(-1).l}`);
        for (const weg of [hin, zurueck]) for (let i = 1; i < weg.length; i++) for (let j = 0; j <= 6; j++) {
          const [u, v] = [weg[i - 1], weg[i]], [ox, oy, oz] = ['x', 'y', 'z'].map((w) => u[w] + ((v[w] - u[w]) * j) / 6);
          assert.ok(Math.abs(grund(s, ox, oz, oy + 0.45).y - oy) < 0.45, `Ebene ${n}, von ${x} ${z}: kein Boden bei ${[ox - M.x, oy, oz - M.z].map((w) => w.toFixed(2))}`);
        }
      }
      s.bauten = s.bauten.filter((o) => o !== b); s.umbau++;
    }
    assert.equal(leitern > 0, ![12, 13].includes(n), `Ebene ${n}: ${leitern}`);
  }
});

test('Hinweis und Pfeil: von der Bühne aus geht es die Leiter hinauf. Vor ihr baut man nichts hin', () => {
  const e = GERUEST[ebeneNr(0, 11)], t = e.leiter, s = unterLeiter(e); setze(s, s.jePfeiler.with(0, AB + stufe(12) - 40));
  stelle(s, -2, 4.6, BUEHNEN[0].y); s.hand = { art: 'traeger', menge: 2 };
  const am = zielAmTurm(s);
  if (am.hinauf > 0) { assert.equal(naechsterSchritt(s).text, 'Bring die Träger die Leiter hinauf'); assert.ok(Math.hypot(am.punkt.x - t.fuss[0], am.punkt.z - t.fuss[1]) < 0.01); } else assert.fail(`${JSON.stringify(am)}`);
  const f = VOR_LEITERN.find((x) => x.z1 < 2.4 && x.x1 > 0.9), a = { art: 'sammel', x: M.x - 1.35, z: M.z + (f.z1 + f.z2) / 2, b: 1.3, t: 0.9 };
  assert.ok(aufBauflaeche(a)); assert.equal(warumNichtAufBuehne(s, a), 'Hier muss Platz für die Leiter bleiben');
  stelle(s, 2, 2, s.aufzug.buehne);
  assert.equal(warumNichtAufBuehne(s, { ...a, z: M.z + Math.max(...VOR_LEITERN.map((x) => x.z2)) + 0.5 }), null);
});
