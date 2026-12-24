// Förderband mit Maus und Tastatur: ziehen, zu lang, abbrechen, aufheben, und es fährt wirklich etwas darauf

const assert = require('node:assert/strict');
const { starte } = require('./hilfe.cjs');

(async () => {
  const t = await starte({ breite: 1280, hoehe: 720 });
  const { seite } = t;
  const bis = (f, wert) => seite.waitForFunction(f, wert, { timeout: 15000, polling: 30 });
  const s = (f, wert) => seite.evaluate(f, wert);
  const text = (wahl) => seite.textContent(wahl);
  const geheZu = (x, z) => s(([a, b]) => Object.assign(window.__spiel.stand.figur, { x: a, z: b, blick: Math.PI }), [x, z]);
  // Bei gefangener Maus kommen die Bewegungen hier so an, wie eine echte Maus sie liefert
  const maus = (x, y) => s(([a, b]) => { for (let i = 0; i < 6; i++) document.getElementById('bild').dispatchEvent(new PointerEvent('pointermove', { movementX: a / 6, movementY: b / 6, pointerType: 'mouse' })); }, [x, y]);
  const knopf = (art) => s((a) => document.getElementById('bild').dispatchEvent(new PointerEvent(a, { button: 0, pointerType: 'mouse' })), art);
  const drehe = (w, n) => s(([a, b]) => window.__spiel.kamera.schaue(a, b), [w, n]);
  try {
    await t.oeffne();
    await seite.click('#spielen');
    await bis(() => !!document.pointerLockElement);
    await s(() => { const x = window.__spiel.stand; x.walzwerk.traeger = 6; x.warBeimHaendler = true; x.geld = 3; x.lager.push({ id: 50, art: 'greifarm' }); x.naechsteId = 60; });
    assert.ok(!(await seite.isVisible('#band')), 'vor dem Freischalten kein Knopf');
    await seite.keyboard.press('b', { delay: 40 }); await seite.waitForTimeout(200);
    assert.ok(!(await s(() => window.__spiel.stand.bandbau)));

    await s(() => { window.__spiel.stand.gekauft.push('transport-1'); });
    await seite.waitForSelector('#band', { state: 'visible' });

    // Greifarm neben das Walzwerk stellen: Er rastet ein und braucht noch ein Band
    await geheZu(2, -4.2); await drehe(Math.PI, 0.8); // Blick zum Walzwerk
    await seite.keyboard.press('q', { delay: 40 });
    await bis(() => window.__spiel.stand.bau?.baute.art === 'greifarm');
    await bis(() => document.getElementById('tun-text').textContent === 'Hier hinstellen (nimmt Träger)');
    await seite.keyboard.press('e', { delay: 40 });
    await bis(() => window.__spiel.stand.bauten.length === 2);
    const arm = await s(() => { const b = window.__spiel.stand.bauten[1]; return [b.x, b.z]; });
    assert.ok(arm[1] < -2 && arm[1] > -2.6, `steht hinter dem Walzwerk (${arm})`);

    // Zu wenig Geld: Das Spiel sagt, wie viel fehlt, und der Anfang bleibt stehen
    await geheZu(4.6, -3.2); await drehe(Math.PI / 2, 0.45); // Blick nach links, zum Arm
    await seite.keyboard.press('b', { delay: 40 });
    await bis(() => document.getElementById('tun-text').textContent === 'Hier am Greifarm anfangen');
    const blick = await s(() => window.__spiel.kamera.drehung);
    await knopf('pointerdown');
    await bis(() => !!window.__spiel.stand.bandbau?.von);
    await maus(260, 0);
    await bis((w) => w - window.__spiel.kamera.drehung > 0.6, blick); // man zieht das Band, indem man zum Ziel schaut
    await bis(() => /^Kostet \d+\. Dir fehlen noch \d+$/.test(document.getElementById('tun-text').textContent));
    await knopf('pointerup'); await seite.waitForTimeout(250);
    assert.deepEqual(await s(() => [window.__spiel.stand.baender.length, window.__spiel.stand.geld, !!window.__spiel.stand.bandbau.von]), [0, 3, true]);
    await seite.keyboard.press('b', { delay: 40 });
    await bis(() => !window.__spiel.stand.bandbau);

    // Jetzt reicht es: in einem Zug bis zum Seilzug
    await s(() => { window.__spiel.stand.geld = 20; });
    await drehe(Math.PI / 2, 0.45);
    await seite.keyboard.press('b', { delay: 40 });
    await bis(() => document.getElementById('tun-text').textContent === 'Hier am Greifarm anfangen');
    await knopf('pointerdown');
    await bis(() => !!window.__spiel.stand.bandbau?.von);
    for (let i = 0; i < 30 && !/^Bis zum Seilzug/.test(await text('#tun-text')); i++) { await maus(18, -7); await seite.waitForTimeout(60); }
    assert.match(await text('#tun-text'), /^Bis zum Seilzug: kostet \d+$/);
    await t.foto('band-maus');
    await knopf('pointerup');
    await bis(() => window.__spiel.stand.baender.length === 1 && !window.__spiel.stand.bandbau);
    const uebrig = await s(() => window.__spiel.stand.geld);
    assert.equal(uebrig, 20 - await s(() => window.__spiel.stand.baender[0].zellen.length));

    // Ab jetzt fahren die Träger von allein zum Turm
    await s(() => { window.__spiel.tempo = 4; });
    await bis((n) => window.__spiel.stand.platziert === 6 && window.__spiel.stand.geld === n + 6, uebrig);
    await s(() => { window.__spiel.tempo = 1; });

    // Mit E und zwei kurzen Klicks geht es auch: Anfang setzen, umsehen, Ende setzen
    await geheZu(5, 4.5); await drehe(0, 0.6);
    await seite.keyboard.press('b', { delay: 40 });
    await bis(() => document.getElementById('tun-text').textContent === 'Hier anfangen (noch ohne Greifarm)');
    await seite.keyboard.press('e', { delay: 40 });
    await bis(() => !!window.__spiel.stand.bandbau?.von && document.getElementById('tun-text').textContent === 'Bis zum Ziel ziehen');
    await seite.waitForTimeout(150); // Taste ist losgelassen, erst dann umsehen
    await drehe(0.7, 0.4);
    await bis(() => /^Bis hier: kostet \d+$/.test(document.getElementById('tun-text').textContent));
    await seite.keyboard.press('e', { delay: 40 });
    await bis(() => window.__spiel.stand.baender.length === 2);

    // Mit Q kommt das ganze Geld zurück, und alles ist gespeichert
    const zelle = await s(() => window.__spiel.stand.baender[1].zellen[0]);
    await geheZu(...zelle);
    await bis(() => document.getElementById('umstellen-text').textContent === 'Förderband aufheben');
    await seite.keyboard.press('q', { delay: 40 });
    await bis((n) => window.__spiel.stand.baender.length === 1 && window.__spiel.stand.geld === n + 6, uebrig);
    await seite.keyboard.press('Escape'); await seite.waitForTimeout(300);
    await t.oeffne();
    assert.deepEqual(await s(() => { const x = window.__spiel.stand; return [x.baender.length, x.geld, x.bauten.length, x.platziert]; }), [1, uebrig + 6, 2, 6]);
    assert.deepEqual(t.fehler, []);
    console.log('ok: Förderband ziehen');
  } catch (e) { process.exitCode = 1; console.error('FEHLGESCHLAGEN: Förderband', e, await seite.evaluate(() => JSON.stringify([window.__spiel?.band(), document.getElementById('tun-text').textContent, window.__spiel?.stand])).catch(() => '')); await t.foto('band-fehler'); }
  await t.zu();
})();
