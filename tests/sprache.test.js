// Deutsch und Englisch: Jeder Text im Code steht im Wörterbuch, die Platzhalter passen, und im Englischen bleibt nichts Deutsches übrig

import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync, readdirSync } from 'node:fs';
import { ENGLISCH } from '../src/daten/englisch.js';
import { L, LAND, SPRACHE, mitZahlen } from '../src/daten/sprache.js';

const wurzel = new URL('..', import.meta.url), lies = (p) => readFileSync(new URL(p, wurzel), 'utf8');
const platzhalter = (t) => [...new Set([...t.matchAll(/\{(\d+)~?\}/g)].map((m) => m[1]))].sort().join();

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
const imCode = new Map(dateien.flatMap((d) => texteAus(lies(`src/${d}`)).map((t) => [t, d])));
// Was fest in index.html steht: Texte und Beschriftungen, ohne alles mit eigenem lang
const seite = lies('index.html').replace(/<(script|style)[\s\S]*?<\/\1>/g, '').replace(/<(\w+)[^>]* lang="\w+"[^>]*>(?!\n)[\s\S]*?<\/\1>/g, '').replace(/<html[^>]*>|<title>.*<\/title>/g, '');
const aufDerSeite = [...seite.matchAll(/>([^<]+)</g), ...seite.matchAll(/(?:title|aria-label)="([^"]+)"/g), ...seite.matchAll(/name="description" content="([^"]+)"/g)].map((m) => m[1].replace(/\s+/g, ' ').trim()).filter((t) => /[a-zäöü]{2}/i.test(t) && t !== 'Esc');

test('Ohne Angabe ist alles deutsch', () => {
  assert.equal(SPRACHE, 'de'); assert.equal(LAND, 'de-DE');
  assert.equal(L('Hol Erz'), 'Hol Erz'); assert.equal(L`Noch ${3} zur Prämie`, 'Noch 3 zur Prämie'); assert.equal(mitZahlen('Schaft, Stück 3 von 22'), 'Schaft, Stück 3 von 22');
});

test('Jeder Text steht im Wörterbuch, und nichts darin ist überflüssig', async () => {
  assert.ok(imCode.size > 900, `${imCode.size}`); assert.ok(aufDerSeite.length > 100, `${aufDerSeite.length}`);
  for (const [t, d] of imCode) assert.ok(ENGLISCH[t], `Fehlt in englisch.js: „${t}“ (${d})`);
  for (const t of aufDerSeite) assert.ok(ENGLISCH[t], `Fehlt in englisch.js: „${t}“ (index.html)`);
  const { ABSCHNITTE } = await import('../src/daten/turm.js'), abschnitte = ABSCHNITTE.map((a) => { let n = 0; return a.name.replace(/\d+/g, () => `{${n++}}`); });
  for (const t of abschnitte) assert.ok(ENGLISCH[t], `Fehlt in englisch.js: „${t}“ (Bauabschnitt)`);
  const alle = new Set([...imCode.keys(), ...aufDerSeite, ...abschnitte]);
  assert.deepEqual(Object.keys(ENGLISCH).filter((t) => !alle.has(t)), [], 'Steht im Wörterbuch, wird aber nicht gebraucht');
});

test('Platzhalter und Markierungen stimmen überein, und es ist wirklich Englisch', () => {
  const ohne = new Set(['für {0} jetzt woanders arbeitet{1}. Deine besten vier sind geblieben.', 'Die Hebebühne steigt: noch {0} Stück{1}', 'Bis sie steigt, {0}', 'Bis Ebene\u00a0{0} {1}']); // Das Englische braucht hier die deutsche Endung nicht
  for (const [de, en] of Object.entries(ENGLISCH)) {
    if (!ohne.has(de)) assert.equal(platzhalter(en), platzhalter(de), de);
    const marken = (t) => t.replace(/aria-label="[^"]*"/g, '').match(/<[^>]+>/g) ?? [];
    assert.deepEqual(marken(en), marken(de), de);
    assert.ok(!/[äöüÄÖÜß„]|(?<!\p{L})(der|die|das|und|nicht|du|dein|ein|eine|mit|ist|sind)(?!\p{L})/u.test(en.replace(/<[^>]+>/g, '')), `Klingt deutsch: ${en}`);
  }
});

test('Niemand sagt „Eiffelturm“', () => {
  for (const t of [...imCode.keys(), ...aufDerSeite, ...Object.values(ENGLISCH)]) assert.ok(!/eiffelt|eiffel tower/i.test(t), t);
});

test('Auf Englisch: Zahlen, kleine Anfangsbuchstaben und Bauabschnitte', () => {
  const aus = execFileSync(process.execPath, ['--input-type=module', '-e', `
    globalThis.__sprache = 'en';
    const { L, LAND, PROZENT, mitZahlen } = await import('./src/daten/sprache.js'), { ABSCHNITTE } = await import('./src/daten/turm.js');
    const { BERUFE } = await import('./src/daten/arbeiter.js'), { prozent } = await import('./src/regeln/arbeiter.js'), { neuesSpiel, naechsterSchritt } = await import('./src/regeln/spiel.js');
    console.log(JSON.stringify([L\`Noch \${3} zur Prämie\`, L\`\${L('Erzhaufen')} umstellen\`, mitZahlen('Schaft, Stück 3 von 22'), (18038).toLocaleString(LAND), prozent(0.3), BERUFE.ofen.name, naechsterSchritt(neuesSpiel()).text, [...new Set(ABSCHNITTE.map((a) => a.name))]]));`], { cwd: wurzel, encoding: 'utf8' });
  const [praemie, haufen, schaft, zahl, dreissig, schmelzer, schritt, abschnitte] = JSON.parse(aus);
  assert.deepEqual([praemie, haufen, schaft, zahl, dreissig, schmelzer], ['3 left until the bonus', 'Move ore pile', 'Shaft, chunk 3 of 22', '18,038', '+30%', 'Smelter']);
  assert.match(schritt, /^(Get|Mine) ore/); assert.equal(abschnitte.length, 75);
  for (const n of abschnitte) assert.ok(!/[äöüß]|Stück|Feld|Kranz|Etage/.test(n), n);
});
