// Trainingspark: ohne Training nur ein Träger, Hantel stemmen mit Tastatur und Stift, stärker werden, mehr tragen

const assert = require('node:assert/strict');
const { starte } = require('./hilfe.cjs');

(async () => {
  const t = await starte({ breite: 1186, hoehe: 741, hasTouch: true });
  const { seite } = t, s = (f, x) => seite.evaluate(f, x);
  const bis = (f, x = null) => seite.waitForFunction(f, x, { timeout: 15000, polling: 10 });
  const cdp = await t.kontext.newCDPSession(seite);
  const stift = (type, x, y) => cdp.send('Input.dispatchMouseEvent', { type, x, y, pointerType: 'pen', button: 'left', buttons: type === 'mouseReleased' ? 0 : 1, clickCount: 1 });
  const staerke = () => s(() => ({ ...window.__spiel.stand.staerke }));
  // Gebremst, damit der ferngesteuerte Klick rechtzeitig ankommt. Der Zeiger wird wie im Spiel gelesen: am Balken
  const lies = () => s(() => { const k = document.getElementById('skala').getBoundingClientRect(), z = document.getElementById('skala-zeiger').getBoundingClientRect(), g = document.getElementById('skala-gut').getBoundingClientRect(); return { zeiger: z.x + z.width / 2, von: g.left, bis: g.right, links: k.left, breite: k.width }; });
  const warteAuf = (gruen) => bis((w) => {
    const u = window.__spiel.stand.uebung;
    if (!u || u.sperre > 0) return false;
    const z = document.getElementById('skala-zeiger').getBoundingClientRect(), g = document.getElementById('skala-gut').getBoundingClientRect(), x = z.x + z.width / 2;
    return w ? x > g.left + g.width * 0.25 && x < g.right - g.width * 0.25 : x < g.left - 60 || x > g.right + 60;
  }, gruen);
  try {
    await t.oeffne();
    await seite.click('#spielen');
    await bis(() => window.__spiel.zustand === 'spiel');
    // Drei Träger liegen da, man bekommt nur einen
    await s(() => { const x = window.__spiel.stand; Object.assign(x.figur, { x: 1.9, z: -0.3 }); x.gekauft = ['walze-2', 'walze-3']; x.walzwerk.traeger = 3; });
    await t.blicke('walzwerk');
    await bis(() => document.getElementById('tun-text').textContent === '1 von 3 Trägern nehmen');
    await seite.keyboard.press('e', { delay: 40 });
    await bis(() => window.__spiel.stand.hand?.menge === 1);
    assert.equal(await seite.textContent('#hand-text'), '1 Träger');
    assert.match(await seite.textContent('#meldung'), /Mehr kannst du noch nicht tragen.*Trainingspark/);
    await bis(() => document.getElementById('info').textContent === 'Mehr als 1 Träger kannst du nicht tragen. Training macht dich stärker');

    // Mit vollen Händen geht das Training nicht, danach zeigt das Ziel oben zum Park
    await s(() => { Object.assign(window.__spiel.stand.figur, { x: 8.2, z: 4.3 }); });
    await t.blicke('hantel');
    await bis(() => document.getElementById('info').textContent === 'Zum Trainieren brauchst du freie Hände');
    await s(() => { Object.assign(window.__spiel.stand.figur, { x: -1, z: -5.5 }); });
    await t.blicke([-1, 0.6, -7.05]);
    await bis(() => document.getElementById('tun-text').textContent === 'Träger einsetzen');
    await seite.keyboard.press('e', { delay: 40 });
    await bis(() => !window.__spiel.stand.hand && /Trainingspark/.test(document.getElementById('ziel').textContent));

    // Hinlaufen, der Balken erscheint
    await s(() => { Object.assign(window.__spiel.stand.figur, { x: 8.2, z: 2.6 }); });
    await t.blicke('hantel');
    await seite.keyboard.down('w');
    await bis(() => window.__spiel.hier()?.schluessel === 'hantel');
    await seite.waitForTimeout(200);
    await seite.keyboard.up('w');
    await bis(() => !document.getElementById('tun-uebung').hidden);
    await s(() => { window.__spiel.tempo = 0.25; });
    assert.equal(await seite.textContent('#uebung-xp'), '0 von 80 XP bis Stärke 2');

    // Daneben: nichts. Treffer mit E: 2 XP, und der grüne Bereich wird schmaler
    await warteAuf(false);
    await seite.keyboard.press('e', { delay: 20 });
    await bis(() => document.getElementById('tun-text').textContent === 'Daneben');
    assert.deepEqual(await staerke(), { stufe: 1, xp: 0 });
    await warteAuf(true);
    const breit = await lies();
    await seite.keyboard.press('e', { delay: 20 });
    await bis(() => document.querySelector('.xp-plus')?.textContent === '+2 XP');
    // Der Zeiger läuft gleich weiter
    const eben = await lies(); await seite.waitForTimeout(150);
    assert.notEqual((await lies()).zeiger, eben.zeiger);
    assert.deepEqual(await staerke(), { stufe: 1, xp: 2 });
    assert.equal(await seite.textContent('#uebung-xp'), '2 von 80 XP bis Stärke 2');
    // Mit dem Stift: Antippen, das Abheben kommt später
    await warteAuf(true);
    const schmal = await lies();
    assert.ok(schmal.bis - schmal.von < breit.bis - breit.von - 5, 'schmaler nach dem Treffer');
    await stift('mousePressed', 600, 300); await stift('mouseReleased', 600, 300);
    await bis(() => window.__spiel.stand.staerke.xp === 4);
    // Auch direkt auf den Kasten getippt
    await warteAuf(true);
    const k = await seite.locator('#tun').boundingBox();
    await stift('mousePressed', k.x + k.width / 2, k.y + 20); await stift('mouseReleased', k.x + k.width / 2, k.y + 20);
    await bis(() => window.__spiel.stand.staerke.xp === 6);
    await t.foto('park');

    // Neue Stufe: Meldung, gespeichert, zwei Träger auf einmal
    await s(() => { window.__spiel.stand.staerke.xp = 78; });
    await warteAuf(true);
    await seite.keyboard.press('e', { delay: 20 });
    await bis(() => window.__spiel.stand.staerke.stufe === 2);
    await bis(() => /Stärke 2!.*2 Blöcke oder Träger/.test(document.getElementById('meldung').textContent));
    assert.equal(await seite.textContent('#uebung-xp'), '1 von 105 XP bis Stärke 3');
    await s(() => { window.__spiel.tempo = 1; });
    await seite.keyboard.press('Escape');
    await bis(() => window.__spiel.zustand === 'pause');
    assert.match(await seite.textContent('#menue'), /Stärke 2 \(1 von 105 XP\)/);
    await t.oeffne();
    assert.deepEqual(await staerke(), { stufe: 2, xp: 1 });
    await seite.click('#spielen');
    await s(() => { Object.assign(window.__spiel.stand.figur, { x: 1.9, z: -0.3 }); });
    await t.blicke('walzwerk');
    await bis(() => document.getElementById('tun-text').textContent === '2 Träger nehmen');
    await seite.keyboard.press('e', { delay: 40 });
    await bis(() => window.__spiel.stand.hand?.menge === 2);
    assert.equal(await seite.textContent('#hand-text'), '2 von 2 Trägern');

    // Mit Stärke 8 geht es seit v0.43.0 weiter, bis 16. Ganz ausgelernt: kein Balken mehr
    await s(() => { const x = window.__spiel.stand; x.hand = null; x.staerke = { stufe: 8, xp: 0 }; Object.assign(x.figur, { x: 8.2, z: 4.3 }); });
    await t.blicke('hantel');
    await bis(() => document.getElementById('uebung-xp').textContent === '0 von 460 XP bis Stärke 9' && !document.getElementById('tun-uebung').closest('[hidden]'));
    await s(() => { window.__spiel.stand.staerke.stufe = 16; });
    await bis(() => document.getElementById('info').textContent === 'Stärker geht es nicht: Du trägst 16 auf einmal');
    assert.ok(!(await seite.isVisible('#tun-uebung')));
    // Ein Stand von vor v0.43.0, der schon ausgelernt hatte: Das Spiel sagt Bescheid, und es geht weiter
    await seite.keyboard.press('Escape'); await bis(() => window.__spiel.zustand === 'pause'); await seite.waitForTimeout(200);
    await seite.addInitScript(() => { const k = 'eiffelturm-spielstand', x = JSON.parse(localStorage.getItem(k)); Object.assign(x, { fassung: 24, staerke: { stufe: 8, xp: 0 } }); localStorage.setItem(k, JSON.stringify(x)); });
    await t.oeffne(); await seite.click('#spielen');
    await bis(() => document.querySelector('#meldung b')?.textContent === 'Im Trainingspark geht es weiter');
    await t.foto('park-weiter');
    assert.deepEqual(await staerke(), { stufe: 8, xp: 0 });
    assert.deepEqual(t.fehler, []);
    console.log('ok: Trainingspark mit Tastatur und Stift');
  } catch (e) { process.exitCode = 1; console.error('FEHLGESCHLAGEN: Trainingspark', e); await t.foto('park-fehler'); }
  await t.zu();
})();
