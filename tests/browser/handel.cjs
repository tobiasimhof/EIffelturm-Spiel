// Beide Händler, Kaufen, Hinstellen, Umstellen und der Weg zum Automatisieren. Beginnt mit einem alten Spielstand

const assert = require('node:assert/strict');
const { starte } = require('./hilfe.cjs');

(async () => {
  const t = await starte({ breite: 1186, hoehe: 741 });
  const { seite } = t;
  const bis = (f, wert) => seite.waitForFunction(f, wert, { timeout: 15000, polling: 30 });
  const lage = (id) => seite.getAttribute(`[data-ware="${id}"]`, 'data-lage');
  const geheZu = (x, z) => seite.evaluate(([a, b]) => Object.assign(window.__spiel.stand.figur, { x: a, z: b, blick: Math.PI }), [x, z]);
  const s = (f, wert) => seite.evaluate(f, wert);
  const geheZuHaendler = async (x, wer) => { await geheZu(x, 0.4); await t.blicke(wer); };
  // Alles passt am Tablet ohne Rollen ins Fenster
  const passt = () => s(() => { const o = document.getElementById('handel-inhalt'), e = document.getElementById('erklaerung'); return o.scrollHeight <= o.clientHeight + 1 && e.scrollHeight <= e.clientHeight + 1; });
  try {
    await t.oeffne();
    assert.ok(!(await seite.isVisible('#neuanfang')));
    const lade = (stand) => s((x) => localStorage.setItem('eiffelturm-spielstand', JSON.stringify(x)), stand);
    await lade({ version: 3, geld: 40, platziert: 64, spielzeit: 1800, gekauft: ['schaufel'] });
    await t.oeffne();
    assert.equal(await seite.textContent('#geld'), '0', 'alte Spielstände beginnen von vorn');
    assert.ok(await seite.isVisible('#neuanfang'), 'und das Startbild sagt warum');
    await t.foto('neuanfang');
    await lade({ version: 4, geld: 40, platziert: 64, spielzeit: 1800, bauten: [{ art: 'form', x: -0.9, z: -1.2 }], figur: { x: 0.2, z: 3, blick: 0 } });
    await t.oeffne();
    assert.equal(await seite.textContent('#geld'), '40');
    assert.ok(!(await seite.isVisible('#neuanfang')));
    await seite.click('#spielen');
    await bis(() => window.__spiel.zustand === 'spiel');
    assert.equal(await seite.textContent('#traeger'), '64 / 1.500');
    assert.match(await seite.textContent('#ziel'), /Schau mal bei den Händlern vorbei/);

    // Werkzeughändler: E öffnet, die Zeit läuft weiter, die Maus ist frei
    await geheZuHaendler(6.4, 'werkzeuge');
    await bis(() => document.getElementById('tun-text').textContent === 'Ansehen, was es gibt');
    await seite.keyboard.press('e', { delay: 40 });
    await bis(() => window.__spiel.zustand === 'handel');
    assert.equal(await seite.textContent('#handel-name'), 'Werkzeuge und Maschinen');
    assert.equal(await s(() => !!document.pointerLockElement), false);
    const zeit = await s(() => window.__spiel.stand.spielzeit);
    await bis((r) => window.__spiel.stand.spielzeit > r + 0.3, zeit);
    assert.deepEqual([await lage('schlag-2'), await lage('schlag-3'), await lage('form'), await lage('walzmotor')], ['kaufbar', 'gesperrt', 'kaufbar', 'gesperrt']);
    assert.ok(await passt(), 'das Regal passt ganz ins Bild');
    assert.ok(await seite.isVisible('#handel-leer') && !(await seite.isVisible('#kaufen')), 'ohne Auswahl keine Empfehlung');
    // Antippen erklärt nur: was es ist, was sich ändert und was danach möglich wird
    await seite.click('[data-ware="schlag-3"]');
    assert.match(await seite.textContent('#kaufen-nicht'), /Vorher nötig: „Fäustel“/);
    assert.ok(!(await seite.isVisible('#kaufen')), 'Gesperrtes kann man nicht kaufen');
    await seite.click('[data-ware="walzmotor"]');
    assert.match(await seite.textContent('#kaufen-nicht'), /sobald zum ersten Mal 5 fertige Träger auf dem Walztisch liegen.*Großen Walzstraße/);
    await seite.click('[data-ware="schlag-2"]');
    assert.equal(await seite.textContent('#handel-geld'), '40', 'Antippen kauft nichts');
    assert.match(await seite.textContent('#was-text'), /doppelt so schnell/);
    assert.match((await seite.textContent('#was-aendert')).replace(/\s+/g, ' '), /Schläge für 1 kg105/);
    assert.deepEqual(await seite.locator('#was-hilft .an').allTextContents(), ['Losschlagen']);
    assert.match(await seite.textContent('#was-danach'), /Spitzhacke/);
    await t.foto('erklaerung');
    await seite.click('#kaufen');
    await bis(() => document.getElementById('handel-geld').textContent === '37');
    assert.match(await seite.textContent('#kaufen-nicht'), /Hast du/);
    assert.equal(await lage('schlag-2'), 'gekauft');
    await t.foto('regal');
    await seite.keyboard.press('Escape');
    await bis(() => window.__spiel.zustand === 'spiel' && document.getElementById('handel').hidden);
    // Nach dem Schließen steht kurz da, was neu ist
    assert.match(await seite.textContent('#meldung'), /Fäustel.*5 Schläge für 1 kg statt 10/);
    await t.foto('neu');
    await seite.waitForSelector('#meldung', { state: 'hidden', timeout: 12000 });

    // Techbaum
    await geheZuHaendler(9.2, 'upgrades');
    await bis(() => window.__spiel.hier()?.schluessel === 'upgrades');
    await seite.keyboard.press('e', { delay: 40 });
    await bis(() => window.__spiel.zustand === 'handel' && document.getElementById('handel-name').textContent === 'Upgrades');
    assert.deepEqual([await lage('ofen-2'), await lage('ofen-3'), await lage('walze-2'), await lage('transport-1')], ['kaufbar', 'gesperrt', 'kaufbar', 'gesperrt']);
    assert.ok(await passt(), 'der Techbaum passt ganz ins Bild');
    // Auch wenn am Tablet die Leisten des Browsers Platz wegnehmen
    const gross = seite.viewportSize();
    for (const [width, height] of [[1206, 550], [1280, 600], [1280, 660]]) {
      await seite.setViewportSize({ width, height });
      for (const seiteVomBaum of ['fabrik', 'turm', 'hand']) {
        await seite.click(`[data-seite="${seiteVomBaum}"]`);
        assert.deepEqual([await seite.isVisible('[data-ware="ofen-2"]'), await seite.isVisible('[data-ware="rinne"]')], [seiteVomBaum === 'hand', seiteVomBaum === 'fabrik']);
        assert.ok(await passt(), `der Techbaum (${seiteVomBaum}) passt ganz ins Bild bei ${width} × ${height}`);
      }
    }
    await seite.setViewportSize(gross);
    await s(() => { window.__spiel.stand.geld = 5; });
    await seite.click('[data-ware="ofen-2"]');
    assert.match(await seite.textContent('#kaufen-nicht'), /Kostet 20\. Dir fehlen noch 15/);
    await t.foto('techbaum');
    await s(() => { window.__spiel.stand.geld = 37; });
    await seite.click('#handel-zu');
    await bis(() => window.__spiel.zustand === 'spiel');

    // Eine Form stellt man nach dem Kauf gleich selbst hin
    await geheZuHaendler(6.4, 'werkzeuge');
    await bis(() => window.__spiel.hier()?.schluessel === 'werkzeuge');
    await seite.keyboard.press('e', { delay: 40 });
    await bis(() => window.__spiel.zustand === 'handel' && document.getElementById('handel-name').textContent === 'Werkzeuge und Maschinen');
    await seite.click('[data-ware="form"]');
    assert.equal(await seite.textContent('#was-anzahl'), 'Du hast 1 von 5');
    await seite.click('#kaufen');
    await bis(() => window.__spiel.zustand === 'spiel' && window.__spiel.stand.bau?.baute.art === 'form');
    await bis(() => !document.getElementById('drehen').hidden);

    // Vor dem Händler passt sie nicht, auf freiem Platz schon
    await bis(() => document.getElementById('tun-text').textContent === 'Hier passt es nicht');
    await seite.keyboard.press('e', { delay: 40 });
    await seite.waitForTimeout(300);
    assert.equal(await s(() => window.__spiel.stand.bauten.length), 1, 'nichts steht, wo kein Platz ist');
    await geheZu(5, 5);
    await bis(() => document.getElementById('tun-text').textContent === 'Hier hinstellen');
    await seite.keyboard.press('r', { delay: 40 });
    await bis(() => window.__spiel.stand.bau.dreh === 1);
    await t.foto('hinstellen');
    await seite.keyboard.press('e', { delay: 40 });
    await bis(() => window.__spiel.stand.bauten.length === 2 && !window.__spiel.stand.bau);

    // Umstellen mit Q, abbrechen stellt zurück
    const da = await s(() => { const b = window.__spiel.stand.bauten[1]; return [b.x, b.z, b.dreh]; });
    await geheZu(da[0] + 0.8, da[1]);
    await t.blicke([da[0], 0.17, da[1]]);
    await bis(() => document.getElementById('umstellen-text').textContent === 'Form umstellen');
    await seite.keyboard.press('q', { delay: 40 });
    await bis(() => !!window.__spiel.stand.bau);
    await seite.keyboard.press('q', { delay: 40 });
    await bis(() => !window.__spiel.stand.bau);
    assert.deepEqual(await s(() => { const b = window.__spiel.stand.bauten[1]; return [b.x, b.z, b.dreh]; }), da);

    // Alles ist gespeichert
    await t.oeffne();
    assert.deepEqual(await s(() => { const x = window.__spiel.stand; return [x.geld, x.gekauft, x.bauten.length, x.platziert]; }), [22, ['schlag-2'], 2, 64]);

    // Fünf Träger einsetzen, jeder ein Klick: Damit wird ein Bauabschnitt fertig (bis 112), und die erste Treppe steht
    await seite.click('#spielen');
    await bis(() => window.__spiel.zustand === 'spiel');
    assert.equal(await lage('plan-ruehren'), null);
    await s(() => { const x = window.__spiel.stand; x.hand = { art: 'traeger', menge: 5 }; x.geld = 45; x.platziert = 109; });
    await bis(() => document.getElementById('abschnitt-zahl').textContent === '45 / 48');
    assert.deepEqual([await seite.textContent('#abschnitt'), await seite.textContent('#praemie-zahl')], ['Eckstiele, Stück 2', '115']);
    const setzEin = async (noch) => {
      // Dorthin, wo der Pfeil hinzeigt, und auf die Stelle schauen
      const p = await s(() => { const { am } = window.__spiel.naechster(), f = window.__spiel.stand.figur; Object.assign(f, { x: am.x, z: am.z, y: am.ebene ? 2.83 : 0 }); return am.punkt; });
      await seite.waitForTimeout(150);
      await t.blicke([p.x, p.y - 0.35, p.z]);
      await bis((n) => document.getElementById('tun-text').textContent === (n > 1 ? `Träger einsetzen (noch ${n})` : 'Träger einsetzen'), noch);
      await seite.keyboard.press('e', { delay: 40 });
      await bis((n) => (window.__spiel.stand.hand?.menge ?? 0) === n - 1, noch);
    };
    for (const noch of [5, 4, 3]) await setzEin(noch);
    await bis(() => window.__spiel.stand.geld === 45 + 3 + 115);
    assert.equal(await s(() => window.__spiel.stand.automatik), false);
    assert.match(await seite.textContent('#meldung'), /Eckstiele, Stück 2: fertig!.*\+115 Prämie.*Eckstiele, Stück 3/);
    assert.deepEqual([await seite.textContent('#abschnitt'), await seite.textContent('#abschnitt-zahl')], ['Eckstiele, Stück 3', '0 / 48']);
    await t.foto('praemie');
    await bis(() => /Die erste Treppe steht!/.test(document.getElementById('meldung').textContent));
    // Zum ersten Mal 5 fertige Träger auf dem Tisch: Jetzt gibt es Maschinen. Die Meldung wartet, bis die erste zu lesen war
    await s(() => { const x = window.__spiel.stand; Object.assign(x.figur, { x: 1.9, z: -0.3, y: 0 }); x.hand = null; x.gekauft = [...x.gekauft, 'walze-2', 'walze-3', 'walze-4', 'walze-5']; Object.assign(x.walzwerk, { bloecke: 1, traeger: 4 }); });
    await t.blicke('walzwerk');
    await bis(() => document.getElementById('tun-text').textContent === 'Block durch die Walze ziehen');
    await seite.keyboard.down('e');
    await bis(() => window.__spiel.stand.automatik);
    await seite.keyboard.up('e');
    await bis(() => /5 Träger auf dem Tisch!/.test(document.getElementById('meldung').textContent));
    assert.match(await seite.textContent('#meldung'), /5 Träger auf dem Tisch!.*automatisieren/);
    await geheZuHaendler(9.2, 'upgrades');
    await bis(() => window.__spiel.hier()?.schluessel === 'upgrades');
    await seite.keyboard.press('e', { delay: 40 });
    await bis(() => window.__spiel.zustand === 'handel');
    assert.deepEqual([await lage('plan-ruehren'), await lage('plan-walzen'), await lage('transport-1'), await lage('kuehl-2')], ['kaufbar', 'gesperrt', 'kaufbar', 'gesperrt']);

    // Freischalten und kaufen sind zwei Dinge: Beim Förderband ist nichts dabei, und die Meldung sagt, wo es weitergeht
    assert.match(await seite.getAttribute('[data-seite="fabrik"]', 'class') ?? '', /lohnt/, 'ein Punkt zeigt, dass es dort etwas gibt');
    await seite.click('[data-seite="fabrik"]');
    await seite.click('[data-ware="transport-1"]');
    assert.match(await seite.textContent('#handel-was'), /Jedes Stück kostet 1 Geld.*Greifarm \(bei Werkzeuge\)/s);
    await seite.click('#kaufen');
    await bis(() => window.__spiel.stand.gekauft.includes('transport-1'));
    assert.deepEqual(await s(() => [window.__spiel.stand.lager.length, window.__spiel.stand.geld, window.__spiel.zustand]), [0, 45 + 3 + 115 - 30, 'handel']);
    await seite.click('#handel-zu');
    await bis(() => /Greifarme und Sammelstationen gibt es jetzt beim Händler für Werkzeuge/.test(document.getElementById('meldung').textContent));
    assert.ok(await seite.isVisible('#band'));
    await geheZuHaendler(6.4, 'werkzeuge');
    await bis(() => window.__spiel.hier()?.schluessel === 'werkzeuge');
    await seite.keyboard.press('e', { delay: 40 });
    await bis(() => window.__spiel.zustand === 'handel');
    assert.deepEqual([await lage('greifarm'), await seite.$('[data-ware="band"]')], ['kaufbar', null]);
    await seite.click('[data-ware="greifarm"]');
    await seite.click('#kaufen');
    await bis(() => window.__spiel.stand.bau?.baute.art === 'greifarm');
    await geheZu(9.5, 5.6);
    await bis(() => document.getElementById('tun-text').textContent === 'Hier gibt es nichts zu holen');
    assert.deepEqual(t.fehler, []);
    console.log('ok: Händler, Techbaum und Hinstellen');
  } catch (e) { process.exitCode = 1; console.error('FEHLGESCHLAGEN: Händler', e); await t.foto('handel-fehler'); }
  await t.zu();
})();
