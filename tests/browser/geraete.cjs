// Laufband und Sprungglocke mit Tastatur und Stift: schneller laufen, höher springen

const assert = require('node:assert/strict');
const { starte } = require('./hilfe.cjs');

(async () => {
  const t = await starte({ breite: 1186, hoehe: 741, hasTouch: true });
  const { seite } = t, s = (f, x) => seite.evaluate(f, x);
  const bis = (f, x = null) => seite.waitForFunction(f, x, { timeout: 15000, polling: 10 });
  const cdp = await t.kontext.newCDPSession(seite);
  const stift = (type, x, y) => cdp.send('Input.dispatchMouseEvent', { type, x, y, pointerType: 'pen', button: 'left', buttons: type === 'mouseReleased' ? 0 : 1, clickCount: 1 });
  const steht = (id, text) => bis(([a, b]) => document.getElementById(a).textContent === b, [id, text]);
  const wert = (was) => s((w) => ({ ...window.__spiel.stand[w] }), was);
  const zu = async (id, x, z) => { await s((p) => { Object.assign(window.__spiel.stand.figur, p); }, { x, z, y: 0 }); await t.blicke(id); };
  // Wie im Spiel am Balken gelesen: Die nächste Fußspur ist im grünen Bereich
  const spurDa = () => bis(() => {
    const u = window.__spiel.stand.uebung;
    if (!u || u.sperre > 0) return false;
    const g = document.getElementById('skala-gut').getBoundingClientRect();
    return [...document.querySelectorAll('.spur:not([hidden]):not(.vorbei):not(.gut)')].some((o) => { const r = o.getBoundingClientRect(), x = r.x + r.width / 2; return x > g.left + 6 && x < g.right - 6; });
  });
  const kraftDa = () => bis(() => { const g = document.getElementById('skala-gut').getBoundingClientRect(), z = document.getElementById('skala-zeiger').getBoundingClientRect(), x = z.x + z.width / 2; return x > g.left + g.width * 0.3 && x < g.right; });
  // Wie weit kommt man in dieser Zeit?
  const laeuftWeit = async () => {
    await zu([2, 0.6, 5.5], -4, 5.5);
    return s(() => new Promise((fertig) => {
      const x = window.__spiel.stand, von = { ...x.figur, t: x.spielzeit };
      window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyW', key: 'w' }));
      const uhr = setInterval(() => { if (x.spielzeit - von.t < 1) return; clearInterval(uhr); window.dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyW', key: 'w' })); fertig(Math.hypot(x.figur.x - von.x, x.figur.z - von.z) / (x.spielzeit - von.t)); }, 10);
    }));
  };
  try {
    await t.oeffne();
    await seite.click('#spielen');
    await bis(() => window.__spiel.zustand === 'spiel');
    const langsam = await laeuftWeit();

    // Laufband mit E
    await zu('laufband', 10.7, 3.95);
    await steht('tun-text', 'Drück bei jedem Schritt');
    await s(() => { window.__spiel.tempo = 0.25; });
    assert.equal(await seite.textContent('#uebung-xp'), '0 von 80 XP bis Tempo 2');
    await spurDa();
    await seite.keyboard.press('e', { delay: 20 });
    await bis(() => document.querySelector('.xp-plus')?.textContent === '+1 XP');
    assert.deepEqual(await wert('tempo'), { stufe: 1, xp: 1 });
    // Mit dem Stift ins Bild getippt und auf den Kasten
    await spurDa();
    await stift('mousePressed', 600, 300); await stift('mouseReleased', 600, 300);
    await bis(() => window.__spiel.stand.tempo.xp === 2);
    await spurDa();
    const k = await seite.locator('#tun').boundingBox();
    await stift('mousePressed', k.x + k.width / 2, k.y + 20); await stift('mouseReleased', k.x + k.width / 2, k.y + 20);
    await bis(() => window.__spiel.stand.tempo.xp === 3);
    await t.foto('laufband');
    // Zwischen zwei Schritten
    await bis(() => { const u = window.__spiel.stand.uebung; return u.sperre <= 0 && u.ort % 1 > 0.4 && u.ort % 1 < 0.6; });
    await seite.keyboard.press('e', { delay: 20 });
    await steht('tun-text', 'Aus dem Takt');
    assert.deepEqual(await wert('tempo'), { stufe: 1, xp: 3 });
    // Neue Stufe: Meldung, und man läuft wirklich schneller
    await s(() => { window.__spiel.stand.tempo.xp = 79; });
    await spurDa();
    await seite.keyboard.press('e', { delay: 20 });
    await bis(() => /Tempo 2!.*8 % schneller/.test(document.getElementById('meldung').textContent));
    await s(() => { window.__spiel.tempo = 1; window.__spiel.stand.tempo.stufe = 10; });
    const flott = await laeuftWeit();
    assert.ok(flott > langsam * 1.55 && flott < langsam * 1.9, `${langsam} und ${flott}`);

    // Sprungglocke: halten, im Grünen loslassen
    await zu('glocke', 12.9, 4.1);
    await steht('tun-text', 'Halten und im Grünen loslassen');
    await bis(() => window.__spiel.stand.uebung?.uebt === 'sprung' && window.__spiel.stand.uebung.sperre <= 0);
    await s(() => { window.__spiel.tempo = 0.3; });
    await seite.keyboard.down('e');
    await kraftDa();
    await seite.keyboard.up('e');
    await bis(() => window.__spiel.stand.figur.y > 0.5);
    await t.foto('sprungglocke');
    assert.deepEqual(await wert('sprung'), { stufe: 1, xp: 4 });
    // Nur getippt: ein kleiner Hüpfer
    await bis(() => !window.__spiel.stand.figur.luft);
    await seite.keyboard.press('e', { delay: 20 });
    await steht('tun-text', 'Zu kurz gehalten');
    await bis(() => !window.__spiel.stand.figur.luft && window.__spiel.stand.uebung.sperre <= 0);
    // Mit dem Stift: aufsetzen, liegen lassen, abheben
    await stift('mousePressed', 600, 300);
    await kraftDa();
    await stift('mouseReleased', 600, 300);
    await bis(() => window.__spiel.stand.sprung.xp === 8);
    await bis(() => !window.__spiel.stand.figur.luft);
    // Beim Umschauen, während man hält, bleibt man dran
    await seite.keyboard.down('e');
    await bis(() => window.__spiel.stand.uebung?.kraft > 0.05);
    await t.blicke([16, 1, 4.1]);
    await seite.waitForTimeout(150);
    assert.ok(await s(() => window.__spiel.stand.uebung?.kraft > 0.05));
    await seite.keyboard.up('e');
    await s(() => { window.__spiel.tempo = 1; });

    // Auch wer hoch springt, bleibt an der Glocke: Die Serie geht weiter, und jeder Treffer bringt mehr. Ab Stufe 7 fing sie früher nach jedem Sprung von vorn an
    for (const stufe of [7, 9]) {
      await bis(() => !window.__spiel.stand.figur.luft);
      await s((n) => { Object.assign(window.__spiel.stand, { sprung: { stufe: n, xp: 0 }, uebung: null }); }, stufe);
      await zu('glocke', 12.9, 4.1);
      let hoch = 0;
      for (const [i, xp] of [4, 8, 13].entries()) {
        await bis(() => { const x = window.__spiel.stand; return x.uebung?.uebt === 'sprung' && x.uebung.sperre <= 0 && !x.figur.luft; });
        await s(() => { window.__spiel.tempo = 0.3; });
        await seite.keyboard.down('e');
        await kraftDa();
        await seite.keyboard.up('e');
        await bis(() => window.__spiel.stand.figur.luft);
        await s(() => { window.__spiel.tempo = 1; window.oben = 0; const uhr = setInterval(() => { const f = window.__spiel.stand.figur; window.oben = Math.max(window.oben, f.y); if (!f.luft) clearInterval(uhr); }, 5); });
        await bis(() => !window.__spiel.stand.figur.luft);
        hoch = Math.max(hoch, await s(() => window.oben));
        const { serie, da } = await s(() => ({ serie: window.__spiel.stand.uebung?.serie, da: window.__spiel.stand.sprung.xp }));
        assert.deepEqual([serie, da], [i + 1, xp], `Stufe ${stufe}, Sprung ${i + 1}`);
      }
      assert.ok(hoch > 1.6, `Stufe ${stufe} springt nur ${hoch} hoch`);
    }

    // Mit viel Sprungkraft springt man auch sonst höher
    await s(() => { window.__spiel.stand.sprung = { stufe: 10, xp: 0 }; });
    await zu('glocke', 12.9, 4.1);
    await steht('info', 'Höher geht es nicht');
    await bis(() => !window.__spiel.stand.figur.luft);
    await seite.keyboard.press(' ', { delay: 40 });
    await bis(() => window.__spiel.stand.figur.y > 2.2);
    await seite.keyboard.press('Escape');
    await bis(() => window.__spiel.zustand === 'pause');
    assert.match(await seite.textContent('#menue'), /Stärke 1 \(0 von 80 XP\), Tempo 10, Sprungkraft 10/);
    await t.oeffne();
    assert.deepEqual([(await wert('tempo')).stufe, (await wert('sprung')).stufe], [10, 10]);
    assert.deepEqual(t.fehler, []);
    console.log('ok: Laufband und Sprungglocke mit Tastatur und Stift');
  } catch (e) { process.exitCode = 1; console.error('FEHLGESCHLAGEN: Laufband und Sprungglocke', e); await t.foto('geraete-fehler'); }
  await t.zu();
})();
