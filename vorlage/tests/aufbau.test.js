// Prüft den Bauplan des Programms selbst. Schlägt hier etwas fehl, ist meist nicht der Test falsch, sondern etwas liegt am falschen Platz.

import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { posix } from 'node:path';
import { aktuelleVersion, seite } from '../werkzeuge/version.mjs';
import { GERAEUSCHE } from '../src/daten/klang.js';

const wurzel = new URL('..', import.meta.url), lies = (p) => readFileSync(new URL(p, wurzel), 'utf8'), da = (p) => existsSync(new URL(p, wurzel));
const alle = (p) => readdirSync(new URL(p, wurzel), { recursive: true }).map((d) => `${p}/${d.replaceAll('\\', '/')}`);
const quellen = alle('src').filter((d) => d.endsWith('.js'));
const ladet = (d) => [...lies(d).matchAll(/(?:from|^import|import\()\s*'([^']+)'/gm)].map((m) => m[1]);
const nachbarn = (d) => ladet(d).filter((z) => z.startsWith('.')).map((z) => posix.join(posix.dirname(d), z));

// Wer darf wen benutzen? main.js darf alles und wird von niemandem benutzt
const DARF = {
  kern: ['kern'], // kennt dieses Spiel nicht und lässt sich ins nächste mitnehmen
  texte: ['texte'],
  daten: ['daten', 'texte'],
  regeln: ['regeln', 'daten', 'texte', 'kern'],
  welt3d: ['welt3d', 'regeln', 'daten', 'texte', 'kern'],
  oberflaeche: ['oberflaeche', 'regeln', 'daten', 'texte', 'kern', 'version.js'],
};
const HOECHSTENS = { zeilen: 400, breite: 220 }; // englisch.js ist nur eine Liste und darf länger sein

test('Jede Schicht benutzt nur, was sie darf', () => {
  for (const d of quellen) {
    const schicht = d.split('/')[1];
    if (schicht === 'main.js' || schicht === 'version.js') continue;
    assert.ok(DARF[schicht], `${d}: diesen Ordner kennt der Bauplan nicht`);
    for (const z of nachbarn(d)) assert.ok(DARF[schicht].includes(z.split('/')[1]), `${d} darf ${z} nicht benutzen`);
  }
});

test('Regeln und Daten laufen ohne Browser, und ihr Zufall steckt im Spielstand', () => {
  for (const d of quellen.filter((q) => /^src\/(regeln|daten)\//.test(q))) assert.doesNotMatch(lies(d), /from 'three|document\.|window\.|localStorage|Math\.random\(|Date\.now|performance\.now/, d);
});

test('Niemand hängt im Kreis voneinander ab', () => {
  const fertig = new Set();
  const gehe = (d, weg) => {
    assert.ok(!weg.includes(d), `Kreis: ${[...weg.slice(weg.indexOf(d)), d].join(' → ')}`);
    if (fertig.has(d)) return;
    for (const z of nachbarn(d)) gehe(z, [...weg, d]);
    fertig.add(d);
  };
  quellen.forEach((d) => gehe(d, []));
});

test('Keine Datei wird zu groß', () => {
  for (const d of quellen.filter((q) => !q.endsWith('/englisch.js'))) {
    const z = lies(d).split('\n');
    assert.ok(z.length <= HOECHSTENS.zeilen, `${d} hat ${z.length} Zeilen: nach Themen aufteilen`);
    z.forEach((x, i) => assert.ok(x.length <= HOECHSTENS.breite, `${d}:${i + 1} ist ${x.length} Zeichen breit`));
  }
});

test('index.html kennt alle Programmdateien mit der aktuellen Version', () => {
  const html = lies('index.html');
  assert.equal(seite(html, aktuelleVersion()), html, 'bitte „node werkzeuge/version.mjs“ ausführen');
  const { imports } = JSON.parse(html.match(/<script type="importmap">([\s\S]*?)<\/script>/)[1]);
  for (const z of Object.values(imports)) assert.ok(da(z.split('?')[0]), z);
});

test('Alle Geräusche sind da, keins liegt ungenutzt herum, und jedes Paket hat seine Lizenz', () => {
  const soll = Object.values(GERAEUSCHE).flatMap((g) => g.dateien).map((f) => `assets/klang/${f}.ogg`).sort();
  assert.deepEqual(alle('assets/klang').filter((d) => d.endsWith('.ogg')).sort(), soll);
  for (const o of new Set(soll.map((d) => posix.dirname(d)))) assert.ok(da(`${o}/License.txt`), `Lizenz fehlt: ${o}`);
});

test('Der kurze Name ist überall derselbe', () => {
  const kurz = JSON.parse(lies('package.json')).name;
  assert.match(lies('src/main.js'), new RegExp(`KENNUNG = '${kurz}'`));
  assert.match(lies('index.html'), new RegExp(`'${kurz}-einstellungen'`));
});

test('Dateinamen: klein, ohne Umlaute und Leerzeichen', () => {
  for (const d of [...alle('src'), ...alle('tests'), ...alle('werkzeuge')]) assert.match(d, /^[a-z0-9._/-]+$/);
});
