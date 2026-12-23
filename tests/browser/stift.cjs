// Tablet mit Tastatur und Stift: ziehen zum Umsehen, Menü-Knopf antippen, gleichzeitig laufen

const assert = require('node:assert/strict');
const { starte } = require('./hilfe.cjs');

(async () => {
  const t = await starte({ breite: 1186, hoehe: 741, hasTouch: true });
  const { seite } = t;
  const cdp = await t.kontext.newCDPSession(seite);
  const stift = (type, x, y) => cdp.send('Input.dispatchMouseEvent', { type, x, y, pointerType: 'pen', button: 'left', buttons: type === 'mouseReleased' ? 0 : 1, clickCount: type === 'mouseMoved' ? 0 : 1 });
  const tippe = async (wahl) => { const b = await seite.locator(wahl).boundingBox(); const x = b.x + b.width / 2, y = b.y + b.height / 2; await stift('mousePressed', x, y); await stift('mouseReleased', x, y); };
  const hole = () => seite.evaluate(() => { const s = window.__spiel; return { w: s.kamera.drehung, n: s.kamera.neigung, z: s.zustand, f: { ...s.stand.figur }, lock: !!document.pointerLockElement, klick: !document.getElementById('klick').hidden }; });
  try {
    await t.oeffne();
    await tippe('#spielen'); await seite.waitForTimeout(500);
    let a = await hole();
    assert.equal(a.z, 'spiel'); assert.ok(!a.lock, 'der Stift fängt keinen Zeiger'); assert.ok(!a.klick, 'kein Maus-Hinweis für den Stift');
    await seite.keyboard.down('w');
    await stift('mousePressed', 600, 400);
    for (let i = 1; i <= 8; i++) { await stift('mouseMoved', 600 - i * 25, 400 + i * 5); await seite.waitForTimeout(40); }
    await stift('mouseReleased', 400, 440);
    await seite.waitForTimeout(250);
    await seite.keyboard.up('w');
    let b = await hole();
    assert.equal(b.z, 'spiel');
    assert.ok(b.w > a.w + 0.4, `Ziehen nach links dreht nach links (${b.w - a.w})`); assert.ok(b.n > a.n, 'Ziehen nach unten kippt');
    assert.ok(Math.hypot(b.f.x - a.f.x, b.f.z - a.f.z) > 0.5, 'dabei läuft die Figur weiter');
    await seite.waitForTimeout(200);
    b = await hole();
    await stift('mouseMoved', 700, 300); await seite.waitForTimeout(250);
    assert.equal((await hole()).w, b.w, 'ohne Aufsetzen dreht sich nichts');
    // Finger
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: 700, y: 400 }] });
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: 800, y: 400 }] });
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await seite.waitForTimeout(300);
    assert.ok((await hole()).w < b.w - 0.2, 'auch mit dem Finger');
    await t.foto('tablet');
    await tippe('#menueknopf'); await seite.waitForTimeout(300);
    assert.equal((await hole()).z, 'pause');
    await t.foto('tablet-menue');
    await tippe('#weiter'); await seite.waitForTimeout(300);
    assert.equal((await hole()).z, 'spiel');
    assert.deepEqual(t.fehler, []);
    console.log('ok: Tablet mit Stift');
  } catch (e) { process.exitCode = 1; console.error('FEHLGESCHLAGEN: Stift', e); await t.foto('stift-fehler'); }
  await t.zu();
})();
