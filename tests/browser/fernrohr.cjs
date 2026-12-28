// Durch die Fernrohre schauen, mit Maus, Tasten und Stift: hinein, umsehen, zoomen, alle zehn entdecken, wieder hinaus

const assert = require('node:assert/strict');
const { starte } = require('./hilfe.cjs');
const { FERTIG } = require('./filmbilder.cjs');

(async () => {
  const t = await starte(), { seite } = t, s = (f, x) => seite.evaluate(f, x), bis = (f, x = null) => seite.waitForFunction(f, x, { timeout: 20000, polling: 20 });
  const taste = (k) => seite.keyboard.press(k, { delay: 40 }), zustand = (z) => bis((w) => window.__spiel.zustand === w, z);
  const rohr = () => s(() => { const r = window.__spiel.rohr; return { dreh: r.dreh, neig: r.neig, feld: r.feld, soll: r.soll }; });
  try {
    await t.oeffne(); await s(FERTIG); await seite.click('#spielen'); await zustand('spiel');
    const { FERNROHRE, FUNDE } = await import('../../src/daten/fernrohr.js');
    // Hingehen und mit E hindurchschauen
    const f = FERNROHRE[0];
    await s(({ x, z, y }) => { Object.assign(window.__spiel.stand.figur, { x, z: z - 0.7, y }); }, f);
    await seite.waitForTimeout(100); await t.blicke([f.x, f.y + 0.9, f.z]);
    await bis(() => document.getElementById('tun-text').textContent === 'Durch das Fernrohr schauen');
    await t.foto('fernrohr-davor');
    await taste('e'); await zustand('fernrohr');
    assert.ok(await seite.isVisible('#fernrohr')); assert.equal(await seite.textContent('#rohr-gefunden'), '0 von 10 entdeckt');
    assert.match(await seite.textContent('#rohr-rest'), /noch 4$/);
    // Umsehen mit der Maus, zoomen mit W und S und dem Mausrad
    const a = await rohr(); await seite.mouse.move(640, 360); await s(() => document.getElementById('bild').dispatchEvent(new PointerEvent('pointermove', { movementX: 200, movementY: 40, pointerType: 'mouse' }))); await seite.waitForTimeout(200);
    const b = await rohr(); assert.ok(b.dreh < a.dreh && b.neig > a.neig, 'Die Maus dreht es');
    await seite.keyboard.down('w'); await bis((x) => window.__spiel.rohr.soll < x * 0.7, b.soll); await seite.keyboard.up('w'); const nah = await rohr();
    await seite.mouse.wheel(0, 300); await bis((x) => window.__spiel.rohr.soll > x, nah.soll);
    await seite.keyboard.down('s'); await bis(() => window.__spiel.rohr.soll >= 15); await seite.keyboard.up('s');
    // Weiter als bis zum Anschlag geht es nicht
    await s(() => { window.__spiel.rohr.dreh = 5; }); await seite.waitForTimeout(150); assert.ok((await rohr()).dreh < 1.5);
    // Zurück mit E. Man steht noch da, wo man war, und die Welt sieht aus wie vorher
    await taste('e'); await zustand('spiel'); assert.ok(await seite.isHidden('#fernrohr')); assert.equal(await s(() => window.__spiel.kamera.kamera.fov), 65);
    // Alle zehn, jedes durch sein Fernrohr. Die Bilder davon macht rohrbilder.cjs
    for (const { id, von, titel } of FUNDE) {
      await s((nr) => { if (window.__spiel.rohr) document.getElementById('rohr-zu').click(); window.__spiel.stand.ereignisse.push({ typ: 'fernrohr', nr }); }, von[0]);
      await bis((nr) => window.__spiel.rohr?.nr === nr, von[0]);
      await s((w) => { clearInterval(window.__ziel); window.__ziel = setInterval(() => window.__spiel.ziele(w, 7), 15); }, id);
      await bis((w) => window.__spiel.stand.entdeckt.includes(w), id); await bis((w) => document.getElementById('fund-titel').textContent === w && !document.getElementById('fund').hidden, titel);
    }
    await s(() => clearInterval(window.__ziel));
    assert.equal(await seite.textContent('#rohr-gefunden'), '10 von 10 entdeckt'); assert.equal(await seite.textContent('#rohr-rest'), 'Von hier aus hast du alles gesehen');
    // Esc führt auch hinaus. Danach steht die Meldung da, und gespeichert ist es auch
    await taste('Escape'); await zustand('spiel'); await bis(() => document.getElementById('meldung').textContent.includes('Alles entdeckt!'));
    assert.equal(await s(() => JSON.parse(localStorage.getItem('eiffelturm-spielstand')).entdeckt.length), 10);
    assert.deepEqual(t.fehler, []);
    console.log('ok: Fernrohr mit Taste, Maus und Mausrad, alle zehn entdeckt, gespeichert, zurück mit E und Esc');
  } catch (e) { process.exitCode = 1; console.error('FEHLGESCHLAGEN: Fernrohr', e, t.fehler, await s(() => JSON.stringify([window.__spiel.zustand, window.__spiel.rohr, window.__spiel.stand.entdeckt, window.__spiel.stand.figur, document.getElementById('tun-text').textContent, document.getElementById('meldung').textContent])).catch(() => '')); await t.foto('fernrohr-fehler').catch(() => {}); }
  await t.zu();
})();
