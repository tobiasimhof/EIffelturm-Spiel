// Musik im echten Browser: Sie läuft wirklich, wechselt beim Streik, spielt an der Spitze und bei der Fahne Clair de Lune, hört beim Regler auf 0 auf, und im Menü stehen alle Lizenzen

const assert = require('node:assert/strict');
const { starte } = require('./hilfe.cjs');

(async () => {
  const t = await starte({ musik: true }), geladen = [], abgebrochen = [];
  const { seite } = t, s = (f, x) => seite.evaluate(f, x), bis = (f, x = null) => seite.waitForFunction(f, x, { timeout: 25000, polling: 30 });
  seite.on('request', (r) => { if (r.url().endsWith('.mp3')) geladen.push(r.url().split('/').pop()); });
  // Löst ein Stück das andere ab, bricht das Spiel den Rest vom Laden selbst ab. Alles andere bleibt ein Fehler
  seite.on('requestfailed', (r) => { if (r.url().endsWith('.mp3') && r.failure()?.errorText === 'net::ERR_ABORTED') abgebrochen.push(`nicht geladen: ${r.url()}`); });
  const spielt = (stueck) => bis((w) => { const l = window.__spiel.musik.laeuft; return l?.stueck === w && l.spielt && l.sek > 0.3 && l.laut > 0; }, stueck);
  const menue = async (auf) => { await seite.keyboard.press(auf ? 'Escape' : 'p', { delay: 40 }); await bis((z) => window.__spiel.zustand === z, auf ? 'pause' : 'spiel'); };
  try {
    await t.oeffne();
    await seite.click('#spielen'); await bis(() => window.__spiel.zustand === 'spiel');
    await seite.waitForTimeout(500);
    assert.deepEqual(geladen, [], 'Zuerst ist es still, und nichts wird geladen');
    // Oben auf der zweiten Etage kommt nach drei Sekunden das Aquarium. Dafür zählt nur die Höhe
    const hoch = (y) => s((h) => { clearInterval(window.__halte); if (h) window.__halte = setInterval(() => { Object.assign(window.__spiel.stand.figur, { y: h }); delete window.__spiel.stand.figur.luft; }, 5); }, y);
    await hoch(38); await spielt('aquarium');
    // Streik: sofort Can-Can
    await s(() => { window.__spiel.stand.streik.an = true; window.__streik = setInterval(() => { window.__spiel.stand.streik.an = true; }, 5); }); await spielt('cancan');
    assert.deepEqual(geladen, ['aquarium.mp3', 'can-can.mp3']);
    // Der Regler: leiser, dann aus. Die Einstellung bleibt
    await menue(true);
    await seite.fill('#musik', '20'); assert.equal(await seite.textContent('#musik-wert'), '20 %'); 
    await bis(() => Math.abs(window.__spiel.musik.laeuft.laut - 0.15) < 0.01);
    await seite.fill('#musik', '0'); assert.equal(await seite.textContent('#musik-wert'), 'aus'); await bis(() => !window.__spiel.musik.laeuft);
    await seite.fill('#musik', '35');
    // Alle sieben Stücke mit Link zur Lizenz
    await seite.click('#mitwirkende summary');
    assert.equal(await seite.locator('#mitwirkende a').count(), 7); for (const wer of ['Tohbsn', 'Seattle Youth Symphony', 'Laurens Goedhart']) assert.ok(await seite.isVisible(`#mitwirkende >> text=${wer}`), wer);
    await seite.locator('#mitwirkende').scrollIntoViewIfNeeded(); await t.foto('musik-menue');
    await s(() => { clearInterval(window.__streik); window.__spiel.stand.streik.an = false; });
    await hoch(0); await menue(false); await seite.waitForTimeout(400); assert.equal(await s(() => window.__spiel.musik.laeuft), null, 'Nach dem Streik ist Ruhe');
    // An der Spitze Clair de Lune, und wenn die Fahne steigt, der Ausschnitt daraus
    await s(() => { window.__spiel.stand.aufzug.abgebaut = true; }); await hoch(await s(async () => (await import('./src/daten/turm.js')).SPITZE.y)); await spielt('clairdelune');
    assert.equal(geladen.at(-1), 'clair-de-lune.mp3');
    await hoch(0); await s(() => window.__spiel.starteFilm('ende')); await bis(() => window.__spiel.film.wo?.id === 'fahne'); await bis(() => window.__spiel.musik.laeuft?.moment === 'fahne' && window.__spiel.musik.laeuft.sek > 0.3);
    assert.equal(geladen.at(-1), 'clair-de-lune-fahne.mp3');
    await t.oeffne(); assert.equal(await seite.inputValue('#musik'), '35');
    assert.deepEqual(t.fehler.filter((f) => !abgebrochen.includes(f)), []);
    console.log('ok: Musik oben, beim Streik, an der Spitze und bei der Fahne, Regler, Lizenzen im Menü');
  } catch (e) { process.exitCode = 1; console.error('FEHLGESCHLAGEN: Musik', e, t.fehler, geladen, await s(() => JSON.stringify([window.__spiel.zustand, window.__spiel.musik.laeuft, window.__spiel.musik.stille, window.__spiel.stand.figur])).catch(() => '')); await t.foto('musik-fehler').catch(() => {}); }
  await t.zu();
})();
