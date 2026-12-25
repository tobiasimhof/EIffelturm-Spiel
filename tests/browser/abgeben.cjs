// Einlagern, verkaufen, aus dem Lager holen und am Förderband einrasten: mit der Tastatur und nur mit dem Stift.
// Dazu, was fürs flüssige Spielen nötig ist: Bohlen weg, sobald ein Band liegt, wenige Dreiecke bei vollen Sammelstationen

const assert = require('node:assert/strict');
const { starte } = require('./hilfe.cjs');

(async () => {
  const t = await starte({ breite: 1186, hoehe: 741, hasTouch: true });
  const { seite } = t;
  const cdp = await t.kontext.newCDPSession(seite);
  const stift = (type, x, y) => cdp.send('Input.dispatchMouseEvent', { type, x, y, pointerType: 'pen', button: 'left', buttons: type === 'mouseReleased' ? 0 : 1, clickCount: 1 });
  const tippe = async (wahl) => { const b = await seite.locator(wahl).boundingBox(); const x = b.x + b.width / 2, y = b.y + b.height / 2; await stift('mousePressed', x, y); await stift('mouseReleased', x, y); };
  const s = (f, wert) => seite.evaluate(f, wert);
  const bis = (f, wert) => seite.waitForFunction(f, wert, { timeout: 15000, polling: 30 });
  const drueck = (k) => seite.keyboard.press(k, { delay: 40 });
  const zeigt = (id) => bis((w) => !document.getElementById(w).closest('[hidden]'), id);
  const steht = (id, text) => bis(([w, x]) => { const o = document.getElementById(w); return !o.closest('[hidden]') && o.textContent === x; }, [id, text]);
  const stell = (x, z, hin) => s(([a, b]) => Object.assign(window.__spiel.stand.figur, { x: a, z: b }), [x, z]).then(() => t.blicke(hin));
  // So viele Ecken haben die Bohlenwege, und so viele Dreiecke zeichnet ein Bild. Mit Schatten sind es mehr, die kommen nicht jedes Mal dazu
  const bohlen = () => s(() => window.__spiel.welt.szene.getObjectByName('bohlen').geometry.attributes.position.count);
  const dreiecke = () => s(async () => {
    const aus = [], { welt, kamera } = window.__spiel;
    for (let i = 0; i < 4; i++) { welt.zeichne(kamera.kamera); aus.push(window.__spiel.zahlen.triangles); await new Promise((weiter) => { setTimeout(weiter, 40); }); }
    return aus;
  });
  try {
    await t.oeffne();
    await tippe('#spielen');
    // Vier Formen in einer Reihe, ein Band davor, 100 Geld
    await s(() => {
      const st = window.__spiel.stand;
      Object.assign(st, { geld: 100, automatik: true, warBeimHaendler: true, gekauft: ['transport-1'], naechsteId: 50 });
      st.bauten = [-1.5, 0.3, 2.1].map((x, i) => ({ id: i + 1, art: 'form', x, z: 0.8, dreh: 0, zustand: i ? 'leer' : 'fertig', rest: 0 }));
      st.umbau++;
    });
    await seite.waitForTimeout(300);
    const mitWeg = await bohlen();
    await s(() => { const st = window.__spiel.stand; st.baender = [{ id: 20, zellen: Array.from({ length: 15 }, (_, i) => [-3 + i / 2, 2]), ware: [] }]; st.umbau++; });
    await seite.waitForTimeout(300);
    const ohneWeg = await bohlen();
    assert.ok(ohneWeg > 0 && ohneWeg < mitWeg * 0.45, `die Bohlen sind weg, nur vor den Ständen nicht (${mitWeg} → ${ohneWeg})`);

    // Q nimmt die Form auf, X legt sie weg, der Block bleibt darin
    await stell(-1.3, 1.9, [-1.5, 0.17, 0.8]);
    await steht('umstellen-text', 'Form umstellen');
    await drueck('q');
    await zeigt('einlagern'); await steht('verkaufen-preis', '+22');
    assert.ok(await s(() => document.getElementById('anderes').hidden), 'nichts anderes im Lager');
    await t.foto('abgeben');
    await drueck('x');
    await bis(() => !window.__spiel.stand.bau && window.__spiel.stand.lager.length === 1);
    assert.deepEqual(await s(() => [window.__spiel.stand.bauten.length, window.__spiel.stand.lager[0].zustand, window.__spiel.stand.geld]), [2, 'fertig', 100]);
    // Obwohl etwas im Lager liegt, stellt Q weiter um, was man anschaut. V verkauft
    await stell(0.5, 1.9, [0.3, 0.17, 0.8]);
    await steht('umstellen-text', 'Form umstellen');
    await drueck('q'); await steht('verkaufen-preis', '+22');
    await drueck('v');
    await bis(() => !window.__spiel.stand.bau && window.__spiel.stand.geld === 122);
    assert.deepEqual(await s(() => window.__spiel.stand.bauten.map((b) => b.id)), [3]);
    assert.ok(await s(() => JSON.parse(localStorage.getItem(Object.keys(localStorage).find((k) => localStorage.getItem(k).includes('"bauten"')))).geld === 122), 'gleich gespeichert');

    // Alles nur mit dem Stift: aus dem Lager holen, wechseln, gegenüber der anderen Form einrasten lassen und hinstellen
    await s(() => { const st = window.__spiel.stand; st.lager.push({ id: 60, art: 'greifarm', weg: true }); st.bauten[0].zustand = 'fertig'; });
    await stell(2.4, 5, [2.25, 0, 3.4]);
    await steht('umstellen-text', 'Aus dem Lager: Form');
    await tippe('#umstellen');
    await steht('anderes-text', 'Lieber: Greifarm');
    assert.ok(await s(() => document.getElementById('einlagern').hidden), 'kommt ja gerade daher');
    await tippe('#anderes');
    await steht('anderes-text', 'Lieber: Form');
    await steht('frei-text', 'Frei bauen');
    await tippe('#anderes');
    await bis(() => window.__spiel.stand.bau.baute.art === 'form');
    await steht('tun-text', 'Hier hinstellen');
    await seite.waitForTimeout(200);
    await t.foto('abgeben-einrasten');
    const mitte = [593, 300];
    await stift('mousePressed', ...mitte); await stift('mouseReleased', ...mitte);
    await bis(() => !window.__spiel.stand.bau && window.__spiel.stand.bauten.length === 2);
    const neu = await s(() => { const { x, z, weg, zustand } = window.__spiel.stand.bauten.at(-1); return [x, z, weg, zustand]; });
    assert.deepEqual(neu, [2.1, 3.2, null, 'fertig'].map((w) => w ?? undefined), 'genau gegenüber, mit dem Block darin');
    // Der Greifarm rastet am Bandrand mitten vor der Form ein. Mit dem Stift verkauft
    await stell(2.6, 4.9, [2.25, 0, 2.6]);
    await s(() => Object.assign(window.__spiel.stand.figur, { x: 3.6, z: 3.9 })); await t.blicke([2.2, 0, 2.55]);
    await steht('umstellen-text', 'Aus dem Lager: Greifarm').catch(() => {});
    await s(() => { window.__spiel.kamera.drehe(0, -2); });
    await seite.waitForTimeout(150);
    await steht('umstellen-text', 'Aus dem Lager: Greifarm');
    await tippe('#umstellen');
    await zeigt('verkaufen');
    const geld = await s(() => window.__spiel.stand.geld), preis = Number((await seite.textContent('#verkaufen-preis')).slice(1));
    await tippe('#verkaufen');
    await bis((g) => !window.__spiel.stand.bau && window.__spiel.stand.geld === g, geld + preis);
    assert.equal(await s(() => window.__spiel.stand.lager.length), 0);

    // Die letzte Form kann man weglegen, aber nicht verkaufen: V tut nichts
    await s(() => { window.__spiel.stand.bauten.length = 1; window.__spiel.stand.umbau++; });
    await stell(2.3, 1.9, [2.1, 0.17, 0.8]);
    await steht('umstellen-text', 'Form umstellen');
    await drueck('q'); await zeigt('einlagern');
    assert.ok(await s(() => document.getElementById('verkaufen').hidden));
    await drueck('v'); await seite.waitForTimeout(150);
    assert.ok(await s(() => !!window.__spiel.stand.bau));
    await drueck('q');
    await bis(() => !window.__spiel.stand.bau && window.__spiel.stand.bauten.length === 1);

    // Drei volle Sammelstationen vor einem: Das kostet kaum mehr als leere. Und die Schatten kommen nicht bei jedem Bild dazu
    const lager = (n) => s((traeger) => { const st = window.__spiel.stand; st.gekauft = ['transport-1', 'platz-1', 'platz-2', 'platz-3']; st.bauten = [st.bauten[0], ...[-2, 0, 2].map((x, i) => ({ id: 70 + i, art: 'sammel', x, z: 3.5, dreh: 0, traeger }))]; st.umbau++; }, n);
    await lager(0); await stell(0, 6, [0, 0.5, 3.5]); await seite.waitForTimeout(300);
    const leer = await dreiecke();
    await lager(100); await seite.waitForTimeout(300);
    const voll = await dreiecke();
    await t.foto('abgeben-volle-lager');
    const mehr = Math.max(...voll) - Math.max(...leer);
    assert.ok(mehr > 15000 && mehr < 26000, `volle Lager mit Schatten: ${mehr} Dreiecke mehr. Bis v0.19.1 waren es zehnmal so viele`);
    const gleich = (a, b) => Math.abs(a - b) < 500; // Rauch und Funken schwanken ein wenig
    assert.ok(!gleich(voll[0], voll[1]) && gleich(voll[0], voll[2]) && gleich(voll[1], voll[3]), `Schatten nur bei jedem zweiten Bild (${voll})`);
    assert.deepEqual(t.fehler, []);
    console.log('ok: Einlagern, verkaufen und einrasten');
  } catch (e) { process.exitCode = 1; console.error('FEHLGESCHLAGEN: Abgeben', e, await s(() => JSON.stringify([window.__spiel.stand.figur, window.__spiel.stand.bau, window.__spiel.stand.lager, ...['tun-text', 'umstellen-text', 'anderes-text'].map((i) => document.getElementById(i).textContent)])), t.fehler); await t.foto('fehler-abgeben'); }
  await t.zu();
})();
