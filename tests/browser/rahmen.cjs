// Das fertige Paket wie auf itch.io: ausgepackt, in einem Unterordner und in einem Rahmen auf einer fremden Seite. Startet es, fängt es die Maus, geht Vollbild, bleibt der Spielstand?
// rahmen.cjs gesperrt: Und wenn der Browser fremden Rahmen das Speichern verbietet, läuft es trotzdem?

const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const os = require('node:os');
const path = require('node:path');
const { inflateRawSync } = require('node:zlib');
const { chromium } = require('playwright');
const { AUSGABE, server } = require('./hilfe.cjs');

const ERLAUBT = 'autoplay; fullscreen *; geolocation; microphone; camera; midi; monetization; xr-spatial-tracking; gamepad; gyroscope; accelerometer; xr; cross-origin-isolated; web-share'; // so bindet itch.io Spiele ein
function auspacken(z, ziel) {
  for (let o = z.readUInt32LE(z.length - 6), n = z.readUInt16LE(z.length - 12); n--;) {
    const lang = z.readUInt16LE(o + 28), ab = z.readUInt32LE(o + 42), name = z.toString('utf8', o + 46, o + 46 + lang), start = ab + 30 + z.readUInt16LE(ab + 26) + z.readUInt16LE(ab + 28), roh = z.subarray(start, start + z.readUInt32LE(o + 20));
    const datei = path.join(ziel, name); fs.mkdirSync(path.dirname(datei), { recursive: true }); fs.writeFileSync(datei, z.readUInt16LE(o + 10) ? inflateRawSync(roh) : roh);
    o += 46 + lang;
  }
}

const gesperrt = process.argv[2] === 'gesperrt';
(async () => {
  const { dateien, maengel, zip } = await import('../../werkzeuge/paket.mjs');
  assert.deepEqual(maengel(), []);
  const ordner = fs.mkdtempSync(path.join(os.tmpdir(), 'paket-')), fehler = [];
  auspacken(zip(dateien()), path.join(ordner, 'html', '12345'));
  const spiel = await server(ordner), seite1 = http.createServer((q, a) => { a.writeHead(200, { 'content-type': 'text/html' }); a.end(`<!DOCTYPE html><body style="margin:0;background:#222"><h1 style="color:#fff;font:20px sans-serif">Eine fremde Seite</h1><iframe id="game_drop" width="1120" height="630" style="border:0" allowfullscreen allow="${ERLAUBT}" src="${spiel.adresse}html/12345/index.html"></iframe>`); });
  await new Promise((f) => seite1.listen(0, '127.0.0.1', f));
  const adresse = `http://localhost:${seite1.address().port}/`; // localhost und 127.0.0.1 sind für den Browser zwei verschiedene Seiten
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
  const oeffne = async () => {
    const kontext = await browser.newContext({ viewport: { width: 1180, height: 700 }, locale: 'en-US' }), seite = await kontext.newPage();
    if (gesperrt) await seite.addInitScript(() => Object.defineProperty(window, 'localStorage', { get() { throw new DOMException('Access is denied for this document.', 'SecurityError'); } }));
    seite.on('pageerror', (e) => fehler.push(e.message)); seite.on('response', (r) => { if (r.status() >= 400) fehler.push(`${r.status()}: ${r.url()}`); });
    await seite.goto(adresse);
    const rahmen = async () => { const f = await (await seite.waitForSelector('#game_drop')).contentFrame(); await f.waitForSelector('#spielen:not([hidden])', { timeout: 60000 }); await f.evaluate(() => { window.__spiel.zeichnen = false; }); return f; };
    return { kontext, seite, rahmen };
  };
  try {
    const { seite, rahmen } = await oeffne();
    let f = await rahmen(); const bis = (g, x = null) => f.waitForFunction(g, x, { timeout: 25000, polling: 50 });
    assert.equal(await f.textContent('#spielen'), 'Play');
    await f.click('#spielen'); await bis(() => window.__spiel.zustand === 'film'); await f.click('#film-weiter'); await bis(() => window.__spiel.zustand === 'spiel');
    await bis(() => document.pointerLockElement === document.getElementById('bild'));
    if (!gesperrt) {
      await f.evaluate(() => { window.__spiel.zeichnen = true; }); await seite.waitForTimeout(600); await seite.screenshot({ path: path.join(AUSGABE, 'rahmen.png') }); await f.evaluate(() => { window.__spiel.zeichnen = false; window.__spiel.stand.geld = 321; });
      await seite.keyboard.press('Escape'); await bis(() => window.__spiel.zustand === 'pause' && !document.pointerLockElement);
      await f.click('#speichern'); assert.equal(await f.textContent('#gespeichert'), 'Saved');
      await f.click('#vollbild'); await bis(() => document.fullscreenElement === document.documentElement); await bis(() => document.getElementById('vollbild').textContent === 'Exit fullscreen');
      await f.click('#vollbild'); await bis(() => !document.fullscreenElement);
      await seite.reload(); f = await rahmen();
      // Im Rahmen gibt es auf dem Startbild einen eigenen Knopf fürs Vollbild
      assert.equal(await f.textContent('#spielen-gross'), 'Play in fullscreen'); await f.click('#spielen-gross'); await bis(() => window.__spiel.zustand === 'spiel' && !!document.fullscreenElement); await seite.reload(); f = await rahmen();
      assert.equal(await f.textContent('#spielen'), 'Continue'); assert.match(await f.textContent('#start-was'), /321 coins/);
    } else {
      await seite.keyboard.press('Escape'); await bis(() => window.__spiel.zustand === 'pause');
      await f.click('#speichern'); assert.equal(await f.textContent('#gespeichert'), 'This browser does not allow saving');
    }
    assert.deepEqual(fehler, []);
    console.log(`ok: Paket im Rahmen einer fremden Seite, ${gesperrt ? 'läuft auch ohne Speicher' : 'Maus gefangen, Vollbild, Spielstand bleibt'}`);
  } catch (e) { process.exitCode = 1; console.error('FEHLGESCHLAGEN: Rahmen', e, fehler); }
  await browser.close(); spiel.zu(); seite1.close(); fs.rmSync(ordner, { recursive: true, force: true });
})();
