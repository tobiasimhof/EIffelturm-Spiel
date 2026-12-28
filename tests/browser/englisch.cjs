// Sprache: Ein englischer Browser bekommt alles auf Englisch, im Menü wechselt man, der Spielstand bleibt, und nirgends steht noch Deutsch

// Zwei Hälften, damit es nicht so lange dauert: englisch.cjs laeden, englisch.cjs wechsel

const assert = require('node:assert/strict');
const { starte } = require('./hilfe.cjs');

const DEUTSCH = /[äöüÄÖÜß„]|(?<!\p{L})(der|die|das|den|dem|und|oder|nicht|du|dein|deine|ein|eine|mit|ist|sind|noch|von|bis|hier|Träger|Geld|Taste|Stufe|Pfeiler|fertig)(?!\p{L})/iu;
const teil = process.argv[2] ?? 'laeden';
(async () => {
  const { ganzeAnlage, setze, stufe, AB } = await import('../oben.js'), { packe } = await import('../../src/regeln/speichern.js');
  const stand = Object.assign(ganzeAnlage(10, 20), { geld: 12345, spielzeit: 45000, ende: true, entdeckt: ['frosch'] });
  setze(stand, [12, 11, 12, 10].map((n) => AB + stufe(n)));
  const t = await starte({ sprache: 'en-GB' }), { seite } = t, s = (f, x) => seite.evaluate(f, x), bis = (f, x = null) => seite.waitForFunction(f, x, { timeout: 25000, polling: 30 });
  const gesehen = new Set(), deutsch = [];
  // Alles, was gerade zu lesen ist, samt Beschriftungen. tippe: vorher nacheinander alles antippen, worauf das passt
  const pruefe = async (wo, tippe = null) => {
    const zeilen = await s(async (wahl) => {
      const lies = () => [...document.body.innerText.split('\n'), ...[...document.querySelectorAll('[title], [aria-label]')].map((o) => o.title || o.getAttribute('aria-label'))].map((x) => x.trim()).filter((x) => x && !['Deutsch', 'three.js (MIT)'].includes(x));
      const aus = lies(), alle = () => [...document.querySelectorAll(wahl)].filter((o) => o.offsetParent);
      for (let i = 0; wahl && i < alle().length; i++) { alle()[i].click(); await new Promise((f) => requestAnimationFrame(() => requestAnimationFrame(f))); aus.push(...lies()); }
      return aus;
    }, tippe);
    assert.ok(zeilen.length > 3, wo);
    for (const z of zeilen) { if (!gesehen.has(z) && DEUTSCH.test(z)) deutsch.push(`${wo}: „${z}“`); gesehen.add(z); }
  };
  const geheZu = (p) => s((o) => { Object.assign(window.__spiel.stand.figur, { y: 0, ...o }); delete window.__spiel.stand.figur.luft; }, p);
  try {
    if (teil === 'laeden') {
      await t.oeffne();
      assert.equal(await seite.title(), 'Build a French Tower'); assert.equal(await seite.textContent('h1'), 'Build a French Tower');
      assert.equal(await s(() => document.documentElement.lang), 'en');
      await pruefe('Start'); await t.foto('englisch-start');
      await seite.click('#spielen'); await bis(() => window.__spiel.zustand === 'spiel');
      assert.equal(await seite.textContent('#ziel'), 'Get ore'); await pruefe('Erster Schritt');
    }

    // Mit einem großen Spielstand weiter: Der Stand gilt in beiden Sprachen
    await seite.addInitScript((x) => { if (!sessionStorage.getItem('da')) { sessionStorage.setItem('da', '1'); localStorage.setItem('eiffelturm-spielstand', x); } }, packe(stand));
    await t.oeffne();
    assert.match(await seite.textContent('#start-was'), /^Your save: [\d,]+ beams, 12,345 coins, 12 h 30 min played$/); await pruefe('Start mit Spielstand');
    await seite.click('#spielen'); await bis(() => window.__spiel.zustand === 'spiel');
    await bis(() => document.getElementById('buehne-wann').offsetParent); await pruefe('Anzeigen'); await t.foto('englisch-spiel');

    // Die drei Stände, jede Seite, jede Ware
    if (teil === 'laeden') for (const [id, x] of [['werkzeuge', 6.4], ['upgrades', 9.2], ['arbeiter', 12]]) {
      await geheZu({ x, z: 0.5 }); await t.blicke(id); await bis((w) => window.__spiel.hier()?.schluessel === w, id);
      await seite.keyboard.press('e', { delay: 40 }); await bis(() => window.__spiel.zustand === 'handel');
      const reiter = await seite.locator('.reiter button:visible').count();
      for (let i = 0; i < Math.max(1, reiter); i++) {
        if (reiter) await seite.locator('.reiter button:visible').nth(i).click();
        await pruefe(`${id} ${i}`, '#handel-inhalt button:not([data-wechsel])');
        if (!i) await t.foto(`englisch-${id}`);
      }
      await seite.click('#handel-zu'); await bis(() => window.__spiel.zustand === 'spiel');
    }

    // Menü, dann auf Deutsch und wieder zurück, zum Schluss der Abspann
    if (teil === 'wechsel') {
      await seite.keyboard.press('Escape', { delay: 40 }); await bis(() => window.__spiel.zustand === 'pause');
      await seite.click('#mitwirkende summary'); await pruefe('Menü'); await t.foto('englisch-menue-unten');
      await seite.click('#zum-mitnehmen'); await pruefe('Mitnehmen'); await seite.click('#umzug-zu');
      const wechsle = async (w) => { await Promise.all([seite.waitForEvent('load'), seite.click(`${await seite.isVisible('#menue') ? '#menue' : '#start'} [data-sprache="${w}"]`)]); await seite.waitForSelector('#spielen:not([hidden])', { timeout: 60000 }); await s(() => { window.__spiel.zeichnen = false; }); };
      await wechsle('de');
      assert.equal(await seite.textContent('#spielen'), 'Weiterspielen'); assert.match(await seite.textContent('#start-was'), /^Dein Stand: [\d.]+ Träger/);
      assert.equal(await seite.getAttribute('#start [data-sprache="de"]', 'aria-pressed'), 'true');
      await wechsle('en'); assert.equal(await seite.textContent('#spielen'), 'Continue');

      // Abspann
      await seite.click('#spielen'); await bis(() => window.__spiel.zustand === 'spiel'); await s(() => window.__spiel.starteFilm('ende', true)); await seite.click('#film-weiter'); await bis(() => document.getElementById('abspann').offsetParent); await pruefe('Abspann');
    }
    assert.deepEqual(deutsch, [], 'Das steht noch auf Deutsch da');
    assert.deepEqual(t.fehler, []);
    console.log(`ok: Englisch, ${teil === 'laeden' ? 'Start und alle drei Stände' : 'Menü, Sprache wechseln, Stand bleibt, Abspann'}, ${gesehen.size} Zeilen ohne ein deutsches Wort`);
  } catch (e) { process.exitCode = 1; console.error('FEHLGESCHLAGEN: Englisch', e, deutsch, t.fehler); await t.foto('englisch-fehler').catch(() => {}); }
  await t.zu();
})();
