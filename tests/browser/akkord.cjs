// Im Akkord: kaufen, dann mit gehaltener Taste, Maustaste und Stift einen Träger nach dem anderen einsetzen

const assert = require('node:assert/strict');
const { starte } = require('./hilfe.cjs');

(async () => {
  const t = await starte({ breite: 1186, hoehe: 741 });
  const { seite } = t, s = (f, x) => seite.evaluate(f, x);
  const bis = (f, x = null) => seite.waitForFunction(f, x, { timeout: 15000, polling: 30 });
  const text = (w) => bis((x) => { const o = document.getElementById('tun-text'); return !o.closest('[hidden]') && o.textContent === x; }, w);
  const lage = () => s(() => [window.__spiel.stand.platziert, window.__spiel.stand.hand?.menge ?? 0]);
  // Am zweiten Pfeiler: An jedem Fuß erreicht man vier Teile vom Boden aus
  const zumFuss = async () => { await s(() => { const x = window.__spiel.stand; Object.assign(x, { hand: { art: 'traeger', menge: 4 }, platziert: 1500, jePfeiler: [1500, 0, 0, 0], gesetzt: [] }); Object.assign(x.figur, { x: 38.2, z: -5.5, y: 0 }); }); await t.blicke([38.2, 0.6, -7.05]); await text('Träger einsetzen (noch 4)'); };
  try {
    await t.oeffne();
    await seite.click('#spielen');
    await bis(() => window.__spiel.zustand === 'spiel');
    await s(() => Object.assign(window.__spiel.stand, { geld: 7923, warBeimHaendler: true, kenntArbeiter: true, automatik: true, gekauft: ['transport-1'], platziert: 1500, naechsteId: 60, staerke: { stufe: 8, xp: 0 } }));
    // Vorher: Halten bringt nichts, jeder Träger braucht einen Klick
    await zumFuss();
    assert.ok(await seite.isHidden('#tun-halten'));
    await seite.keyboard.down('e'); await seite.waitForTimeout(1500); await seite.keyboard.up('e');
    assert.deepEqual(await lage(), [1501, 3]);

    // Kaufen
    await s(() => { const x = window.__spiel.stand; x.hand = null; Object.assign(x.figur, { x: 9.2, z: 0.4 }); });
    await t.blicke('upgrades'); await text('Ansehen, was es gibt');
    await seite.keyboard.press('e', { delay: 40 });
    await bis(() => window.__spiel.zustand === 'handel');
    await seite.click('[data-seite="turm"]'); await seite.click('[data-ware="akkord"]');
    assert.equal(await seite.textContent('#kaufen-preis'), '500');
    assert.match(await seite.textContent('#was-aendert'), /Träger je Sekunde beim Halten0.*5/);
    await seite.waitForTimeout(300); await t.foto('akkord-kaufen');
    await seite.click('#kaufen');
    await bis(() => window.__spiel.stand.gekauft.includes('akkord') && window.__spiel.stand.geld === 7424);
    await seite.click('#handel-zu');
    await bis(() => window.__spiel.zustand === 'spiel');

    // Taste halten, bis die Hände leer sind
    await zumFuss();
    assert.ok(await seite.isVisible('#tun-halten') && await seite.isHidden('#tun-balken-feld'));
    await t.foto('akkord');
    await seite.keyboard.down('e');
    await bis(() => !window.__spiel.stand.hand); await seite.keyboard.up('e');
    assert.deepEqual(await lage(), [1504, 0]);
    // Ein kurzer Druck setzt weiter nur einen ein
    await zumFuss();
    await seite.keyboard.press('e', { delay: 40 }); await seite.waitForTimeout(700);
    assert.deepEqual(await lage(), [1501, 3]);
    // Mit der Maustaste
    await seite.mouse.move(593, 370); await seite.mouse.down();
    await bis(() => !window.__spiel.stand.hand); await seite.mouse.up();
    assert.deepEqual(await lage(), [1504, 0]);
    // Mit dem Stift: ruhig liegen lassen
    await s(() => document.exitPointerLock()); await seite.waitForTimeout(400);
    if (await s(() => window.__spiel.zustand) !== 'spiel') { await seite.click('#weiter'); await bis(() => window.__spiel.zustand === 'spiel'); }
    await zumFuss();
    const zeiger = await seite.context().newCDPSession(seite), stift = (type) => zeiger.send('Input.dispatchMouseEvent', { type, x: 593, y: 370, button: 'left', clickCount: 1, pointerType: 'pen' });
    await stift('mousePressed');
    await bis(() => !window.__spiel.stand.hand); await stift('mouseReleased');
    assert.deepEqual(await lage(), [1504, 0]);
    // Geld und Turm stehen oben links nebeneinander, das Geldfeld ist nicht höher als nötig
    const [geld, turm] = await s(() => [...document.querySelectorAll('#kasse > .zettel')].map((o) => o.getBoundingClientRect().height));
    assert.ok(geld < 70, `Das Geldfeld ist ${geld} hoch, der Turm ${turm}`);
    assert.deepEqual(t.fehler, []);
    console.log('ok: Im Akkord, einen Träger nach dem anderen mit Taste, Maus und Stift');
  } catch (e) { process.exitCode = 1; console.error('FEHLGESCHLAGEN: Im Akkord', e, await s(() => JSON.stringify([document.getElementById('tun-text').textContent, window.__spiel.zustand, window.__spiel.stand.platziert, window.__spiel.stand.figur])), t.fehler); await t.foto('akkord-fehler').catch(() => {}); }
  await t.zu();
})();
