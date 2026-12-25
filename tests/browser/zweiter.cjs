// Der zweite Pfeiler mit Maus und Tastatur: der letzte Träger am ersten, hinüberlaufen, bauen, hinaufsteigen, einsetzen

const assert = require('node:assert/strict');
const { starte } = require('./hilfe.cjs');

(async () => {
  const t = await starte({ breite: 1186, hoehe: 741 });
  const { seite } = t, s = (f, x) => seite.evaluate(f, x);
  const bis = (f, x = null) => seite.waitForFunction(f, x, { timeout: 15000, polling: 30 });
  const steht = async (id, text) => { await seite.waitForTimeout(150); return bis(([a, b]) => { const o = document.getElementById(a); return !o.closest('[hidden]') && o.textContent === b; }, [id, text]); };
  const geheZu = (x, z, y = 0) => s((p) => { Object.assign(window.__spiel.stand.figur, p); delete window.__spiel.stand.figur.luft; }, { x, z, y });
  const taste = (k) => seite.keyboard.press(k, { delay: 40 });
  // Läuft mit gehaltener Taste W auf einen Punkt zu, bis die Bedingung stimmt
  const laufe = async (hin, f, x) => { await t.blicke(hin); await seite.keyboard.down('w'); try { await bis(f, x); } finally { await seite.keyboard.up('w'); } };
  const ort = () => s(() => { const { x, y, z } = window.__spiel.stand.figur; return { x, y, z }; });
  try {
    await t.oeffne();
    await seite.click('#spielen');
    await bis(() => window.__spiel.zustand === 'spiel');
    await s(() => { Object.assign(window.__spiel.stand, { geld: 400, platziert: 1499, warBeimHaendler: true, automatik: true, gekauft: ['transport-1', 'plan-kran'], naechsteId: 60 }); });

    // Vorher ist rechts Schluss
    await geheZu(14, 1.5);
    await t.blicke([30, 1, 1.5]);
    await seite.keyboard.down('w'); await seite.waitForTimeout(900); await seite.keyboard.up('w');
    assert.ok((await ort()).x < 15.6, `der Zaun hält (${(await ort()).x})`);

    // Der letzte Träger, oben von Hand eingesetzt
    const { GERUEST } = await import('../../src/daten/geruest.js');
    await s(() => { window.__spiel.stand.hand = { art: 'traeger', menge: 1 }; });
    // Dorthin, wohin das Spiel zeigt. Von nahem zeigt es genauer, deshalb ein paarmal
    const zumPlatz = async () => {
      let am;
      for (let i = 0; i < 4; i++) { am = await s(() => window.__spiel.naechster().am); await geheZu(am.x, am.z, GERUEST[am.ebene].y); await seite.waitForTimeout(80); await t.blicke([am.punkt.x, am.punkt.y - 0.3, am.punkt.z]); await seite.waitForTimeout(80); }
      await steht('tun-text', 'Träger einsetzen');
      return am;
    };
    await zumPlatz();
    await taste('e');
    await bis(() => window.__spiel.stand.platziert === 1500);
    const meldungen = [];
    for (let i = 0; i < 60 && !meldungen.includes('Der erste Pfeiler steht!'); i++) { meldungen.push(await seite.textContent('#meldung b')); await seite.waitForTimeout(200); }
    assert.ok(meldungen.includes('Der erste Pfeiler steht!'), `${[...new Set(meldungen)]}`);
    await t.foto('zweiter-frei');
    await steht('pfeiler', 'Pfeiler 2:');

    // Zu Fuß hinüber
    await geheZu(12, 1);
    const von = await s(() => window.__spiel.stand.spielzeit);
    await laufe([31, 0.8, 0], () => window.__spiel.stand.figur.x > 28);
    const dauer = await s((a) => window.__spiel.stand.spielzeit - a, von);
    assert.ok(dauer < 12, `${dauer} s`);
    await t.foto('zweiter-da');

    // Sammelstation und Kran am neuen Pfeiler, ein Ofen darf nicht herüber
    await s(() => { window.__spiel.stand.lager.push({ id: 50, art: 'sammel', traeger: 0 }, { id: 51, art: 'kran' }, { id: 52, art: 'sammel', traeger: 0 }); });
    await geheZu(35, -1.6); await t.blicke([35, 0, -3.7]);
    await taste('q');
    await steht('tun-text', 'Hier hinstellen');
    await taste('e');
    await bis(() => window.__spiel.stand.bauten.some((b) => b.art === 'sammel'));
    assert.ok(await s(() => window.__spiel.stand.bauten.at(-1).x > 34));

    // Der erste Träger am zweiten Pfeiler
    await s(() => { window.__spiel.stand.bauten.at(-1).traeger = 10; });
    await geheZu(35, -2.6); await t.blicke('baute-50');
    await steht('tun-text', '1 von 10 Trägern nehmen');
    await taste('e');
    await bis(() => window.__spiel.stand.hand?.art === 'traeger');
    const neu = await zumPlatz();
    assert.ok(neu.x > 28, `${neu.x}`);
    await taste('e');
    await bis(() => window.__spiel.stand.platziert === 1501);
    await steht('traeger', '1 / 1.500');

    // Später: die erste Treppe hinauf, aus Versehen nicht durch den Boden, und oben hängen
    await s(() => { window.__spiel.stand.platziert = 1500 + 420; window.__spiel.stand.hand = null; });
    const tr = GERUEST.find((e) => e.pfeiler === 1 && e.stufe === 1);
    await geheZu(tr.treppe.fuss[0], tr.treppe.fuss[1]);
    await laufe([tr.treppe.kopf[0], 3, tr.treppe.kopf[1]], (y) => Math.abs(window.__spiel.stand.figur.y - y) < 0.05, tr.y);
    await t.foto('zweiter-treppe');
    const zwei = GERUEST.find((e) => e.pfeiler === 1 && e.stufe === 2);
    await geheZu(34.2, zwei.innen.z2 + 0.45, zwei.y); await t.blicke([34.2, zwei.y, zwei.aussen.z2 + 0.6]);
    await taste('q');
    await bis(() => !!window.__spiel.stand.bau);
    for (let i = 0; i < 3 && await s(() => window.__spiel.stand.bau?.baute.art !== 'sammel'); i++) await taste('b');
    await bis(() => /^An den Steg hängen/.test(document.getElementById('tun-text').textContent));
    await taste('e');
    await bis(() => window.__spiel.stand.bauten.some((b) => b.art === 'sammel' && b.ebene));
    assert.equal(await s((nr) => window.__spiel.stand.bauten.find((b) => b.ebene).ebene, zwei.nr), zwei.nr);

    // Nach dem Laden steht alles noch dort, und der Zaun bleibt offen
    await geheZu(30, 2);
    await taste('Escape'); await bis(() => window.__spiel.zustand === 'pause');
    await t.oeffne();
    assert.ok((await ort()).x > 29);
    assert.deepEqual(await s(() => window.__spiel.stand.bauten.filter((b) => b.art === 'sammel').map((b) => [b.ebene ?? 0, b.x > 30])), [[0, true], [zwei.nr, true]]);
    assert.deepEqual(t.fehler, []);
    console.log(`ok: Zweiter Pfeiler, zu Fuß hinüber in ${dauer.toFixed(1)} s`);
  } catch (e) { process.exitCode = 1; console.error('FEHLGESCHLAGEN: Zweiter Pfeiler', e, await s(() => JSON.stringify([document.getElementById('tun-text').textContent, document.getElementById('umstellen-text').textContent, window.__spiel.stand.figur, window.__spiel.stand.bau, window.__spiel.stand.lager, window.__spiel.naechster()])).catch(() => '')); await t.foto('zweiter-fehler'); }
  await t.zu();
})();
