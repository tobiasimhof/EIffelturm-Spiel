// Spielstand mitnehmen: am Tablet verschicken (mit dem Stift) und als Datei speichern, am PC laden, Sicherung zurückholen. Dazu die Zeile zur Hebebühne

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { starte, AUSGABE } = require('./hilfe.cjs');

const KEY = 'eiffelturm-spielstand';
// Tablet und PC sind zwei getrennte Browser, jeder mit eigenem Speicher
(async () => {
  const { ganzeAnlage, setze, stufe, AB } = await import('../oben.js'), { packe } = await import('../../src/regeln/speichern.js');
  const gross = Object.assign(ganzeAnlage(10, 20), { geld: 12345, spielzeit: 45000 });
  setze(gross, [stufe(12), stufe(11) - 5, stufe(12) + 40, stufe(10)].map((n) => AB + n));
  const text = packe(gross), tablet = await starte({ breite: 1186, hoehe: 741, hasTouch: true, acceptDownloads: true }), pc = await starte({ breite: 1920, hoehe: 1080, acceptDownloads: true });
  const helfer = ({ seite }) => ({ s: (f, x) => seite.evaluate(f, x), bis: (f, x = null) => seite.waitForFunction(f, x, { timeout: 20000, polling: 30 }), sichtbar: (id) => seite.isVisible(`#${id}`), lies: (id) => seite.textContent(`#${id}`) });
  const a = helfer(tablet), b = helfer(pc);
  const stand = ({ s }) => s(() => { const x = window.__spiel.stand; return [x.geld, x.platziert, x.jePfeiler, x.bauten.length + x.lager.length, x.baender.length, x.arbeiter.length]; });
  try {
    // ---------- Tablet ----------
    await tablet.seite.addInitScript(([k, t]) => {
      if (!localStorage.getItem(k)) localStorage.setItem(k, t);
      // Hier gibt es kein Teilen-Menü wie auf dem Tablet, deshalb nachgebaut. Wie dort gehen nur Textdateien
      navigator.canShare = ({ files }) => files.every((f) => f.name.endsWith('.txt') && f.type === 'text/plain');
      navigator.share = async ({ files: [f] }) => { if (window.__abbruch) throw new DOMException('weg', 'AbortError'); window.__datei = { name: f.name, text: await f.text() }; };
    }, [KEY, text]);
    await tablet.oeffne();
    assert.equal(await a.lies('start-was'), `Dein Stand: ${gross.platziert.toLocaleString('de-DE')} Träger, 12.345 Geld, 12 Std. 30 Min. gespielt`);
    await tablet.foto('mitnehmen-start-tablet');
    await tablet.seite.tap('#spielen');
    await a.bis(() => window.__spiel.zustand === 'spiel');
    await a.s(() => { window.__spiel.tempo = 0; }); // sonst verdienen die Monteure während des Tests weiter

    // Oben links steht, welche Pfeiler für die Hebebühne noch fehlen
    await a.bis(() => document.getElementById('buehne-wann').offsetParent && document.getElementById('buehne-bereit').textContent === '2 von 4');
    assert.deepEqual([await a.lies('buehne-stufe'), await a.lies('buehne-pfeiler')], ['Bis Ebene\u00a011 fehlen', 'Pfeiler 2, 4']);
    await tablet.foto('mitnehmen-hebebuehne');
    // Es passt immer in den Kasten, auch wenn drei oder alle vier fehlen
    for (const [je, was] of [[[11, 10, 10, 10], 'Pfeiler 2, 3, 4'], [[10, 10, 10, 10], 'alle Pfeiler'], [[12, 11, 10, 11], 'Pfeiler 3']]) {
      await a.s((j) => Object.assign(window.__spiel.stand, { jePfeiler: j, gesetzt: [], platziert: j.reduce((x, y) => x + y) }), je.map((n) => AB + stufe(n)));
      await a.bis((w) => document.getElementById('buehne-pfeiler').textContent === w, was);
      assert.ok(await a.s(() => { const k = document.getElementById('turmkasten').getBoundingClientRect().right - 10; return ['buehne-bereit', 'buehne-pfeiler'].every((id) => document.getElementById(id).getBoundingClientRect().right <= k); }), `${was} ragt hinaus`);
    }
    await a.s((j) => Object.assign(window.__spiel.stand, { jePfeiler: j, gesetzt: [], platziert: j.reduce((x, y) => x + y) }), gross.jePfeiler);

    await tablet.seite.tap('#menueknopf');
    await a.bis(() => window.__spiel.zustand === 'pause');
    await tablet.foto('mitnehmen-menue');
    await tablet.seite.tap('#zum-mitnehmen');
    assert.ok(await a.sichtbar('verschicken')); assert.ok(!(await a.sichtbar('sicherung')));
    await tablet.foto('mitnehmen-tablet');
    // Es sich anders überlegen: nichts passiert
    await a.s(() => { window.__abbruch = true; }); await tablet.seite.tap('#verschicken'); await tablet.seite.waitForTimeout(150);
    assert.ok(!(await a.sichtbar('mitnehmen-meldung')));
    await a.s(() => { window.__abbruch = false; }); await tablet.seite.tap('#verschicken');
    await a.bis(() => !!window.__datei && !document.getElementById('mitnehmen-meldung').hidden);
    const datei = await a.s(() => window.__datei), hier = await stand(a);
    assert.match(datei.name, /^french-tower-\d{4}-\d\d-\d\d-\d{4}\.txt$/);
    const [laedt] = await Promise.all([tablet.seite.waitForEvent('download'), tablet.seite.tap('#als-datei')]);
    const ort = path.join(AUSGABE, laedt.suggestedFilename());
    await laedt.saveAs(ort);
    assert.equal(JSON.parse(fs.readFileSync(ort, 'utf8')).geld, hier[0]);
    // Esc schließt nur das Fenster, dahinter ist noch das Menü. Noch einmal, und es geht weiter
    await tablet.seite.waitForTimeout(350); await tablet.seite.keyboard.press('Escape');
    await a.bis(() => document.getElementById('umzug').hidden && !document.getElementById('menue').hidden && window.__spiel.zustand === 'pause');
    await tablet.seite.waitForTimeout(350); await tablet.seite.keyboard.press('Escape');
    await a.bis(() => window.__spiel.zustand === 'spiel');

    // ---------- PC, hier wurde noch nie gespielt ----------
    await pc.oeffne();
    assert.equal(await b.lies('start-umzug'), 'Spielstand von einem anderen Gerät laden');
    await pc.foto('mitnehmen-start-pc');
    await pc.seite.click('#start-umzug');
    assert.ok(!(await b.sichtbar('mitnehmen')), 'hier gibt es noch nichts mitzunehmen');
    const waehle = async (inhalt, name = 'a.txt') => { const [w] = await Promise.all([pc.seite.waitForEvent('filechooser'), pc.seite.click('#datei-waehlen')]); await w.setFiles(typeof inhalt === 'string' ? { name, mimeType: 'text/plain', buffer: Buffer.from(inhalt) } : inhalt.ort); };
    await waehle('Einkaufszettel: Milch, Brot');
    await b.bis(() => /kein Spielstand/.test(document.getElementById('laden-meldung').textContent));
    await waehle(JSON.stringify({ ...JSON.parse(datei.text), fassung: 999 }));
    await b.bis(() => /neueren Version/.test(document.getElementById('laden-meldung').textContent));
    await pc.foto('mitnehmen-falsche-datei');
    await waehle({ ort });
    await b.bis(() => !document.getElementById('umzug-frage').hidden);
    assert.equal(await b.lies('frage-zeilen'), `Träger am Turm${hier[1].toLocaleString('de-DE')}–Geld${hier[0].toLocaleString('de-DE')}–Gespielt12 Std. 30 Min.–`);
    assert.ok(!(await b.sichtbar('frage-warnung')));
    await pc.foto('mitnehmen-frage-pc');
    // Doch nicht: nichts hat sich geändert
    await pc.seite.click('#doch-nicht'); assert.equal(await b.s((k) => localStorage.getItem(k), KEY), null);
    await waehle(datei.text, 'eiffelturm-spielstand-2026-12-28-1200.txt'); await b.bis(() => !document.getElementById('umzug-frage').hidden); // so hießen die Dateien bis v0.63.0
    const geladen = () => Promise.all([pc.seite.waitForEvent('load'), pc.seite.click('#stand-laden')]).then(() => pc.seite.waitForSelector('#spielen:not([hidden])', { timeout: 60000 })).then(() => b.s(() => { window.__spiel.zeichnen = false; }));
    await geladen();
    assert.equal(await b.lies('spielen'), 'Weiterspielen');
    assert.deepEqual(await stand(b), hier, 'am PC geht es genau dort weiter');
    await pc.seite.click('#spielen');
    await b.bis(() => window.__spiel.zustand === 'spiel' && window.__spiel.stand.platziert > 0);
    await pc.foto('mitnehmen-pc-spielt');

    // Am PC weitergespielt. Wer dann den alten Stand lädt, wird gewarnt, und der neuere bleibt als Sicherung
    await b.s(() => { window.__spiel.tempo = 0; Object.assign(window.__spiel.stand, { geld: 77777, spielzeit: 50000 }); });
    await pc.seite.keyboard.press('p'); await b.bis(() => window.__spiel.zustand === 'pause');
    await pc.seite.click('#zum-mitnehmen');
    assert.ok(!(await b.sichtbar('verschicken')), 'ohne Teilen-Menü nur als Datei'); assert.ok(!(await b.sichtbar('sicherung')));
    await waehle({ ort }); await b.bis(() => !document.getElementById('umzug-frage').hidden);
    assert.match(await b.lies('frage-warnung'), /schon länger gespielt/);
    await pc.foto('mitnehmen-warnung');
    await geladen();
    assert.equal((await stand(b))[0], hier[0]);
    await pc.seite.click('#start-umzug');
    assert.match(await b.lies('sicherung-was'), /77\.777 Geld, 13 Std\. 53 Min\. gespielt, ersetzt am \d/);
    await pc.foto('mitnehmen-sicherung');
    await pc.seite.click('#zurueckholen');
    assert.equal(await b.lies('frage-neu'), 'Sicherung');
    await geladen();
    assert.equal((await stand(b))[0], 77777);
    await pc.seite.click('#start-umzug');
    assert.ok((await b.lies('sicherung-was')).includes(`${hier[0].toLocaleString('de-DE')} Geld`), 'jetzt ist der andere die Sicherung');
    // Esc schließt das Fenster auch auf dem Startbild
    await pc.seite.keyboard.press('Escape'); await b.bis(() => document.getElementById('umzug').hidden && !document.getElementById('start').hidden);

    // Kein Platz mehr im Browser: Es sagt Bescheid, und nichts geht verloren
    await b.s(() => { Storage.prototype.setItem = () => { throw new Error('voll'); }; });
    await pc.seite.click('#start-umzug'); await waehle({ ort }); await b.bis(() => !document.getElementById('umzug-frage').hidden);
    await pc.seite.click('#stand-laden');
    await b.bis(() => /nicht möglich/.test(document.getElementById('frage-warnung').textContent));
    assert.equal(await b.s((k) => JSON.parse(localStorage.getItem(k)).geld, KEY), 77777);
    assert.deepEqual([tablet.fehler, pc.fehler], [[], []]);
    fs.rmSync(ort);
    console.log('ok: Spielstand mitnehmen, verschicken, laden, Sicherung und die Zeile zur Hebebühne');
  } catch (e) { process.exitCode = 1; console.error('FEHLGESCHLAGEN: Mitnehmen', e, tablet.fehler, pc.fehler); await tablet.foto('mitnehmen-fehler-tablet'); await pc.foto('mitnehmen-fehler-pc'); }
  await Promise.all([tablet.zu(), pc.zu()]);
})();
