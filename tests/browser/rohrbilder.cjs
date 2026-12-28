// Macht Bilder von allem, was man durch die Fernrohre entdecken kann (test-output/rohr-….png). Aufruf: node tests/browser/rohrbilder.cjs [maler frosch …]

const { starte, AUSGABE } = require('./hilfe.cjs');
const { FERTIG } = require('./filmbilder.cjs');
const ALLE = ['maler', 'schriftsteller', 'buffalo', 'edison', 'betrueger', 'baguette', 'schlange', 'frosch', 'angler', 'pantomime'];

(async () => {
  const wahl = process.argv.slice(2).length ? process.argv.slice(2) : ALLE, je = Math.ceil(wahl.length / 3), feld = +(process.env.FELD ?? 6);
  await Promise.all([0, 1, 2].map((k) => wahl.slice(k * je, (k + 1) * je)).filter((l) => l.length).map(async (hier) => {
    const t = await starte({ breite: 1280, hoehe: 720, dichte: +(process.env.DICHTE ?? 1), zeichnen: true }), { seite } = t;
    await t.oeffne(); await seite.evaluate(FERTIG); await seite.click('#spielen'); await seite.waitForFunction(() => window.__spiel.zustand === 'spiel');
    for (const id of hier) {
      await seite.evaluate((w) => { const s = window.__spiel, nr = s.funde.find((f) => f.id === w).von[0]; if (s.rohr?.nr !== nr) { if (s.rohr) document.getElementById('rohr-zu').click(); s.stand.ereignisse.push({ typ: 'fernrohr', nr }); } }, id);
      await seite.waitForFunction(() => !!window.__spiel.rohr);
      // Dorthin zielen, wo es gerade ist
      await seite.evaluate(([w, f]) => { clearInterval(window.__ziel); window.__ziel = setInterval(() => window.__spiel.ziele(w, f), 20); }, [id, feld]);
      await seite.waitForFunction((w) => window.__spiel.stand.entdeckt.includes(w), id, { timeout: 120000 });
      const n = await seite.evaluate(() => window.__spiel.bilder); await seite.waitForFunction((x) => window.__spiel.bilder > x + 3, n, { timeout: 120000 });
      await seite.screenshot({ path: `${AUSGABE}/rohr-${id}.png` });
      console.log(id, await seite.evaluate(() => window.__spiel.zahlen.triangles));
    }
    if (t.fehler.length) { process.exitCode = 1; console.error(t.fehler.join('\n')); }
    await t.zu();
  }));
})();
