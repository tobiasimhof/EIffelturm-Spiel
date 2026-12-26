// Das Wasserrad mit Taste, Maus und Stift: Band auf der Etage, Sammelstation auf der Hebebühne, Band dorthin, Träger nehmen, mitfahren, laden und ein alter Spielstand

const assert = require('node:assert/strict');
const { starte } = require('./hilfe.cjs');

(async () => {
  const t = await starte({ breite: 1186, hoehe: 741, hasTouch: true });
  const { seite } = t, s = (f, x) => seite.evaluate(f, x);
  const bis = (f, x = null) => seite.waitForFunction(f, x, { timeout: 15000, polling: 30 });
  const steht = async (id, text) => { await seite.waitForTimeout(150); return bis(([a, b]) => { const o = document.getElementById(a); return !o.closest('[hidden]') && o.textContent === b; }, [id, text]); };
  const passt = async (muster) => { await seite.waitForTimeout(150); return bis((m) => new RegExp(m).test(document.getElementById('tun-text').textContent), muster); };
  const geheZu = async (x, z, y) => { await s((p) => { Object.assign(window.__spiel.stand.figur, p); delete window.__spiel.stand.figur.luft; }, { x, z, y }); await seite.waitForTimeout(150); };
  const taste = (k) => seite.keyboard.press(k, { delay: 40 });
  const meldung = async (titel) => { const da = new Set(); for (let i = 0; i < 90 && !da.has(titel); i++) { da.add(await seite.textContent('#meldung b')); await seite.waitForTimeout(200); } assert.ok(da.has(titel), `${titel} fehlt: ${[...da]}`); };
  const cdp = await t.kontext.newCDPSession(seite);
  const stift = (type, x, y) => cdp.send('Input.dispatchMouseEvent', { type, x, y, pointerType: 'pen', button: 'left', buttons: type === 'mouseReleased' ? 0 : 1, clickCount: type === 'mouseMoved' ? 0 : 1 });
  const imBild = (p) => s((o) => { const k = window.__spiel.kamera.kamera, v = k.position.clone().set(...o).project(k); return [((v.x + 1) / 2) * innerWidth, ((1 - v.y) / 2) * innerHeight]; }, p);
  try {
    const { BUEHNEN, ETAGE_Y: E } = await import('../../src/daten/aufzug.js'), { TURM_MITTE: M } = await import('../../src/daten/baustelle.js'), { oben, haenge } = await import('../oben.js');
    const O = BUEHNEN[0].y, spiel = oben(10), am = haenge(spiel, 0, 10);
    spiel.lager = [{ id: spiel.naechsteId++, art: 'sammel', traeger: 0 }];
    const { ereignisse, figur, ...rest } = JSON.parse(JSON.stringify(spiel));
    await t.oeffne(); await seite.click('#spielen');
    await bis(() => window.__spiel.zustand === 'spiel');
    await s((x) => { Object.assign(window.__spiel.stand, x); window.__spiel.stand.umbau += 9; }, { ...rest, geld: 500 });

    // Auf der ersten Etage: Das Spiel sagt, was zu tun ist. Mit der Taste geht das Band in zwei Zügen bis zum Wasserrad
    await geheZu(12.6, -17, E);
    await steht('band-text', 'Förderband');
    await bis(() => /Zieh ein Band von einer Sammelstation am Steg zum Wasserrad/.test(document.body.textContent));
    await taste('b'); await bis(() => !!window.__spiel.stand.bandbau);
    assert.ok(await s(() => document.getElementById('wahl').hidden), 'oben gibt es keine Gießrinne');
    await t.blicke([am.x, E, am.z - 0.6]); await steht('tun-text', 'Hier an der Sammelstation anfangen');
    await seite.keyboard.down('e'); await bis(() => !!window.__spiel.stand.bandbau?.von);
    await t.blicke([13.35, E, -20]); await passt('^Bis hier: kostet \\d+'); await seite.keyboard.up('e');
    await bis(() => window.__spiel.stand.baender.length === 1);
    await geheZu(14.8, -23.4, E); await t.blicke([M.x - 1.25, E, M.z - 0.25]);
    await passt('^Bis zum Wasserrad: kostet \\d+'); await t.foto('rad-band'); await taste('e');
    await bis(() => !window.__spiel.stand.bandbau);
    // Fertig: Die Träger fahren zum Rad und mit der Kette bis zur Hebebühne
    await s(() => { window.__spiel.tempo = 4; });
    await bis(() => window.__spiel.stand.aufzug.kette.length > 0);
    await bis(() => window.__spiel.stand.aufzug.oben.traeger === 10);
    await s(() => { window.__spiel.tempo = 1; });

    // Oben: Sammelstation mit der Maus hinstellen. Neben der Fläche geht es nicht
    await geheZu(M.x + 1.6, M.z + 3, O); await t.blicke([M.x + 3.2, O, M.z + 6]);
    await steht('umstellen-text', 'Sammelstation aufstellen'); await taste('q');
    await bis(() => !!window.__spiel.stand.bau); await seite.waitForTimeout(200);
    assert.ok(!/^Hier hinstellen/.test(await seite.textContent('#tun-text')), await seite.textContent('#tun-text'));
    await t.blicke([M.x + 1.2, O, M.z + 5.6]); await passt('^Hier hinstellen \\(für den zweiten Pfeiler\\)');
    await seite.mouse.click(593, 370);
    await bis(() => !window.__spiel.stand.bau && window.__spiel.stand.bauten.some((b) => b.boden === 'buehne'));
    const st = await s(() => window.__spiel.stand.bauten.find((b) => b.boden === 'buehne'));
    assert.equal(st.y, O);

    // Band dorthin mit dem Stift, in einem Zug vom Wasserrad zur Station
    await geheZu(M.x + 6.4, M.z + 2.7, O); await t.blicke([M.x + 1.5, O, M.z + 2.7]);
    await s(() => document.exitPointerLock()); await seite.waitForTimeout(200);
    if (await s(() => window.__spiel.zustand) !== 'spiel') await seite.locator('#weiter').tap();
    await bis(() => window.__spiel.zustand === 'spiel');
    await taste('b'); await bis(() => !!window.__spiel.stand.bandbau); await seite.waitForTimeout(150);
    const von = await imBild([M.x + 1.25, O, M.z - 0.25]), nach = await imBild([st.x, O + 0.1, st.z - 0.3]);
    await stift('mousePressed', ...von); await bis(() => !!window.__spiel.stand.bandbau?.von);
    for (let i = 1; i <= 8; i++) { await stift('mouseMoved', von[0] + (nach[0] - von[0]) * i / 8, von[1] + (nach[1] - von[1]) * i / 8); await seite.waitForTimeout(40); }
    await passt('^Bis zur Sammelstation: kostet \\d+'); await t.foto('rad-stift');
    await stift('mouseReleased', ...nach);
    await bis(() => window.__spiel.stand.baender.length === 2 && !window.__spiel.stand.bandbau);
    await s(() => { window.__spiel.tempo = 4; });
    await bis(() => window.__spiel.stand.bauten.find((b) => b.boden === 'buehne').traeger >= 6);
    await s(() => { window.__spiel.tempo = 1; });

    // Träger aus der Station nehmen, dann steigt die Bühne: Station, Bänder und man selbst fahren mit
    await geheZu(st.x, st.z - 1.1, O); await t.blicke(`baute-${st.id}`); await passt('nehmen'); await taste('e');
    await bis(() => window.__spiel.stand.hand?.art === 'traeger');
    await s((n) => Object.assign(window.__spiel.stand, { platziert: 4 * n, jePfeiler: [n, n, n, n], gesetzt: [] }), BUEHNEN[1].ab);
    await meldung('Die Hebebühne steigt auf Ebene 12');
    await bis((h) => { const x = window.__spiel.stand; return x.aufzug.buehne === h && x.figur.y === h && x.bauten.find((b) => b.boden).y === h; }, BUEHNEN[1].y);
    await t.foto('rad-mitgefahren');
    assert.deepEqual(await s(() => { const b = window.__spiel.stand.bauten.find((x) => x.boden); return [b.x, b.z]; }), [st.x, st.z]);

    // Neu laden: alles noch da. Danach ein Stand aus der Zeit vor dem Wasserrad
    const vorher = await s(() => window.__spiel.stand.baender.map((b) => b.zellen));
    await taste('Escape'); await bis(() => window.__spiel.zustand === 'pause'); await seite.waitForTimeout(200);
    await t.oeffne(); await seite.click('#spielen');
    await bis(() => window.__spiel.zustand === 'spiel');
    assert.deepEqual(await s(() => window.__spiel.stand.baender.map((b) => b.zellen)), vorher);
    assert.equal(await s(() => window.__spiel.stand.bauten.filter((b) => b.boden === 'buehne').length), 1);

    // Ein Band oben wieder aufheben: Das Geld kommt zurück
    await geheZu(M.x + 2.7, M.z + 0.2, BUEHNEN[1].y); const mitte = vorher[1][3], geld = await s(() => window.__spiel.stand.geld);
    await t.blicke([mitte[0], BUEHNEN[1].y + 0.13, mitte[1]]); await bis(() => /^Band ab hier aufheben|^Förderband aufheben/.test(document.getElementById('umstellen-text').textContent));
    await taste('q'); await bis((n) => window.__spiel.stand.baender[1]?.zellen.length !== n, vorher[1].length);
    assert.ok(await s(() => window.__spiel.stand.geld) > geld);
    await taste('Escape'); await bis(() => window.__spiel.zustand === 'pause'); await seite.waitForTimeout(200);
    await seite.addInitScript(() => { const k = 'eiffelturm-spielstand', x = JSON.parse(localStorage.getItem(k)); x.fassung = 22; localStorage.setItem(k, JSON.stringify(x)); });
    await t.oeffne(); await seite.click('#spielen');
    await meldung('Neu in deinem Aufzug');
    assert.deepEqual(t.fehler, []);
    console.log('ok: Wasserrad, Bänder und Sammelstation oben im Turm mit Taste, Maus und Stift');
  } catch (e) { process.exitCode = 1; console.error('FEHLGESCHLAGEN: Wasserrad', e, await s(() => JSON.stringify([document.getElementById('tun-text').textContent, document.getElementById('umstellen-text').textContent, window.__spiel.zustand, window.__spiel.stand.bandbau, window.__spiel.stand.aufzug, window.__spiel.stand.figur])).catch(() => ''), t.fehler); await t.foto('rad-fehler').catch(() => {}); }
  await t.zu();
})();
