// Bandbrücke: mit Maus und Tastatur über ein Band ziehen, beide liefern, die Brücke oben anzeigen und ganz aufheben. Dann mit dem Stift

const assert = require('node:assert/strict');
const { starte } = require('./hilfe.cjs');

// Der erste Pfeiler steht. Vom Walzwerk läuft ein Band nach rechts, die zweite Sammelstation liegt dahinter
function bereite() {
  const x = window.__spiel.stand, zellen = [];
  for (let z = -1.5; z >= -2.5; z -= 0.5) zellen.push([4.5, z]);
  for (let i = 5; i <= 14; i += 0.5) zellen.push([i, -2.5]);
  Object.assign(x, { platziert: 1500, mitArbeitern: true, anlagen: { arbeiter: { x: 17.3, z: -1, dreh: 0 }, schule: { x: 20.9, z: -1.1, dreh: 0 } }, automatik: true, geld: 40, warBeimHaendler: true, naechsteId: 60, baender: [{ id: 50, zellen, ware: [] }],
    bauten: [{ id: 41, art: 'greifarm', x: 3.95, z: -1.5, dreh: 0 }, { id: 42, art: 'sammel', x: 15, z: -2.25, dreh: 0, traeger: 0 }, { id: 43, art: 'sammel', x: 11.5, z: 1.25, dreh: 0, traeger: 0 }] });
  x.gekauft.push('transport-1', 'platz-1');
  x.walzwerk.traeger = 90;
  x.umbau++;
}
const bruecke = () => { const b = window.__spiel.stand.baender[1]; return b && [`${b.zellen[0]}`, `${b.zellen[b.hoch?.[0]] }`, b.hoch?.length ?? 0, b.zellen.length]; };
// Zwei Träger auf das neue Band: Sie fahren oben hinüber, die anderen unten durch
const belade = () => { window.__spiel.stand.baender[1].ware = [{ art: 'traeger', ort: 1.5 }, { art: 'traeger', ort: 0 }]; window.__spiel.tempo = 6; };
const beideDa = () => { const [a, b] = window.__spiel.stand.bauten.filter((o) => o.art === 'sammel').map((o) => o.traeger); return a >= 6 && b === 2; };

async function mitMaus() {
  const t = await starte({ breite: 1280, hoehe: 720 }), { seite } = t;
  const bis = (f, wert) => seite.waitForFunction(f, wert, { timeout: 15000, polling: 30 }), s = (f, wert) => seite.evaluate(f, wert);
  const steht = (w) => bis((x) => new RegExp(`^${x}$`).test(document.getElementById('tun-text').textContent), w);
  const geheZu = async (x, z, ...hin) => { await s(([a, b]) => Object.assign(window.__spiel.stand.figur, { x: a, z: b }), [x, z]); await seite.waitForTimeout(150); await t.blicke(hin); };
  const taste = async (k) => { await seite.keyboard.press(k, { delay: 40 }); await seite.waitForTimeout(120); };
  try {
    await t.oeffne();
    await seite.click('#spielen');
    await bis(() => !!document.pointerLockElement);
    await s(bereite);

    // Vor dem Band anfangen, Taste halten, darüber hinweg bis zur Station ziehen
    await geheZu(9.4, -3.6, 11.5, 0, -4.5);
    await taste('b'); await seite.keyboard.down('e');
    await bis(() => `${window.__spiel.stand.bandbau?.von}` === '11.5,-4.5');
    await t.blicke([11.5, 0.1, 0.9]);
    await steht('Bis zur Sammelstation: kostet \\d+, mit Brücke');
    await t.foto('bruecke-maus');
    await seite.keyboard.up('e');
    await bis(() => window.__spiel.stand.baender.length === 2 && !window.__spiel.stand.bandbau);
    const [anfang, oben, wieviele, lang] = await s(bruecke);
    assert.deepEqual([anfang, oben, wieviele, await s(() => window.__spiel.stand.geld)], ['11.5,-4.5', '11.5,-2.5', 1, 40 - lang]);
    await s(belade); await bis(beideDa); await s(() => { window.__spiel.tempo = 1; });

    // Zeigt man auf die Brücke, ist sie gemeint und nicht das Band darunter. Aufgehoben wird sie ganz
    await geheZu(10.5, -1.6, 11.5, 0.49, -2.5);
    await bis((n) => document.body.innerText.includes(`Band ab hier aufheben (${n - 4} von ${n})`), lang);
    await t.foto('bruecke-oben');
    await taste('q');
    await bis(() => window.__spiel.stand.baender[1].zellen.length === 4);
    assert.deepEqual(await s(() => [window.__spiel.stand.baender[1].hoch, window.__spiel.stand.baender[0].zellen.length, window.__spiel.stand.geld]), [[], 22, 36]);

    // Den Rest weg und direkt neben dem anderen Band anfangen: Es geht sofort hinauf
    await s(() => { const x = window.__spiel.stand; x.baender.length = 1; x.umbau++; });
    await geheZu(9.4, -3.6, 11.5, 0, -3);
    await taste('b'); await seite.keyboard.down('e');
    await bis(() => `${window.__spiel.stand.bandbau?.von}` === '11.5,-3');
    await t.blicke([11.5, 0.1, 0.9]);
    await steht('Bis zur Sammelstation: kostet \\d+, mit Brücke');
    await t.foto('bruecke-sofort');
    await seite.keyboard.up('e');
    await bis(() => window.__spiel.stand.baender.length === 2 && !window.__spiel.stand.bandbau);
    assert.deepEqual((await s(bruecke)).slice(0, 3), ['11.5,-3', '11.5,-2.5', 1]);
    await s(() => { for (const b of window.__spiel.stand.bauten) if (b.art === 'sammel') b.traeger = 0; });
    await s(belade); await bis(beideDa);
    assert.deepEqual(t.fehler, []);
    console.log('ok: Bandbrücke (Maus)');
  } catch (e) { process.exitCode = 1; console.error('FEHLGESCHLAGEN: Bandbrücke mit der Maus', e, await s(() => JSON.stringify([document.body.innerText, window.__spiel.stand.bandbau, window.__spiel.stand.baender, window.__spiel.stand.bauten])).catch(() => ''), t.fehler); await t.foto('bruecke-fehler').catch(() => {}); }
  await t.zu();
}

