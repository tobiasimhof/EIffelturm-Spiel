// Die Spitze mit Maus und Tastatur: Die Hebebühne wird abgebaut, Träger aus dem Trog, die Treppe ohne Zaun und die Leiter hinauf, der letzte Träger, die Fahne, laden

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
  const setze = (je) => s((j) => Object.assign(window.__spiel.stand, { platziert: j.reduce((a, b) => a + b), jePfeiler: j, gesetzt: [] }), je);
  const gesehen = new Set(), meldung = async (titel) => { for (let i = 0; i < 120 && !gesehen.has(titel); i++) { gesehen.add(await seite.textContent('#meldung b')); await seite.waitForTimeout(150); } assert.ok(gesehen.has(titel), `${titel} fehlt: ${[...gesehen]}`); };
  try {
    await t.oeffne();
    await seite.click('#spielen');
    await bis(() => window.__spiel.zustand === 'spiel');
    const { TURM_MITTE: M } = await import('../../src/daten/baustelle.js'), { STOCK } = await import('../../src/daten/spitze.js'), { SCHAFT, SCHRITTE, SPITZE, SPITZE_AB } = await import('../../src/daten/turm.js'), { RUNDGANG, TUER } = await import('../../src/daten/aufzug.js');
    const Y = SPITZE.y, voll = (k) => SPITZE_AB + SCHRITTE[5].ebenen[k - 1];
    const setzeEin = async (wie) => {
      await s(() => { window.__spiel.stand.hand = { art: 'traeger', menge: 1 }; });
      for (let i = 0; i < 4; i++) { await seite.waitForTimeout(80); const { x, z, stock } = await s(() => window.__spiel.naechster().am); await geheZu(x, z, stock === undefined ? SCHAFT.y(21) : Y + STOCK[stock].h); await seite.waitForTimeout(80); const p = await s(() => window.__spiel.naechster().am.punkt); await t.blicke([p.x, p.y - 0.35, p.z]); }
      await steht('tun-text', 'Träger einsetzen');
      await wie();
      await bis(() => !window.__spiel.stand.hand);
    };

    // Auf der Hebebühne steht noch eine Sammelstation mit einem Monteur. Das letzte Stück der dritten Etage setzt man vom Rundgang aus ein
    await s((y) => {
      const g = window.__spiel.stand;
      Object.assign(g, { geld: 0, warBeimHaendler: true, kenntArbeiter: true, automatik: true, mitArbeitern: true, staerke: { stufe: 5, xp: 0 }, gekauft: ['transport-1', 'plan-kran', 'plan-aufzug', 'aufzug'], naechsteId: 60, aufzug: { ...g.aufzug, buehne: y } });
      g.bauten.push({ id: 40, art: 'sammel', x: 19.8, z: -19.4, dreh: 0, traeger: 23, boden: 'buehne', y }); g.umbau++;
      g.arbeiter = [{ id: 41, beruf: 'monteur', selten: 'standard', stufe: 1, name: 'Luc', bart: true, platz: 'baute-40', lernt: null, zurueck: null, streik: 'an' }];
    }, Y);
    await setze([voll(1), voll(1) - 5, voll(1), voll(1)]);
    await geheZu(M.x + RUNDGANG[21].innen + 0.5, M.z + 1, SCHAFT.y(21));
    await steht('abschnitt', 'Dritte Etage');
    await setzeEin(() => taste('e'));
    await meldung('Die dritte Etage steht!');
    assert.deepEqual(await s(() => { const g = window.__spiel.stand; return [g.figur.y, g.aufzug.abgebaut, g.lager.filter((b) => b.art === 'sammel').length, g.aufzug.oben.traeger, g.arbeiter[0].platz]; }), [Y, true, 1, 23, null]);
    await steht('abschnitt', 'Kuppel, unterer Teil');
    await steht('spitze-zahl', 'noch 70 Stücke');
    await t.foto('spitze-etage');

    // Träger aus dem Trog, mit der Taste, dann einsetzen mit der Maus
    await steht('ziel', 'Du baust selbst: Nimm Träger am Wasserrad');
    await geheZu(M.x - 1.45, M.z - 0.5, Y); await t.blicke([M.x, Y + 0.3, M.z - 0.5]);
    await steht('tun-text', '5 von 23 Trägern nehmen'); await taste('e'); await bis(() => window.__spiel.stand.hand?.menge === 5);
    await setzeEin(() => seite.mouse.click(593, 370));

    // Der Aufzug hält jetzt hier: hinunter und mit Taste 4 wieder herauf
    await geheZu(M.x, M.z + 2.6, Y);
    await laufe([M.x, Y + 0.8, M.z], (z) => window.__spiel.stand.figur.z < z, TUER.z);
    await bis(() => window.__spiel.stand.aufzug.nach === 'drei' && !window.__spiel.stand.aufzug.v);
    await laufe([M.x, Y + 0.8, M.z], (z) => window.__spiel.stand.figur.z < z, M.z + 0.6);
    assert.equal(await seite.textContent('#halt4 b'), 'Dritte Etage');
    await taste('3'); await bis((y) => window.__spiel.stand.figur.y < y, Y - 5); await taste('4'); await bis((y) => window.__spiel.stand.figur.y === y, Y);

    // Die Treppe ohne Zaun: nur mit W hinauf, erst die eine, dann die andere, dann die Leiter
    await setze([voll(4), voll(4), voll(4), voll(4)]);
    const hinauf = async (k, i = 1) => { const p = STOCK[k].weg; await geheZu(p[0].x, p[0].z, p[0].y); await laufe([p[i].x, p[0].y + 0.8, p[i].z], (y) => window.__spiel.stand.figur.y === y, Y + STOCK[k].h); };
    await hinauf(1); await t.foto('spitze-treppe'); await hinauf(2); await hinauf(3);
    await s(() => { window.__spiel.stand.hand = { art: 'traeger', menge: 5 }; });
    await steht('abschnitt', 'Fahnenmast'); await steht('ziel', 'Setz den Fahnenmast ein: Schau auf die weiße Stelle');
    // Wer oben ist und nichts mehr hat, wird wieder hinuntergeschickt
    await s(() => { window.__spiel.stand.hand = null; }); await steht('ziel', 'Du baust selbst: Nimm Träger am Wasserrad');
    assert.equal(await s(() => window.__spiel.naechster().am.hinauf), -1);

    // Vor dem Fahnenmast speichern und neu laden: Früher kam hier jedes Mal eine Fehlermeldung
    await taste('Escape'); await bis(() => window.__spiel.zustand === 'pause'); await seite.waitForTimeout(200);
    await t.oeffne(); await seite.click('#spielen'); await bis(() => window.__spiel.zustand === 'spiel');
    await steht('abschnitt', 'Fahnenmast'); await seite.waitForTimeout(500);
    assert.deepEqual([await s(() => document.getElementById('fehler')?.textContent ?? null), t.fehler], [null, []]);

    // Der allerletzte Träger. Die Fahne steigt
    await setze([voll(4) + 25, voll(4), voll(4), voll(4)]);
    await steht('spitze-zahl', 'das letzte Stück');
    await setzeEin(() => taste('e'));
    await meldung('Der Eiffelturm steht!');
    await steht('traeger', '18.038 / 18.038'); await steht('pfeiler', 'Der ganze Turm:'); assert.ok(await seite.isHidden('#spitze-rest')); await steht('ziel', 'Der Eiffelturm steht! Genieß die Aussicht.');
    await t.foto('spitze-fahne');
    await taste('Escape'); await bis(() => window.__spiel.zustand === 'pause'); await seite.waitForTimeout(200);
    const oben = await s(() => window.__spiel.stand.figur.y);
    await t.oeffne(); await seite.click('#spielen'); await bis(() => window.__spiel.zustand === 'spiel');
    assert.deepEqual(await s(() => [window.__spiel.stand.platziert, window.__spiel.stand.figur.y, window.__spiel.stand.aufzug.abgebaut]), [18038, oben, true]);
    assert.deepEqual(t.fehler, []);
    console.log('ok: Spitze, Hebebühne abgebaut, Träger aus dem Trog, Aufzug zur dritten Etage, Treppe ohne Zaun, Leiter, letzter Träger, Fahne und Laden');
  } catch (e) { process.exitCode = 1; console.error('FEHLGESCHLAGEN: Spitze', e, t.fehler, await s(() => JSON.stringify([document.getElementById('tun-text').textContent, document.getElementById('info').textContent, document.getElementById('ziel').textContent, document.getElementById('abschnitt').textContent, window.__spiel.stand.figur, window.__spiel.stand.jePfeiler, window.__spiel.stand.aufzug.nach, window.__spiel.stand.hand])).catch(() => '')); await t.foto('spitze-fehler').catch(() => {}); }
  await t.zu();
})();
