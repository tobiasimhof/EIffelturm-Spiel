// Die letzten zwei Pfeiler mit Maus und Tastatur: der letzte Träger am zweiten, nach hinten laufen, an beiden abwechselnd bauen, oben aufhängen

const assert = require('node:assert/strict');
const { starte } = require('./hilfe.cjs');

(async () => {
  const t = await starte({ breite: 1186, hoehe: 741 });
  const { seite } = t, s = (f, x) => seite.evaluate(f, x);
  const bis = (f, x = null) => seite.waitForFunction(f, x, { timeout: 15000, polling: 30 });
  const steht = async (id, text) => { await seite.waitForTimeout(150); return bis(([a, b]) => { const o = document.getElementById(a); return !o.closest('[hidden]') && o.textContent === b; }, [id, text]); };
  const geheZu = (x, z, y = 0) => s((p) => { Object.assign(window.__spiel.stand.figur, p); delete window.__spiel.stand.figur.luft; }, { x, z, y });
  const taste = (k) => seite.keyboard.press(k, { delay: 40 });
  const laufe = async (hin, f, x) => { await t.blicke(hin); await seite.keyboard.down('w'); try { await bis(f, x); } finally { await seite.keyboard.up('w'); } };
  const ort = () => s(() => { const { x, y, z } = window.__spiel.stand.figur; return { x, y, z }; });
  try {
    await t.oeffne();
    await seite.click('#spielen');
    await bis(() => window.__spiel.zustand === 'spiel');
    await s(() => { Object.assign(window.__spiel.stand, { geld: 4000, platziert: 2999, warBeimHaendler: true, kenntArbeiter: true, automatik: true, gekauft: ['transport-1', 'plan-kran'], naechsteId: 60 }); });

    // Vorher ist hinten Schluss
    await geheZu(18.6, -20);
    await t.blicke([18.6, 1, -40]);
    await seite.keyboard.down('w'); await seite.waitForTimeout(1500); await seite.keyboard.up('w');
    assert.ok((await ort()).z > -23.6, `der Zaun hält (${(await ort()).z})`);
    await t.foto('vier-zaun');

    // Der letzte Träger am zweiten Pfeiler, von Hand
    const { GERUEST } = await import('../../src/daten/geruest.js');
    const { PFEILER, amPfeiler } = await import('../../src/daten/baustelle.js');
    await geheZu(36, 0);
    await s(() => { window.__spiel.stand.hand = { art: 'traeger', menge: 1 }; });
    const zumPlatz = async () => {
      let am;
      for (let i = 0; i < 4; i++) { am = await s(() => window.__spiel.naechster().am); await geheZu(am.x, am.z, GERUEST[am.ebene].y); await seite.waitForTimeout(80); await t.blicke([am.punkt.x, am.punkt.y - 0.3, am.punkt.z]); await seite.waitForTimeout(80); }
      await steht('tun-text', 'Träger einsetzen');
      return am;
    };
    await zumPlatz();
    await taste('e');
    await bis(() => window.__spiel.stand.platziert === 3000);
    const meldungen = [];
    for (let i = 0; i < 60 && !meldungen.includes('Der zweite Pfeiler steht!'); i++) { meldungen.push(await seite.textContent('#meldung b')); await seite.waitForTimeout(200); }
    assert.ok(meldungen.includes('Der zweite Pfeiler steht!'), `${[...new Set(meldungen)]}`);
    await t.foto('vier-frei');

    // Zu Fuß durch die Mitte nach hinten, dort wo der Zaun stand
    await geheZu(18.6, -19);
    await laufe([18.6, 0.8, -45], () => window.__spiel.stand.figur.z < -38);
    await t.foto('vier-da');

    // Erst am dritten, dann am vierten Pfeiler: Die Anzeige wechselt mit
    const baue = async (p) => {
      await geheZu(...amPfeiler(p, PFEILER.x, PFEILER.z + 6));
      await s(() => { window.__spiel.stand.hand = { art: 'traeger', menge: 1 }; });
      await seite.waitForTimeout(100);
      const am = await zumPlatz();
      assert.equal(am.pfeiler, p);
      await taste('e');
      await bis(() => !window.__spiel.stand.hand);
    };
    await baue(2);
    await steht('pfeiler', 'Pfeiler 3:'); await steht('traeger', '1 / 1.500'); await steht('anderer-zahl-0', 'Pfeiler 4: 0');
    await baue(3);
    await steht('pfeiler', 'Pfeiler 4:'); await steht('traeger', '1 / 1.500'); await steht('anderer-zahl-0', 'Pfeiler 3: 1'); await steht('anderer-rest-0', 'Noch 15 zur Prämie');
    assert.deepEqual(await s(() => window.__spiel.stand.jePfeiler), [1500, 1500, 1, 1]);
    await t.foto('vier-beide');

    // Später: am vierten die Treppe hinauf, und oben zur Seine hin aufhängen
    await s(() => { Object.assign(window.__spiel.stand, { platziert: 3000 + 1 + 420, jePfeiler: [1500, 1500, 1, 420], hand: null }); window.__spiel.stand.lager.push({ id: 50, art: 'sammel', traeger: 0 }); });
    const tr = GERUEST.find((e) => e.pfeiler === 3 && e.stufe === 1), zwei = GERUEST.find((e) => e.pfeiler === 3 && e.stufe === 2);
    await geheZu(...tr.treppe.fuss);
    await laufe([tr.treppe.kopf[0], 3, tr.treppe.kopf[1]], (y) => Math.abs(window.__spiel.stand.figur.y - y) < 0.05, tr.y);
    await t.foto('vier-treppe');
    await geheZu(34.2, zwei.innen.z1 - 0.45, zwei.y); await t.blicke([34.2, zwei.y, zwei.aussen.z1 - 0.6]);
    await taste('q');
    await bis(() => window.__spiel.stand.bau?.baute.art === 'sammel');
    await bis(() => /^An den Steg hängen/.test(document.getElementById('tun-text').textContent));
    await steht('ziel', 'Schau zur Seine hin oder rechts über das Seil am Steg');
    await t.foto('vier-haengt');
    await taste('e');
    await bis(() => window.__spiel.stand.bauten.some((b) => b.ebene));
    assert.deepEqual(await s(() => { const b = window.__spiel.stand.bauten.find((x) => x.ebene); return [b.ebene, b.dreh, b.z < -46]; }), [zwei.nr, 2, true]);

    // Abzweigen: Der Hinweis sagt, dass man aufs Band klicken muss, auch wenn man knapp daneben zeigt
    await s(() => { const z = window.__spiel.stand; z.baender = [{ id: 70, zellen: Array.from({ length: 12 }, (_, i) => [18, -28 - i * 0.5]), ware: [] }]; z.umbau++; });
    await geheZu(16.5, -29.5); await t.blicke([17.3, 0, -31]);
    await taste('b');
    await steht('ziel', 'Zum Abzweigen klickst du auf ein Band, das schon liegt. Oder du fängst neu an');
    await steht('tun-text', 'Hier neu anfangen (Abzweigen: aufs Band klicken)');
    await t.foto('vier-abzweig');
    await t.blicke([18, 0.13, -31]);
    await steht('tun-text', 'Hier abzweigen');
    await taste('Escape');

    // Nach dem Laden steht alles noch dort, und hinten bleibt offen
    await geheZu(18, -44);
    await seite.waitForTimeout(100);
    await taste('Escape'); await bis(() => window.__spiel.zustand === 'pause');
    await t.oeffne();
    assert.ok((await ort()).z < -43);
    assert.deepEqual(await s(() => [window.__spiel.stand.jePfeiler, window.__spiel.stand.bauten.find((b) => b.ebene).ebene]), [[1500, 1500, 1, 420], zwei.nr]);
    assert.deepEqual(t.fehler, []);
    console.log('ok: Dritter und vierter Pfeiler, Zaun, Anzeige, Aufhängen und Laden');
  } catch (e) { process.exitCode = 1; console.error('FEHLGESCHLAGEN: Vier Pfeiler', e, await s(() => JSON.stringify([document.getElementById('tun-text').textContent, document.getElementById('ziel').textContent, window.__spiel.stand.figur, window.__spiel.stand.bau, window.__spiel.stand.lager, window.__spiel.naechster()])).catch(() => '')); await t.foto('vier-fehler'); }
  await t.zu();
})();
