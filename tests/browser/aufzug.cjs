// Der Aufzug mit Taste, Maus und Stift: Bauplan und Aufzug kaufen, belegter Platz, hinauffahren, Hebebühne, zurück und alter Spielstand

const assert = require('node:assert/strict');
const { starte } = require('./hilfe.cjs');

(async () => {
  const t = await starte({ breite: 1186, hoehe: 741, hasTouch: true });
  const { seite } = t, s = (f, x) => seite.evaluate(f, x);
  const bis = (f, x = null) => seite.waitForFunction(f, x, { timeout: 9000, polling: 30 });
  const steht = async (id, text) => { await seite.waitForTimeout(150); return bis(([a, b]) => { const o = document.getElementById(a); return !o.closest('[hidden]') && o.textContent === b; }, [id, text]); };
  const geheZu = (x, z, y = 0) => s((p) => { Object.assign(window.__spiel.stand.figur, p); delete window.__spiel.stand.figur.luft; }, { x, z, y });
  const taste = (k) => seite.keyboard.press(k, { delay: 40 });
  const laufe = async (hin, f, x) => { await t.blicke(hin); await seite.keyboard.down('w'); try { await bis(f, x); } finally { await seite.keyboard.up('w'); } };
  const setze = (n) => s((j) => Object.assign(window.__spiel.stand, { platziert: j.reduce((a, b) => a + b), jePfeiler: j, gesetzt: [] }), Array.isArray(n) ? n : [n, n, n, n]);
  const meldung = async (titel) => { const da = new Set(); for (let i = 0; i < 90 && !da.has(titel); i++) { da.add(await seite.textContent('#meldung b')); await seite.waitForTimeout(200); } assert.ok(da.has(titel), `${titel} fehlt: ${[...da]}`); };
  const haendler = async (id) => { await geheZu(...{ werkzeuge: [6.4, 0.4], upgrades: [9.2, 0.6] }[id]); await t.blicke(id); await steht('tun-text', 'Ansehen, was es gibt'); await taste('e'); await bis(() => window.__spiel.zustand === 'handel'); };
  const hoehe = (y) => bis((h) => { const { figur, aufzug } = window.__spiel.stand; return Math.abs(figur.y - h) < 0.01 && Math.abs(aufzug.y - h) < 0.01; }, y);
  const tippe = async (x, y) => { await seite.touchscreen.tap(x, y); };
  try {
    const { ETAGE_Y, BUEHNEN } = await import('../../src/daten/aufzug.js'), { TURM_MITTE: M } = await import('../../src/daten/baustelle.js'), { GERUEST, ebeneNr } = await import('../../src/daten/geruest.js');
    await t.oeffne();
    await seite.click('#spielen');
    await bis(() => window.__spiel.zustand === 'spiel');
    await s(() => Object.assign(window.__spiel.stand, { geld: 4000, warBeimHaendler: true, kenntArbeiter: true, automatik: true, gekauft: ['transport-1', 'plan-kran'], naechsteId: 60 }));

    // Solange die Etage nicht ganz steht, ist der Bauplan zu. Danach kauft man ihn
    await setze([1750, 1750, 1749, 1750]);
    await haendler('upgrades');
    await seite.click('[data-seite="turm"]'); await seite.click('[data-ware="plan-aufzug"]');
    assert.equal((await seite.textContent('#kaufen-nicht')).trim(), 'Öffnet sich, sobald die erste Etage ganz steht.');
    await taste('Escape'); await bis(() => window.__spiel.zustand === 'spiel');
    await setze(1750);
    await haendler('upgrades');
    await seite.click('[data-seite="turm"]'); await seite.click('[data-ware="plan-aufzug"]');
    await steht('kaufen-preis', '500');
    await t.foto('aufzug-bauplan');
    await seite.click('#kaufen');
    await bis(() => window.__spiel.stand.gekauft.includes('plan-aufzug'));
    await taste('Escape'); await bis(() => window.__spiel.zustand === 'spiel');

    // In der Mitte steht noch etwas: Der Händler sagt es, und nichts wird von selbst weggeräumt
    await s(([x, z]) => { window.__spiel.stand.bauten.push({ id: 50, art: 'sammel', x, z: z + 1, dreh: 0, traeger: 3 }); window.__spiel.stand.umbau++; }, [M.x, M.z]);
    await haendler('werkzeuge');
    await seite.click('[data-ware="aufzug"]');
    assert.match(await seite.textContent('#kaufen-nicht'), /Sein Platz ist noch belegt/);
    await taste('Escape'); await bis(() => window.__spiel.zustand === 'spiel');
    await geheZu(M.x, M.z + 2.1);
    await t.blicke([M.x, 0.3, M.z + 1]);
    await t.foto('aufzug-belegt');
    await steht('umstellen-text', 'Sammelstation umstellen'); await taste('q');
    await bis(() => !!window.__spiel.stand.bau); await t.blicke([M.x, 0, M.z + 1.4]);
    await steht('tun-text', 'Hier ist der Platz für den Aufzug');
    await t.blicke([M.x + 3, 0, M.z + 4.4]); await seite.waitForTimeout(200); await taste('e');
    await bis(() => !window.__spiel.stand.bau);
    await haendler('werkzeuge');
    await seite.click('[data-ware="aufzug"]'); await steht('kaufen-preis', '1.000');
    await seite.click('#kaufen');
    await bis(() => window.__spiel.stand.gekauft.includes('aufzug'));
    assert.equal(await s(() => window.__spiel.stand.geld), 2500);
    await taste('Escape');

    // Zu Fuß hinein, mit Taste 2 hinauf, zu Fuß hinaus auf die Etage
    await geheZu(M.x, M.z + 4);
    await laufe([M.x, 0.8, M.z], (z) => window.__spiel.stand.figur.z < z, M.z + 0.62);
    await bis(() => !document.getElementById('fahrt').hidden);
    assert.deepEqual(await s(() => [1, 2, 3].map((i) => document.getElementById(`halt${i}`).className.split(' ').at(-1) )), ['hier', 'klein', 'zu'].map((w) => (w === 'klein' ? '' : w)));
    await t.foto('aufzug-knoepfe');
    assert.ok(await s(() => ['umstellen', 'band'].every((id) => document.getElementById(id).hidden)), 'in der Kabine gibt es nur die Knöpfe');
    await taste('3'); await seite.waitForTimeout(200);
    assert.equal(await s(() => window.__spiel.stand.aufzug.nach), 'boden', 'die Bühne gibt es noch nicht');
    await taste('2');
    await bis(() => window.__spiel.stand.figur.y > 6); await t.blicke([M.x + 6, 12, M.z + 10]); await t.foto('aufzug-fahrt');
    await hoehe(ETAGE_Y);
    await laufe([M.x, ETAGE_Y + 0.8, M.z + 9], (z) => window.__spiel.stand.figur.z > z, M.z + 4);
    assert.equal(await s(() => window.__spiel.stand.figur.y), ETAGE_Y);

    // Alle vier zwei Ebenen höher: Die Bühne fährt aus, und wer in der Mitte steht, fährt mit
    await setze(BUEHNEN[0].ab);
    await meldung('Die Hebebühne fährt aus!');
    await bis((h) => window.__spiel.stand.figur.y === h, BUEHNEN[0].y);
    // Oben zu Fuß hinüber auf den Steg des ersten Pfeilers
    await geheZu(M.x - 2, M.z + 3, BUEHNEN[0].y);
    await laufe([M.x - 9, BUEHNEN[0].y + 0.8, M.z + 5.4], (x) => window.__spiel.stand.figur.x < x, M.x - 4.6);
    assert.equal(await s(() => window.__spiel.stand.figur.y), BUEHNEN[0].y);
    await t.foto('aufzug-oben');

    // Ist der erste Pfeiler schon eine Ebene weiter, führt an der Ecke zur Mitte eine Leiter hinauf. Kein Seil hält einen auf, und zurück springt man einfach
    const elf = GERUEST[ebeneNr(0, 11)], { leiter } = elf;
    await setze([elf.ab, ...Array(3).fill(BUEHNEN[0].ab)]);
    await geheZu(...leiter.fuss, leiter.y1);
    await laufe([leiter.kopf[0], leiter.y1 + 1.4, leiter.kopf[1]], (y) => window.__spiel.stand.figur.y > y, leiter.y1 + 1);
    await t.foto('aufzug-leiter');
    await laufe([leiter.kopf[0] - 2, elf.y + 0.8, leiter.kopf[1]], ([x, y]) => { const f = window.__spiel.stand.figur; return f.x < x && f.y === y; }, [leiter.kopf[0] + 0.1, elf.y]);
    await laufe([M.x, elf.y, leiter.kopf[1] + 2.4], (y) => { const f = window.__spiel.stand.figur; return f.y === y && !f.luft; }, leiter.y1);

    // Zurück mit der Maus auf dem Knopf an der Wand: Die Kabine kommt von selbst zur Bühne
    await geheZu(M.x, M.z + 1.8, BUEHNEN[0].y);
    await bis(() => { const a = window.__spiel.stand.aufzug; return a.nach === 'buehne' && a.y === a.buehne; });
    await laufe([M.x, BUEHNEN[0].y + 0.8, M.z], (z) => window.__spiel.stand.figur.z < z, M.z + 0.62);
    const knopf = async (id) => t.blicke(await s((k) => { const o = window.__spiel.stationen().find((st) => st.schluessel === k); return [o.x, o.y + o.h / 2, o.z]; }, `knopf-${id}`));
    await knopf('boden'); await steht('tun-text', 'Fahr zum Boden');
    await seite.mouse.click(593, 370);
    await hoehe(0.1);

    // Mit dem Stift: einmal unten auf die Leiste, einmal auf den Knopf an der Wand
    const o = await s(() => { const r = document.getElementById('halt3').getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; });
    await s(() => document.exitPointerLock());
    if (await s(() => window.__spiel.zustand) !== 'spiel') await seite.locator('#weiter').tap();
    await bis(() => window.__spiel.zustand === 'spiel');
    await tippe(...o);
    await hoehe(BUEHNEN[0].y);
    await knopf('etage'); await seite.waitForTimeout(150);
    await tippe(593, 370);
    await hoehe(ETAGE_Y);

    // Steigt die Bühne, während man woanders ist, steht es da, und die Kabine fährt danach bis zur neuen Höhe
    await setze(BUEHNEN[1].ab);
    await meldung('Die Hebebühne steigt auf Ebene 11');
    await taste('3');
    await hoehe(BUEHNEN[1].y);

    // Neu laden mitten in der Kabine, dann ein alter Stand ohne Aufzug
    await taste('Escape'); await bis(() => window.__spiel.zustand === 'pause'); await seite.waitForTimeout(200);
    await t.oeffne(); await seite.click('#spielen');
    await bis((h) => window.__spiel.stand.figur.y === h && !document.getElementById('fahrt').hidden, BUEHNEN[1].y);
    await taste('Escape'); await bis(() => window.__spiel.zustand === 'pause'); await seite.waitForTimeout(200);
    await seite.addInitScript(() => { const k = 'eiffelturm-spielstand', x = JSON.parse(localStorage.getItem(k)); Object.assign(x, { fassung: 21, gekauft: ['transport-1'], aufzug: undefined }); localStorage.setItem(k, JSON.stringify(x)); });
    await t.oeffne(); await seite.click('#spielen');
    await meldung('Neu auf der ersten Etage');
    assert.deepEqual(t.fehler, []);
    console.log('ok: Aufzug und Hebebühne, Kauf mit belegtem Platz, Fahrt mit Taste, Maus und Stift');
  } catch (e) { process.exitCode = 1; console.error('FEHLGESCHLAGEN: Aufzug', e, await s(() => JSON.stringify([document.getElementById('tun-text').textContent, window.__spiel.zustand, window.__spiel.stand.aufzug, window.__spiel.stand.figur, window.__spiel.stand.jePfeiler])).catch(() => ''), t.fehler); await t.foto('aufzug-fehler').catch(() => {}); }
  await t.zu();
})();
