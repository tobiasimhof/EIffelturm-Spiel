// Das Paket für itch.io: Es passt zu den Regeln dort, verrät nichts, und die ZIP-Datei lässt sich wieder auspacken

import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { crc32, inflateRawSync } from 'node:zlib';
import { dateien, maengel, zip } from '../werkzeuge/paket.mjs';

const wurzel = new URL('..', import.meta.url);

test('Hinein kommt nur, was das Spiel braucht, und nichts davon verrät etwas', () => {
  const liste = dateien();
  assert.equal(liste[0], 'index.html');
  for (const d of liste) assert.ok(/^(index\.html$|src\/|assets\/|vendor\/)/.test(d) && !/\.md$/i.test(d), d);
  assert.deepEqual(maengel(liste), []);
  // Alles, was index.html laden will, ist dabei
  const karte = JSON.parse(readFileSync(new URL('index.html', wurzel), 'utf8').match(/<script type="importmap">([\s\S]*?)<\/script>/)[1]).imports;
  for (const ziel of Object.values(karte)) { const d = ziel.replace('./', '').replace(/\?.*/, ''); assert.ok(liste.some((x) => x === d || (d.endsWith('/') && x.startsWith(d))), d); }
  for (const o of ['LICENSE', 'License.txt']) assert.ok(liste.some((d) => d.endsWith(o)), `${o} gehört dazu`);
});

test('Die ZIP-Datei: Jede Datei kommt genauso wieder heraus', () => {
  const liste = dateien().filter((d) => /index\.html|src\/regeln|License/.test(d)), z = zip(liste);
  let o = z.readUInt32LE(z.length - 6);
  assert.equal(z.readUInt16LE(z.length - 12), liste.length);
  for (const d of liste) {
    assert.equal(z.toString('latin1', o, o + 4), 'PK\x01\x02');
    const art = z.readUInt16LE(o + 10), pruef = z.readUInt32LE(o + 16), klein = z.readUInt32LE(o + 20), n = z.readUInt16LE(o + 28), ab = z.readUInt32LE(o + 42);
    assert.equal(z.toString('utf8', o + 46, o + 46 + n), d);
    const start = ab + 30 + z.readUInt16LE(ab + 26) + z.readUInt16LE(ab + 28), roh = z.subarray(start, start + klein), inhalt = art ? inflateRawSync(roh) : roh;
    assert.equal(crc32(inhalt), pruef, d); assert.ok(inhalt.equals(readFileSync(new URL(d, wurzel))), d);
    o += 46 + n;
  }
});
