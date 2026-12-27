// Die zweite Etage mit Maus und Tastatur: letzter Träger am Pfeiler, die Hebebühne macht Platz, Leiter hinunter und hinauf, Etage fertig, vier Knöpfe im Aufzug, alter Spielstand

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
  const hoehe = () => s(() => window.__spiel.stand.figur.y);
  const setze = (je) => s((j) => Object.assign(window.__spiel.stand, { platziert: j.reduce((a, b) => a + b), jePfeiler: j, gesetzt: [] }), je);
  const gesehen = new Set(), meldung = async (titel) => { for (let i = 0; i < 120 && !gesehen.has(titel); i++) { gesehen.add(await seite.textContent('#meldung b')); await seite.waitForTimeout(150); } assert.ok(gesehen.has(titel), `${titel} fehlt: ${[...gesehen]}`); };
  try {
    await t.oeffne();
    await seite.click('#spielen');
    await bis(() => window.__spiel.zustand === 'spiel');
    const { GERUEST, UEBER, ebeneNr } = await import('../../src/daten/geruest.js'), { BUEHNEN, ZWEI_Y, TUER } = await import('../../src/daten/aufzug.js'), { TURM_MITTE: M } = await import('../../src/daten/baustelle.js');
    const OBEN = BUEHNEN.at(-1).y, { leiter } = GERUEST[ebeneNr(0, UEBER)];
    await s((y) => Object.assign(window.__spiel.stand, { geld: 4000, warBeimHaendler: true, kenntArbeiter: true, automatik: true, gekauft: ['transport-1', 'plan-kran', 'plan-aufzug', 'aufzug'], naechsteId: 60, aufzug: { ...window.__spiel.stand.aufzug, buehne: y } }), ZWEI_Y);
    await setze([2749, 2750, 2750, 2750]);
    const setzeEin = async (wie) => {
      await s(() => { window.__spiel.stand.hand = { art: 'traeger', menge: 1 }; });
      for (let i = 0; i < 4; i++) { await seite.waitForTimeout(80); const am = await s(() => window.__spiel.naechster().am); await geheZu(am.x, am.z, GERUEST[am.ebene].y); await seite.waitForTimeout(80); await t.blicke([am.punkt.x, am.punkt.y - 0.35, am.punkt.z]); }
      await steht('tun-text', 'Träger einsetzen');
      await wie();
      await bis(() => !window.__spiel.stand.hand);
    };

    // Der letzte Träger am Pfeiler: Die Bühne macht Platz und nimmt mit, wer darauf steht
    await geheZu(M.x - 3, M.z + 5, ZWEI_Y);
    await setzeEin(() => taste('e'));
    await steht('abschnitt', 'Gleich: zweite Etage');
    await geheZu(M.x - 1.4, M.z + 5, await s(() => window.__spiel.stand.aufzug.buehne));
    await meldung('Jetzt kommt die zweite Etage!'); await meldung('Die Hebebühne macht Platz');
    await bis((y) => window.__spiel.stand.aufzug.buehne === y && window.__spiel.stand.figur.y === y, OBEN);
    await steht('abschnitt', 'Zweite Etage, Feld 1'); await steht('abschnitt-zahl', '0 / 50'); await steht('praemie-zahl', '90');
    for (let i = 0; i < 3; i++) await steht(`anderer-rest-${i}`, 'Noch 50 zur Prämie');

    // Nur mit W zur Leiter, hinunter und wieder hinauf
    await s(() => { window.__spiel.stand.hand = { art: 'traeger', menge: 1 }; });
    await steht('ziel', 'Steig die Leiter hinunter zum ersten Pfeiler');
    await laufe([leiter.kopf[0], OBEN, leiter.kopf[1]], ([x, z]) => Math.hypot(window.__spiel.stand.figur.x - x, window.__spiel.stand.figur.z - z) < 0.15, leiter.kopf);
    await t.foto('zweite-leiter');
    await laufe([leiter.fuss[0], ZWEI_Y, leiter.fuss[1]], (y) => window.__spiel.stand.figur.y === y, ZWEI_Y);
    await laufe([leiter.kopf[0], OBEN, leiter.kopf[1]], (y) => window.__spiel.stand.figur.y === y, OBEN);

    // Einsetzen mit der Maus und mit der Taste, dann die letzten Träger
    await geheZu(leiter.fuss[0], leiter.fuss[1], ZWEI_Y);
    await setzeEin(() => seite.mouse.click(593, 370));
    await steht('traeger', '2.751 / 2.852');
    await setze([2820, 2800, 2852, 2790]);
    await geheZu(M.x - 2.9, M.z + 5.2, ZWEI_Y); await t.blicke([M.x, ZWEI_Y - 0.6, M.z + 5.2]);
    await t.foto('zweite-bau');
    await setze([2852, 2852, 2852, 2851]);
    await geheZu(M.x + 2.9, M.z - 5.2, ZWEI_Y);
    await setzeEin(() => taste('e'));
    await meldung('Die zweite Etage steht!');
    await steht('abschnitt', 'Alle Abschnitte'); await steht('ziel', 'Die zweite Etage steht! Bald geht es weiter hinauf.');
    await seite.waitForTimeout(400);

    // Quer über die fertige Etage zum Aufzug und hinein. Vier Knöpfe, mit Taste, Maus und Stift
    await geheZu(M.x, M.z + 6.5, ZWEI_Y);
    await laufe([M.x, ZWEI_Y + 0.8, M.z], (z) => window.__spiel.stand.figur.z < z, TUER.z);
    await bis(() => window.__spiel.stand.aufzug.nach === 'zwei' && !window.__spiel.stand.aufzug.v);
    await laufe([M.x, ZWEI_Y + 0.8, M.z], (z) => window.__spiel.stand.figur.z < z, M.z + 0.6);
    for (const [i, name] of ['Boden', 'Erste Etage', 'Zweite Etage', 'Hebebühne'].entries()) assert.equal(await seite.textContent(`#halt${i + 1} b`), name);
    assert.ok(await seite.isVisible('#halt4'));
    await t.foto('zweite-kabine');
    await taste('4'); await bis((y) => window.__spiel.stand.figur.y === y, OBEN);
    await taste('3'); await bis((y) => window.__spiel.stand.figur.y === y, ZWEI_Y);
    const o = await seite.locator('#halt4').boundingBox(); await seite.mouse.click(o.x + o.width / 2, o.y + o.height / 2);
    await bis((y) => window.__spiel.stand.figur.y === y, OBEN);
    // Den Knopf an der Wand anschauen und E drücken: der dritte von unten
    const knopf = await s(() => { const k = window.__spiel.stationen().find((x) => x.schluessel === 'knopf-zwei'); return [k.x, k.y + k.h / 2, k.z]; });
    await t.blicke(knopf); await steht('tun-text', 'Fahr zur zweiten Etage'); await taste('e');
    await bis((y) => window.__spiel.stand.figur.y === y, ZWEI_Y);
    assert.equal(await hoehe(), ZWEI_Y);

    // Ein Spielstand von v0.45.0, in dem alle vier Pfeiler stehen: Meldung, und die Bühne fährt von selbst hinauf
    await geheZu(M.x - 2.6, M.z + 5.2, ZWEI_Y);
    await setze([2750, 2750, 2750, 2750]);
    await s((y) => { Object.assign(window.__spiel.stand.aufzug, { buehne: y, nach: 'boden', y: 0.1 }); }, ZWEI_Y);
    await taste('Escape'); await bis(() => window.__spiel.zustand === 'pause');
    await seite.waitForTimeout(200);
    await seite.addInitScript((y) => { const k = 'eiffelturm-spielstand', x = JSON.parse(localStorage.getItem(k)); if (sessionStorage.war) return; sessionStorage.war = 1; x.fassung = 27; x.aufzug.buehne = y; localStorage.setItem(k, JSON.stringify(x)); }, ZWEI_Y);
    await t.oeffne();
    gesehen.clear();
    await seite.click('#spielen');
    await meldung('Am Turm geht es weiter!');
    await bis((y) => window.__spiel.stand.aufzug.buehne === y, OBEN);
    await steht('abschnitt', 'Zweite Etage, Feld 1');
    assert.equal(await hoehe(), ZWEI_Y, 'wer auf dem Steg steht, bleibt dort');
    assert.deepEqual(t.fehler, []);
    console.log('ok: Zweite Etage, Hebebühne macht Platz, Leiter hinauf und hinunter, vier Knöpfe im Aufzug und alter Spielstand');
  } catch (e) { process.exitCode = 1; console.error('FEHLGESCHLAGEN: Zweite Etage', e, await s(() => JSON.stringify([document.getElementById('tun-text').textContent, document.getElementById('ziel').textContent, document.getElementById('abschnitt').textContent, window.__spiel.stand.figur, window.__spiel.stand.jePfeiler, window.__spiel.stand.aufzug, window.__spiel.stand.hand])).catch(() => '')); await t.foto('zweite-fehler').catch(() => {}); }
  await t.zu();
})();
