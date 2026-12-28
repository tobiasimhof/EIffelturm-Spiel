// Anfang und Ende im echten Browser. Aufruf: film.cjs anfang | ende

const assert = require('node:assert/strict');
const { starte } = require('./hilfe.cjs');
const { FERTIG } = require('./filmbilder.cjs');

(async () => {
  const teil = process.argv[2] ?? 'anfang', t = await starte({ film: true });
  const { seite } = t, s = (f, x) => seite.evaluate(f, x), bis = (f, x = null) => seite.waitForFunction(f, x, { timeout: 25000, polling: 30 });
  const taste = (k) => seite.keyboard.press(k, { delay: 40 }), zustand = (z) => bis((w) => window.__spiel.zustand === w, z);
  // Merkt sich, was alles zu sehen und zu lesen war
  const horche = () => s(() => { window.__gesehen = { bilder: [], texte: [], orte: [] }; const g = window.__gesehen, neu = (l, w) => { if (w && l.at(-1) !== w) l.push(w); }; window.__uhr = setInterval(() => { const w = window.__spiel.film.wo; if (!w) return; neu(g.bilder, w.id); if (!document.getElementById('film-text').hidden) neu(g.texte, document.getElementById('film-satz').textContent); if (!document.getElementById('film-ort').hidden) neu(g.orte, document.getElementById('film-ort').textContent); }, 15); });
  const gesehen = () => s(() => window.__gesehen);
  // Wie viele Gruppen in der Welt zu sehen sind und wie hell es ist: Nach dem Film muss alles wieder da sein
  const welt = () => s(() => { const { szene } = window.__spiel.welt; let hell = 0; for (const o of szene.children) if (o.isLight) hell += o.intensity; return [szene.children.filter((o) => o.visible && o.children.length > 3).length, Math.round(hell * 100), Math.round(szene.fog.near), szene.fog.color.getHexString(), window.__spiel.kamera.kamera.fov]; });
  try {
    await t.oeffne();
    if (teil === 'anfang') {
      await s(() => { window.__spiel.tempo = 3; });
      await horche();
      await seite.click('#spielen');
      await zustand('film');
      assert.ok(await seite.isHidden('#start')); assert.ok(await seite.isVisible('#film-weiter'));
      await zustand('spiel');
      const g = await gesehen();
      assert.deepEqual(g.bilder, ['flug', 'anstehen', 'nummer', 'erz']);
      for (const satz of ['Es ist die falsche.', '„Der Nächste! Du bist Nummer 73.“', '„Ich wollte eigentlich zur Weltausstellung.“']) assert.ok(g.texte.includes(satz), `${satz} fehlt: ${g.texte}`);
      // Danach steht man am Anfang, schaut nach vorn, und alles ist wie immer
      await s(() => { window.__spiel.tempo = 1; });
      assert.ok(await seite.isHidden('#film'));
      assert.deepEqual(await s(() => { const f = window.__spiel.stand.figur; return [f.x, f.y, f.z, window.__spiel.stand.platziert, window.__spiel.stand.ende]; }), [-0.8, 0, 4.6, 0, false]);
      assert.equal((await welt()).at(-1), 65);
      await seite.keyboard.down('w'); await bis(() => window.__spiel.stand.figur.z < 4); await seite.keyboard.up('w');
      // Von vorn beginnen: noch einmal, diesmal mit Esc übersprungen
      await taste('Escape'); await zustand('pause');
      assert.ok(await seite.isHidden('#film-ende'), 'Das Ende verrät das Menü noch nicht');
      await seite.click('#neu'); await seite.click('#neu'); await zustand('film');
      await seite.waitForTimeout(300); await taste('Escape'); await zustand('spiel');
      // Aus dem Menü ansehen, mit dem Knopf übersprungen: zurück ins Menü. Das eigene Spiel bleibt, wie es war
      await s(() => { window.__spiel.stand.geld = 77; window.__spiel.stand.spielzeit = 9; });
      await taste('Escape'); await zustand('pause'); await seite.click('#film-anfang'); await zustand('film'); await t.foto('film-test-anfang');
      await seite.click('#film-weiter'); await zustand('pause');
      assert.equal(await s(() => window.__spiel.stand.geld), 77);
    } else {
      // Ein Spielstand aus v0.60, in dem der Turm schon steht
      await s(FERTIG);
      await s(() => { const g = window.__spiel.stand, { stuerze, stuerzeAb, ende, ereignisse, uebung, arbeit, bau, bandbau, umbau, pause, liegt, ...roh } = g; localStorage.setItem('eiffelturm-spielstand', JSON.stringify({ ...roh, fassung: 30 })); });
      await t.oeffne();
      await s(() => { window.__spiel.tempo = 4; });
      await horche();
      assert.equal(await seite.textContent('#spielen'), 'Weiterspielen');
      await seite.click('#spielen'); await zustand('film');
      await bis(() => window.__spiel.film.wo?.id === 'pisa'); await t.foto('film-test-pisa');
      await bis(() => window.__spiel.film.wo?.id === 'abspann');
      const g = await gesehen();
      assert.deepEqual(g.bilder.filter((b) => b !== 'abspann'), ['fahne', 'london', 'alpen', 'pisa', 'newyork', 'schlange', 'namen']);
      assert.deepEqual(g.orte.slice(0, 5), ['London', 'In den Alpen', 'Pisa', 'New York', 'Paris, ein paar Wochen später']);
      for (const satz of ['„Der Nächste! Du bist Nummer 74.“', '„Keine Ahnung. Irgendein französischer Turm.“', 'Na ja, fast keine.']) assert.ok(g.texte.includes(satz), `${satz} fehlt: ${g.texte}`);
      const abspann = await seite.innerText('#abspann-inhalt'), zahlen = await s(() => [...document.querySelectorAll('.zahlen div')].map((o) => [...o.children].map((k) => k.textContent)));
      assert.deepEqual(zahlen, [['gespielt', '11 Std. 27 Min.'], ['Träger eingesetzt', '18.038', 'davon 11.541 poliert und 193 golden'], ['Stürze', '0', 'gezählt seit Version 0.61'], ['Arbeiter und Arbeiterinnen', '12']]);
      for (const was of ['Gaston Schmelzer', 'Basile Monteur', 'Claude von Anthropic, eine KI', 'Kenney']) assert.ok(abspann.includes(was), `${was} fehlt: ${abspann}`);
      assert.equal(await seite.textContent('#film-weiter'), 'Weiterspielen');
      // Der Abspann läuft von allein
      const oben = await s(() => document.getElementById('abspann').scrollTop); await bis((x) => document.getElementById('abspann').scrollTop > x + 40, oben); await t.foto('film-test-abspann');
      await seite.click('#film-weiter'); await zustand('spiel');
      await s(() => { window.__spiel.tempo = 1; });
      await seite.waitForTimeout(300);
      assert.equal(await seite.textContent('#meldung b'), 'Der nächste wird größer');
      assert.ok(await s(() => window.__spiel.stand.ende));
      const w = await welt(); assert.deepEqual(w.slice(1), [475, 70, 'dbe7ea', 65]); assert.ok(w[0] >= 8, `Gruppen: ${w}`);
      await t.foto('film-test-danach');
      // Beim nächsten Laden kommt es nicht noch einmal. Im Menü kann man es wieder ansehen, und zweimal Esc bringt einen zurück
      await taste('Escape'); await zustand('pause'); await t.oeffne(); await seite.click('#spielen'); await zustand('spiel'); await seite.waitForTimeout(500);
      assert.equal(await s(() => window.__spiel.zustand), 'spiel');
      await taste('Escape'); await zustand('pause'); await seite.click('#film-ende'); await zustand('film'); await seite.waitForTimeout(400);
      await taste('Escape'); await bis(() => window.__spiel.film.wo?.id === 'abspann'); await seite.waitForTimeout(400); await taste('Escape'); await zustand('pause');
    }
    assert.deepEqual(t.fehler, []);
    console.log(teil === 'anfang' ? 'ok: Anfang ansehen, überspringen, aus dem Menü, danach steht man am Start' : 'ok: Ende beim ersten Laden, alle Bilder, Abspann mit Zahlen, Hinweis danach, nicht noch einmal, aus dem Menü');
  } catch (e) { process.exitCode = 1; console.error(`FEHLGESCHLAGEN: Film ${teil}`, e, t.fehler, await s(() => JSON.stringify([window.__spiel.zustand, window.__spiel.film.wo, window.__gesehen])).catch(() => '')); await t.foto(`film-${teil}-fehler`).catch(() => {}); }
  await t.zu();
})();
