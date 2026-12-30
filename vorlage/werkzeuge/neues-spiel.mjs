// Legt aus dieser Vorlage ein neues Spiel an, in einem neuen, leeren Ordner.
//
// Aufruf: node werkzeuge/neues-spiel.mjs ../anderer-ordner "Der Name" kurzer-name
// kurzer-name: klein, ohne Umlaute und Leerzeichen. Darunter liegen später die Spielstände im Browser

import { cpSync, existsSync, readFileSync, readdirSync, renameSync, writeFileSync } from 'node:fs';
import { join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const vorlage = fileURLToPath(new URL('..', import.meta.url));
const NICHT = /^(vorlage-anleitung\.md|werkzeuge[\\/]neues-spiel\.mjs|tests[\\/]neues-spiel\.test\.js|test-output|paket|node_modules|\.git)($|[\\/])/; // braucht das neue Spiel nicht

export function legeAn(ziel, name, kurz) {
  if (!name || /[<>&"'\\`$]/.test(name)) throw new Error('Der Name fehlt oder enthält eines dieser Zeichen: < > & " \' \\ ` $');
  if (!/^[a-z][a-z0-9-]*$/.test(kurz ?? '')) throw new Error('Der kurze Name: nur kleine Buchstaben, Zahlen und -');
  const wo = resolve(ziel);
  if (`${wo}${sep}`.startsWith(`${resolve(vorlage)}${sep}`)) throw new Error('Der neue Ordner darf nicht in der Vorlage liegen');
  // Ein frisch geklontes Repo ist in Ordnung, sonst nichts überschreiben
  if (existsSync(wo) && readdirSync(wo).some((d) => d !== '.git')) throw new Error(`${wo} ist nicht leer`);
  cpSync(vorlage, wo, { recursive: true, filter: (von) => !NICHT.test(relative(vorlage, von)) });
  renameSync(join(wo, 'CLAUDE.vorlage.md'), join(wo, 'CLAUDE.md'));
  for (const d of readdirSync(wo, { recursive: true })) {
    if (!/\.(md|js|cjs|mjs|json|html)$/.test(d) || /^(vendor|\.git|assets)[\\/]/.test(d)) continue;
    const alt = readFileSync(join(wo, d), 'utf8'), neu = alt.replaceAll('Mein Spiel', () => name).replaceAll('mein-spiel', () => kurz);
    if (neu !== alt) writeFileSync(join(wo, d), neu);
  }
  return wo;
}

if (process.argv[1]?.endsWith('neues-spiel.mjs')) {
  const [ziel, name, kurz] = process.argv.slice(2);
  if (!ziel) { console.error('Aufruf: node werkzeuge/neues-spiel.mjs ../anderer-ordner "Der Name" kurzer-name'); process.exit(1); }
  console.log(`Angelegt: ${legeAn(ziel, name, kurz)}`);
}
