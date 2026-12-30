// Deutsch und Englisch: Jeder Text im Code steht im Wörterbuch, und die Platzhalter passen

import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync, readdirSync } from 'node:fs';
import { ENGLISCH } from '../src/texte/englisch.js';

const wurzel = new URL('..', import.meta.url), lies = (p) => readFileSync(new URL(p, wurzel), 'utf8');
const platzhalter = (t) => [...new Set([...t.matchAll(/\{(\d+)\}/g)].map((m) => m[1]))].sort().join();

// Sucht L('…') und L`…` in einer Datei. In einer Vorlage steht für jedes ${…} ein Platzhalter, und darin kann wieder ein L stecken
function texteAus(t) {
  const aus = [], text = (roh, zeichen) => new Function(`return ${zeichen}${roh}${zeichen}`)();
  const kette = (i) => { let j = i + 1; while (t[j] !== t[i]) j += t[j] === '\\' ? 2 : 1; return j; };
  function vorlage(i) {
    let j = i + 1, roh = '', nr = 0;
    while (t[j] !== '`') {
      if (t[j] === '\\') { roh += t.slice(j, j + 2); j += 2; } else if (t.startsWith('${', j)) { j = klammer(j + 2) + 1; roh += `{${nr++}}`; } else roh += t[j++];
    }
    return [j, text(roh, '`')];
  }
  function klammer(i) { let tief = 1, j = i; for (; ; j++) { if (t[j] === '{') tief++; else if (t[j] === '}' && !--tief) return j; else if (t[j] === "'" || t[j] === '"') j = kette(j); else if (t[j] === '`') [j] = vorlage(j); } }
  for (const m of t.matchAll(/(?<![\w.$])L(?=\('|`)/g)) {
    if (t[m.index + 1] === '`') aus.push(vorlage(m.index + 1)[1]);
    else { const a = m.index + 2; aus.push(text(t.slice(a + 1, kette(a)), "'")); }
  }
  return aus;
}
const dateien = readdirSync(new URL('src', wurzel), { recursive: true }).filter((d) => d.endsWith('.js') && !/sprache\.js|englisch\.js/.test(d));
const texte = new Map(dateien.flatMap((d) => texteAus(lies(`src/${d}`)).map((t) => [t, d])));
// Was fest in index.html steht, ohne alles mit eigenem lang
const html = lies('index.html').replace(/<title>[\s\S]*?<\/title>|<script[\s\S]*?<\/script>/g, '').replace(/<(\w+)[^>]*\slang="[^>]*>[^<]*<\/\1>/g, '');
for (const [, t] of html.slice(html.indexOf('<body>')).matchAll(/>([^<>]*\p{L}[^<>]*)</gu)) texte.set(t.replace(/\s+/g, ' ').trim(), 'index.html');

test('Jeder Text hat eine Übersetzung, und keine ist übrig', () => {
  assert.ok(texte.size > 5);
  for (const [t, d] of texte) assert.ok(Object.hasOwn(ENGLISCH, t), `${d}: „${t}“ fehlt in englisch.js`);
  for (const t of Object.keys(ENGLISCH)) assert.ok(texte.has(t), `englisch.js: „${t}“ braucht niemand mehr`);
});

test('Die Platzhalter passen, und im Englischen steht kein ß und kein Umlaut', () => {
  for (const [de, en] of Object.entries(ENGLISCH)) { assert.equal(platzhalter(en), platzhalter(de), de); if (en !== de) assert.doesNotMatch(en, /[äöüß]/i, en); }
});

test('Auf Englisch kommen die Zahlen an der richtigen Stelle an', () => {
  const was = "globalThis.__sprache = 'en'; const { L } = await import('./src/texte/sprache.js'); console.log(L`Kisten: ${3}` + '|' + L('Spielen'));";
  assert.equal(execFileSync(process.execPath, ['--input-type=module', '-e', was], { cwd: wurzel, encoding: 'utf8' }).trim(), 'Crates: 3|Play');
});
