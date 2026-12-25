// Gießrinne mit Maus und Tastatur: am Ofen anfangen, an den Formen vorbei legen, das Eisen läuft von allein, wieder aufheben

const assert = require('node:assert/strict');
const { starte } = require('./hilfe.cjs');

(async () => {
  const t = await starte({ breite: 1280, hoehe: 720 });
  const { seite } = t;
  const bis = (f, wert) => seite.waitForFunction(f, wert, { timeout: 15000, polling: 30 });
  const s = (f, wert) => seite.evaluate(f, wert);
  const text = (wahl) => seite.textContent(wahl);
  const geheZu = async (x, z) => { await s(([a, b]) => Object.assign(window.__spiel.stand.figur, { x: a, z: b, blick: Math.PI }), [x, z]); await seite.waitForTimeout(150); };
  const taste = async (k) => { await seite.keyboard.press(k, { delay: 40 }); await seite.waitForTimeout(150); };
  try {
    await t.oeffne();
    await seite.click('#spielen');
    await bis(() => !!document.pointerLockElement);
    await s(() => {
      const x = window.__spiel.stand;
      Object.assign(x, { geld: 60, warBeimHaendler: true, automatik: true, gekauft: ['transport-1', 'ofen-2', 'ofen-3'], naechsteId: 60 });
      x.bauten.push({ id: 50, art: 'form', x: -0.9, z: -2.6, dreh: 0, zustand: 'leer', rest: 0 });
      Object.assign(x.ofen, { erz: 6, kohle: 6 });
    });
    // Ohne die Gießrinne sagt das Spiel, was fehlt
    await geheZu(-1.6, 2.4); await t.blicke([-3, 0, 0]);
    await taste('b');
    await bis(() => /brauchst du die Gießrinne/.test(document.getElementById('tun-text').textContent + document.getElementById('hinweis')?.textContent));
    assert.ok(!(await seite.isVisible('#wahl')));
    await taste('b');
    await bis(() => !window.__spiel.stand.bandbau);
    await s(() => { window.__spiel.stand.gekauft.push('rinne'); });
    await bis(() => document.getElementById('band-text').textContent === 'Band oder Rinne');
    await bis(() => /Gießrinne/.test(document.getElementById('naechster')?.textContent ?? document.body.textContent));

    // Vorn am Ofen anfangen, um die Ecke und an beiden Formen vorbei
    await taste('b');
    // B wechselt zwischen beiden, hell steht da, was man gerade legt
    const gewaehlt = (w) => bis((x) => document.querySelector('#wahl .an')?.textContent === x && window.__spiel.stand.bandbau?.rinne === (x === 'Gießrinne'), w);
    await gewaehlt('Gießrinne');
    await taste('b'); await gewaehlt('Förderband');
    await bis(() => /Gießrinne: Taste B/.test(document.getElementById('tun-text').textContent));
    await taste('b'); await gewaehlt('Gießrinne');
    await bis(() => document.getElementById('tun-text').textContent === 'Hier die Gießrinne anfangen');
    await taste('e');
    await bis(() => window.__spiel.stand.bandbau?.rinne && !!window.__spiel.stand.bandbau.von);
    await t.blicke([-2, 0, 0]);
    await bis(() => /^Rinne bis hier: kostet \d+, noch keine Form daneben$/.test(document.getElementById('tun-text').textContent));
    await taste('e');
    await bis(() => window.__spiel.stand.baender.length === 1);
    await geheZu(-1.7, 1.3); await t.blicke([-2, 0, -2.5]);
    await bis(() => /^Rinne bis hier: kostet \d+, füllt 2 Formen$/.test(document.getElementById('tun-text').textContent));
    await t.foto('rinne-legen');
    await taste('e');
    const n = await s(() => window.__spiel.stand.baender[0].zellen.length);
    // Ohne aufzuhören: auf die Rinne zeigen, abzweigen und in die andere Richtung weiterlegen, zu einer dritten Form
    await s(() => { window.__spiel.stand.bauten.push({ id: 51, art: 'form', x: -4.6, z: 0.85, dreh: 0, zustand: 'leer', rest: 0 }); window.__spiel.stand.umbau++; });
    await geheZu(-1.7, 2.6); await t.blicke([-3, 0.28, 0]);
    await bis(() => document.getElementById('tun-text').textContent === 'Hier abzweigen');
    await t.foto('rinne-abzweigen');
    await taste('e');
    await bis(() => `${window.__spiel.stand.bandbau?.von}` === '-3,0' && !window.__spiel.stand.bandbau.band);
    await t.blicke([-3, 0, 1.5]);
    await taste('e');
    await bis(() => window.__spiel.stand.baender.length === 2);
    await t.blicke([-5, 0, 1.5]);
    await bis(() => /^Rinne bis hier: kostet \d+, füllt eine Form$/.test(document.getElementById('tun-text').textContent));
    await taste('e');
    await bis(() => window.__spiel.stand.baender[1].zellen.length === 7);
    // Mit Enter ist man fertig
    await taste('Enter');
    await bis(() => !window.__spiel.stand.bandbau && window.__spiel.zustand === 'spiel');
    assert.equal(await s(() => window.__spiel.stand.geld), 60 - 2 * (n + 7));

    // Den Ofen starten: Alles Weitere geht von allein
    await geheZu(-3.2, 0.2); await t.blicke('ofen');
    await bis(() => /schmelzen/i.test(document.getElementById('tun-text').textContent));
    await taste('e');
    await bis(() => window.__spiel.stand.baender[0].ware.length > 0);
    await t.foto('rinne-fliesst');
    await bis(() => window.__spiel.stand.bauten.filter((b) => b.art === 'form').every((b) => b.zustand !== 'leer'));
    assert.equal(await s(() => window.__spiel.stand.hand), null, 'ganz ohne Kelle');

    // Neu laden, dann mit Q wieder aufheben. Jedes Stück bringt 2 Geld zurück
    await seite.keyboard.press('Escape'); await seite.waitForTimeout(300);
    await t.oeffne();
    assert.deepEqual(await s(() => window.__spiel.stand.baender.map((b) => [b.rinne, b.zellen.length])), [[true, n], [true, 7]]);
    await seite.click('#spielen');
    await bis(() => window.__spiel.zustand === 'spiel');
    // Über eine Form springt man einfach hinüber, zu Fuß kommt man nicht hinauf
    await geheZu(-4.6, 2.2);
    await t.blicke([-4.6, 1.6, -9]);
    await seite.keyboard.down('w'); await seite.waitForTimeout(900);
    assert.ok(await s(() => window.__spiel.stand.figur.z > 1.3 && window.__spiel.stand.figur.y === 0));
    await seite.keyboard.press(' ', { delay: 60 });
    await bis(() => window.__spiel.stand.figur.z < 0.9 && window.__spiel.stand.figur.y >= 0.3);
    await bis(() => window.__spiel.stand.figur.z < 0.2 && window.__spiel.stand.figur.y === 0);
    await seite.keyboard.up('w');
    // Erst der Ast, dann der Stamm
    const [ax, az] = await s(() => window.__spiel.stand.baender[1].zellen[0]);
    await geheZu(ax + 1.4, az + 1); await t.blicke([ax, 0.28, az]);
    await bis(() => document.getElementById('umstellen-text').textContent === 'Gießrinne aufheben');
    await taste('q');
    await bis(() => window.__spiel.stand.baender.length === 1);
    const [x, z] = await s(() => window.__spiel.stand.baender[0].zellen[0]);
    await geheZu(x - 0.4, z + 1.6); await t.blicke([x, 0.28, z]);
    await bis(() => document.getElementById('umstellen-text').textContent === 'Gießrinne aufheben');
    await taste('q');
    await bis(() => window.__spiel.stand.baender.length === 0 && window.__spiel.stand.geld === 60);
    assert.deepEqual(t.fehler, []);
    console.log('ok: Gießrinne');
  } catch (e) { process.exitCode = 1; console.error('FEHLGESCHLAGEN: Gießrinne', e, await seite.evaluate(() => JSON.stringify([document.getElementById('tun-text').textContent, document.getElementById('umstellen-text').textContent, window.__spiel?.stand])).catch(() => '')); await t.foto('rinne-fehler'); }
  await t.zu();
})();
