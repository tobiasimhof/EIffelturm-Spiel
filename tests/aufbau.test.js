import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { seite, aktuelleVersion } from '../werkzeuge/version.mjs';

const lies = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const da = (p) => existsSync(new URL(`../${p}`, import.meta.url));
const alle = (p) => readdirSync(new URL(`../${p}`, import.meta.url), { recursive: true }).map((d) => `${p}/${d}`);
const quellen = alle('src').filter((d) => d.endsWith('.js'));

test('index.html kennt alle Programmdateien mit der aktuellen Version', () => {
  const html = lies('index.html');
  assert.equal(seite(html, aktuelleVersion()), html, 'bitte „node werkzeuge/version.mjs“ ausführen');
  const { imports } = JSON.parse(html.match(/<script type="importmap">([\s\S]*?)<\/script>/)[1]);
  assert.equal(Object.keys(imports).length, quellen.length + 2);
  for (const ziel of Object.values(imports)) assert.ok(da(ziel.split('?')[0]), ziel);
  assert.ok(da('.nojekyll'));
});

test('Regeln und Daten kennen weder 3D noch Browser', () => {
  for (const d of quellen.filter((q) => /^src\/(regeln|daten)\//.test(q))) {
    assert.doesNotMatch(lies(d), /from 'three|document\.|window\.|localStorage/, d);
    for (const [, ziel] of lies(d).matchAll(/from '([^']+)'/g)) assert.match(ziel, /^(\.\/|\.\.\/(regeln|daten)\/)/, `${d} lädt ${ziel}`);
  }
});

test('das Spiel lädt nichts aus dem Lager und alle Assets sind da', async () => {
  for (const d of [...quellen, 'index.html', 'src/oberflaeche/stil.css']) assert.doesNotMatch(lies(d), /lager\//, d);
  const modelle = [...lies('src/welt3d/welt.js').matchAll(/: '([a-z-]+\/[\w-]+)',/g)].map((m) => `assets/modelle/${m[1]}.glb`);
  const { GERAEUSCHE } = await import('../src/oberflaeche/klang.js');
  const klang = Object.values(GERAEUSCHE).flatMap((g) => g.dateien).map((f) => `assets/klang/${f}.ogg`);
  assert.ok(modelle.length >= 2 && klang.length >= 25);
  for (const d of [...modelle, ...klang]) assert.ok(da(d), `fehlt: ${d}`);
  // Umgekehrt: nichts liegt ungenutzt herum
  const schrift = [...lies('src/oberflaeche/stil.css').matchAll(/url\("\.\.\/\.\.\/(assets\/schriften\/[^"]+)"\)/g)].map((m) => m[1]);
  assert.equal(schrift.length, 2);
  const { MOMENTE, STUECKE } = await import('../src/daten/musik.js'), musik = [...Object.values(STUECKE), ...Object.values(MOMENTE)].filter((m) => m.datei).map((m) => `assets/musik/${m.datei}.mp3`);
  const liegt = alle('assets').filter((d) => /\.(glb|ogg|mp3|woff2)$/.test(d)).sort();
  assert.deepEqual(liegt, [...new Set([...modelle, ...klang, ...schrift, ...musik])].sort());
  for (const p of new Set(liegt.map((d) => d.split('/').slice(0, 3).join('/')))) assert.ok(da(`${p}/License.txt`), `Lizenz fehlt: ${p}`);
});

test('Dateinamen: klein, ohne Umlaute und Leerzeichen', () => {
  const erlaubt = /^[a-z0-9._/-]+$/, ausnahme = /README\.md$|License\.txt$|Textures|footstep|impact/;
  for (const d of [...alle('src'), ...alle('tests'), ...alle('werkzeuge')]) assert.ok(erlaubt.test(d) || ausnahme.test(d), d);
});
