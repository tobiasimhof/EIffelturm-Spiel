// Glück im echten Spiel: Meldung beim alten Stand, kaufen, das erste Glanzstück mit Funkeln, in die Hand nehmen, 30 Geld am Turm und golden bleiben

const assert = require('node:assert/strict');
const { starte } = require('./hilfe.cjs');

(async () => {
  const t = await starte({ breite: 1186, hoehe: 741 });
  const { seite } = t, s = (f, x) => seite.evaluate(f, x);
  const bis = (f, x = null) => seite.waitForFunction(f, x, { timeout: 15000, polling: 30 });
  const text = (w) => bis((x) => { const o = document.getElementById('tun-text'); return !o.closest('[hidden]') && o.textContent === x; }, w);
  const meldung = (w) => bis((x) => !document.getElementById('meldung').hidden && document.querySelector('#meldung b')?.textContent === x, w);
  const taste = (k) => seite.keyboard.press(k, { delay: 40 });
  const geheZu = (x, z) => s((p) => { Object.assign(window.__spiel.stand.figur, p); }, { x, z, y: 0 });
  // Golden, blank und braun am Turm
  const farben = () => s(() => { const n = [0, 0, 0]; window.__spiel.welt.szene.traverse((o) => { if (o.isInstancedMesh && o.material.defines?.IN_WELT !== undefined) for (let i = 0; i < o.count; i++) n[o.instanceColor.getY(i) > 5.6 ? 0 : o.instanceColor.getY(i) > 2 ? 1 : 2]++; }); return n; });
  try {
    await t.oeffne();
    await seite.click('#spielen');
    await bis(() => window.__spiel.zustand === 'spiel');
    // Ein Stand von v0.43.0 mit Poliermaschine erfährt beides, erst den Stahl am Turm, dann das Glück
    await s(() => Object.assign(window.__spiel.stand, { geld: 3500, warBeimHaendler: true, kenntArbeiter: true, automatik: true, polierer: 1, gekauft: ['transport-1'], platziert: 1500, jePfeiler: [1500, 0, 0, 0], naechsteId: 60, staerke: { stufe: 4, xp: 0 }, bauten: [{ id: 6, art: 'walzmotor', x: 3.41, z: -1.9, dreh: 0, nr: 0 }, ...window.__spiel.stand.bauten] }));
    await taste('Escape'); await bis(() => window.__spiel.zustand === 'pause');
    await seite.addInitScript(() => { const k = 'eiffelturm-spielstand', x = JSON.parse(localStorage.getItem(k)); if (!sessionStorage.war) { sessionStorage.war = 1; x.fassung = 25; delete x.guete; localStorage.setItem(k, JSON.stringify(x)); } });
    await t.oeffne(); await seite.click('#spielen');
    await meldung('Polierte Träger siehst du jetzt am Turm'); await meldung('Neu: Glück');

    // Beim Händler für Upgrades auf der eigenen Seite. Das Zweite geht erst nach dem Ersten
    await geheZu(9.2, 0.4); await t.blicke('upgrades'); await text('Ansehen, was es gibt'); await taste('e');
    await bis(() => window.__spiel.zustand === 'handel');
    await seite.click('[data-seite="glueck"]'); await seite.click('[data-ware="glueck-2"]');
    assert.match(await seite.textContent('#kaufen-nicht'), /Vorher nötig: „Kleeblatt“/);
    await seite.click('[data-ware="glueck-1"]');
    assert.equal(await seite.textContent('#kaufen-preis'), '1.000');
    assert.match(await seite.textContent('#was-aendert'), /Glanzstücke unter 100 Trägern0.*1.*Geld je Glanzstück30/s);
    await seite.waitForTimeout(300); await t.foto('glueck-kaufen');
    await seite.click('#kaufen');
    await bis(() => window.__spiel.stand.gekauft.includes('glueck-1') && window.__spiel.stand.geld === 2500);
    await seite.click('#handel-zu'); await bis(() => window.__spiel.zustand === 'spiel');

    // Der Zufall trifft genau einmal: Von zwei Trägern ist einer golden, es funkelt, und die Meldung kommt nur beim ersten Mal
    await geheZu(3, -0.4); await t.blicke('walzwerk');
    await s(() => { const echt = Math.random, w = window.__spiel.stand.walzwerk; window.__spiel.zeichnen = true; window.__sterne = 0; const { ereignis } = window.__spiel.welt; window.__spiel.welt.ereignis = function mit(e, ...mehr) { if (e.typ === 'glanzstueck') { window.__sterne += e.funkelt ? e.menge : 100; window.__spiel.tempo = 0.05; } return ereignis.call(this, e, ...mehr); }; window.__zufall = (n) => { let i = 0; Math.random = () => (i++ < n ? 0 : 0.999); }; window.__echt = () => { Math.random = echt; }; Object.assign(w, { bloecke: 0, traeger: 2 }); window.__zufall(1); });
    await bis(() => window.__sterne === 1); await s(() => window.__echt());
    await meldung('Dein erstes Glanzstück!');
    assert.deepEqual(await s(() => [window.__spiel.stand.walzwerk.glanz, window.__spiel.stand.walzwerk.poliert, window.__spiel.stand.kenntGlanz]), [1, 1, true]);
    await geheZu(4.3, 0.1); await t.blicke([3.6, 0.85, -1.6]); await s(() => { window.__spiel.tempo = 0.5; }); await seite.waitForTimeout(400); await s(() => { window.__spiel.tempo = 0.01; });
    await t.foto('glueck-funkelt'); await geheZu(3, -0.4); await t.blicke('walzwerk'); await s(() => { window.__spiel.tempo = 1; });
    await text('2 Träger nehmen'); await taste('e');
    await bis(() => window.__spiel.stand.hand?.menge === 2);
    assert.equal(await seite.textContent('#hand-text'), '2 von 4 Trägern, 1 Glanzstück, 1 poliert'); assert.equal(await seite.getAttribute('#hand', 'data-art'), 'glanz');

    // Am zweiten Pfeiler einsetzen: erst das Glanzstück, dann den polierten
    await s(() => { Object.assign(window.__spiel.stand.figur, { x: 38.2, z: -5.5, y: 0 }); }); await t.blicke([38.2, 0.6, -7.05]);
    await bis(() => /^Träger einsetzen/.test(document.getElementById('tun-text').textContent));
    await s(() => { window.__plus = []; new MutationObserver((l) => { for (const m of l) for (const o of m.addedNodes) if (o.classList?.contains('turm-plus')) window.__plus.push(`${o.textContent}${o.classList.contains('gross') ? '!' : ''}`); }).observe(document.getElementById('hud'), { childList: true }); });
    await taste('e'); await bis(() => window.__plus.length === 1);
    await t.foto('glueck-turm');
    await bis(() => /^Träger einsetzen/.test(document.getElementById('tun-text').textContent)); await taste('e'); await bis(() => window.__plus.length === 2);
    assert.deepEqual(await s(() => [window.__plus, window.__spiel.stand.geld, window.__spiel.stand.platziert]), [['+30!', '+2'], 2532, 1502]);
    assert.deepEqual(await farben(), [1, 1, 1500]);
    await taste('Escape'); await bis(() => window.__spiel.zustand === 'pause');
    await t.oeffne(); await seite.click('#spielen'); await bis(() => window.__spiel.zustand === 'spiel' && window.__spiel.stand.platziert === 1502);
    await seite.waitForTimeout(300); assert.deepEqual(await farben(), [1, 1, 1500]);
    assert.deepEqual(t.fehler, []);
    console.log('ok: Glück, Meldungen, Kauf, erstes Glanzstück mit Funkeln, +30 und golden am Turm, auch nach dem Laden');
  } catch (e) { process.exitCode = 1; console.error('FEHLGESCHLAGEN: Glück', e, await s(() => JSON.stringify([document.getElementById('tun-text').textContent, document.getElementById('meldung').textContent, window.__spiel.zustand, window.__spiel.stand.geld, window.__spiel.stand.hand, window.__spiel.stand.figur, window.__spiel.stand.walzwerk, window.__plus])).catch(() => ''), t.fehler); await t.foto('glueck-fehler'); }
  await t.zu();
})();
