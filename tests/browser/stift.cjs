// Tablet mit Tastatur und Stift: ziehen zum Umsehen, Menü-Knopf antippen, gleichzeitig laufen

const assert = require('node:assert/strict');
const { starte } = require('./hilfe.cjs');

(async () => {
  const t = await starte({ breite: 1186, hoehe: 741, hasTouch: true });
  const { seite } = t;
  const cdp = await t.kontext.newCDPSession(seite);
  const stift = (type, x, y) => cdp.send('Input.dispatchMouseEvent', { type, x, y, pointerType: 'pen', button: 'left', buttons: type === 'mouseReleased' ? 0 : 1, clickCount: type === 'mouseMoved' ? 0 : 1 });
  const tippe = async (wahl) => { const b = await seite.locator(wahl).boundingBox(); const x = b.x + b.width / 2, y = b.y + b.height / 2; await stift('mousePressed', x, y); await stift('mouseReleased', x, y); };
  // Wo steht das im Bild, in Pixeln?
  const stelle = (x, y, z) => seite.evaluate((p) => { const k = window.__spiel.kamera.kamera, v = k.position.clone().set(...p).project(k); return [((v.x + 1) / 2) * innerWidth, ((1 - v.y) / 2) * innerHeight]; }, [x, y, z]);
  const hole = () => seite.evaluate(() => { const s = window.__spiel; return { w: s.kamera.drehung, n: s.kamera.neigung, z: s.zustand, f: { ...s.stand.figur }, lock: !!document.pointerLockElement, klick: !document.getElementById('klick').hidden }; });
  try {
    await t.oeffne();
    await tippe('#spielen'); await seite.waitForTimeout(500);
    let a = await hole();
    assert.equal(a.z, 'spiel'); assert.ok(!a.lock, 'der Stift fängt keinen Zeiger'); assert.ok(!a.klick, 'kein Maus-Hinweis für den Stift');
    await seite.keyboard.down('w');
    await stift('mousePressed', 600, 400);
    for (let i = 1; i <= 8; i++) { await stift('mouseMoved', 600 - i * 25, 400 + i * 5); await seite.waitForTimeout(40); }
    await stift('mouseReleased', 400, 440);
    await seite.waitForTimeout(250);
    await seite.keyboard.up('w');
    let b = await hole();
    assert.equal(b.z, 'spiel');
    assert.ok(b.w > a.w + 0.4, `Ziehen nach links dreht nach links (${b.w - a.w})`); assert.ok(b.n > a.n, 'Ziehen nach unten kippt');
    assert.ok(Math.hypot(b.f.x - a.f.x, b.f.z - a.f.z) > 0.5, 'dabei läuft die Figur weiter');
    await seite.waitForTimeout(200);
    b = await hole();
    await stift('mouseMoved', 700, 300); await seite.waitForTimeout(250);
    assert.equal((await hole()).w, b.w, 'ohne Aufsetzen dreht sich nichts');
    // Finger
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: 700, y: 400 }] });
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: 800, y: 400 }] });
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await seite.waitForTimeout(300);
    assert.ok((await hole()).w < b.w - 0.2, 'auch mit dem Finger');
    await t.foto('tablet');
    // Antippen = ein Handgriff, liegen lassen = halten, die Hinweise unten sind Knöpfe
    const bis = (f, wert) => seite.waitForFunction(f, wert, { timeout: 15000, polling: 30 });
    await seite.evaluate(() => { Object.assign(window.__spiel.stand.figur, { x: -5.3, z: 1.3 }); window.__spiel.stand.los.erz = 0.9; });
    await t.blicke('erz');
    await bis(() => window.__spiel.hier()?.schluessel === 'erz');
    b = await hole();
    await stift('mousePressed', 600, 300); await stift('mouseReleased', 600, 300);
    await bis(() => window.__spiel.stand.hand?.art === 'erz');
    assert.equal((await hole()).w, b.w, 'Antippen dreht nicht');
    await seite.evaluate(() => { const s = window.__spiel.stand; Object.assign(s.figur, { x: 1.9, z: -0.3 }); s.hand = null; s.walzwerk.bloecke = 1; });
    await t.blicke('walzwerk');
    await bis(() => !document.getElementById('tun-halten').hidden);
    await stift('mousePressed', 600, 300);
    await bis(() => window.__spiel.stand.walzwerk.traeger === 1);
    await stift('mouseReleased', 600, 300);
    await bis(() => !document.getElementById('tun').classList.contains('haelt'));
    await seite.evaluate(() => { Object.assign(window.__spiel.stand.walzwerk, { bloecke: 1, traeger: 0 }); });
    await bis(() => !document.getElementById('tun-halten').hidden);
    const knopf = await seite.locator('#tun').boundingBox();
    await stift('mousePressed', knopf.x + 40, knopf.y + 20);
    await bis(() => window.__spiel.stand.walzwerk.traeger === 1);
    await stift('mouseReleased', knopf.x + 40, knopf.y + 20);
    await bis(() => document.getElementById('tun-text').textContent === 'Träger nehmen');
    await tippe('#tun');
    await bis(() => window.__spiel.stand.hand?.art === 'traeger');
    // Zwei Stationen im Bild: Bedient wird, was man antippt, auch wenn man woanders hinschaut
    await seite.evaluate(() => { const s = window.__spiel.stand; Object.assign(s.figur, { x: -1.9, z: -0.2 }); s.hand = null; s.bauten[0].zustand = 'fertig'; Object.assign(s.ofen, { erz: 1, kohle: 1 }); });
    await t.blicke([-2.35, 0.5, -1.4]);
    await bis(() => document.getElementById('tun-text').textContent === 'Rühren und schmelzen');
    await seite.waitForTimeout(150);
    b = await hole();
    const form = await stelle(-1.55, 0.2, -1.2);
    assert.ok(form[0] > 800 && form[0] < 1180 && form[1] < 735, `die Form ist im Bild (${form})`);
    await stift('mousePressed', ...form); await stift('mouseReleased', ...form);
    await bis(() => window.__spiel.stand.hand?.art === 'block');
    assert.ok(!(await seite.evaluate(() => window.__spiel.stand.ofen.schmilzt)), 'der Ofen bleibt aus');
    assert.equal((await hole()).w, b.w);
    // Umstellen nur mit dem Stift
    await seite.evaluate(() => { const s = window.__spiel.stand; Object.assign(s.figur, { x: -0.9, z: -0.4 }); s.hand = null; });
    await t.blicke([-0.9, 0.17, -1.2]);
    await bis(() => !document.getElementById('umstellen').hidden);
    await tippe('#umstellen');
    await bis(() => window.__spiel.stand.bau && !document.getElementById('drehen').hidden);
    await tippe('#drehen');
    await bis(() => window.__spiel.stand.bau.dreh === 1);
    // Einrasten aus und wieder an
    assert.equal(await seite.textContent('#frei-text'), 'Frei bauen');
    await tippe('#frei');
    await bis(() => window.__spiel.stand.freiBauen && document.getElementById('frei-text').textContent === 'Einrasten');
    await tippe('#frei');
    await bis(() => !window.__spiel.stand.freiBauen);
    await seite.evaluate(() => { Object.assign(window.__spiel.stand.figur, { x: 4, z: 5 }); window.__spiel.kamera.schaue(0, 0.5); });
    await bis(() => document.getElementById('tun-text').textContent === 'Hier hinstellen');
    await stift('mousePressed', 600, 300); await stift('mouseReleased', 600, 300);
    await bis(() => !window.__spiel.stand.bau && window.__spiel.stand.bauten.length === 1);
    // Springen mit dem Knopf im Bild
    await seite.evaluate(() => { window.__hoch = 0; const uhr = setInterval(() => { window.__hoch = Math.max(window.__hoch, window.__spiel.stand.figur.y); }, 5); setTimeout(() => clearInterval(uhr), 9000); });
    await tippe('#springen');
    await bis(() => window.__hoch > 0.3 && window.__spiel.stand.figur.y === 0);
    // Einen Träger dort einsetzen, wo man hintippt
    await seite.evaluate(() => { const s = window.__spiel.stand; s.hand = { art: 'traeger', menge: 1 }; Object.assign(s.figur, { x: -1, z: -5.5 }); });
    await t.blicke([-1, 0.9, -7.05]);
    await bis(() => document.getElementById('tun-text').textContent === 'Träger einsetzen');
    const fuss = await stelle(-1, 0.6, -7.05);
    await stift('mousePressed', ...fuss); await stift('mouseReleased', ...fuss);
    await bis(() => window.__spiel.stand.platziert === 1 && !window.__spiel.stand.hand);
    // Beim Händler kaufen
    await seite.evaluate(() => { const s = window.__spiel.stand; Object.assign(s.figur, { x: 6.4, z: 0.4 }); s.geld = 15; });
    await t.blicke('werkzeuge');
    await bis(() => document.getElementById('tun-text').textContent === 'Ansehen, was es gibt');
    await tippe('#tun');
    await bis(() => window.__spiel.zustand === 'handel');
    await tippe('[data-ware="schlag-2"]');
    assert.deepEqual(await seite.evaluate(() => window.__spiel.stand.gekauft), [], 'Antippen zeigt nur die Erklärung');
    await tippe('#kaufen');
    await bis(() => window.__spiel.stand.gekauft.includes('schlag-2'));
    await tippe('#handel-zu');
    await bis(() => window.__spiel.zustand === 'spiel');
    // Förderband direkt auf den Boden zeichnen, die Kamera bleibt dabei stehen
    await seite.evaluate(() => { const s = window.__spiel; s.stand.geld = 20; s.stand.gekauft.push('transport-1'); Object.assign(s.stand.figur, { x: 5, z: 4 }); s.kamera.schaue(0, 0.45); });
    await seite.waitForTimeout(600);
    await tippe('#band');
    await bis(() => !!window.__spiel.stand.bandbau && !document.getElementById('fertig').closest('[hidden]'));
    b = await hole();
    await stift('mousePressed', 480, 320);
    await bis(() => !!window.__spiel.stand.bandbau?.von);
    for (let i = 1; i <= 6; i++) { await stift('mouseMoved', 480 + i * 75, 320); await seite.waitForTimeout(60); }
    await bis(() => window.__spiel.band()?.zellen.length > 3);
    await t.foto('band-stift');
    await stift('mouseReleased', 930, 320);
    await bis(() => window.__spiel.stand.baender.length === 1 && !!window.__spiel.stand.bandbau?.band);
    assert.equal((await hole()).w, b.w, 'beim Zeichnen dreht sich nichts');
    // Danach geht es am Ende weiter: Antippen legt das nächste Stück, Q nimmt es zurück, „Fertig“ hört auf
    const lang = () => seite.evaluate(() => window.__spiel.stand.baender[0].zellen.length), vorher = await lang();
    const naechstes = await seite.evaluate(() => { const [x, z] = window.__spiel.stand.baender[0].zellen.at(-1); return [x, z - 0.5]; });
    const dort = await stelle(naechstes[0], 0, naechstes[1]);
    await stift('mousePressed', ...dort); await seite.waitForTimeout(120); await stift('mouseReleased', ...dort);
    await bis((n) => window.__spiel.stand.baender[0].zellen.length === n + 1, vorher);
    assert.equal(await seite.textContent('#umstellen-text'), 'Letztes Stück zurück');
    await tippe('#umstellen');
    await bis((n) => window.__spiel.stand.baender[0].zellen.length === n, vorher);
    await tippe('#fertig');
    await bis(() => !window.__spiel.stand.bandbau && !document.getElementById('band').hidden);
    // Mit der Gießrinne tippt man an, was man legen will
    await seite.evaluate(() => { const { stand } = window.__spiel; stand.gekauft.push('rinne'); stand.geld = 60; Object.assign(stand.figur, { x: -1.4, z: 3 }); });
    await t.blicke([-3, 0, 0.8]);
    await bis(() => document.getElementById('band-text').textContent === 'Band oder Rinne'); // vorher rutscht der Knopf noch, wenn der Text wechselt
    await tippe('#band');
    const gewaehlt = (w) => bis((x) => document.querySelector('#wahl .an')?.textContent === x && window.__spiel.stand.bandbau?.rinne === (x === 'Gießrinne'), w);
    await gewaehlt('Gießrinne');
    await tippe('#wahl-band'); await gewaehlt('Förderband');
    await tippe('#wahl-rinne'); await gewaehlt('Gießrinne');
    // Vom Ofen aus nach vorn zeichnen, dann mitten auf der Rinne ansetzen und zur Seite zeichnen
    const zeichne = async (von, nach) => {
      const a = await stelle(...von), z = await stelle(...nach);
      await stift('mousePressed', ...a);
      for (let i = 1; i <= 6; i++) { await stift('mouseMoved', a[0] + (z[0] - a[0]) * i / 6, a[1] + (z[1] - a[1]) * i / 6); await seite.waitForTimeout(60); }
      await seite.waitForTimeout(120);
      await stift('mouseReleased', ...z);
    };
    await zeichne([-3, 0, 0.1], [-3, 0, 1.5]);
    await bis(() => window.__spiel.stand.baender.filter((b) => b.rinne).length === 1);
    await zeichne([-3, 0.28, 1], [-1.5, 0, 1]);
    await bis(() => window.__spiel.stand.baender.filter((b) => b.rinne).length === 2);
    const [stamm, ast] = await seite.evaluate(() => window.__spiel.stand.baender.filter((b) => b.rinne).map((b) => b.zellen));
    assert.deepEqual([stamm.map(String), ast.map(String)], [['-3,0', '-3,0.5', '-3,1', '-3,1.5'], ['-2.5,1', '-2,1', '-1.5,1']]);
    await t.foto('rinne-stift');
    await tippe('#fertig');
    await bis(() => !window.__spiel.stand.bandbau);
    await seite.evaluate(() => { const { stand } = window.__spiel; stand.baender = stand.baender.filter((b) => !b.rinne); stand.umbau++; });
    // Den ganzen Ofen umstellen: antippen, drehen, woanders hinschauen, hinstellen
    await seite.evaluate(() => { Object.assign(window.__spiel.stand.figur, { x: -3.2, z: 0 }); });
    await t.blicke('ofen');
    await bis(() => document.getElementById('umstellen-text').textContent === 'Ofen umstellen');
    await tippe('#umstellen');
    await bis(() => window.__spiel.stand.bau?.baute.anlage === 'ofen' && !document.getElementById('drehen').hidden);
    await tippe('#drehen');
    await seite.evaluate(() => { Object.assign(window.__spiel.stand.figur, { x: 1, z: 6 }); });
    await t.blicke([1, 0, 2.6]);
    await bis(() => document.getElementById('tun-text').textContent === 'Hier hinstellen');
    await t.foto('ofen-stift');
    await tippe('#tun');
    await bis(() => !window.__spiel.stand.bau && window.__spiel.stand.anlagen.ofen?.dreh === 1);
    await tippe('#menueknopf'); await seite.waitForTimeout(300);
    assert.equal((await hole()).z, 'pause');
    await t.foto('tablet-menue');
    await tippe('#weiter'); await seite.waitForTimeout(300);
    assert.equal((await hole()).z, 'spiel');
    assert.deepEqual(t.fehler, []);
    console.log('ok: Tablet mit Stift');
  } catch (e) { process.exitCode = 1; console.error('FEHLGESCHLAGEN: Stift', e); await t.foto('stift-fehler'); }
  await t.zu();
})();
