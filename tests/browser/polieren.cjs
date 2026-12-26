// Poliermaschine im echten Spiel: Meldung beim alten Stand, kaufen, vom Walzwerk nehmen, am Turm einsetzen und 2 Geld bekommen

const assert = require('node:assert/strict');
const { starte } = require('./hilfe.cjs');

(async () => {
  const t = await starte({ breite: 1186, hoehe: 741 });
  const { seite } = t, s = (f, x) => seite.evaluate(f, x);
  const bis = (f, x = null) => seite.waitForFunction(f, x, { timeout: 15000, polling: 30 });
  const text = (w) => bis((x) => { const o = document.getElementById('tun-text'); return !o.closest('[hidden]') && o.textContent === x; }, w);
  const taste = (k) => seite.keyboard.press(k, { delay: 40 });
  const geheZu = (x, z) => s((p) => { Object.assign(window.__spiel.stand.figur, p); }, { x, z, y: 0 });
  try {
    await t.oeffne();
    await seite.click('#spielen');
    await bis(() => window.__spiel.zustand === 'spiel');
    // Ein Stand von vor der Maschine sagt beim Laden Bescheid
    await s(() => Object.assign(window.__spiel.stand, { geld: 1500, warBeimHaendler: true, kenntArbeiter: true, automatik: true, gekauft: ['transport-1'], platziert: 1500, jePfeiler: [1500, 0, 0, 0], naechsteId: 60, staerke: { stufe: 4, xp: 0 }, walzwerk: { bloecke: 0, traeger: 3, lauf: 0 } }));
    await taste('Escape'); await bis(() => window.__spiel.zustand === 'pause');
    await seite.addInitScript(() => { const k = 'eiffelturm-spielstand', x = JSON.parse(localStorage.getItem(k)); if (x.fassung > 23 && !sessionStorage.war) { sessionStorage.war = 1; x.fassung = 23; delete x.polierer; localStorage.setItem(k, JSON.stringify(x)); } });
    await t.oeffne(); await seite.click('#spielen');
    await bis(() => window.__spiel.zustand === 'spiel' && document.querySelector('#meldung b')?.textContent === 'Neu: die Poliermaschine');

    // Kaufen: Sie sitzt gleich am Walzwerk, man stellt nichts hin
    await geheZu(6.4, 0.4); await t.blicke('werkzeuge'); await text('Ansehen, was es gibt'); await taste('e');
    await bis(() => window.__spiel.zustand === 'handel');
    await seite.click('[data-ware="poliermaschine"]');
    assert.equal(await seite.textContent('#kaufen-preis'), '1.000');
    assert.match(await seite.textContent('#was-aendert'), /Deine Poliermaschinen0.*1.*Geld je poliertem Träger1.*2/s);
    await seite.waitForTimeout(300); await seite.click('#kaufen');
    await bis(() => window.__spiel.stand.polierer === 1 && window.__spiel.stand.geld === 500 && !window.__spiel.stand.bau);
    assert.match(await seite.textContent('#kaufen-nicht'), /Jedes Walzwerk hat schon eine/);
    await seite.click('#handel-zu'); await bis(() => window.__spiel.zustand === 'spiel');

    // Was auf dem Tisch lag, ist jetzt blank
    await geheZu(3, -0.4); await t.blicke('walzwerk'); await text('3 Träger nehmen');
    await t.foto('polieren-tisch');
    await taste('e');
    await bis(() => window.__spiel.stand.hand?.poliert === 3);
    assert.equal(await seite.textContent('#hand-text'), '3 von 4 Trägern, poliert'); assert.equal(await seite.getAttribute('#hand', 'data-art'), 'poliert');
    // Am zweiten Pfeiler einsetzen
    await s(() => { Object.assign(window.__spiel.stand.figur, { x: 38.2, z: -5.5, y: 0 }); }); await t.blicke([38.2, 0.6, -7.05]);
    await bis(() => /^Träger einsetzen/.test(document.getElementById('tun-text').textContent));
    await s(() => { window.__plus = null; new MutationObserver((l) => { for (const m of l) for (const o of m.addedNodes) if (o.className === 'turm-plus') window.__plus = o.textContent; }).observe(document.getElementById('hud'), { childList: true }); });
    await taste('e');
    await bis(() => window.__plus === '+2');
    assert.deepEqual(await s(() => [window.__spiel.stand.geld, window.__spiel.stand.platziert, window.__spiel.stand.hand.poliert]), [502, 1501, 2]);
    await t.foto('polieren-hand');
    // Zwei weitere: Danach sind drei blank und alle anderen braun, und nach dem Laden ist es noch genauso
    for (const n of [1502, 1503]) { await s((x) => { window.__spiel.stand.hand = { art: 'traeger', menge: 1, poliert: 1 }; return x; }, n); await bis(() => /^Träger einsetzen/.test(document.getElementById('tun-text').textContent)); await taste('e'); await bis((x) => window.__spiel.stand.platziert === x, n); }
    const farben = () => s(() => { let blank = 0, braun = 0; window.__spiel.welt.szene.traverse((o) => { if (o.isInstancedMesh && o.material.defines?.IN_WELT !== undefined) for (let i = 0; i < o.count; i++) if (o.instanceColor.getY(i) > 2) blank++; else braun++; }); return [blank, braun]; });
    await bis(() => { let n = 0; window.__spiel.welt.szene.traverse((o) => { if (o.isInstancedMesh && o.material.defines?.IN_WELT !== undefined) n += o.count; }); return n === 1503; });
    assert.deepEqual(await farben(), [3, 1500]);
    await taste('Escape'); await bis(() => window.__spiel.zustand === 'pause');
    await t.oeffne(); await seite.click('#spielen'); await bis(() => window.__spiel.zustand === 'spiel' && window.__spiel.stand.platziert === 1503);
    await seite.waitForTimeout(300); assert.deepEqual(await farben(), [3, 1500]);
    assert.deepEqual(t.fehler, []);
    console.log('ok: Poliermaschine, Meldung, Kauf, blank vom Tisch, +2 und blank am Turm, auch nach dem Laden');
  } catch (e) { process.exitCode = 1; console.error('FEHLGESCHLAGEN: Polieren', e, await s(() => JSON.stringify([document.getElementById('tun-text').textContent, window.__spiel.zustand, window.__spiel.stand.geld, window.__spiel.stand.hand, window.__spiel.stand.figur, window.__spiel.stand.walzwerk])).catch(() => ''), t.fehler); await t.foto('polieren-fehler'); }
  await t.zu();
})();
