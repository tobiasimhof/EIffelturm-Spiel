// Maus, Zielen, Tasten, Esc-Menü, Einstellungen, Von-vorn-Knopf

const assert = require('node:assert/strict');
const { starte } = require('./hilfe.cjs');

// Einmal mit echt gefangener Maus: beim Losspielen, frei im Menü
async function echteMaus() {
  const t = await starte({ breite: 960, hoehe: 540, mausEcht: true }), { seite } = t;
  await t.oeffne();
  await seite.click('#spielen');
  await seite.waitForFunction(() => document.pointerLockElement === document.getElementById('bild'));
  await seite.keyboard.press('Escape');
  await seite.waitForFunction(() => !document.pointerLockElement && window.__spiel.zustand === 'pause');
  await t.zu();
}

(async () => {
  try { await echteMaus(); } catch (e) { process.exitCode = 1; console.error('FEHLGESCHLAGEN: echte Maus', e); }
  const t = await starte({ breite: 960, hoehe: 540 });
  const { seite } = t;
  const hole = () => seite.evaluate(() => { const s = window.__spiel; return { w: s.kamera.drehung, n: s.kamera.neigung, z: s.zustand, zeit: s.stand.spielzeit, f: { ...s.stand.figur }, lock: !!document.pointerLockElement, klick: !document.getElementById('klick').hidden, menue: !document.getElementById('menue').hidden }; });
  const klick = async () => { await seite.mouse.down(); await seite.mouse.up(); };
  const kurz = (ms = 350) => seite.waitForTimeout(ms);
  try {
    await t.oeffne();
    await seite.keyboard.down('w'); await kurz(); await seite.keyboard.up('w');
    let a = await hole();
    assert.equal(a.z, 'start');
    assert.equal(a.zeit, 0, 'vor dem Start läuft nichts');
    await seite.click('#spielen'); await kurz(600);
    a = await hole();
    assert.equal(a.z, 'spiel'); assert.ok(a.lock, 'Maus ist gefangen'); assert.ok(!a.klick);

    // So kommen Bewegungen einer gefangenen Maus an
    await seite.evaluate(() => { for (let i = 0; i < 5; i++) document.getElementById('bild').dispatchEvent(new PointerEvent('pointermove', { movementX: 20, movementY: 8, pointerType: 'mouse' })); });
    await kurz();
    let b = await hole();
    assert.ok(b.w < a.w - 0.05, 'Maus nach rechts dreht nach rechts'); assert.ok(b.n > a.n + 0.02, 'Maus nach unten schaut nach unten');
    assert.ok(Math.abs(Math.atan2(Math.sin(b.f.blick - b.w - Math.PI), Math.cos(b.f.blick - b.w - Math.PI))) < 1e-6, 'die Figur dreht sich mit');
    await seite.keyboard.down('ArrowRight'); await kurz(); await seite.keyboard.up('ArrowRight'); await kurz(150);
    assert.ok((await hole()).w < b.w - 0.2, 'Pfeiltaste dreht die Kamera');

    // W läuft immer vom Betrachter weg, D nach rechts und so weiter, egal wohin man schaut
    // (in Zeitlupe, weil Tasten auf einem ausgelasteten Testrechner verzögert ankommen)
    await seite.evaluate(() => { window.__spiel.tempo = 0.1; });
    for (const [taste, vor, rechts] of [['w', 1, 0], ['s', -1, 0], ['d', 0, 1], ['a', 0, -1]]) {
      await seite.evaluate(() => { const s = window.__spiel; s.kamera.schaue(0.9); Object.assign(s.stand.figur, { x: -1, z: 3 }); });
      a = await hole();
      await seite.keyboard.down(taste); await kurz(200); await seite.keyboard.up(taste); await kurz(150);
      b = await hole();
      const dx = b.f.x - a.f.x, dz = b.f.z - a.f.z, l = Math.hypot(dx, dz);
      assert.ok(l > 0.02, `läuft (${l})`);
      const v = (-Math.sin(a.w) * dx - Math.cos(a.w) * dz) / l, r = (Math.cos(a.w) * dx - Math.sin(a.w) * dz) / l;
      assert.ok(v * vor + r * rechts > 0.98, `Richtung von ${taste}: ${JSON.stringify([a, b])}`);
    }

    // Leertaste springt, nach einem tiefen Sturz liegt man kurz da und ruft etwas
    await seite.evaluate(() => { const s = window.__spiel; s.tempo = 0.3; Object.assign(s.stand.figur, { x: 2, z: 4 }); });
    await seite.keyboard.press(' ', { delay: 30 });
    await seite.waitForFunction(() => window.__spiel.stand.figur.y > 0.2, null, { timeout: 10000, polling: 20 });
    await seite.waitForFunction(() => window.__spiel.stand.figur.y === 0, null, { timeout: 10000, polling: 20 });
    assert.equal(await seite.evaluate(() => document.querySelectorAll('.ruf').length), 0);
    await seite.evaluate(() => { const s = window.__spiel; s.tempo = 1; Object.assign(s.stand.figur, { y: 9, luft: { vy: 0, ab: 9 } }); });
    await seite.waitForFunction(() => window.__spiel.stand.liegt > 0 && document.querySelector('.ruf')?.textContent === 'Sacrebleu!', null, { timeout: 10000, polling: 20 });
    await seite.waitForFunction(() => window.__spiel.stand.liegt === 0 && !document.querySelector('.ruf'), null, { timeout: 15000, polling: 50 });
    await seite.evaluate(() => { window.__spiel.tempo = 1; });
    // Bedient wird, worauf man schaut: hier stehen Ofen und Form nebeneinander
    const ring = () => seite.evaluate(() => document.getElementById('punkt').className);
    await seite.evaluate(() => Object.assign(window.__spiel.stand.figur, { x: -1.9, z: -0.7 }));
    for (const [art, wohin] of [['ofen', 'ofen'], ['form', [-0.9, 0.17, -1.2]]]) {
      await t.blicke(wohin);
      await seite.waitForFunction((a) => window.__spiel.hier()?.art === a, art);
    }
    await seite.evaluate(() => window.__spiel.kamera.schaue(Math.PI));
    await seite.waitForFunction(() => !window.__spiel.hier() && document.getElementById('tun').hidden);
    assert.equal(await ring(), '', 'wegschauen: nichts zu tun');

    // Linke Maustaste = E: ein Klick ist genau ein Schlag, beim Walzen hält man sie
    // Der ferngesteuerte Browser meldet bei jedem Klick auch eine Bewegung. Die Hand soll hier aber ruhig bleiben
    await seite.evaluate(() => { window.__ruhig = (e) => e.stopImmediatePropagation(); window.addEventListener('pointermove', window.__ruhig, true); });
    await seite.evaluate(() => Object.assign(window.__spiel.stand.figur, { x: -5.3, z: 1.3 }));
    await t.blicke('erz');
    await seite.waitForFunction(() => window.__spiel.hier()?.schluessel === 'erz' && document.getElementById('punkt').className === 'an');
    assert.ok((await hole()).lock);
    await seite.mouse.down();
    await seite.waitForFunction(() => window.__spiel.stand.los.erz > 0, null, { timeout: 10000 });
    await kurz(700);
    assert.equal(await seite.evaluate(() => window.__spiel.stand.los.erz), 0.1, 'gedrückt lassen schlägt nicht weiter');
    assert.equal(await seite.evaluate(() => document.getElementById('schlag-balken').style.width), '10%');
    await seite.mouse.up();
    // Noch neun Klicks, dann hat man ein Kilo in der Hand
    for (let i = 2; i < 10; i++) { await klick(); await seite.waitForFunction((n) => Math.round(window.__spiel.stand.los.erz * 10) >= n, i, { timeout: 10000 }); await kurz(270); }
    assert.equal(await seite.evaluate(() => window.__spiel.stand.hand), null);
    await klick();
    await seite.waitForFunction(() => window.__spiel.stand.hand?.art === 'erz' && document.getElementById('hand-text').textContent === 'Erz, 1 kg', null, { timeout: 10000 });
    await seite.evaluate(() => { Object.assign(window.__spiel.stand.figur, { x: 1.9, z: -0.3 }); window.__spiel.stand.hand = null; window.__spiel.stand.walzwerk.bloecke = 1; });
    await t.blicke('walzwerk');
    await seite.waitForFunction(() => !document.getElementById('tun-halten').hidden);
    await seite.mouse.down();
    await seite.waitForFunction(() => window.__spiel.stand.walzwerk.traeger === 1, null, { timeout: 20000 });
    await seite.mouse.up();
    assert.equal(await seite.evaluate(() => window.__spiel.stand.hand), null);
    await seite.evaluate(() => window.removeEventListener('pointermove', window.__ruhig, true));
    // Menü mit Esc, das Spiel steht still
    await seite.keyboard.press('Escape'); await kurz(500);
    a = await hole();
    assert.equal(a.z, 'pause'); assert.ok(a.menue); assert.ok(!a.lock, 'Maus ist frei');
    await t.foto('menue');
    await seite.keyboard.down('w'); await kurz(500); await seite.keyboard.up('w');
    b = await hole();
    assert.equal(b.zeit, a.zeit, 'in der Pause läuft keine Zeit'); assert.deepEqual(b.f, a.f);
    // Die ganze Grafik mit einem Knopf aus und an. Ohne Schatten gibt es auch keine weichen
    const grafik = () => seite.evaluate(() => [schatten, weich, laub, leuchten, strahlen, spiegel, fein].map((o) => o.checked));
    await seite.click('#grafik-aus'); assert.deepEqual([await grafik(), await seite.isDisabled('#weich')], [[false, false, false, false, false, false, false], true]);
    await seite.click('#grafik-an'); assert.deepEqual([await grafik(), await seite.isDisabled('#weich')], [[true, true, true, true, true, true, true], false]);
    // Lichtstrahlen brauchen die weichen Schatten und das Leuchten
    assert.equal(await seite.isDisabled('#strahlen'), false); await seite.uncheck('#leuchten'); assert.ok(await seite.isDisabled('#strahlen')); await seite.check('#leuchten'); await seite.uncheck('#strahlen'); await seite.uncheck('#spiegel');
    await seite.fill('#laut', '25'); await seite.fill('#umsehen', '200'); await seite.uncheck('#weich'); await seite.uncheck('#schatten'); await seite.uncheck('#laub'); await seite.uncheck('#leuchten'); await seite.uncheck('#fein'); await seite.fill('#sichtfeld', '80'); await seite.uncheck('#wackeln');
    assert.equal(await seite.textContent('#laut-wert'), '25 %');
    assert.equal(await seite.textContent('#sichtfeld-wert'), '80°');
    assert.equal(await seite.evaluate(() => window.__spiel.kamera.kamera.fov), 80, 'das Sichtfeld ändert sich sofort');
    // Feine Oberflächen aus und wieder an: Beides zeichnet ohne Fehler (die stünden in t.fehler)
    assert.equal(await seite.evaluate(() => { const { welt, kamera } = window.__spiel; for (const an of [true, false]) { welt.fein(an); welt.zeichne(kamera.kamera); } return welt.zeichner.info.render.triangles > 1000; }), true);
    // Leuchten aus und an: beide Male ein ganzes Bild, ähnlich hell. Die Größe darf sich dazwischen ändern
    const hell = await seite.evaluate(() => {
      const { welt, kamera } = window.__spiel, { zeichner: z } = welt, gl = z.getContext(), dichte = z.getPixelRatio(), aus = [];
      for (const [an, wie] of [[false, 1], [true, 1], [true, 0.5], [false, 1]]) {
        welt.leuchten(an); z.setPixelRatio(dichte * wie); welt.zeichne(kamera.kamera);
        const b = gl.drawingBufferWidth, h = gl.drawingBufferHeight, p = new Uint8Array(b * h * 4);
        gl.readPixels(0, 0, b, h, gl.RGBA, gl.UNSIGNED_BYTE, p);
        let summe = 0; for (let i = 0; i < p.length; i += 4) summe += p[i] + p[i + 1] + p[i + 2];
        aus.push([Math.round(summe / (b * h * 3)), gl.getError()]);
      }
      z.setPixelRatio(dichte);
      return aus;
    });
    for (const [wert, fehler] of hell) { assert.equal(fehler, 0); assert.ok(wert > 60 && Math.abs(wert - hell[0][0]) < 25, JSON.stringify(hell)); }
    assert.ok(hell[0][0] !== hell[1][0], 'es ändert sich etwas');
    await seite.click('#speichern');
    assert.equal(await seite.textContent('#gespeichert'), 'Gespeichert');
    await seite.click('#weiter'); await kurz(500);
    assert.equal((await hole()).z, 'spiel');
    // Esc und gleich wieder Esc
    await seite.keyboard.press('Escape'); await kurz(500);
    assert.equal((await hole()).z, 'pause');
    await seite.keyboard.press('Escape'); await kurz(500);
    a = await hole();
    assert.equal(a.z, 'spiel', 'zweites Esc spielt weiter');
    assert.ok(a.lock || a.klick, 'entweder Maus gefangen oder Hinweis zum Klicken');
    await kurz(1300);
    const frei = !(await hole()).lock;
    if (frei) { await seite.mouse.click(500, 300); await kurz(400); }
    assert.ok((await hole()).lock, 'Klick ins Bild fängt die Maus');
    if (frei) assert.equal(await seite.evaluate(() => window.__spiel.stand.walzwerk.traeger), 1, 'dieser Klick arbeitet nicht');

    // Einstellungen überleben das Neuladen
    await t.oeffne();
    assert.deepEqual(await seite.evaluate(() => [laut.value, umsehen.value, schatten.checked, weich.checked, laub.checked, leuchten.checked, strahlen.checked, spiegel.checked, fein.checked, sichtfeld.value, wackeln.checked]), ['25', '200', false, false, false, false, false, false, false, '80', false]);
    assert.ok(await seite.evaluate(() => document.fonts.check('700 20px "Zilla Slab"')), 'eigene Schrift ist da');
    await seite.click('#spielen'); await kurz(500);
    assert.ok((await seite.evaluate(() => window.__spiel.klang.geladen())) > 20, 'Geräusche sind geladen');
    // Von vorn beginnen fragt nach
    await seite.evaluate(() => { window.__spiel.stand.geld = 7; });
    await seite.keyboard.press('p'); await kurz(500);
    await seite.click('#neu');
    assert.equal(await seite.textContent('#neu'), 'Wirklich alles löschen?');
    assert.equal(await seite.evaluate(() => window.__spiel.stand.geld), 7, 'der erste Klick löscht noch nichts');
    await seite.click('#neu'); await kurz();
    assert.equal(await seite.evaluate(() => window.__spiel.stand.geld), 0);
    assert.equal((await hole()).z, 'spiel');
    assert.deepEqual(t.fehler, []);
    console.log('ok: Maus, Tasten und Menü');
  } catch (e) { process.exitCode = 1; console.error('FEHLGESCHLAGEN: Steuerung', e); await t.foto('steuerung-fehler'); }
  await t.zu();
})();
