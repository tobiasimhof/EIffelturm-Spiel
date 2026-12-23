// Misst, wie schnell es vorangeht. Der Bot läuft ohne Pause, ein Mensch braucht etwas länger.

import test from 'node:test';
import assert from 'node:assert/strict';
import { TURMTEILE } from '../src/daten/turm.js';
import { fertig, naechsterSchritt } from '../src/regeln/spiel.js';
import { spieleBis } from './bot.js';

test('Tempo am Anfang: 12 Träger für die Schaufel dauern 4 bis 5 Minuten', () => {
  const s = spieleBis((x) => x.platziert >= 12);
  console.log(`   Schaufel nach ${(s.spielzeit / 60).toFixed(1)} Minuten`);
  assert.ok(s.spielzeit > 4 * 60 && s.spielzeit < 5 * 60, `${s.spielzeit} s`);
});

test('der ganze Pfeiler: Käufe kommen regelmäßig, am Ende geht es viel schneller als am Anfang', () => {
  const kaeufe = [];
  const halb = spieleBis((x) => x.platziert >= 1100, { kauft: true, kaeufe, maxSekunden: 12 * 3600, dt: 1 / 20 });
  const bis = halb.spielzeit;
  const s = spieleBis(fertig, { s: halb, kauft: true, kaeufe, maxSekunden: 12 * 3600, dt: 1 / 20 });
  const abstand = kaeufe.map((k, i) => k.min - (kaeufe[i - 1]?.min ?? 0)), jeTraeger = (s.spielzeit - bis) / (TURMTEILE.length - 1100);
  if (process.env.LISTE) console.log(kaeufe.map((k, i) => `${k.min.toFixed(1)} min (+${abstand[i].toFixed(1)}) ${k.name} (${k.preis}), ${k.traeger} Träger`).join('\n'));
  console.log(`   Pfeiler fertig nach ${(s.spielzeit / 3600).toFixed(1)} Stunden, ${kaeufe.length} Käufe, längste Pause ${Math.max(...abstand).toFixed(1)} Minuten, am Ende ${jeTraeger.toFixed(1)} s je Träger`);
  assert.equal(s.platziert, TURMTEILE.length);
  assert.ok(Math.max(...abstand) < 7.5, 'keine zu langen Pausen zwischen zwei Käufen');
  assert.ok(jeTraeger < 7, 'am Anfang sind es über 20 s je Träger');
  assert.equal(naechsterSchritt(s).ziel, null);
});
