// Misst, wie schnell es vorangeht. Der Bot läuft ohne Pause, ein Mensch braucht länger.

import test from 'node:test';
import assert from 'node:assert/strict';
import { ABSCHNITTE, JE_PFEILER } from '../src/daten/turm.js';
import { fertig, neuesSpiel } from '../src/regeln/spiel.js';
import { kaufe, koennen } from '../src/regeln/ausbau.js';
import { spieleBis, stelleAllesAuf } from './bot.js';

// Sekunden je Träger, wenn man genau das gekauft hat
function jeTraeger(...ids) {
  const s = neuesSpiel();
  Object.assign(s, { geld: 1e4, warBeimHaendler: true });
  for (const id of ids) assert.ok(kaufe(s, id), id);
  s.staerke.stufe = koennen(s).walze; // so stark, dass er alles auf einmal wegträgt
  stelleAllesAuf(s);
  spieleBis((x) => x.platziert >= 5, { s, dt: 1 / 20 });
  const seit = s.spielzeit;
  spieleBis((x) => x.platziert >= 45, { s, dt: 1 / 20 });
  return (s.spielzeit - seit) / (s.platziert - 5);
}
const dran = (...ids) => ids.map((_, i) => jeTraeger(...ids.slice(0, i + 1)));
const liste = (zeiten) => zeiten.map((z) => z.toFixed(1)).join(' → ');

test('der Anfang ist zäh, und jedes Werkzeug macht ihn spürbar leichter', () => {
  const hand = jeTraeger(), zeiten = [hand, ...dran('schlag-2', 'schlag-3', 'trag-2')];
  console.log(`   Sekunden je Träger, erst Werkzeug: ${liste(zeiten)}`);
  assert.ok(hand > 22 && hand < 34, `von Hand: ${hand}`);
  for (let i = 1; i < zeiten.length; i++) assert.ok(zeiten[i] < zeiten[i - 1] * 0.95, `Kauf ${i} bringt zu wenig`);
  assert.ok(zeiten.at(-1) < hand * 0.65);
});

test('danach bringen Formen, Ofen und Walze zusammen immer mehr', () => {
  const werkzeug = ['schlag-2', 'schlag-3', 'schlag-4', 'schlag-5', 'trag-2', 'trag-3', 'trag-4'], stufe = (n) => ['form', `ofen-${n}`, `walze-${n}`];
  const zeiten = [werkzeug, stufe(2), stufe(3), stufe(4), stufe(5)].map((_, i, alle) => jeTraeger(...alle.slice(0, i + 1).flat()));
  console.log(`   mit bestem Werkzeug und Formen, Ofen, Walze auf Stufe 1 bis 5: ${liste(zeiten)}`);
  for (let i = 1; i < 4; i++) assert.ok(zeiten[i] < zeiten[i - 1] * 0.95, `Stufe ${i + 1} bringt zu wenig`);
  // Bei Stufe 5 ist mit der Hand kaum mehr herauszuholen. Dafür öffnet sie das Automatisieren.
  assert.ok(zeiten[4] < zeiten[3] * 1.03);
});

test('der ganze Pfeiler: 40 bis 55 Minuten Handarbeit, dann Maschinen, nie eine lange Durststrecke', () => {
  const kaeufe = [], proGang = [];
  let mittel = null, vorher = 0;
  const ziel = (n) => (x) => {
    const traegt = x.hand?.art === 'traeger' ? x.hand.menge : 0;
    if (traegt > vorher && !proGang.includes(5)) proGang.push(traegt);
    vorher = traegt;
    if (x.automatik && !mittel) mittel = x.spielzeit / 60;
    return x.platziert >= n;
  };
  const opt = { kauft: true, kaeufe, maxSekunden: 12 * 3600, dt: 1 / 20 };
  const halb = spieleBis(ziel(1100), opt), bis = halb.spielzeit;
  const s = spieleBis(ziel(JE_PFEILER), { ...opt, s: halb });
  const abstand = kaeufe.map((k, i) => k.min - (kaeufe[i - 1]?.min ?? 0)), amEnde = (s.spielzeit - bis) / (JE_PFEILER - 1100);
  if (process.env.LISTE) console.log(kaeufe.map((k, i) => `${k.min.toFixed(1)} min (+${abstand[i].toFixed(1)}) ${k.name} (${k.preis}), ${k.traeger} Träger`).join('\n'));
  console.log(`   erster Kauf nach ${kaeufe[0].min.toFixed(1)} min, Automatisieren ab ${mittel.toFixed(0)} min, Pfeiler fertig nach ${(s.spielzeit / 3600).toFixed(1)} Stunden, ${kaeufe.length} Käufe, längste Pause ${Math.max(...abstand).toFixed(1)} min, am Ende ${amEnde.toFixed(1)} s je Träger`);
  assert.ok(kaeufe[0].min > 1 && kaeufe[0].min < 2.5, 'der erste Kauf kommt schnell');
  assert.ok(mittel > 40 && mittel < 55, `Automatisieren ab ${mittel} min`);
  // Kauft er zwei Stufen der Walze im selben Gang, überspringt er eine
  const mengen = [...new Set(proGang)];
  assert.deepEqual([mengen.slice(0, 3), mengen.at(-1)], [[1, 2, 3], 5], 'er trägt Schritt für Schritt mehr auf einmal zum Turm');
  // Danach darf es länger dauern: Jeden Träger setzt man selbst ein, und die Verbesserungen kosten mehr
  const pause = (spaet) => Math.max(...abstand.filter((_, i) => kaeufe[i].min > mittel === spaet));
  assert.ok(pause(false) < 5.5, `keine zu langen Pausen zwischen zwei Käufen: ${pause(false)} min`);
  assert.ok(pause(true) < 7, `auch später nicht: ${pause(true)} min`);
  // Jede Prämie der Anfangsphase kann man sofort ausgeben
  for (const a of ABSCHNITTE.filter((x) => x.bis < 250)) assert.ok(kaeufe.some((k) => k.traeger >= a.bis && k.traeger < a.bis + 5), `nach „${a.name}“ gibt es gleich etwas Neues`);
  assert.ok(amEnde < 4.5, `am Ende ${amEnde} s je Träger`);
  assert.equal(s.platziert, JE_PFEILER);
  // Am zweiten Pfeiler geht es gleich weiter, auch wenn noch alles vom ersten Bauplatz kommt
  const seit = s.spielzeit;
  spieleBis(ziel(JE_PFEILER + 25), { ...opt, s });
  console.log(`   die ersten 25 Träger am zweiten Pfeiler: ${((s.spielzeit - seit) / 25).toFixed(1)} s je Träger, bevor dort etwas steht`);
});
