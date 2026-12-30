// Setzt die Versionsnummer und hängt sie an jede Programmdatei an.
// Ohne das mischt der Browser nach einem Update alte und neue Dateien.
//
// Aufruf: node werkzeuge/version.mjs 0.2.1   (neue Version)
//         node werkzeuge/version.mjs         (nur die Dateiliste erneuern, z. B. nach einer neuen Datei)

import { readFileSync, writeFileSync, readdirSync } from 'node:fs';

const wurzel = new URL('..', import.meta.url);
const lies = (p) => readFileSync(new URL(p, wurzel), 'utf8');
const schreibe = (p, t) => writeFileSync(new URL(p, wurzel), t);

export function dateiliste(version) {
  const imports = {
    three: './vendor/three-0.188.0/build/three.module.js',
    'three/addons/': './vendor/three-0.188.0/examples/jsm/',
  };
  const dateien = readdirSync(new URL('src', wurzel), { recursive: true }).map((d) => d.replaceAll('\\', '/')).filter((d) => d.endsWith('.js')).sort();
  for (const d of dateien) imports[`./src/${d}`] = `./src/${d}?v=${version}`;
  return JSON.stringify({ imports }, null, 1);
}

export function seite(html, version) {
  return html
    .replace(/(<script type="importmap">\n)[\s\S]*?(\n<\/script>)/, (_, a, b) => a + dateiliste(version) + b)
    .replace(/(src="src\/main\.js)(\?v=[\d.]+)?"/, `$1?v=${version}"`)
    .replace(/(href="src\/oberflaeche\/stil\.css)(\?v=[\d.]+)?"/, `$1?v=${version}"`);
}

export const aktuelleVersion = () => lies('src/version.js').match(/'(\d+\.\d+\.\d+)'/)[1];

if (process.argv[1]?.endsWith('version.mjs')) {
  const neu = process.argv[2];
  if (neu && !/^\d+\.\d+\.\d+$/.test(neu)) throw new Error('Bitte so: 0.2.1');
  if (neu) schreibe('src/version.js', `export const VERSION = '${neu}';\n`);
  const v = aktuelleVersion();
  schreibe('index.html', seite(lies('index.html'), v));
  console.log(`Version ${v}`);
}
