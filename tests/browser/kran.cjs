// Der Kran mit Maus, Tastatur und Stift: kaufen, hinstellen, oben eine Sammelstation an den Steg hängen, heben lassen, oben nehmen

const assert = require('node:assert/strict');
const { starte } = require('./hilfe.cjs');

(async () => {
  const t = await starte({ breite: 1186, hoehe: 741, hasTouch: true });
  const { seite } = t, s = (f, x) => seite.evaluate(f, x);
  const bis = (f, x = null) => seite.waitForFunction(f, x, { timeout: 15000, polling: 30 });
  const steht = async (id, text) => { await seite.waitForTimeout(150); return bis(([a, b]) => { const o = document.getElementById(a); return !o.closest('[hidden]') && o.textContent === b; }, [id, text]); };
  const geheZu = (x, z, y = 0) => s((p) => { Object.assign(window.__spiel.stand.figur, p); delete window.__spiel.stand.figur.luft; }, { x, z, y });
  const taste = (k) => seite.keyboard.press(k, { delay: 40 });
  const traeger = () => s(() => window.__spiel.stand.bauten.filter((b) => b.art === 'sammel').map((b) => [b.ebene ?? 0, b.traeger ?? 0]));
  const cdp = await t.kontext.newCDPSession(seite);
  const tippe = async (x, y) => { for (const type of ['mousePressed', 'mouseReleased']) await cdp.send('Input.dispatchMouseEvent', { type, x, y, pointerType: 'pen', button: 'left', buttons: type === 'mouseReleased' ? 0 : 1, clickCount: 1 }); };
  try {
    await t.oeffne();
    await seite.click('#spielen');
    await bis(() => window.__spiel.zustand === 'spiel');
    await s(() => {
      const x = window.__spiel.stand;
      Object.assign(x, { geld: 200, platziert: 420, warBeimHaendler: true, automatik: true, gekauft: ['transport-1'], naechsteId: 60 });
      x.bauten.push({ id: 50, art: 'sammel', x: 2, z: -3.75, dreh: 0, traeger: 10 });
    });
    // Erst der Bauplan bei den Upgrades, dann der Kran bei den Werkzeugen
    await geheZu(9.2, 0.5); await t.blicke('upgrades');
    await steht('tun-text', 'Ansehen, was es gibt');
    await taste('e');
    await seite.click('[data-seite="turm"]'); await seite.click('[data-ware="plan-kran"]'); await seite.click('#kaufen'); await seite.click('#handel-zu');
    await geheZu(6.4, 0.5); await t.blicke('werkzeuge');
    await steht('tun-text', 'Ansehen, was es gibt');
    await taste('e');
    await seite.click('[data-ware="kran"]');
    await t.foto('kran-handel');
    await seite.click('#kaufen');
    await bis(() => window.__spiel.stand.bau?.baute.art === 'kran');
    assert.equal(await s(() => window.__spiel.stand.geld), 200 - 60 - 90);

    // Unter dem Steg geht es nicht, daneben schon
    await geheZu(4.4, -5.2); await t.blicke([4.4, 0, -7.6]);
    await steht('tun-text', 'Der Mast braucht nach oben freien Platz');
    await geheZu(4.6, -3.4); await t.blicke([3, 0, -4.9]);
    await steht('tun-text', 'Hier hinstellen (oben fehlt noch eine Sammelstation)');
    await taste('e');
    await bis(() => window.__spiel.stand.bauten.some((b) => b.art === 'kran'));
    await geheZu(3.7, -2.4); await t.blicke([3, 1.4, -4.9]);
    await t.foto('kran-allein');

    // Zweite Sammelstation oben an den Steg, mit Q und E
    await s(() => { window.__spiel.stand.lager.push({ id: 51, art: 'sammel', traeger: 0 }); });
    await geheZu(3.2, -7.9, 5.06); await t.blicke([3.2, 5.06, -6.9]);
    await steht('umstellen-text', 'Sammelstation an den Steg hängen');
    await taste('q');
    await steht('tun-text', 'An den Steg hängen (der Kran kommt heran)');
    // Nach hinten geschaut passt nichts
    await t.blicke([3.2, 5.06, -12]);
    await steht('tun-text', 'Aufhängen kannst du vorn und links, außen am Steg');
    await taste('e'); await seite.waitForTimeout(150);
    assert.ok(await s(() => !!window.__spiel.stand.bau));
    await t.blicke([3.2, 5.06, -6.9]);
    await steht('tun-text', 'An den Steg hängen (der Kran kommt heran)');
    await taste('e');
    await bis(() => window.__spiel.stand.bauten.some((b) => b.ebene === 2));

    // Er hebt von allein, und oben nimmt man sich die Träger
    await bis(() => window.__spiel.stand.bauten.find((b) => b.art === 'kran').menge === 10);
    await s(() => { window.__spiel.tempo = 0.2; });
    await t.blicke([2.9, 6.4, -5.4]);
    await t.foto('kran-hebt');
    await s(() => { window.__spiel.tempo = 4; });
    await bis(() => window.__spiel.stand.bauten.find((b) => b.ebene === 2)?.traeger === 10);
    await s(() => { window.__spiel.tempo = 1; });
    assert.deepEqual(await traeger(), [[0, 0], [2, 10]]);
    await t.blicke('baute-51');
    await steht('tun-text', '1 von 10 Trägern nehmen');
    await taste('e');
    await bis(() => window.__spiel.stand.hand?.art === 'traeger');
    assert.deepEqual(await traeger(), [[0, 0], [2, 9]]);

    // Umstellen auf die nächste Stelle, diesmal mit dem Stift
    await t.blicke('baute-51');
    await steht('umstellen-text', 'Sammelstation umstellen');
    let k = await seite.locator('#umstellen').boundingBox();
    await tippe(k.x + k.width / 2, k.y + k.height / 2);
    await bis(() => !!window.__spiel.stand.bau);
    await geheZu(5.2, -7.9, 5.06); await t.blicke([5.2, 5.06, -6.9]);
    await steht('tun-text', 'An den Steg hängen (der Kran kommt heran)');
    k = await seite.locator('#tun').boundingBox();
    await tippe(k.x + k.width / 2, k.y + k.height / 2);
    await bis(() => !window.__spiel.stand.bau);
    const neu = await s(() => { const b = window.__spiel.stand.bauten.find((x) => x.id === 51); return [b.x, b.ebene, b.traeger]; });
    assert.ok(neu[0] > 4.4 && neu[1] === 2 && neu[2] === 9, `${neu}`);

    // Nach dem Laden hängt alles noch dort
    await taste('Escape'); await bis(() => window.__spiel.zustand === 'pause');
    await t.oeffne();
    assert.deepEqual(await traeger(), [[0, 0], [2, 9]]);
    assert.deepEqual(t.fehler, []);
    console.log('ok: Kran mit Maus, Tastatur und Stift');
  } catch (e) { process.exitCode = 1; console.error('FEHLGESCHLAGEN: Kran', e, await s(() => JSON.stringify([document.getElementById('tun-text').textContent, document.getElementById('umstellen-text').textContent, window.__spiel.stand.figur, window.__spiel.stand.bau, window.__spiel.stand.bauten])).catch(() => '')); await t.foto('kran-fehler'); }
  await t.zu();
})();
