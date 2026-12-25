// Förderband mit Maus und Tastatur: ziehen, zu lang, Stück für Stück, andocken, teilweise aufheben, und es fährt wirklich etwas darauf

const assert = require('node:assert/strict');
const { starte } = require('./hilfe.cjs');

(async () => {
  const t = await starte({ breite: 1280, hoehe: 720 });
  const { seite } = t;
  const bis = (f, wert) => seite.waitForFunction(f, wert, { timeout: 15000, polling: 30 });
  const s = (f, wert) => seite.evaluate(f, wert);
  const text = (wahl) => seite.textContent(wahl);
  // Danach kurz warten: Die Kamera kommt erst im nächsten Bild nach, und so lange stimmt der Text unten noch nicht
  const geheZu = async (x, z) => { await s(([a, b]) => Object.assign(window.__spiel.stand.figur, { x: a, z: b, blick: Math.PI }), [x, z]); await seite.waitForTimeout(150); };
  // Bei gefangener Maus kommen die Bewegungen hier so an, wie eine echte Maus sie liefert
  const maus = (x, y) => s(([a, b]) => { for (let i = 0; i < 6; i++) document.getElementById('bild').dispatchEvent(new PointerEvent('pointermove', { movementX: a / 6, movementY: b / 6, pointerType: 'mouse' })); }, [x, y]);
  const knopf = (art) => s((a) => document.getElementById('bild').dispatchEvent(new PointerEvent(a, { button: 0, pointerType: 'mouse' })), art);
  const drehe = (w, n) => s(([a, b]) => window.__spiel.kamera.schaue(a, b), [w, n]);
  try {
    await t.oeffne();
    await seite.click('#spielen');
    await bis(() => !!document.pointerLockElement);
    await s(() => { const x = window.__spiel.stand; x.walzwerk.traeger = 6; x.warBeimHaendler = true; x.geld = 3; x.lager.push({ id: 50, art: 'greifarm' }); x.bauten.push({ id: 51, art: 'sammel', x: 0.5, z: -4.75, dreh: 0, traeger: 0 }); x.umbau++; x.naechsteId = 60; });
    assert.ok(!(await seite.isVisible('#band')), 'vor dem Freischalten kein Knopf');
    await seite.keyboard.press('b', { delay: 40 }); await seite.waitForTimeout(200);
    assert.ok(!(await s(() => window.__spiel.stand.bandbau)));

    await s(() => { window.__spiel.stand.gekauft.push('transport-1'); });
    await seite.waitForSelector('#band', { state: 'visible' });

    // Greifarm an den Ausgang vom Walzwerk stellen: Er rastet ein und braucht noch ein Band
    await geheZu(5.4, -2.9); await t.blicke([4, 0, -1.6]);
    await seite.keyboard.press('q', { delay: 40 });
    await bis(() => window.__spiel.stand.bau?.baute.art === 'greifarm');
    await bis(() => document.getElementById('tun-text').textContent === 'Hier hinstellen (nimmt Träger)');
    await seite.keyboard.press('e', { delay: 40 });
    await bis(() => window.__spiel.stand.bauten.length === 3);
    const arm = await s(() => { const b = window.__spiel.stand.bauten[2]; return [b.x, b.z]; });
    assert.ok(arm[0] > 3.6 && arm[0] < 4.3 && Math.abs(arm[1] + 1.5) < 0.4, `steht rechts vom Walzwerk (${arm})`);

    // Zu wenig Geld: Das Spiel sagt, wie viel fehlt, und der Anfang bleibt stehen
    await geheZu(5.6, -4.4); await t.blicke([4, 0, -2.2]);
    await seite.keyboard.press('b', { delay: 40 });
    await bis(() => document.getElementById('tun-text').textContent === 'Hier am Greifarm anfangen');
    assert.deepEqual([await seite.isVisible('#band'), await seite.isVisible('#wahl'), await text('#fertig')], [false, false, 'EscFertig'], 'ohne Gießrinne gibt es nichts zu wählen');
    const blick = await s(() => window.__spiel.kamera.drehung);
    await knopf('pointerdown');
    await bis(() => !!window.__spiel.stand.bandbau?.von);
    await maus(-420, 0);
    await bis((w) => Math.abs(window.__spiel.kamera.drehung - w) > 0.6, blick); // man zieht das Band, indem man zum Ziel schaut
    await t.blicke([1.6, 0, -5]);
    await bis(() => /^Kostet \d+\. Dir fehlen noch \d+$/.test(document.getElementById('tun-text').textContent));
    await knopf('pointerup'); await seite.waitForTimeout(250);
    assert.deepEqual(await s(() => [window.__spiel.stand.baender.length, window.__spiel.stand.geld, !!window.__spiel.stand.bandbau.von]), [0, 3, true]);
    await seite.keyboard.press('b', { delay: 40 });
    await bis(() => !window.__spiel.stand.bandbau);

    // Jetzt reicht es: in einem Zug bis zur Sammelstation
    await s(() => { window.__spiel.stand.geld = 20; });
    await t.blicke([4, 0, -2.2]);
    await seite.keyboard.press('b', { delay: 40 });
    await bis(() => document.getElementById('tun-text').textContent === 'Hier am Greifarm anfangen');
    await knopf('pointerdown');
    await bis(() => !!window.__spiel.stand.bandbau?.von);
    await t.blicke([1.2, 0.2, -4.9]);
    await bis(() => /^Bis zur Sammelstation: kostet \d+$/.test(document.getElementById('tun-text').textContent));
    await t.foto('band-maus');
    await knopf('pointerup');
    await bis(() => window.__spiel.stand.baender.length === 1 && !window.__spiel.stand.bandbau);
    const uebrig = await s(() => window.__spiel.stand.geld);
    assert.equal(uebrig, 20 - await s(() => window.__spiel.stand.baender[0].zellen.length));

    // Ab jetzt fahren die Träger von allein bis vor den Turm
    await s(() => { window.__spiel.tempo = 4; });
    await bis(() => window.__spiel.stand.bauten[1].traeger === 6);
    await s(() => { window.__spiel.tempo = 1; window.__spiel.stand.staerke.stufe = 4; });
    // Dort nimmt man sie und setzt sie selbst ein. Mit vollen Händen geht der Turm vor
    await geheZu(0.5, -3.7); await t.blicke([0.5, 0.3, -4.75]);
    await bis(() => document.getElementById('tun-text').textContent === '4 von 6 Trägern nehmen');
    await t.foto('sammel-nehmen');
    await seite.keyboard.press('e', { delay: 40 });
    await bis(() => window.__spiel.stand.hand?.menge === 4 && window.__spiel.stand.bauten[1].traeger === 2);
    await bis(() => document.getElementById('tun-text').textContent === '4 Träger ablegen');
    const amTurm = await s(() => window.__spiel.naechster().am);
    await geheZu(amTurm.x, amTurm.z); await t.blicke([amTurm.punkt.x, amTurm.punkt.y, amTurm.punkt.z]);
    await bis(() => document.getElementById('tun-text').textContent.startsWith('Träger einsetzen'));
    await seite.keyboard.press('e', { delay: 40 });
    await bis((n) => window.__spiel.stand.platziert === 1 && window.__spiel.stand.geld === n + 1, uebrig);
    await s(() => { window.__spiel.stand.staerke.stufe = 3; });
    await geheZu(0.5, -3.7); await t.blicke([0.5, 0.3, -4.75]);
    await bis(() => document.getElementById('tun-text').textContent === '3 Träger ablegen');
    await seite.keyboard.press('e', { delay: 40 });
    await bis(() => !window.__spiel.stand.hand && window.__spiel.stand.bauten[1].traeger === 5);

    // Stück für Stück mit E: Anfang setzen, umsehen, klicken, weiter klicken
    await geheZu(5, 4.5); await t.blicke([5, 0, 2.5]);
    await seite.keyboard.press('b', { delay: 40 });
    await bis(() => document.getElementById('tun-text').textContent === 'Hier anfangen (noch ohne Greifarm)');
    await seite.keyboard.press('e', { delay: 40 });
    await bis(() => !!window.__spiel.stand.bandbau?.von);
    const laenge = () => s(() => window.__spiel.stand.baender[1]?.zellen.length ?? 0);
    for (const [ziel, n] of [[[4.5, 0, 2.5], 2], [[4, 0, 2.5], 3], [[4, 0, 1], 6]]) {
      await seite.waitForTimeout(120); // Taste ist losgelassen, erst dann umsehen
      await t.blicke(ziel);
      await bis(() => /^Bis hier: kostet \d+$/.test(document.getElementById('tun-text').textContent));
      await seite.keyboard.press('e', { delay: 40 });
      await bis((k) => window.__spiel.stand.baender[1]?.zellen.length === k, n);
      assert.ok(await s(() => !!window.__spiel.stand.bandbau?.band), 'es geht gleich weiter');
    }
    assert.equal(await s(() => window.__spiel.stand.geld), uebrig + 1 - 6);
    await t.foto('band-stueck');
    // Q nimmt das letzte Stück zurück
    assert.equal(await text('#umstellen-text'), 'Letztes Stück zurück');
    await seite.keyboard.press('q', { delay: 40 });
    await bis(() => window.__spiel.stand.baender[1].zellen.length === 5);
    // Esc hört auf zu bauen und öffnet nicht das Menü. Danach reicht ein Schritt, und die Maus ist wieder gefangen
    await seite.keyboard.press('Escape');
    await bis(() => !window.__spiel.stand.bandbau);
    await seite.waitForTimeout(400);
    assert.deepEqual(await s(() => [window.__spiel.zustand, window.__spiel.stand.baender[1].zellen.length]), ['spiel', 5]);
    await seite.keyboard.press('w', { delay: 60 });
    await bis(() => !!document.pointerLockElement);
    // Beim Hinstellen kommt mit Esc alles zurück an seinen Platz. Baut man nichts, ist es wieder das Menü
    const vorher = await s(() => { const b = window.__spiel.stand.bauten[0]; return [b.x, b.z]; });
    await geheZu(vorher[0], vorher[1] + 1); await t.blicke([vorher[0], 0.2, vorher[1]]);
    await seite.keyboard.press('q', { delay: 40 });
    await bis(() => !!window.__spiel.stand.bau);
    await seite.keyboard.press('Escape');
    await bis(() => !window.__spiel.stand.bau);
    await seite.waitForTimeout(400);
    assert.deepEqual(await s(() => { const g = window.__spiel, b = g.stand.bauten.find((x) => x.art === 'form'); return [g.zustand, b.x, b.z, g.stand.lager.length]; }), ['spiel', ...vorher, 0]);
    await seite.keyboard.press('Escape');
    await bis(() => window.__spiel.zustand === 'pause');
    await seite.click('#weiter');
    await bis(() => window.__spiel.zustand === 'spiel' && !!document.pointerLockElement);
    // Am losen Ende geht es weiter
    await geheZu(5, 4.5); await t.blicke([4, 0.13, 1.5]);
    await seite.keyboard.press('b', { delay: 40 });
    await bis(() => document.getElementById('tun-text').textContent === 'Hier das Band verlängern');
    await seite.keyboard.press('e', { delay: 40 });
    await bis(() => !!window.__spiel.stand.bandbau?.von);
    await seite.waitForTimeout(120);
    // Zum Walzwerk hin dockt es von selbst an und ist fertig
    await s(() => { window.__spiel.stand.geld = 40; });
    await geheZu(1, 1.6); await t.blicke('walzwerk');
    await bis(() => /^Bis zum Walzwerk: kostet \d+$/.test(document.getElementById('tun-text').textContent));
    await seite.keyboard.press('e', { delay: 40 });
    await bis(() => !window.__spiel.stand.bandbau);
    assert.deepEqual(await s(() => window.__spiel.stand.baender[1].zellen.slice(-2)), [[1, -1.5], [1.5, -1.5]], 'gerade vor den Tisch');
    await t.blicke([1.6, 0.2, -1.5]);
    await t.foto('band-andocken');

    // Q nimmt das Band ab der Stelle weg, die man anschaut. Am Anfang ist es das ganze Band
    const [geld, n] = [await s(() => window.__spiel.stand.geld), await laenge()];
    const stueck = await s(() => window.__spiel.stand.baender[1].zellen[4]);
    await geheZu(stueck[0] + 1, stueck[1] + 1.1); await t.blicke([stueck[0], 0, stueck[1]]); await seite.waitForTimeout(150);
    await bis((k) => document.getElementById('umstellen-text').textContent === `Band ab hier aufheben (${k - 4} von ${k})`, n);
    await seite.keyboard.press('q', { delay: 40 });
    await bis(([k, g]) => window.__spiel.stand.baender[1].zellen.length === 4 && window.__spiel.stand.geld === g + k - 4, [n, geld]);
    const zelle = await s(() => window.__spiel.stand.baender[1].zellen[0]);
    await geheZu(zelle[0] + 0.9, zelle[1] + 1.2); await t.blicke([zelle[0] + 0.1, 0, zelle[1]]); await seite.waitForTimeout(150);
    await bis(() => document.getElementById('umstellen-text').textContent === 'Förderband aufheben');
    await seite.keyboard.press('q', { delay: 40 });
    await bis((g) => window.__spiel.stand.baender.length === 1 && window.__spiel.stand.geld === g, geld + n);
    await seite.keyboard.press('Escape'); await seite.waitForTimeout(300);
    await t.oeffne();
    assert.deepEqual(await s(() => { const x = window.__spiel.stand; return [x.baender.length, x.geld, x.bauten.length, x.platziert, x.bauten.find((b) => b.art === 'sammel').traeger]; }), [1, geld + n, 3, 1, 5]);
    assert.deepEqual(t.fehler, []);
    console.log('ok: Förderband ziehen');
  } catch (e) { process.exitCode = 1; console.error('FEHLGESCHLAGEN: Förderband', e, await seite.evaluate(() => JSON.stringify([window.__spiel?.band(), document.getElementById('tun-text').textContent, window.__spiel?.stand])).catch(() => '')); await t.foto('band-fehler'); }
  await t.zu();
})();
