// Gemeinsames für die Browser-Tests: kleiner Webserver, Browser starten, Spiel öffnen

const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');

const SPIEL = path.resolve(__dirname, '../..');
const AUSGABE = path.join(SPIEL, 'test-output');
const ARTEN = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.glb': 'model/gltf-binary', '.png': 'image/png', '.ogg': 'audio/ogg', '.mp3': 'audio/mpeg', '.woff2': 'font/woff2' };

function server(WURZEL = SPIEL) {
  return new Promise((fertig) => {
    const s = http.createServer((q, a) => {
      const p = decodeURIComponent(q.url.split('?')[0]);
      const datei = path.join(WURZEL, p.endsWith('/') ? `${p}index.html` : p);
      if (!datei.startsWith(WURZEL) || !fs.existsSync(datei)) { a.writeHead(404); a.end(); return; }
      a.writeHead(200, { 'content-type': ARTEN[path.extname(datei)] ?? 'application/octet-stream' });
      fs.createReadStream(datei).pipe(a);
    });
    s.listen(0, '127.0.0.1', () => fertig({ adresse: `http://127.0.0.1:${s.address().port}/`, zu: () => s.close() }));
  });
}

// Der ferngesteuerte Browser schickt sich bei gefangener Maus endlos selbst Bewegungen und kommt dann kaum noch
// zum Rechnen (2 statt 60 Bilder je Sekunde). Deshalb tun die Tests nur so, als wäre die Maus gefangen
function mausNachgebaut() {
  let fest = null;
  const setze = (e) => { if (fest === e) return; fest = e; setTimeout(() => document.dispatchEvent(new Event('pointerlockchange'))); };
  Object.defineProperty(Document.prototype, 'pointerLockElement', { configurable: true, get: () => fest });
  Element.prototype.requestPointerLock = function fange() { setze(this); return Promise.resolve(); };
  Document.prototype.exitPointerLock = () => setze(null);
}


// mausEcht: die Maus wirklich fangen. sprache: die vom Browser
async function starte({ breite = 1280, hoehe = 720, dichte = 1, mausEcht = false, sprache = 'de-DE', ...mehr } = {}) {
  const { chromium } = require('playwright');
  fs.mkdirSync(AUSGABE, { recursive: true });
  const web = await server();
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
  const kontext = await browser.newContext({ viewport: { width: breite, height: hoehe }, deviceScaleFactor: dichte, locale: sprache, ...mehr });
  const seite = await kontext.newPage(), fehler = [];
  if (!mausEcht) await seite.addInitScript(mausNachgebaut);
  seite.on('pageerror', (e) => fehler.push(`Fehler: ${e.message}`));
  seite.on('console', (m) => { if (['error', 'warning'].includes(m.type()) && !/GPU stall|GL Driver Message/.test(m.text())) fehler.push(`${m.type()}: ${m.text()}`); });
  seite.on('requestfailed', (r) => fehler.push(`nicht geladen: ${r.url()}`));
  seite.on('response', (r) => { if (r.status() >= 400) fehler.push(`${r.status()}: ${r.url()}`); });
  return {
    seite, fehler,
    async oeffne() { await seite.goto(web.adresse); await seite.waitForSelector('#spielen:not([hidden])', { timeout: 30000 }); },
    async foto(name) { await seite.waitForTimeout(300); await seite.screenshot({ path: path.join(AUSGABE, `${name}.png`) }); },
    // Ohne Grafikkarte ist das Zeichnen langsam: nur für Fotos an
    zeichnen: (an) => seite.evaluate((x) => { window.__spiel.zeichnen = x; }, an),
    async zu() { await browser.close(); web.zu(); },
  };
}

module.exports = { starte, server, AUSGABE };
