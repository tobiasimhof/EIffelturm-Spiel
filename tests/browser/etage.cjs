// Die erste Etage mit Maus und Tastatur: der letzte Träger am vierten Pfeiler, oben Feld für Feld weiter, hinüberlaufen und laden

const assert = require('node:assert/strict');
const { starte } = require('./hilfe.cjs');

(async () => {
  const t = await starte({ breite: 1186, hoehe: 741 });
  const { seite } = t, s = (f, x) => seite.evaluate(f, x);
  const bis = (f, x = null) => seite.waitForFunction(f, x, { timeout: 15000, polling: 30 });
  const steht = async (id, text) => { await seite.waitForTimeout(150); return bis(([a, b]) => { const o = document.getElementById(a); return !o.closest('[hidden]') && o.textContent === b; }, [id, text]); };
  const geheZu = (x, z, y = 0) => s((p) => { Object.assign(window.__spiel.stand.figur, p); delete window.__spiel.stand.figur.luft; }, { x, z, y });
  const taste = (k) => seite.keyboard.press(k, { delay: 40 });
  const laufe = async (hin, f, x) => { await t.blicke(hin); await seite.keyboard.down('w'); try { await bis(f, x); } finally { await seite.keyboard.up('w'); } };
  const ort = () => s(() => { const { x, y, z } = window.__spiel.stand.figur; return { x, y, z }; });
  const setze = (je) => s((j) => Object.assign(window.__spiel.stand, { platziert: j.reduce((a, b) => a + b), jePfeiler: j, gesetzt: [] }), je);
  const meldung = async (titel) => { const da = new Set(); for (let i = 0; i < 90 && !da.has(titel); i++) { da.add(await seite.textContent('#meldung b')); await seite.waitForTimeout(200); } assert.ok(da.has(titel), `${titel} fehlt: ${[...da]}`); };
  try {
    await t.oeffne();
    await seite.click('#spielen');
    await bis(() => window.__spiel.zustand === 'spiel');
    await s(() => Object.assign(window.__spiel.stand, { geld: 4000, warBeimHaendler: true, kenntArbeiter: true, automatik: true, gekauft: ['transport-1', 'plan-kran'], naechsteId: 60 }));
    await setze([1500, 1500, 1500, 1499]);
    const { ETAGENSTEG, GERUEST } = await import('../../src/daten/geruest.js');
    const { ETAGE } = await import('../../src/daten/turm.js');

    // Mit dem letzten Träger am vierten Pfeiler geht es an allen weiter
    const setzeEin = async (p, wie) => {
      await s(() => { window.__spiel.stand.hand = { art: 'traeger', menge: 1 }; });
      let am;
      for (let i = 0; i < 4; i++) { await seite.waitForTimeout(80); am = await s(() => window.__spiel.naechster().am); await geheZu(am.x, am.z, GERUEST[am.ebene].y); await seite.waitForTimeout(80); await t.blicke([am.punkt.x, am.punkt.y - 0.35, am.punkt.z]); }
      assert.equal(am.pfeiler, p);
      await steht('tun-text', 'Träger einsetzen');
      await wie();
      await bis(() => !window.__spiel.stand.hand);
      return am;
    };
    await geheZu(28, -36, ETAGE.y);
    await setzeEin(3, () => taste('e'));
    await meldung('Der vierte Pfeiler steht!');
    await steht('abschnitt', 'Erste Etage, Feld 1');
    for (let i = 0; i < 3; i++) await steht(`anderer-zahl-${i}`, `Pfeiler ${i + 1}: 1.500`);
    await t.foto('etage-beginn');

    // Der letzte Träger im zweiten Feld, mit der Maus: Danach reicht der Boden weiter. Vorher hält das Seil
    await setze([1599, 1500, 1500, 1500]);
    const front = -16;
    await geheZu(12.8, front, ETAGE.y);
    await t.blicke([20, ETAGE.y, front]);
    await seite.keyboard.down('w'); await seite.waitForTimeout(900); await seite.keyboard.up('w');
    const vorher = (await ort()).x;
    assert.ok(vorher < 13.6, `das Seil hält (${vorher})`);
    await setzeEin(0, () => seite.mouse.click(593, 370));
    assert.equal(await s(() => window.__spiel.stand.jePfeiler[0]), 1600);
    await steht('abschnitt', 'Erste Etage, Feld 3');
    await geheZu(12.8, front, ETAGE.y);
    await laufe([20, ETAGE.y, front], (x) => window.__spiel.stand.figur.x > x + 0.6, vorher);
    assert.ok(Math.abs((await ort()).y - ETAGE.y) < 0.01);
    await seite.waitForTimeout(900);
    await t.foto('etage-feld');

    // Ein Pfeiler ist fertig: Über den Bohlensteg geht es zum Nachbarn, der noch baut
    await setze([1750, 1560, 1500, 1500]);
    await s(() => { window.__spiel.stand.hand = { art: 'traeger', menge: 2 }; });
    await geheZu(15, -17.7, ETAGE.y);
    await steht('ziel', 'Hier ist alles dran: Geh oben hinüber zum zweiten Pfeiler');
    await steht('anderer-rest-0', 'Fertig');
    await laufe([30, ETAGE.y, -17.7], () => window.__spiel.stand.figur.x > 23.8);
    assert.ok(Math.abs((await ort()).y - ETAGE.y) < 0.05);
    await steht('ziel', 'Setz die Träger am Turm ein: Schau auf die weiße Stelle');
    await t.foto('etage-bohlen');

    // Der allerletzte Träger. Danach läuft man oben einmal hinüber zum dritten Pfeiler
    await setze([1750, 1750, 1750, 1749]);
    await geheZu(28, -36, ETAGE.y);
    await setzeEin(3, () => taste('e'));
    await meldung('Die erste Etage steht!');
    await steht('abschnitt', 'Alle Abschnitte'); await steht('ziel', 'Die erste Etage steht! Bald geht es weiter nach oben.');
    await geheZu(26, -35.4, ETAGE.y);
    await laufe([5, ETAGE.y, -35.4], () => window.__spiel.stand.figur.x < 13);
    assert.ok(Math.abs((await ort()).y - ETAGE.y) < 0.1);
    await t.foto('etage-fertig');

    // Ein Spielstand von v0.31.0, in dem alle vier Pfeiler stehen: Es geht gleich weiter, und das Spiel sagt es
    await setze([1500, 1500, 1500, 1500]);
    await taste('Escape'); await bis(() => window.__spiel.zustand === 'pause');
    await seite.waitForTimeout(200);
    await seite.addInitScript(() => { const k = 'eiffelturm-spielstand', x = JSON.parse(localStorage.getItem(k)); x.fassung = 19; localStorage.setItem(k, JSON.stringify(x)); });
    await t.oeffne();
    await seite.click('#spielen');
    await meldung('Am Turm geht es weiter!');
    await steht('abschnitt', 'Erste Etage, Feld 1');
    assert.equal(ETAGENSTEG(3), 32);
    assert.deepEqual(t.fehler, []);
    console.log('ok: Erste Etage, Boden Feld für Feld, Bohlensteg, hinüberlaufen und alter Spielstand');
  } catch (e) { process.exitCode = 1; console.error('FEHLGESCHLAGEN: Erste Etage', e, await s(() => JSON.stringify([document.getElementById('tun-text').textContent, document.getElementById('ziel').textContent, window.__spiel.stand.figur, window.__spiel.stand.jePfeiler, window.__spiel.stand.hand])).catch(() => '')); await t.foto('etage-fehler'); }
  await t.zu();
})();