async function mitStift() {
  const t = await starte({ breite: 1186, hoehe: 741, hasTouch: true }), { seite } = t;
  const cdp = await t.kontext.newCDPSession(seite), bis = (f, wert) => seite.waitForFunction(f, wert, { timeout: 15000, polling: 30 });
  const stift = (type, x, y) => cdp.send('Input.dispatchMouseEvent', { type, x, y, pointerType: 'pen', button: 'left', buttons: type === 'mouseReleased' ? 0 : 1, clickCount: type === 'mouseMoved' ? 0 : 1 });
  const tippe = async (wahl) => { const b = await seite.locator(wahl).boundingBox(), x = b.x + b.width / 2, y = b.y + b.height / 2; await stift('mousePressed', x, y); await stift('mouseReleased', x, y); };
  const stelle = (...ort) => seite.evaluate((p) => { const k = window.__spiel.kamera.kamera; k.updateMatrixWorld(); const v = k.position.clone().set(...p).project(k); return [((v.x + 1) / 2) * innerWidth, ((1 - v.y) / 2) * innerHeight]; }, ort);
  try {
    await t.oeffne();
    await tippe('#spielen'); await bis(() => window.__spiel.zustand === 'spiel');
    await seite.evaluate(bereite);
    await seite.evaluate(() => { Object.assign(window.__spiel.stand.figur, { x: 14.1, z: 2.4 }); });
    await seite.waitForTimeout(200); await t.blicke([11.9, 0, -1.4]); await seite.waitForTimeout(300);
    await tippe('#band'); await bis(() => !!window.__spiel.stand.bandbau);
    const a = await stelle(11.5, 0, -4.5), z = await stelle(11.5, 0, 0.9);
    await stift('mousePressed', ...a);
    for (let i = 1; i <= 6; i++) { await stift('mouseMoved', a[0] + (z[0] - a[0]) * i / 6, a[1] + (z[1] - a[1]) * i / 6); await seite.waitForTimeout(60); }
    await bis(() => /^Bis zur Sammelstation: kostet \d+, mit Brücke$/.test(document.getElementById('tun-text').textContent));
    await t.foto('bruecke-stift');
    await stift('mouseReleased', ...z);
    await bis(() => window.__spiel.stand.baender.length === 2 && !window.__spiel.stand.bandbau);
    const [anfang, oben, wieviele] = await seite.evaluate(bruecke);
    assert.ok(anfang === '11.5,-4.5' && oben.endsWith(',-2.5') && wieviele === 1, `${[anfang, oben, wieviele]}`);
    await seite.evaluate(belade); await bis(beideDa);
    assert.deepEqual(t.fehler, []);
    console.log('ok: Bandbrücke (Stift)');
  } catch (e) { process.exitCode = 1; console.error('FEHLGESCHLAGEN: Bandbrücke mit dem Stift', e, await seite.evaluate(() => JSON.stringify([document.body.innerText, window.__spiel.stand.bandbau, window.__spiel.stand.baender, window.__spiel.stand.bauten])).catch(() => ''), t.fehler); await t.foto('bruecke-fehler-stift').catch(() => {}); }
  await t.zu();
}

Promise.all([mitMaus(), mitStift()]);
