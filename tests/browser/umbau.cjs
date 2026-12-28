// Anlagen umstellen mit Maus und Tastatur: aufnehmen, drehen, falscher Platz, abbrechen, hinstellen, und alles geht danach weiter

const assert = require('node:assert/strict');
const { starte } = require('./hilfe.cjs');

(async () => {
  const t = await starte({ breite: 1280, hoehe: 720 });
  const { seite } = t;
  const bis = (f, wert, timeout = 15000) => seite.waitForFunction(f, wert, { timeout, polling: 30 });
  const s = (f, wert) => seite.evaluate(f, wert);
  const drueck = (k) => seite.keyboard.press(k, { delay: 40 });
  const geheZu = (x, z) => s(([a, b]) => Object.assign(window.__spiel.stand.figur, { x: a, z: b }), [x, z]);
  // Erst kurz warten, sonst steht dort vielleicht noch der Text von eben
  const steht = async (wahl, text) => { await seite.waitForTimeout(150); return bis(([w, x]) => { const o = document.getElementById(w); return !o.closest('[hidden]') && o.textContent === x; }, [wahl, text]); };
  const ort = (id) => s((i) => { const o = window.__spiel.stationen().find((x) => x.schluessel === i); return o ? [o.x, o.z, o.dreh] : null; }, id);
  try {
    await t.oeffne();
    await seite.click('#spielen');
    await bis(() => !!document.pointerLockElement);
    // Mit vollen Händen geht es nicht
    await geheZu(-3.2, 0); await t.blicke('ofen');
    await steht('umstellen-text', 'Ofen umstellen');
    await s(() => { window.__spiel.stand.hand = { art: 'erz', menge: 1 }; });
    await seite.waitForSelector('#umstellen', { state: 'hidden' });
    await s(() => { window.__spiel.stand.hand = null; Object.assign(window.__spiel.stand.ofen, { erz: 1, kohle: 1 }); });

    // Aufnehmen und abbrechen: Er steht wieder am alten Platz
    const vorher = await ort('ofen');
    await steht('umstellen-text', 'Ofen umstellen');
    await drueck('q');
    await steht('umstellen-text', 'Doch nicht');
    assert.equal(await ort('ofen'), null);
    await drueck('q');
    await bis(() => !window.__spiel.stand.bau);
    assert.deepEqual(await ort('ofen'), vorher);

    // Falscher Platz, dann drehen und richtig hinstellen
    await steht('umstellen-text', 'Ofen umstellen');
    await drueck('q');
    await bis(() => window.__spiel.stand.bau?.baute.anlage === 'ofen');
    await geheZu(-0.9, 1.6); await t.blicke([-0.9, 0, -1.2]);
    await steht('tun-text', 'Hier passt es nicht');
    await drueck('e'); await seite.waitForTimeout(200);
    assert.ok(await s(() => !!window.__spiel.stand.bau), 'bleibt in der Hand');
    await geheZu(-3, 6); await t.blicke([-3, 0, 2.6]);
    await drueck('r'); await drueck('r');
    await steht('tun-text', 'Hier hinstellen');
    await t.foto('umbau-ofen');
    await drueck('e');
    await bis(() => !window.__spiel.stand.bau);
    const neu = await ort('ofen');
    assert.ok(Math.abs(neu[0] + 3) < 0.8 && Math.abs(neu[1] - 2.6) < 0.8 && neu[2] === 2, `Ofen steht bei ${neu}`);

    // Der Ofen tut dort, was er immer tut: Der Inhalt ist mitgekommen
    await geheZu(neu[0], neu[1] - 1.4); await t.blicke('ofen');
    await bis(() => /schmelzen|anheizen|Ofen/i.test(document.getElementById('tun-text').textContent));
    await drueck('e');
    await bis(() => window.__spiel.stand.ofen.schmilzt === 1);

    // Auch ein Stand und der Trainingspark ziehen um. Danach kauft man dort wie immer
    for (const [id, name, von, nach] of [['werkzeuge', 'Stand umstellen', [6.4, 0.5], [3, 3.4]], ['hantel', 'Hantel umstellen', [8.2, 4], [10.5, 2.4]]]) {
      await geheZu(...von); await t.blicke(id);
      await steht('umstellen-text', name);
      await drueck('q');
      await bis(() => !!window.__spiel.stand.bau);
      await geheZu(nach[0], nach[1] + 3); await t.blicke([nach[0], 0, nach[1]]);
      await steht('tun-text', 'Hier hinstellen');
      await drueck('e');
      await bis(() => !window.__spiel.stand.bau);
      const o = await ort(id);
      assert.ok(Math.hypot(o[0] - nach[0], o[1] - nach[1]) < 0.8, `${id} steht bei ${o}`);
    }
    await t.foto('umbau-stand');
    const stand = await ort('werkzeuge');
    await geheZu(stand[0], stand[1] + 1.1); await t.blicke('werkzeuge');
    await steht('tun-text', 'Ansehen, was es gibt');
    await drueck('e');
    await bis(() => window.__spiel.zustand === 'handel');
    await seite.click('#handel-zu');

    // Walzwerk mit Motor, während er läuft: Es walzt am neuen Platz weiter. Nach dem Laden steht alles wieder so
    await s(() => { const x = window.__spiel.stand; x.lager.push({ id: 90, art: 'walzmotor' }); x.naechsteId = 91; x.walzwerk.bloecke = 3; });
    await geheZu(2.7, -0.3); await t.blicke('walzwerk');
    await steht('umstellen-text', 'Walzmotor aufstellen');
    await drueck('q');
    await steht('tun-text', 'Hier hinstellen');
    await drueck('e');
    await bis(() => window.__spiel.stand.bauten.some((b) => b.art === 'walzmotor'));
    await steht('umstellen-text', 'Walzwerk umstellen');
    await drueck('q');
    await bis(() => window.__spiel.stand.bau?.baute.anlage === 'walzwerk');
    await geheZu(6.5, 3.2); await t.blicke([6.5, 0, 1.4]); await drueck('r');
    await steht('tun-text', 'Hier hinstellen');
    await drueck('e');
    await bis(() => !window.__spiel.stand.bau);
    await s(() => { window.__spiel.tempo = 4; });
    await bis(() => window.__spiel.stand.walzwerk.traeger >= 1);
    await s(() => { window.__spiel.tempo = 1; });
    await t.foto('umbau-walzwerk');
    const alle = () => s(() => [window.__spiel.stand.anlagen, window.__spiel.stand.bauten.map((b) => [b.art, b.x, b.z, b.dreh])]), davor = await alle();
    assert.equal(Object.keys(davor[0]).length, 4);
    await drueck('Escape'); await seite.waitForTimeout(300);
    await t.oeffne();
    assert.deepEqual(await alle(), davor);
    // Eine ganze Fabrik mit Greifarmen an Haufen, Form und Walzwerk: Alles fährt, und die Bilder dazu kommen ohne Fehler
    await s(async () => {
      const { neuesSpiel } = await import('/src/regeln/spiel.js'), { kaufe } = await import('/src/regeln/ausbau.js'), { ANGEBOT } = await import('/src/daten/angebot.js'), { stelleAllesAuf } = await import('/tests/bot.js');
      const x = Object.assign(neuesSpiel(), { geld: 1e5, automatik: true, warBeimHaendler: true });
      for (let i = 0; i < 30; i++) for (const w of ANGEBOT) if (w.id !== 'sammel' || !x.lager.some((b) => b.art === 'sammel')) kaufe(x, w.id);
      stelleAllesAuf(x);
      const { figur, ereignisse, ...rest } = x;
      Object.assign(window.__spiel.stand, rest, { ofen: { erz: 0, kohle: 0, fluessig: 0, schmilzt: 0, rest: 0 }, walzwerk: { bloecke: 2, traeger: 0, lauf: 0 }, platziert: 0, umbau: 500 });
      window.__spiel.zeichnen = true;
    });
    await seite.click('#spielen');
    await geheZu(0.6, 3); await t.blicke([-1.4, 0.4, -1.5]);
    await s(() => { window.__spiel.tempo = 4; });
    await bis(() => { const x = window.__spiel.stand; return x.bauten.some((b) => b.traeger > 0) && x.bauten.some((b) => b.art === 'form' && b.zustand === 'kuehlt'); }, undefined, 60000); // Eisen ist geschmolzen und durch die Rinne in eine Form gelaufen. Hier wird gezeichnet, das dauert ohne Grafikkarte
    await t.foto('umbau-fabrik');
    assert.deepEqual(t.fehler, []);
    console.log('ok: Anlagen umstellen');
  } catch (e) { process.exitCode = 1; console.error('FEHLGESCHLAGEN: Umbau', e, await seite.evaluate(() => JSON.stringify([document.getElementById('tun-text').textContent, document.getElementById('umstellen-text').textContent, window.__spiel?.stand])).catch(() => '')); await t.foto('umbau-fehler'); }
  await t.zu();
})();
