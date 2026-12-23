// Beide Händler, Kaufen, Hinstellen und Umstellen. Beginnt mit einem Spielstand aus v0.2.0

const assert = require('node:assert/strict');
const { starte } = require('./hilfe.cjs');

(async () => {
  const t = await starte({ breite: 1186, hoehe: 741 });
  const { seite } = t;
  const bis = (f, wert) => seite.waitForFunction(f, wert, { timeout: 15000, polling: 30 });
  const lage = (id) => seite.getAttribute(`[data-ware="${id}"]`, 'data-lage');
  const geheZu = (x, z) => seite.evaluate(([a, b]) => Object.assign(window.__spiel.stand.figur, { x: a, z: b, blick: Math.PI }), [x, z]);
  const s = (f) => seite.evaluate(f);
  try {
    await t.oeffne();
    await s(() => localStorage.setItem('eiffelturm-spielstand', JSON.stringify({ version: 1, geld: 40, platziert: 64, spielzeit: 1800, hand: null, ofen: { erz: 1, kohle: 1, fluessig: false }, formen: [{ zustand: 'kuehlt', rest: 9 }], walzwerk: { traeger: 0 }, figur: { x: 0.2, z: 3, blick: 0 } })));
    await t.oeffne();
    assert.equal(await seite.textContent('#geld'), '40', 'der alte Spielstand gilt weiter');
    await seite.click('#spielen');
    await bis(() => window.__spiel.zustand === 'spiel');
    assert.equal(await seite.textContent('#traeger'), '64 / 1.500');
    assert.match(await seite.textContent('#ziel'), /Schau mal bei den Händlern vorbei/);

    // Werkzeughändler: E öffnet, die Zeit läuft weiter, die Maus ist frei
    await geheZu(6.4, 0.4);
    await bis(() => document.getElementById('tun-text').textContent === 'Ansehen, was es gibt');
    await seite.keyboard.press('e', { delay: 40 });
    await bis(() => window.__spiel.zustand === 'handel');
    assert.equal(await seite.textContent('#handel-name'), 'Werkzeuge und Maschinen');
    assert.equal(await s(() => !!document.pointerLockElement), false);
    const rest = await s(() => window.__spiel.stand.bauten[0].rest);
    await bis((r) => window.__spiel.stand.bauten[0].rest < r - 0.3, rest);
    assert.deepEqual([await lage('schaufel'), await lage('eimer'), await lage('form'), await lage('walzmotor')], ['kaufbar', 'gesperrt', 'gesperrt', 'gesperrt']);
    assert.ok(await seite.isVisible('#handel-leer') && !(await seite.isVisible('#kaufen')), 'ohne Auswahl keine Empfehlung');
    // Antippen erklärt nur: was es ist, was sich ändert und was danach möglich wird
    await seite.click('[data-ware="eimer"]');
    assert.match(await seite.textContent('#kaufen-nicht'), /Vorher nötig: „Schaufel“/);
    assert.ok(!(await seite.isVisible('#kaufen')), 'Gesperrtes kann man nicht kaufen');
    await seite.click('[data-ware="schaufel"]');
    assert.equal(await seite.textContent('#handel-geld'), '40', 'Antippen kauft nichts');
    assert.match(await seite.textContent('#was-text'), /dreimal seltener/);
    assert.match((await seite.textContent('#was-aendert')).replace(/\s+/g, ' '), /Erz oder Kohle je Gang1 kg3 kg/);
    assert.deepEqual(await seite.locator('#was-hilft .an').allTextContents(), ['Holen']);
    assert.match(await seite.textContent('#was-danach'), /Eimer/);
    await t.foto('erklaerung');
    await seite.click('#kaufen');
    await bis(() => document.getElementById('handel-geld').textContent === '25');
    assert.match(await seite.textContent('#kaufen-nicht'), /Hast du/);
    assert.equal(await lage('schaufel'), 'gekauft');
    await t.foto('regal');
    await seite.keyboard.press('Escape');
    await bis(() => window.__spiel.zustand === 'spiel' && document.getElementById('handel').hidden);

    // Techbaum: „Mehr Formen“ bringt eine Form, die man gleich hinstellt
    await geheZu(9.2, 0.4);
    await bis(() => window.__spiel.hier()?.schluessel === 'upgrades');
    await seite.keyboard.press('e', { delay: 40 });
    await bis(() => window.__spiel.zustand === 'handel' && document.getElementById('handel-name').textContent === 'Upgrades');
    assert.deepEqual([await lage('ofen-1'), await lage('ofen-2'), await lage('formen-1')], ['kaufbar', 'gesperrt', 'kaufbar']);
    // Alles passt am Tablet ohne Rollen ins Fenster
    assert.ok(await s(() => { const o = document.getElementById('handel-inhalt'), e = document.getElementById('erklaerung'); return o.scrollHeight <= o.clientHeight + 1 && e.scrollHeight <= e.clientHeight + 1; }), 'der Techbaum passt ganz ins Bild');
    await seite.click('[data-ware="transport-1"]');
    assert.match(await seite.textContent('#kaufen-nicht'), /Kostet 40\. Dir fehlen noch 15/);
    await t.foto('techbaum');
    await seite.click('[data-ware="formen-1"]');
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
    await bis(() => document.getElementById('umstellen-text').textContent === 'Form umstellen');
    await seite.keyboard.press('q', { delay: 40 });
    await bis(() => !!window.__spiel.stand.bau);
    await seite.keyboard.press('q', { delay: 40 });
    await bis(() => !window.__spiel.stand.bau);
    assert.deepEqual(await s(() => { const b = window.__spiel.stand.bauten[1]; return [b.x, b.z, b.dreh]; }), da);

    // Alles ist gespeichert
    await t.oeffne();
    assert.deepEqual(await s(() => { const x = window.__spiel.stand; return [x.geld, x.gekauft, x.bauten.length, x.platziert]; }), [13, ['schaufel', 'formen-1'], 2, 64]);
    assert.deepEqual(t.fehler, []);
    console.log('ok: Händler, Techbaum und Hinstellen');
  } catch (e) { process.exitCode = 1; console.error('FEHLGESCHLAGEN: Händler', e); await t.foto('handel-fehler'); }
  await t.zu();
})();
