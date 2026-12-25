// Der Streik mit Tastatur, Maus und Stift: Einer fängt an, der Löschwagen fährt vor, Schlauch holen, nass spritzen, Schlauch loslassen, Kantine

const assert = require('node:assert/strict');
const { starte } = require('./hilfe.cjs');

(async () => {
  const t = await starte({ breite: 1186, hoehe: 741, hasTouch: true });
  const { seite } = t, s = (f, x) => seite.evaluate(f, x);
  const cdp = await t.kontext.newCDPSession(seite);
  const stift = (type, x, y) => cdp.send('Input.dispatchMouseEvent', { type, x, y, pointerType: 'pen', button: 'left', buttons: type === 'mouseReleased' ? 0 : 1, clickCount: type === 'mouseMoved' ? 0 : 1 });
  const bis = (f, x = null) => seite.waitForFunction(f, x, { timeout: 9000, polling: 30 });
  const steht = async (id, text) => { await seite.waitForTimeout(150); return bis(([a, b]) => { const o = document.getElementById(a); return !o.closest('[hidden]') && o.textContent === b; }, [id, text]); };
  const geheZu = (x, z, y = 0) => s((p) => { Object.assign(window.__spiel.stand.figur, p); delete window.__spiel.stand.figur.luft; }, { x, z, y });
  const taste = (k) => seite.keyboard.press(k, { delay: 40 });
  const streiken = () => s(() => window.__spiel.stand.arbeiter.filter((a) => a.streik === 'an').map((a) => a.name));
  const leut = (id, beruf, platz, name) => ({ id, beruf, platz, selten: 'standard', stufe: 1, name, bart: true, lernt: null, zurueck: null });
  const FORM = { art: 'form', x: -0.9, dreh: 0, zustand: 'leer', rest: 0, dauer: 5 };
  // Schaut auf einen Arbeiter, wo er gerade steht
  const blickeAuf = async (name) => {
    const o = await s((n) => { const { stand } = window.__spiel, a = stand.arbeiter.find((x) => x.name === n), b = stand.bauten.find((x) => `baute-${x.id}` === a.platz); return b && [b.x, 0.3, b.z]; }, name);
    await t.blicke(o);
  };
  try {
    await t.oeffne();
    // Wie am Tablet: Der Stift startet, dann ist kein Mauszeiger gefangen
    const knopf = await seite.locator('#spielen').boundingBox();
    for (const art of ['mousePressed', 'mouseReleased']) await stift(art, knopf.x + 20, knopf.y + 20);
    await bis(() => window.__spiel.zustand === 'spiel');
    await s(([leute, f]) => {
      Object.assign(window.__spiel.stand, { geld: 1000, platziert: 1500, mitArbeitern: true, warBeimHaendler: true, kenntArbeiter: true, automatik: true, gekauft: ['transport-1'], naechsteId: 60, bauten: [{ ...f, id: 1, z: -1.2 }, { ...f, id: 2, z: -2.4 }, { ...f, id: 3, z: -3.6 }], arbeiter: leute });
      window.__spiel.stand.streik.anteil = 0.9998;
    }, [[leut(50, 'kuehlen', 'baute-1', 'Luc'), leut(51, 'kuehlen', 'baute-2', 'Marie'), leut(52, 'kuehlen', 'baute-3', 'Hugo')], FORM]);

    // Einer fängt an: Meldung, Hinweis, der Wagen fährt vor
    await bis(() => window.__spiel.stand.streik.an);
    const [erster] = await streiken();
    await steht('ziel', `Streik! ${erster} macht nicht mehr mit. Hol den Schlauch am Eingang`);
    assert.match(await seite.textContent('#meldung'), /Vive la grève.*Löschwagen der Polizei.*Hol den Schlauch, halt E/s);
    await geheZu(-0.4, 4); await t.blicke([0, 0.7, 7.5]);
    await t.foto('streik-wagen');

    // Mit vollen Händen geht es nicht. Umstellen kann man ihn auch nicht
    await s(() => { window.__spiel.stand.hand = { art: 'erz', menge: 1 }; });
    await seite.keyboard.down('w'); await bis(() => window.__spiel.hier()?.art === 'loeschwagen'); await seite.keyboard.up('w');
    await steht('info', 'Für den Schlauch brauchst du freie Hände');
    await s(() => { window.__spiel.stand.hand = null; });
    await steht('tun-text', 'Schlauch holen');
    assert.ok(await s(() => document.getElementById('umstellen').hidden));
    await taste('e');
    await bis(() => window.__spiel.stand.hand?.art === 'schlauch');
    await steht('hand-text', 'Wasserschlauch');
    await steht('tun-text', 'Schlauch zurückhängen');

    // Die anderen machen auch mit. E halten und hinschauen: nass
    await s(() => { for (const a of window.__spiel.stand.arbeiter) a.streik = 'an'; window.__spiel.stand.streik.naechster = 1e6; });
    await steht('ziel', 'Spritz Luc nass. Noch 3 streiken');
    await geheZu(1.4, -1.1); await blickeAuf('Luc');
    await bis(() => /^(Luc|Marie) nass spritzen$/.test(document.getElementById('tun-text').textContent));
    await steht('tun-halten', 'gedrückt halten');
    await seite.keyboard.down('e');
    await bis(() => window.__spiel.stand.arbeiter[0].nass > 0.2);
    await t.foto('streik-spritzen');
    await bis(() => window.__spiel.stand.arbeiter[0].streik === 'nass' && window.__spiel.stand.arbeiter[0].eifer > 0);
    await seite.keyboard.up('e');

    // Mit dem Stift: irgendwo halten und dann auf jemanden ziehen, der nicht in der Mitte steht. Der Strahl folgt dem Stift, die Kamera bleibt stehen
    await geheZu(1.6, -2.4); await t.blicke([-0.9, 0.3, -2.9]);
    await s(() => { window.__spiel.stand.arbeiter[2].streik = 'nass'; });
    await bis(() => window.__spiel.hier()?.art === 'schlauch');
    await seite.waitForTimeout(300);
    const [px, py] = await s(() => { const { kamera, stand } = window.__spiel, k = kamera.kamera, b = stand.bauten.find((x) => x.id === 2); k.updateMatrixWorld(); const p = k.position.clone().set(b.x + 0.3, 0.45, b.z).project(k); return [(p.x + 1) / 2 * innerWidth, (1 - p.y) / 2 * innerHeight]; });
    assert.ok(Math.abs(px - 593) > 60, `steht neben der Mitte: ${px}`);
    const drehung = () => s(() => window.__spiel.stand.figur.blick), vorDemZiehen = await drehung();
    await stift('mousePressed', 900, 200);
    await steht('tun-text', 'Wasser marsch!');
    await seite.waitForTimeout(500);
    assert.ok(await s(() => window.__spiel.stand.streik.an), 'daneben gezielt');
    for (const w of [0.3, 0.6, 1]) { await stift('mouseMoved', 900 + (px - 900) * w, 200 + (py - 200) * w); await seite.waitForTimeout(60); }
    await bis(() => !window.__spiel.stand.streik.an);
    await stift('mouseReleased', px, py);
    assert.equal(await drehung(), vorDemZiehen);

    // Vorbei: Der Schlauch ist weg, alle arbeiten, der Wagen fährt davon
    assert.deepEqual(await s(() => [window.__spiel.stand.hand, window.__spiel.stand.arbeiter.some((a) => a.streik)]), [null, false]);
    await bis(() => /Der Streik ist vorbei!/.test(document.getElementById('meldung').textContent));
    assert.ok(!(await s(() => window.__spiel.stationen().some((x) => x.art === 'loeschwagen'))));

    // Beim nächsten Mal: Schlauch mit X loslassen, und in der Mannschaft steht, wer streikt
    await s(() => { window.__spiel.stand.streik.anteil = 0.9999; });
    await bis(() => window.__spiel.stand.streik.an);
    await s(() => { window.__spiel.stand.hand = { art: 'schlauch', menge: 1 }; });
    await steht('einlagern-text', 'Schlauch loslassen');
    await taste('x');
    await bis(() => !window.__spiel.stand.hand);
    const [wer] = await streiken();
    await geheZu(11.9, -3); await t.blicke('schule');
    await bis(() => /ansehen$/.test(document.getElementById('tun-text').textContent));
    await taste('e'); await bis(() => window.__spiel.zustand === 'handel');
    await seite.click(`.mann:has-text("${wer}")`);
    assert.match(await seite.textContent('#mann'), /Streikt gerade/);
    assert.equal(await seite.locator('[data-tu="ausbilden"], [data-tu="mitnehmen"]').count(), 0);
    await seite.click('#handel-zu');

    // Die Kantine bei der Ingenieurin
    await geheZu(9.2, 0.5); await t.blicke('upgrades');
    await steht('tun-text', 'Ansehen, was es gibt');
    await taste('e'); await bis(() => window.__spiel.zustand === 'handel');
    await seite.click('[data-seite="leute"]'); await seite.click('[data-ware="kantine"]');
    assert.match(await seite.textContent('#erklaerung'), /Kantine.*5 min.*10 min/s);
    await seite.click('#kaufen');
    await bis(() => window.__spiel.stand.geld === 680);
    await seite.click('#handel-zu');
    await bis(() => /Streiks kommen nur noch alle 10 bis 15 Minuten/.test(document.getElementById('meldung').textContent));

    // Laden mitten im Streik: Der Wagen steht gleich da
    await taste('Escape'); await bis(() => window.__spiel.zustand === 'pause');
    await t.oeffne(); await seite.click('#spielen');
    await bis(() => window.__spiel.zustand === 'spiel');
    assert.deepEqual(await streiken(), [wer]);
    assert.ok(await s(() => window.__spiel.stationen().some((x) => x.art === 'loeschwagen')));
    assert.deepEqual(t.fehler, []);
    console.log(`ok: Streik, ${erster} fing an`);
  } catch (e) { process.exitCode = 1; console.error('FEHLGESCHLAGEN: Streik', e, await s(() => JSON.stringify([document.getElementById('ziel').textContent, document.getElementById('tun-text').textContent, document.getElementById('meldung').textContent, window.__spiel.zustand, window.__spiel.stand.hand, window.__spiel.stand.streik, window.__spiel.stand.arbeiter, window.__spiel.stand.figur, window.__spiel.hier()?.art]))); await t.foto('streik-fehler'); }
  await t.zu();
})();
