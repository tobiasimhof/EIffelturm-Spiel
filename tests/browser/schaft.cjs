// Der Schaft mit Maus und Tastatur: Stücke aus fünf Trägern, Leiter hinunter und hinauf, die Hebebühne steigt samt Rundgang, Sprung hinauf, alter Spielstand, fertig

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
  // Träger und Bühne auf einmal, sonst fährt sie dazwischen wieder los
  const setze = (je, buehne = null) => s(([j, y]) => { Object.assign(window.__spiel.stand, { platziert: j.reduce((a, b) => a + b), jePfeiler: j, gesetzt: [] }); if (y) window.__spiel.stand.aufzug.buehne = y; }, [je, buehne]);
  const gesehen = new Set(), meldung = async (titel) => { for (let i = 0; i < 120 && !gesehen.has(titel); i++) { gesehen.add(await seite.textContent('#meldung b')); await seite.waitForTimeout(150); } assert.ok(gesehen.has(titel), `${titel} fehlt: ${[...gesehen]}`); };
  try {
    await t.oeffne();
    await seite.click('#spielen');
    await bis(() => window.__spiel.zustand === 'spiel');
    const { GERUEST, UEBER, ebeneNr } = await import('../../src/daten/geruest.js'), { BUEHNEN, RUNDGANG, ZWEI_Y } = await import('../../src/daten/aufzug.js'), { TURM_MITTE: M } = await import('../../src/daten/baustelle.js'), { SCHAFT, SCHAFT_AB, SCHRITTE } = await import('../../src/daten/turm.js');
    const voll = (k) => SCHAFT_AB + (k ? SCHRITTE[4].ebenen[k - 1] : 0), hoch = (k) => SCHAFT.y(k + 1);
    // Stellt einen an die nächste Stelle und schaut dorthin
    const setzeEin = async (wie, menge = 5) => {
      await s((n) => { window.__spiel.stand.hand = { art: 'traeger', menge: n }; }, menge);
      for (let i = 0; i < 4; i++) { await seite.waitForTimeout(80); const am = await s(() => window.__spiel.naechster().am); await geheZu(am.x, am.z, GERUEST[am.ebene].y); await seite.waitForTimeout(80); const p = await s(() => window.__spiel.naechster().am.punkt); await t.blicke([p.x, p.y - 0.35, p.z]); }
      await steht('tun-text', menge > 5 ? `Stück aus 5 Trägern einsetzen (du hast ${menge})` : 'Stück aus 5 Trägern einsetzen');
      await wie();
      await bis((n) => (window.__spiel.stand.hand?.menge ?? 0) === n, menge - 5);
    };

    // Der letzte Träger der zweiten Etage, dann das erste Stück
    await s((y) => Object.assign(window.__spiel.stand, { geld: 0, warBeimHaendler: true, kenntArbeiter: true, automatik: true, mitArbeitern: true, staerke: { stufe: 7, xp: 0 }, gekauft: ['transport-1', 'plan-kran', 'plan-aufzug', 'aufzug'], naechsteId: 60, aufzug: { ...window.__spiel.stand.aufzug, buehne: y } }), hoch(0));
    await setze([2851, 2852, 2852, 2852]);
    await s(() => { window.__spiel.stand.hand = { art: 'traeger', menge: 1 }; });
    for (let i = 0; i < 3; i++) { await seite.waitForTimeout(80); const am = await s(() => window.__spiel.naechster().am); await geheZu(am.x, am.z, GERUEST[am.ebene].y); await seite.waitForTimeout(80); await t.blicke([am.punkt.x, am.punkt.y - 0.35, am.punkt.z]); }
    await steht('tun-text', 'Träger einsetzen'); await taste('e');
    await meldung('Die zweite Etage steht!');
    await steht('abschnitt', 'Schaft, Stück 1 von 22'); await steht('abschnitt-zahl', '0 / 90'); await steht('traeger', '0 / 1.500');
    await s(() => { window.__spiel.stand.geld = 0; });
    await setzeEin(() => taste('e'), 7);
    assert.equal(await s(() => window.__spiel.stand.geld), 5, 'fünf Träger, fünf Geld');
    // Mit zweien geht es nicht: Das Spiel sagt, wie viele fehlen
    await steht('info', 'Hier braucht es 5 Träger auf einmal. Hol noch 3 dazu');
    await setzeEin(() => seite.mouse.click(593, 370));
    await t.foto('schaft-anfang');

    // Auf dem Rundgang: das letzte Stück dieser Ebene, und alles steigt samt Figur
    const k = 3, letzter = await s(() => window.__spiel.stand.jePfeiler.length) - 1;
    await setze([0, 1, 2, 3].map((p) => voll(k + 1) - (p === letzter ? 5 : 0)), hoch(k));
    await steht('buehne-bereit', '3 von 4'); await steht('buehne-pfeiler', 'Ecke 4');
    await geheZu(M.x + RUNDGANG[k].innen + 0.5, M.z - 2, SCHAFT.y(k));
    await setzeEin(() => taste('e'));
    await meldung(`Schaft, Stück ${k + 1} von 22: fertig!`); await meldung(`Die Hebebühne steigt: noch ${21 - k} Stücke`);
    await bis((y) => window.__spiel.stand.aufzug.buehne === y, hoch(k + 1));
    assert.equal(await hoehe(), SCHAFT.y(k + 1), 'der Rundgang nimmt einen mit');
    await steht('abschnitt', `Schaft, Stück ${k + 2} von 22`);
    await t.foto('schaft-rundgang');

    // Nur mit W zur Leiter und hinauf, auch wenn man etwas danebenzielt, und wieder hinunter
    const l = GERUEST[ebeneNr(3, UEBER + k + 1)].leitern[0], [rx, rz] = l.richtung, ring = SCHAFT.y(k + 1), oben = hoch(k + 1);
    await geheZu(l.fuss[0] + rz * 0.4, l.fuss[1] + rx * 0.4, ring);
    await laufe([l.fuss[0] + rz * 0.4 + rx * 4, ring + 1, l.fuss[1] + rx * 0.4 + rz * 4], (y) => window.__spiel.stand.figur.y === y, oben);
    await s(() => { window.__spiel.stand.hand = { art: 'traeger', menge: 5 }; });
    await steht('ziel', 'Steig eine Leiter hinunter auf den Rundgang');
    await geheZu(...l.kopf, oben);
    await laufe([l.fuss[0], ring, l.fuss[1]], (y) => window.__spiel.stand.figur.y === y, ring);
    // Mit voller Sprungkraft neben der Leiter hinauf
    await s(() => { window.__spiel.stand.sprung.stufe = 10; window.__spiel.stand.hand = null; });
    const an = RUNDGANG[k + 1].innen + 0.45, g = BUEHNEN.at(-1).halb;
    await geheZu(M.x - g - 0.5, M.z + an, ring); await t.blicke([M.x, oben + 1, M.z + an]);
    await seite.keyboard.press('Space', { delay: 40 }); await bis((y) => window.__spiel.stand.figur.y > y, ring + 1.9);
    await seite.keyboard.down('w'); await seite.waitForTimeout(450); await seite.keyboard.up('w');
    await bis((y) => window.__spiel.stand.figur.y === y && !window.__spiel.stand.figur.luft, oben);

    // Speichern und laden, mitten im Schaft
    await taste('Escape'); await bis(() => window.__spiel.zustand === 'pause'); await seite.waitForTimeout(200);
    const vorher = await s(() => JSON.stringify([window.__spiel.stand.jePfeiler, window.__spiel.stand.aufzug.buehne, window.__spiel.stand.figur.y]));
    await t.oeffne(); await seite.click('#spielen'); await bis(() => window.__spiel.zustand === 'spiel');
    assert.equal(await s(() => JSON.stringify([window.__spiel.stand.jePfeiler, window.__spiel.stand.aufzug.buehne, window.__spiel.stand.figur.y])), vorher);

    // Das allerletzte Stück ganz oben
    await setze([0, 1, 2, 3].map((p) => voll(22) - (p === 0 ? 5 : 0)), hoch(21));
    await geheZu(M.x - RUNDGANG[21].innen - 0.5, M.z + 1, SCHAFT.y(21));
    await setzeEin(() => taste('e'));
    await meldung('Der Schaft steht!');
    await steht('abschnitt', 'Alle Abschnitte'); await steht('ziel', 'Der Schaft steht! Die Spitze kommt mit der nächsten Version.');
    await t.foto('schaft-fertig');

    // Ein Spielstand von v0.46.0 mit fertiger zweiter Etage: Meldung, und es geht gleich weiter
    await setze([2852, 2852, 2852, 2852], hoch(0));
    await s(() => { Object.assign(window.__spiel.stand.aufzug, { nach: 'boden', y: 0.1 }); });
    await geheZu(M.x - 2.6, M.z + 5.2, ZWEI_Y);
    await taste('Escape'); await bis(() => window.__spiel.zustand === 'pause'); await seite.waitForTimeout(200);
    await seite.addInitScript(() => { const id = 'eiffelturm-spielstand', x = JSON.parse(localStorage.getItem(id)); if (sessionStorage.war) return; sessionStorage.war = 1; x.fassung = 28; localStorage.setItem(id, JSON.stringify(x)); });
    await t.oeffne(); gesehen.clear(); await seite.click('#spielen');
    await meldung('Am Turm geht es weiter!'); await steht('abschnitt', 'Schaft, Stück 1 von 22');
    assert.deepEqual(t.fehler, []);
    console.log('ok: Schaft, Stücke aus fünf Trägern, Hebebühne und Rundgang steigen, Leiter, Sprung hinauf, speichern und laden, fertig und alter Spielstand');
  } catch (e) { process.exitCode = 1; console.error('FEHLGESCHLAGEN: Schaft', e, t.fehler, await s(() => JSON.stringify([document.getElementById('tun-text').textContent, document.getElementById('info').textContent, document.getElementById('ziel').textContent, document.getElementById('abschnitt').textContent, window.__spiel.stand.figur, window.__spiel.stand.jePfeiler, window.__spiel.stand.aufzug.buehne, window.__spiel.stand.hand])).catch(() => '')); await t.foto('schaft-fehler').catch(() => {}); }
  await t.zu();
})();
