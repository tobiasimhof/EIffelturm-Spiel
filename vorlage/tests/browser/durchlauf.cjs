// Spielt einmal wirklich im Browser: starten, hingehen, aufheben, Menü, neu laden, Sprache wechseln, mit dem Stift

const assert = require('node:assert/strict');
const { starte } = require('./hilfe.cjs');

const stand = (seite) => seite.evaluate(() => JSON.parse(JSON.stringify(window.__spiel.stand)));
// Dreht sich zur nächsten Kiste und läuft mit W hin
async function geheZurKiste(seite) {
  const k = await seite.evaluate(() => { const { stand: s } = window.__spiel, p = s.spieler[0]; return [...s.kisten].sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z))[0]; });
  await seite.keyboard.down('KeyW');
  await seite.waitForFunction((z) => {
    const { stand: s, kamera } = window.__spiel, p = s.spieler[0], w = Math.hypot(z.x - p.x, z.z - p.z);
    kamera.schaue(Math.atan2(p.x - z.x, p.z - z.z), Math.atan2(1.6 - 0.35, w));
    return w < 1.6;
  }, k, { timeout: 20000 });
  await seite.keyboard.up('KeyW');
  await seite.waitForFunction(() => document.getElementById('hinweis').textContent.startsWith('E:'));
}

async function mitMaus() {
  const t = await starte(), { seite, fehler } = t;
  try {
    await t.oeffne();
    await t.foto('start');
    await seite.click('#spielen');
    await t.zeichnen(false);
    await geheZurKiste(seite);
    await t.zeichnen(true); await t.foto('kiste'); await t.zeichnen(false);
    await seite.keyboard.press('KeyE');
    await seite.waitForFunction(() => window.__spiel.stand.spieler[0].kisten === 1);
    assert.equal(await seite.textContent('#zaehler'), 'Kisten: 1');
    await geheZurKiste(seite);
    await seite.mouse.click(640, 360);
    await seite.waitForFunction(() => window.__spiel.stand.spieler[0].kisten === 2);
    await seite.waitForFunction(() => window.__spiel.klang.geladen() === 5);
    await seite.keyboard.press('KeyP');
    await seite.waitForSelector('#menue:not([hidden])');
    await t.zeichnen(true); await t.foto('menue');
    // Nach dem Neuladen geht es genau dort weiter
    const vorher = await stand(seite);
    await seite.reload(); await seite.waitForSelector('#spielen:not([hidden])');
    assert.equal(await seite.textContent('#spielen'), 'Weiterspielen');
    const nachher = await stand(seite);
    assert.deepEqual([nachher.spieler[0].kisten, nachher.spieler[0].x, nachher.zufall], [2, vorher.spieler[0].x, vorher.zufall]);
    // Speichern als Datei, neu anfangen, Datei laden
    await seite.click('#spielen'); await seite.keyboard.press('KeyP');
    const [datei] = await Promise.all([seite.waitForEvent('download'), seite.click('#speichern')]), pfad = await datei.path();
    await seite.click('#neu'); assert.equal((await stand(seite)).spieler[0].kisten, 2, 'erst nachfragen');
    await seite.click('#neu'); assert.equal((await stand(seite)).spieler[0].kisten, 0);
    await seite.keyboard.press('KeyP');
    await seite.setInputFiles('#datei', { name: 'x.json', mimeType: 'application/json', buffer: Buffer.from('quatsch') });
    await seite.waitForFunction(() => document.getElementById('meldung').textContent !== '');
    await seite.setInputFiles('#datei', pfad);
    await seite.waitForFunction(() => window.__spiel.stand.spieler[0].kisten === 2);
    // Englisch bleibt auch nach dem Neuladen
    await seite.keyboard.press('KeyP');
    await Promise.all([seite.waitForNavigation(), seite.click('#menue [data-sprache="en"]')]);
    await seite.waitForSelector('#spielen:not([hidden])');
    assert.equal(await seite.textContent('#spielen'), 'Continue');
    assert.equal(await seite.textContent('#neu'), 'Start over');
    await t.foto('englisch');
    assert.deepEqual(fehler, []);
  } finally { await t.zu(); }
}

async function mitStift() {
  const t = await starte({ hasTouch: true }), { seite, fehler } = t;
  try {
    await t.oeffne();
    await seite.tap('#spielen'); await t.zeichnen(false);
    await geheZurKiste(seite);
    await seite.touchscreen.tap(640, 360);
    await seite.waitForFunction(() => window.__spiel.stand.spieler[0].kisten === 1);
    assert.deepEqual(fehler, []);
  } finally { await t.zu(); }
}

// Mit der echten, gefangenen Maus: Umsehen dreht den Blick, Esc öffnet das Menü
async function echteMaus() {
  const t = await starte({ mausEcht: true }), { seite, fehler } = t;
  try {
    await t.oeffne();
    await seite.click('#spielen');
    await seite.waitForFunction(() => document.pointerLockElement);
    const blick = () => seite.evaluate(() => window.__spiel.kamera.kamera.rotation.y), a = await blick();
    await seite.mouse.move(900, 380, { steps: 5 });
    await seite.waitForFunction((x) => Math.abs(window.__spiel.kamera.kamera.rotation.y - x) > 0.05, a);
    await seite.evaluate(() => document.exitPointerLock());
    await seite.waitForSelector('#menue:not([hidden])');
    assert.deepEqual(fehler, []);
  } finally { await t.zu(); }
}

Promise.all([mitMaus(), mitStift(), echteMaus()]).then(() => console.log('Alles gut'), (e) => { console.error(e); process.exit(1); });
