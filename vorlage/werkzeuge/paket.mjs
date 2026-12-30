// Packt das Spiel als ZIP-Datei für itch.io. Hinein kommt nur, was das Spiel zum Laufen braucht.
// Vorher wird geprüft, ob es zu den Regeln von itch.io passt und nichts verrät, wer dahintersteckt.
//
// Aufruf: node werkzeuge/paket.mjs           → paket/<name aus package.json>-v0.1.0.zip

import { mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { crc32, deflateRawSync } from 'node:zlib';
import { aktuelleVersion } from './version.mjs';

const wurzel = new URL('..', import.meta.url);
export const HOECHSTENS = { dateien: 1000, zusammen: 500e6, eine: 200e6 }; // von itch.io: entpackt, in Bytes
// Das darf in keiner Datei stehen. Links in den Programmen anderer (vendor/) sind in Ordnung
const VERRAET = [/tobias/i, /imhof/i, /github\.io/i, /github\.com/i, /@(gmail|gmx|web)\./i];

// Alle Dateien fürs Paket, mit „/“ und ohne Lies-mich-Dateien
export function dateien() {
  const alle = ['index.html', ...['src', 'assets', 'vendor'].flatMap((o) => readdirSync(new URL(o, wurzel), { recursive: true }).map((d) => `${o}/${d.replaceAll('\\', '/')}`))];
  return alle.filter((d) => !/\.md$|(^|\/)\./i.test(d) && statSync(new URL(d, wurzel)).isFile()).sort((a, b) => (b === 'index.html') - (a === 'index.html') || (a < b ? -1 : 1));
}

// Was dagegen spricht, das Paket hochzuladen. Leer: alles gut
export function maengel(liste = dateien()) {
  const aus = [], gross = liste.map((d) => statSync(new URL(d, wurzel)).size), summe = gross.reduce((a, b) => a + b, 0);
  if (liste[0] !== 'index.html') aus.push('index.html fehlt');
  if (liste.length > HOECHSTENS.dateien) aus.push(`${liste.length} Dateien, erlaubt sind ${HOECHSTENS.dateien}`);
  if (summe > HOECHSTENS.zusammen) aus.push(`${Math.round(summe / 1e6)} MB, erlaubt sind 500`);
  liste.forEach((d, i) => { if (gross[i] > HOECHSTENS.eine) aus.push(`${d} ist zu groß`); if (/[^\w./-]/.test(d)) aus.push(`${d}: nur Buchstaben ohne Umlaute, Zahlen, - und _`); });
  for (const d of liste) {
    if (d.startsWith('vendor/')) continue;
    const t = readFileSync(new URL(d, wurzel), 'latin1');
    for (const v of VERRAET) if (v.test(t)) aus.push(`${d} enthält „${t.match(v)[0]}“`);
  }
  const html = readFileSync(new URL('index.html', wurzel), 'utf8');
  for (const [, ziel] of html.matchAll(/(?:src|href)="([^"]+)"/g)) if (/^(\/|https?:)/.test(ziel)) aus.push(`index.html lädt „${ziel}“, das geht dort nicht`);
  return aus;
}

// Eine ZIP-Datei nach dem Standard, ohne fremde Programme. Alle Dateien bekommen denselben Zeitstempel, damit dasselbe Spiel immer dieselbe Datei ergibt
export function zip(liste, lies = (d) => readFileSync(new URL(d, wurzel))) {
  const teile = [], verzeichnis = [], ZEIT = 0, TAG = ((2026 - 1980) << 9) | (1 << 5) | 1;
  let ort = 0;
  for (const d of liste) {
    const roh = lies(d), klein = deflateRawSync(roh, { level: 9 }), packen = klein.length < roh.length, inhalt = packen ? klein : roh, name = Buffer.from(d, 'utf8');
    const kopf = Buffer.alloc(26);
    [[20, 2], [0x0800, 2], [packen ? 8 : 0, 2], [ZEIT, 2], [TAG, 2], [crc32(roh), 4], [inhalt.length, 4], [roh.length, 4], [name.length, 2], [0, 2]].reduce((o, [w, n]) => kopf.writeUIntLE(w, o, n), 0);
    teile.push(Buffer.from('PK\x03\x04', 'latin1'), kopf, name, inhalt);
    const hinten = Buffer.alloc(14); hinten.writeUInt32LE((0o100644 << 16) >>> 0, 6); hinten.writeUInt32LE(ort, 10);
    verzeichnis.push(Buffer.from('PK\x01\x02\x14\x03', 'latin1'), kopf, hinten, name);
    ort += 30 + name.length + inhalt.length;
  }
  const v = Buffer.concat(verzeichnis), ende = Buffer.alloc(22);
  ende.write('PK\x05\x06', 'latin1'); ende.writeUInt16LE(liste.length, 8); ende.writeUInt16LE(liste.length, 10); ende.writeUInt32LE(v.length, 12); ende.writeUInt32LE(ort, 16);
  return Buffer.concat([...teile, v, ende]);
}

if (process.argv[1]?.endsWith('paket.mjs')) {
  const liste = dateien(), nein = maengel(liste);
  if (nein.length) { console.error(`Kein Paket gemacht:\n- ${nein.join('\n- ')}`); process.exit(1); }
  const name = `${JSON.parse(readFileSync(new URL('package.json', wurzel), 'utf8')).name}-v${aktuelleVersion()}.zip`, daten = zip(liste);
  mkdirSync(new URL('paket', wurzel), { recursive: true });
  writeFileSync(new URL(`paket/${name}`, wurzel), daten);
  console.log(`paket/${name}: ${liste.length} Dateien, ${(daten.length / 1e6).toFixed(1)} MB`);
}
