// Förderband abzweigen: mit Maus und Tastatur in drei Richtungen, danach dasselbe mit dem Stift gezeichnet

const assert = require('node:assert/strict');
const { starte } = require('./hilfe.cjs');

// Der erste Pfeiler steht. Vom Walzwerk läuft ein Band nach rechts zu einer Station, zwei andere warten noch auf ihren Anschluss.
// Die Stände für Arbeiter stehen wie in Spielständen bis v0.26.0 hinter dem Zaun, sonst wären sie den Bändern im Weg
function bereite() {
  const x = window.__spiel.stand, zellen = [];
  for (let z = -1.5; z >= -2.5; z -= 0.5) zellen.push([4.5, z]);
  for (let i = 5; i <= 14; i += 0.5) zellen.push([i, -2.5]);
  Object.assign(x, { platziert: 1500, mitArbeitern: true, anlagen: { arbeiter: { x: 17.3, z: -1, dreh: 0 }, schule: { x: 20.9, z: -1.1, dreh: 0 } }, automatik: true, geld: 40, warBeimHaendler: true, naechsteId: 60, baender: [{ id: 50, zellen, ware: [] }], bauten: [x.bauten[0], { id: 51, art: 'greifarm', x: 3.96, z: -1.5, dreh: 0, rest: 0, hand: null }, ...[[15, -2.25], [12, 1.75], [12, -6.25]].map(([a, b], i) => ({ id: 52 + i, art: 'sammel', x: a, z: b, dreh: 0, traeger: 0 }))] });
  x.gekauft.push('transport-1', 'platz-1');
  x.walzwerk.traeger = 90;
  x.umbau++;
}
const voll = () => window.__spiel.stand.bauten.filter((b) => b.art === 'sammel').map((b) => b.traeger);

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

    // Mit zwei Klicks: auf das Band, dann auf die Station
    await geheZu(13.6, 0.2, 12, 0.13, -2.5);
    await taste('b'); await steht('Hier abzweigen');
    await taste('e');
    await bis(() => `${window.__spiel.stand.bandbau?.von}` === '12,-2.5');
    await t.blicke([12, 0, 1]);
    await steht('Bis zur Sammelstation: kostet 7');
    await t.foto('abzweig-maus');
    await taste('e');
    await bis(() => window.__spiel.stand.baender.length === 2 && !window.__spiel.stand.bandbau);
    // In einem Zug: auf dieselbe Stelle, Taste halten, nach hinten ziehen, loslassen
    await geheZu(13.6, -4.2, 12, 0.13, -2.5);
    await taste('b'); await steht('Hier abzweigen');
    await seite.keyboard.down('e');
    await bis(() => !!window.__spiel.stand.bandbau?.von);
    await t.blicke([12, 0, -5.5]);
    await steht('Bis zur Sammelstation: kostet 6');
    await seite.keyboard.up('e');
    await bis(() => window.__spiel.stand.baender.length === 3 && !window.__spiel.stand.bandbau);
    assert.deepEqual(await s(() => [window.__spiel.stand.geld, ...window.__spiel.stand.baender.slice(1).map((b) => `${b.ab} ${b.zellen[0]}`)]), [40 - 13, '12,-2.5 12,-2', '12,-2.5 12,-3']);
    // Alle drei bekommen gleich viel
    await s(() => { window.__spiel.tempo = 8; });
    await bis(() => window.__spiel.stand.bauten.reduce((n, b) => n + (b.traeger ?? 0), 0) >= 24);
    const je = await s(voll);
    assert.ok(Math.max(...je) - Math.min(...je) <= 1, `${je}`);
    await s(() => { window.__spiel.tempo = 1; });
    await geheZu(10.6, -0.2, 12, 0.13, -2.5); await t.foto('abzweig-faehrt');

    // Beim Legen auf das eigene Band gezeigt: ein Klick, und es geht von dort weiter. Q nimmt zurück
    await geheZu(19.6, -5.4, 17, 0, -5);
    await taste('b'); await taste('e');
    await bis(() => !!window.__spiel.stand.bandbau?.von);
    await t.blicke([17, 0, -6]); await steht('Bis hier: kostet \\d+'); await taste('e');
    await bis(() => window.__spiel.stand.baender.length === 4);
    await t.blicke([17, 0.13, -5]); await steht('Hier abzweigen'); await taste('e');
    await bis(() => `${window.__spiel.stand.bandbau?.von}` === '17,-5' && !window.__spiel.stand.bandbau.band);
    await t.blicke([18, 0, -5]); await steht('Bis hier: kostet 2'); await taste('e');
    await bis(() => window.__spiel.stand.baender.length === 5);
    assert.equal(await s(() => `${window.__spiel.stand.baender[4].ab}`), '17,-5');
    await taste('q'); await taste('q');
    await bis(() => window.__spiel.stand.baender.length === 4);
    await seite.keyboard.press('Escape'); await bis(() => !window.__spiel.stand.bandbau);
    await seite.waitForTimeout(400);

    // Ein zweiter Greifarm am Walzwerk geht nicht, und das Spiel sagt, warum
    await s(() => { window.__spiel.stand.lager.push({ id: 80, art: 'greifarm' }); });
    await geheZu(3.4, -4.4, 3.25, 0, -2.6);
    await taste('q');
    await steht('Je Walzwerk nur ein Greifarm');
    await t.foto('abzweig-ein-arm');
    await taste('q'); await bis(() => !window.__spiel.stand.bau);
    await s(() => { window.__spiel.stand.lager = []; });

    // Neu geladen hängt alles noch zusammen. Q auf dem ersten Stück nimmt den ganzen Ast weg
    await t.oeffne();
    await seite.click('#spielen');
    assert.deepEqual(await s(() => window.__spiel.stand.baender.map((b) => `${b.ab ?? '-'}`)), ['-', '12,-2.5', '12,-2.5', '-']);
    const geld = await s(() => window.__spiel.stand.geld);
    await geheZu(13, -0.6, 12, 0.13, -2);
    await bis(() => document.getElementById('umstellen-text').textContent === 'Förderband aufheben');
    await taste('q');
    await bis((g) => window.__spiel.stand.baender.length === 3 && window.__spiel.stand.geld === g + 7, geld);
    assert.deepEqual(t.fehler, []);
    console.log('ok: Förderband abzweigen (Maus und Tastatur)');
  } catch (e) { process.exitCode = 1; console.error('FEHLGESCHLAGEN: Abzweigen mit der Maus', e, await s(() => JSON.stringify([document.getElementById('tun-text').textContent, window.__spiel.stand])).catch(() => ''), t.fehler); }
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
    await seite.evaluate(() => { Object.assign(window.__spiel.stand.figur, { x: 14.6, z: 2.4 }); });
    await seite.waitForTimeout(200); await t.blicke([12.4, 0, -1]); await seite.waitForTimeout(300);
    // Auf dem Band aufsetzen und bis zur Station zeichnen
    await tippe('#band'); await bis(() => !!window.__spiel.stand.bandbau);
    const a = await stelle(12, 0.13, -2.5), z = await stelle(12, 0, 0.9);
    await stift('mousePressed', ...a);
    for (let i = 1; i <= 6; i++) { await stift('mouseMoved', a[0] + (z[0] - a[0]) * i / 6, a[1] + (z[1] - a[1]) * i / 6); await seite.waitForTimeout(60); }
    await bis(() => document.getElementById('tun-text').textContent === 'Bis zur Sammelstation: kostet 7');
    await t.foto('abzweig-stift');
    await stift('mouseReleased', ...z);
    await bis(() => window.__spiel.stand.baender.length === 2 && !window.__spiel.stand.bandbau);
    assert.equal(await seite.evaluate(() => `${window.__spiel.stand.baender[1].ab}`), '12,-2.5');
    await seite.evaluate(() => { window.__spiel.tempo = 8; });
    await bis(() => window.__spiel.stand.bauten.reduce((n, b) => n + (b.traeger ?? 0), 0) >= 12);
    const [rechts, vorn, hinten] = await seite.evaluate(voll);
    assert.ok(Math.abs(rechts - vorn) <= 1 && !hinten, `${[rechts, vorn, hinten]}`);
    assert.deepEqual(t.fehler, []);
    console.log('ok: Förderband abzweigen (Stift)');
  } catch (e) { process.exitCode = 1; console.error('FEHLGESCHLAGEN: Abzweigen mit dem Stift', e, await seite.evaluate(() => JSON.stringify([document.getElementById('tun-text').textContent, window.__spiel.stand])).catch(() => ''), t.fehler); }
  await t.zu();
}

Promise.all([mitMaus(), mitStift()]);
