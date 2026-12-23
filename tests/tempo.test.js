// Misst, wie schnell es vorangeht. Der Bot läuft ohne Pause, ein Mensch braucht etwas länger.

import test from 'node:test';
import assert from 'node:assert/strict';
import { TURMTEILE } from '../src/daten/turm.js';
import { fertig, naechsterSchritt, neuesSpiel } from '../src/regeln/spiel.js';
import { kaufe } from '../src/regeln/ausbau.js';
import { spieleBis, stelleAllesAuf } from './bot.js';

test('Tempo am Anfang: 12 Träger bis zum ersten Kauf dauern 3 bis 4 Minuten', () => {
  const s = spieleBis((x) => x.platziert >= 12);
  console.log(`   erster Kauf nach ${(s.spielzeit / 60).toFixed(1)} Minuten`);
  assert.ok(s.spielzeit > 3 * 60 && s.spielzeit < 4 * 60, `${s.spielzeit} s`);
});

// Sekunden je Träger, wenn man genau das gekauft hat
function jeTraeger(...ids) {
  const s = neuesSpiel();
  Object.assign(s, { geld: 1e4, warBeimHaendler: true });
  for (const id of ids) assert.ok(kaufe(s, id), id);
  stelleAllesAuf(s);
  spieleBis((x) => x.platziert >= 8, { s, dt: 1 / 20 });
  const seit = s.spielzeit;
  spieleBis((x) => x.platziert >= 68, { s, dt: 1 / 20 });
  return (s.spielzeit - seit) / 60;
}

test('die ersten Käufe bringen jeder für sich etwas', () => {
  const weg = ['formen-1', 'ofen-1', 'schaufel', 'werkzeuge-1', 'transport-1'], zeiten = [jeTraeger()];
  for (let i = 1; i <= weg.length; i++) zeiten.push(jeTraeger(...weg.slice(0, i)));
  console.log(`   Sekunden je Träger: ${zeiten.map((z, i) => `${i ? weg[i - 1] : 'von Hand'} ${z.toFixed(1)}`).join(', ')}`);
  for (let i = 1; i < 5; i++) assert.ok(zeiten[i] < zeiten[i - 1] * 0.93, `${weg[i - 1]} bringt zu wenig`);
  assert.ok(zeiten[5] < zeiten[4], 'auch das erste Band spart Zeit');
});

test('der ganze Pfeiler: Käufe kommen regelmäßig, am Ende geht es viel schneller als am Anfang', () => {
  const kaeufe = [];
  const halb = spieleBis((x) => x.platziert >= 1100, { kauft: true, kaeufe, maxSekunden: 12 * 3600, dt: 1 / 20 });
  const bis = halb.spielzeit;
  const s = spieleBis(fertig, { s: halb, kauft: true, kaeufe, maxSekunden: 12 * 3600, dt: 1 / 20 });
  const abstand = kaeufe.map((k, i) => k.min - (kaeufe[i - 1]?.min ?? 0)), amEnde = (s.spielzeit - bis) / (TURMTEILE.length - 1100);
  if (process.env.LISTE) console.log(kaeufe.map((k, i) => `${k.min.toFixed(1)} min (+${abstand[i].toFixed(1)}) ${k.name} (${k.preis}), ${k.traeger} Träger`).join('\n'));
  console.log(`   Pfeiler fertig nach ${(s.spielzeit / 3600).toFixed(1)} Stunden, ${kaeufe.length} Käufe, längste Pause ${Math.max(...abstand).toFixed(1)} Minuten, am Ende ${amEnde.toFixed(1)} s je Träger`);
  assert.equal(s.platziert, TURMTEILE.length);
  assert.ok(Math.max(...abstand) < 5.5, 'keine zu langen Pausen zwischen zwei Käufen');
  assert.ok(amEnde < 3, 'am Anfang sind es 17 s je Träger');
  assert.equal(naechsterSchritt(s).ziel, null);
});
