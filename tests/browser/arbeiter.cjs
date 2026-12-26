// Die Arbeiter mit Tastatur, Maus und Stift: einstellen, in die Maschine setzen, tauschen, ansehen, ausbilden, Monteure bei der Arbeit

const assert = require('node:assert/strict');
const { starte } = require('./hilfe.cjs');

(async () => {
  const t = await starte({ breite: 1186, hoehe: 741, hasTouch: true });
  const { seite } = t, s = (f, x) => seite.evaluate(f, x);
  const cdp = await t.kontext.newCDPSession(seite);
  const stift = (type, x, y) => cdp.send('Input.dispatchMouseEvent', { type, x, y, pointerType: 'pen', button: 'left', buttons: type === 'mouseReleased' ? 0 : 1, clickCount: 1 });
  const tippe = async (wahl) => { const o = seite.locator(wahl); await o.scrollIntoViewIfNeeded(); const b = await o.boundingBox(), x = b.x + b.width / 2, y = b.y + b.height / 2; await stift('mousePressed', x, y); await stift('mouseReleased', x, y); };
  const bis = (f, x = null) => seite.waitForFunction(f, x, { timeout: 9000, polling: 30 });
  const steht = async (id, text) => { await seite.waitForTimeout(150); return bis(([a, b]) => { const o = document.getElementById(a); return !o.closest('[hidden]') && o.textContent === b; }, [id, text]); };
  const geheZu = (x, z, y = 0) => s((p) => { Object.assign(window.__spiel.stand.figur, p); delete window.__spiel.stand.figur.luft; }, { x, z, y });
  const taste = (k) => seite.keyboard.press(k, { delay: 40 });
  const mannschaft = () => s(() => window.__spiel.stand.arbeiter.map((a) => `${a.name}:${a.platz === null ? '-' : window.__spiel.stand.bauten.find((b) => `baute-${b.id}` === a.platz)?.art ?? a.platz}:${a.stufe}${a.lernt === null ? '' : ' lernt'}`));
  const FORM = { id: 1, art: 'form', x: -0.9, z: -1.2, dreh: 0, zustand: 'leer', rest: 0, dauer: 5 };
  try {
    await t.oeffne();
    await seite.click('#spielen');
    await bis(() => window.__spiel.zustand === 'spiel');

    // Vor dem 500. Träger gibt es weder den Stand noch die Ausbildung
    await s((form) => { Object.assign(window.__spiel.stand, { geld: 1000, platziert: 499, warBeimHaendler: true, automatik: true, gekauft: ['transport-1', 'plan-kran', 'platz-1'], naechsteId: 60, bauten: [form] }); }, FORM);
    await seite.waitForTimeout(150);
    assert.deepEqual(await s(() => window.__spiel.stationen().filter((x) => ['arbeiter', 'schule'].includes(x.schluessel)).length), 0);
    await s(() => { window.__spiel.stand.platziert = 500; });
    await bis(() => window.__spiel.stationen().some((x) => x.schluessel === 'arbeiter'));
    await steht('ziel', 'Neu: Stell am dritten Stand deinen ersten Arbeiter ein');

    assert.match(await seite.textContent('#meldung'), /500 Träger sitzen!/);

    // Hinlaufen und ansprechen
    await geheZu(12, 2); await t.blicke('arbeiter');
    await seite.keyboard.down('w'); await bis(() => window.__spiel.hier()?.schluessel === 'arbeiter'); await seite.keyboard.up('w');
    await s(() => { window.__spiel.stand.markt = { rest: 170, leute: [{ beruf: 'ofen', selten: 'premium', name: 'Gaston', bart: true }, { beruf: 'monteur', selten: 'standard', name: 'Henri', bart: true }, { beruf: 'kuehlen', selten: 'super', name: 'Colette', bart: false }] }; });
    await taste('e');
    await bis(() => window.__spiel.zustand === 'handel');
    assert.match(await seite.textContent('#handel'), /Heute stehen hier.*Neue Leute kommen in 2:/s);
    // Neue Leute sofort: kostet 50. Steht jemand Mythisches da, fragt der Knopf erst nach
    assert.match(await seite.textContent('.chancen'), /Standard60 %.*Mythisch3 %/s);
    const drei = await s(() => JSON.stringify(window.__spiel.stand.markt.leute));
    await seite.click('[data-wechsel]');
    await bis((x) => JSON.stringify(window.__spiel.stand.markt.leute) !== x && window.__spiel.stand.geld === 950, drei);
    await s(() => { window.__spiel.stand.markt.leute = [{ beruf: 'ofen', selten: 'mythisch', name: 'Ruprecht', bart: true }, null, null]; });
    await seite.waitForSelector('[data-neu="0"]:has-text("Ruprecht")');
    await tippe('[data-wechsel]');
    await seite.waitForSelector('[data-wechsel]:has-text("Trotzdem wechseln")');
    assert.match(await seite.textContent('.wechsel'), /Ruprecht ist mythisch und geht dann/); assert.equal(await s(() => window.__spiel.stand.geld), 950);
    await t.foto('arbeiter-trotzdem');
    await tippe('[data-wechsel]');
    await bis(() => window.__spiel.stand.geld === 900 && window.__spiel.stand.markt.leute.every((l) => l && l.name !== 'Ruprecht'));
    await s((x) => { Object.assign(window.__spiel.stand, { geld: 1000 }); window.__spiel.stand.markt = { rest: 170, leute: JSON.parse(x) }; }, drei);
    await seite.waitForSelector('[data-neu="0"]:has-text("Gaston")');
    await seite.click('[data-neu="0"]');
    assert.match(await seite.textContent('#mann'), /Gaston.*Schmelzer.*Premium.*\+30 %.*\+130 %.*Dein erster Schmelzer:.*nur 50 statt 300/s);
    await seite.click('[data-tu="einstellen"]');
    await bis(() => window.__spiel.stand.arbeiter.length === 1 && window.__spiel.stand.geld === 950);
    assert.match(await seite.textContent('#mann'), /Willkommen, Gaston!/);
    await t.foto('arbeiter-eingestellt');
    // Mit dem Stift: noch jemand, und Gaston gleich mitnehmen
    await tippe('[data-neu="2"]'); await tippe('[data-tu="einstellen"]');
    await bis(() => window.__spiel.stand.arbeiter.length === 2 && window.__spiel.stand.geld === 900);
    await tippe('[data-seite="mannschaft"]');
    await tippe('.mann:has-text("Colette")');
    assert.match(await seite.textContent('#mann'), /Colette.*Kühler.*Super/s);
    // Gaston hat man schon in der Hand
    assert.deepEqual(await s(() => window.__spiel.stand.hand), { art: 'arbeiter', menge: 1, wer: [await s(() => window.__spiel.stand.arbeiter[0].id)] });
    await t.foto('arbeiter-mannschaft');
    await tippe('#handel-zu');
    await bis(() => window.__spiel.zustand === 'spiel');

    // Zum Ofen: Dort setzt man ihn ein
    await geheZu(-2.6, 0.3); await t.blicke('ofen');
    await steht('tun-text', 'Gaston hier einsetzen');
    await t.foto('arbeiter-einsetzen');
    await taste('e');
    await bis(() => window.__spiel.stand.arbeiter[0].platz === 'ofen' && !window.__spiel.stand.hand);
    // Die Schmelze geht jetzt um 30 % schneller
    const dauer = await s(async () => { const st = window.__spiel.stand; const vorher = st.spielzeit; Object.assign(st.ofen, { schmilzt: 1, rest: 5, dauer: 5 }); while (st.ofen.schmilzt) await new Promise((f) => setTimeout(f, 10)); return st.spielzeit - vorher; });
    assert.ok(dauer > 3.6 && dauer < 4.2, `${dauer} s`);

    // Colette wartet auf der Bank
    await geheZu(11.9, -3); await t.blicke('schule');
    await bis(() => /ansehen$/.test(document.getElementById('tun-text').textContent));
    await taste('e');
    await bis(() => window.__spiel.zustand === 'handel');
    await seite.click('.mann:has-text("Colette")'); await seite.click('[data-tu="mitnehmen"]');
    await bis(() => window.__spiel.stand.hand?.art === 'arbeiter');
    if (await s(() => window.__spiel.zustand) === 'handel') await seite.click('#handel-zu');
    // Mit dem Stift ins Bild getippt: an die Form
    await geheZu(-0.9, -0.35); await t.blicke('baute-1');
    await steht('tun-text', 'Colette hier einsetzen');
    await stift('mousePressed', 600, 300); await stift('mouseReleased', 600, 300);
    await bis(() => window.__spiel.stand.arbeiter[1].platz === 'baute-1');

    // Tauschen: Der Neue kommt an den Ofen, Gaston in die Hand und mit X auf die Bank
    await s(() => { const st = window.__spiel.stand; st.arbeiter.push({ ...st.arbeiter[0], id: 500, name: 'Marcel', selten: 'standard', platz: null, stufe: 1, lernt: null, zurueck: null }); st.hand = { art: 'arbeiter', menge: 1, wer: [500] }; });
    await geheZu(-2.6, 0.3); await t.blicke('ofen');
    await bis(() => /Marcel/.test(document.getElementById('tun-text').textContent));
    await taste('e');
    await bis(() => window.__spiel.stand.arbeiter.find((a) => a.id === 500).platz === 'ofen');
    await steht('einlagern-text', 'Auf die Bank');
    await taste('x');
    await bis(() => !window.__spiel.stand.hand);
    assert.deepEqual((await mannschaft()).slice(0, 3), ['Gaston:-:1', 'Colette:form:1', 'Marcel:ofen:1']);

    // Jemanden bei der Arbeit ansehen und in die Lehre schicken: Danach geht es gleich weiter, und nach einer Minute ist er zurück
    const dort = await s(() => { const { stand } = window.__spiel; return stand.bauten[0] && { x: stand.bauten[0].x, z: stand.bauten[0].z }; });
    await geheZu(dort.x + 1.0, dort.z + 0.8);
    await t.blicke([dort.x + 0.55, 0.45, dort.z]);
    for (const [dx, dz, h] of [[0.5, 0, 0.5], [0, 0.45, 0.5], [0, -0.45, 0.5], [-0.5, 0, 0.5], [0.45, 0.3, 0.5], [0.45, -0.3, 0.5], [-0.4, 0.3, 0.5]]) {
      await t.blicke([dort.x + dx, h, dort.z + dz]); await seite.waitForTimeout(80);
      if (await seite.textContent('#tun-text') === 'Colette ansehen') break;
    }
    await steht('tun-text', 'Colette ansehen');
    await taste('e');
    await bis(() => window.__spiel.zustand === 'handel');
    await t.foto('arbeiter-karte');
    await seite.click('[data-tu="ausbilden"]');
    await bis(() => window.__spiel.zustand === 'spiel');
    assert.equal((await mannschaft())[1], 'Colette:-:1 lernt');
    await s(() => { window.__spiel.stand.arbeiter[1].lernt = 0.3; });
    await bis(() => window.__spiel.stand.arbeiter[1].stufe === 2 && window.__spiel.stand.arbeiter[1].platz === 'baute-1');

    // Ein Monteur am zweiten Pfeiler: Er holt Träger aus der Sammelstation und setzt sie ein. Der Stand und die Ausbildung bleiben, wo sie sind
    await s(() => { const st = window.__spiel.stand; st.platziert = 1500; st.bauten.push({ id: 40, art: 'sammel', x: 33, z: -4.2, dreh: 0, traeger: 20 }); st.arbeiter.push({ ...st.arbeiter[0], id: 501, name: 'Henri', beruf: 'monteur', selten: 'standard', platz: null }); st.hand = { art: 'arbeiter', menge: 1, wer: [501] }; });
    await geheZu(33, -3.1); await t.blicke('baute-40');
    await steht('tun-text', 'Henri hier einsetzen');
    await taste('e');
    await s(() => { window.__spiel.tempo = 4; });
    await bis(() => window.__spiel.stand.platziert >= 1503);
    await s(() => { window.__spiel.tempo = 1; });
    await t.foto('arbeiter-monteur');

    // Nach dem Laden sind alle noch da, und Entlassen fragt erst nach
    const vorher = await mannschaft();
    await taste('Escape'); await bis(() => window.__spiel.zustand === 'pause');
    await t.oeffne(); await seite.click('#spielen');
    await bis(() => window.__spiel.zustand === 'spiel');
    assert.deepEqual(await mannschaft(), vorher);
    await geheZu(11.9, -3); await t.blicke('schule');
    await bis(() => /ansehen$/.test(document.getElementById('tun-text').textContent));
    await taste('e'); await bis(() => window.__spiel.zustand === 'handel');
    await seite.click('.mann:has-text("Marcel")'); await seite.click('[data-tu="entlassen"]');
    assert.equal((await mannschaft()).length, 4);
    assert.match(await seite.textContent('#mann'), /Marcel wirklich entlassen\? Das Geld kommt nicht zurück/);
    await seite.click('[data-tu="weg"]');
    await bis(() => window.__spiel.stand.arbeiter.length === 3);
    assert.deepEqual(t.fehler, []);
    console.log(`ok: Arbeiter, Schmelze mit Premium-Schmelzer in ${dauer.toFixed(1)} statt 5 s`);
  } catch (e) { process.exitCode = 1; console.error('FEHLGESCHLAGEN: Arbeiter', e, await s(() => JSON.stringify([document.getElementById('tun-text').textContent, document.getElementById('meldung').textContent, window.__spiel.zustand, window.__spiel.stand.hand, window.__spiel.stand.arbeiter, window.__spiel.hier()?.schluessel])).catch(() => ''), t.fehler); await t.foto('arbeiter-fehler').catch(() => {}); }
  await t.zu();
})();
