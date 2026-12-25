// Weitere Öfen und Walzwerke mit Maus und Tastatur: kaufen, hinstellen, von Hand füllen, zusehen, umstellen, verkaufen, laden

const assert = require('node:assert/strict');
const { starte } = require('./hilfe.cjs');

(async () => {
  const t = await starte({ breite: 1186, hoehe: 741 });
  const { seite } = t, s = (f, x) => seite.evaluate(f, x);
  const bis = (f, x = null) => seite.waitForFunction(f, x, { timeout: 15000, polling: 30 });
  const steht = async (id, text) => { await seite.waitForTimeout(150); return bis(([a, b]) => { const o = document.getElementById(a); return !o.closest('[hidden]') && o.textContent === b; }, [id, text]); };
  const geheZu = (x, z, y = 0) => s((p) => { Object.assign(window.__spiel.stand.figur, p); delete window.__spiel.stand.figur.luft; }, { x, z, y });
  const taste = (k) => seite.keyboard.press(k, { delay: 40 });
  const baute = (art) => s((a) => { const b = window.__spiel.stand.bauten.find((x) => x.art === a); return b && { ...b }; }, art);
  const kaufeIm = async (ware, text) => {
    await geheZu(7, 0.6); await t.blicke('werkzeuge');
    await taste('e');
    await bis(() => window.__spiel.zustand === 'handel');
    await seite.click(`[data-ware="${ware}"]`);
    if (text) assert.match(await seite.textContent('#erklaerung'), text);
    await t.foto(`werke-${ware}`);
    await seite.click('#kaufen'); // danach hat man es gleich in der Hand
    await bis((a) => window.__spiel.zustand === 'spiel' && window.__spiel.stand.bau?.baute.art === a, ware.replace('noch-ein-', ''));
  };
  try {
    await t.oeffne();
    await seite.click('#spielen');
    await bis(() => window.__spiel.zustand === 'spiel');
    // Der letzte Träger am ersten Pfeiler fehlt noch: Beides ist noch zu
    await s(() => { const z = window.__spiel.stand; Object.assign(z, { geld: 2000, platziert: 1499, jePfeiler: [1499, 0, 0, 0], warBeimHaendler: true, kenntArbeiter: true, automatik: true, gekauft: ['ofen-2', 'ofen-3', 'transport-1', 'plan-ruehren', 'plan-walzen', 'rinne'], naechsteId: 60 }); });
    await geheZu(7, 0.6); await t.blicke('werkzeuge'); await taste('e');
    await bis(() => window.__spiel.zustand === 'handel');
    await seite.click('[data-ware="noch-ein-ofen"]');
    assert.match(await seite.textContent('#erklaerung'), /Öffnet sich, sobald der erste Pfeiler steht/);
    await seite.click('#handel-zu');
    await s(() => { Object.assign(window.__spiel.stand, { platziert: 1500, jePfeiler: [1500, 0, 0, 0] }); });

    // Ein Ofen: kaufen, drehen, hinstellen
    await kaufeIm('noch-ein-ofen', /Du hast 1 von 2/);
    await geheZu(2.4, 5.6); await t.blicke([2.4, 0, 2.6]);
    await steht('tun-text', 'Hier hinstellen');
    await t.foto('werke-stellen');
    await taste('e');
    await bis(() => window.__spiel.stand.bauten.some((b) => b.art === 'ofen'));
    const ofen = await baute('ofen');

    // Von Hand füllen. Er fängt von allein an, der erste bleibt kalt
    await geheZu(ofen.x, ofen.z + 1.5); await t.blicke(`baute-${ofen.id}`);
    for (const art of ['erz', 'kohle']) { await s((a) => { window.__spiel.stand.hand = { art: a, menge: 1 }; }, art); await seite.waitForTimeout(120); await taste('e'); await bis(() => !window.__spiel.stand.hand); }
    await bis(() => window.__spiel.stand.bauten.find((b) => b.art === 'ofen').schmilzt === 1);
    assert.equal(await s(() => window.__spiel.stand.ofen.schmilzt), 0);
    await t.foto('werke-schmilzt');
    await s(() => { window.__spiel.stand.bauten.find((b) => b.art === 'ofen').rest = 0.2; });
    await bis(() => window.__spiel.stand.bauten.find((b) => b.art === 'ofen').fluessig === 1);
    await taste('e');
    await bis(() => window.__spiel.stand.hand?.art === 'kelle');

    // Eine Gießrinne fängt auch an diesem Ofen an
    await s(() => { window.__spiel.stand.hand = null; });
    await geheZu(ofen.x + 0.2, ofen.z + 3); await t.blicke([ofen.x, 0.1, ofen.z + 1.25]);
    await taste('b');
    await steht('tun-text', 'Hier die Gießrinne anfangen');
    await taste('Escape');

    // Ein Walzwerk: Der Motor ist schon darin
    await kaufeIm('noch-ein-walzwerk', /Du hast 1 von 2/);
    await geheZu(5.8, 5.6); await t.blicke([5.8, 0, 3.0]);
    await steht('tun-text', 'Hier hinstellen');
    await taste('e');
    await bis(() => window.__spiel.stand.bauten.some((b) => b.art === 'walzwerk'));
    const walze = await baute('walzwerk');
    await s(() => { window.__spiel.stand.hand = { art: 'block', menge: 1 }; });
    await geheZu(walze.x, walze.z + 1.3); await t.blicke(`baute-${walze.id}`);
    await seite.waitForTimeout(150); await taste('e');
    await bis(() => window.__spiel.stand.bauten.find((b) => b.art === 'walzwerk').lauf > 0);
    await t.foto('werke-walzt');
    await bis(() => window.__spiel.stand.bauten.find((b) => b.art === 'walzwerk').traeger === 1);
    assert.equal(await s(() => window.__spiel.stand.walzwerk.traeger), 0);

    // Umstellen mit Q: der Inhalt kommt mit
    await seite.waitForTimeout(150); await taste('q');
    await bis(() => window.__spiel.stand.bau?.baute.art === 'walzwerk');
    await t.blicke([walze.x + 0.5, 0, walze.z]);
    await steht('tun-text', 'Hier hinstellen');
    await taste('e');
    await bis((x) => window.__spiel.stand.bauten.find((b) => b.art === 'walzwerk')?.x > x, walze.x);
    assert.equal((await baute('walzwerk')).traeger, 1);

    // Laden: Alles steht noch da. Dann den Ofen verkaufen
    await taste('Escape'); await bis(() => window.__spiel.zustand === 'pause');
    await t.oeffne();
    assert.deepEqual([(await baute('walzwerk')).traeger, (await baute('ofen')).x], [1, ofen.x]);
    await seite.click('#spielen');
    await bis(() => window.__spiel.zustand === 'spiel');
    const geld = await s(() => window.__spiel.stand.geld);
    await geheZu(ofen.x, ofen.z + 1.5); await t.blicke(`baute-${(await baute('ofen')).id}`); // die Nummern sind nach dem Laden neu
    await seite.waitForTimeout(150); await taste('q');
    await bis(() => window.__spiel.stand.bau?.baute.art === 'ofen');
    await taste('v');
    await bis((g) => window.__spiel.stand.geld === g + 500, geld);
    assert.equal(await baute('ofen'), undefined);
    await t.foto('werke-ende');
    assert.deepEqual(t.fehler, []);
    console.log('ok: Weitere Öfen und Walzwerke kaufen, hinstellen, füllen, umstellen, laden und verkaufen');
  } catch (e) { process.exitCode = 1; console.error('FEHLGESCHLAGEN: Weitere Öfen und Walzwerke', e, await s(() => JSON.stringify([document.getElementById('tun-text').textContent, document.getElementById('ziel').textContent, window.__spiel.zustand, window.__spiel.stand.figur, window.__spiel.stand.bau, window.__spiel.stand.bauten]))); await t.foto('werke-fehler'); }
  await t.zu();
})();
