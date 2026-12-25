// Von der ersten bis zur zweiten Etage mit Maus und Tastatur: letzter Träger der Etage, Kran auf den Steg, Treppen hinauf und hinunter, alter Spielstand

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
    await setze([1750, 1750, 1749, 1750]);
    const { ETAGENSTEG, GERUEST, ebeneNr } = await import('../../src/daten/geruest.js');
    const { ETAGE } = await import('../../src/daten/turm.js');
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

    // Mit dem letzten Träger der Etage wachsen alle vier weiter
    await geheZu(12, -36, ETAGE.y);
    await setzeEin(2, () => taste('e'));
    await meldung('Die erste Etage steht!');
    await steht('abschnitt', 'Eckstiele, Stück 17–18'); await steht('abschnitt-zahl', '0 / 96'); await steht('praemie-zahl', '100');
    for (let i = 0; i < 3; i++) await steht(`anderer-rest-${i}`, 'Noch 96 zur Prämie');
    await geheZu(8, -14.9, ETAGE.y);
    await setzeEin(0, () => seite.mouse.click(593, 370));
    await steht('traeger', '1.751 / 2.750');

    // Beim Händler gibt es jetzt mehr Kräne, und einer hängt gleich am Steg der Etage
    const acht = Array.from({ length: 8 }, (_, i) => ({ id: 30 + i, art: 'kran' }));
    await s((lager) => { window.__spiel.stand.lager = lager; }, acht);
    await geheZu(6.4, 0.4); await t.blicke('werkzeuge'); await steht('tun-text', 'Ansehen, was es gibt'); await taste('e'); await bis(() => window.__spiel.zustand === 'handel');
    await seite.click('[data-ware="kran"]');
    await steht('kaufen-preis', '250'); await seite.click('#kaufen');
    await bis(() => window.__spiel.zustand === 'spiel' && window.__spiel.stand.bau?.baute.art === 'kran');
    const steg = GERUEST[ETAGENSTEG(0)];
    await geheZu(steg.bahn.x1, -20.3, steg.y);
    await t.blicke([steg.aussen.x1 - 0.5, steg.y, -20.3]);
    await steht('tun-text', 'Hier hinstellen (daneben fehlt noch eine Sammelstation)');
    await t.foto('hinauf-kran');
    await taste('e');
    await bis(() => window.__spiel.stand.bauten.some((b) => b.art === 'kran'));
    assert.deepEqual(await s(() => { const b = window.__spiel.stand.bauten.find((x) => x.art === 'kran'); return [b.ebene, b.dreh]; }), [8, 3]);

    // Vom Boden der Etage die Treppe hinauf bis Ebene 10, nur mit W, dann wieder hinunter
    await setze([2100, 1750, 1750, 1750]);
    const [neun, zehn] = [9, 10].map((k) => GERUEST[ebeneNr(0, k)]), hoch = async (e, y) => { await laufe([e.treppe.kopf[0], y, e.treppe.kopf[1]], (h) => window.__spiel.stand.figur.y > h, y - 0.05); };
    await geheZu(...neun.treppe.fuss, ETAGE.y);
    await t.foto('hinauf-treppe');
    await hoch(neun, neun.y);
    await geheZu(...zehn.treppe.fuss, neun.y);
    await hoch(zehn, zehn.y);
    await laufe([zehn.bahn.x1, zehn.y, zehn.bahn.z1 + 1], (z) => window.__spiel.stand.figur.z > z, zehn.bahn.z1 - 0.2);
    assert.ok(Math.abs((await ort()).y - zehn.y) < 0.05, 'gleich neben der Treppe geht es auf den Steg');
    await t.foto('hinauf-oben');
    await geheZu(...zehn.treppe.kopf, zehn.y);
    await laufe([zehn.treppe.fuss[0], neun.y, zehn.treppe.fuss[1]], (h) => window.__spiel.stand.figur.y < h, neun.y + 0.05);

    // Oben setzt man mit Taste und Maus ein. Steht hier alles, führt der Hinweis über die Etage hinüber
    await setze([2300, 1750, 1750, 1750]);
    await geheZu(zehn.bahn.x1, zehn.bahn.z2, zehn.y);
    const am = await setzeEin(0, () => taste('e'));
    assert.ok(GERUEST[am.ebene].stufe >= 11, `von Ebene ${GERUEST[am.ebene].stufe}`);
    await setze([2750, 1750, 2750, 2750]);
    await s(() => { window.__spiel.stand.hand = { art: 'traeger', menge: 2 }; });
    await geheZu(zehn.bahn.x1 + 1, zehn.bahn.z2, zehn.y);
    await steht('ziel', 'Hier ist alles dran: Geh hinunter zur Etage und hinüber zum zweiten Pfeiler');

    // Der allerletzte Träger ganz oben
    await setze([2750, 2749, 2750, 2750]);
    await geheZu(28, -19, GERUEST[ebeneNr(1, 16)].y);
    await setzeEin(1, () => taste('e'));
    await meldung('Die zweite Etage ist erreicht!');
    await steht('abschnitt', 'Alle Abschnitte'); await steht('ziel', 'Alle vier Pfeiler reichen bis zur zweiten Etage! Bald geht es weiter.');
    await t.foto('hinauf-fertig');

    // Ein Spielstand von v0.32.0 mit fertiger Etage: Es geht gleich weiter, und das Spiel sagt es
    await setze([1750, 1750, 1750, 1750]);
    await taste('Escape'); await bis(() => window.__spiel.zustand === 'pause');
    await seite.waitForTimeout(200);
    await seite.addInitScript(() => { const k = 'eiffelturm-spielstand', x = JSON.parse(localStorage.getItem(k)); x.fassung = 20; localStorage.setItem(k, JSON.stringify(x)); });
    await t.oeffne();
    await seite.click('#spielen');
    await meldung('Am Turm geht es weiter!');
    await steht('abschnitt', 'Eckstiele, Stück 17–18');
    assert.equal(ETAGENSTEG(1), 16);
    assert.deepEqual(t.fehler, []);
    console.log('ok: Bis zur zweiten Etage, Treppen hinauf und hinunter, neunter Kran und alter Spielstand');
  } catch (e) { process.exitCode = 1; console.error('FEHLGESCHLAGEN: Bis zur zweiten Etage', e, await s(() => JSON.stringify([document.getElementById('tun-text').textContent, document.getElementById('ziel').textContent, window.__spiel.stand.figur, window.__spiel.stand.jePfeiler, window.__spiel.stand.hand])).catch(() => '')); await t.foto('hinauf-fehler'); }
  await t.zu();
})();
