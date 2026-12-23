// Macht Bilder von allen Arbeitsschritten zum Ansehen (test-output/). Aufruf: node tests/browser/bilder.cjs
// Prüft nichts selbst, außer dass keine Fehler gemeldet werden.

const { starte } = require('./hilfe.cjs');

const BILDER = {
  ruehren: { figur: { x: -3.4, z: -0.2 }, ofen: { erz: 2, kohle: 1, fluessig: false } },
  giessen: { figur: { x: -0.9, z: -0.45 }, hand: { art: 'kelle', menge: 1 } },
  walzen: { figur: { x: 1.9, z: -0.3 }, hand: { art: 'block', menge: 1 }, walzwerk: { traeger: 2 } },
  platzieren: { figur: { x: 0.2, z: -4.3 }, hand: { art: 'traeger', menge: 1 }, platziert: 21 },
  fertig: { figur: { x: -1.2, z: 1.5, blick: 3 }, platziert: 64, geld: 64, _kamera: [0.5, -0.12, 4] },
};

(async () => {
  const teile = process.argv.slice(2);
  await Promise.all((teile.length ? teile : Object.keys(BILDER)).map(async (name) => {
    const t = await starte({ breite: 1120, hoehe: 630, zeichnen: true });
    try {
      await t.oeffne();
      await t.seite.click('#spielen');
      await t.seite.evaluate(({ _kamera, ...b }) => {
        const s = window.__spiel;
        for (const [k, v] of Object.entries(b)) s.stand[k] = typeof v === 'object' && s.stand[k] ? { ...s.stand[k], ...v } : v;
        if (_kamera) s.kamera.drehe(..._kamera);
      }, BILDER[name]);
      if (name !== 'fertig') {
        await t.seite.keyboard.down('e');
        await t.seite.waitForFunction(() => window.__spiel.stand.arbeit?.fortschritt > 0.45, null, { timeout: 40000, polling: 20 });
        await t.seite.evaluate(() => { window.__spiel.tempo = 0.02; });
        await t.seite.waitForTimeout(500);
      } else await t.seite.waitForTimeout(5000);
      await t.foto(`arbeit-${name}`);
      if (t.fehler.length) throw new Error(t.fehler.join('\n'));
    } catch (e) { process.exitCode = 1; console.error(`Bild ${name}:`, e.message); }
    await t.zu();
  }));
})();
