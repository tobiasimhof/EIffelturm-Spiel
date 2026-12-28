// Macht Bilder von Anfang und Ende zum Ansehen (test-output/film-….png). Prüft nichts, das macht film.cjs.
// Aufruf: node tests/browser/filmbilder.cjs [bild:sekunde …], zum Beispiel london:3 schlange:13. Ohne Angabe je ein paar aus jedem Bild.

const { starte } = require('./hilfe.cjs');

const ALLE = ['flug:2', 'flug:7', 'anstehen:2', 'anstehen:6', 'nummer:3', 'nummer:10.5', 'erz:0.6', 'erz:3.6', 'fahne:4', 'fahne:9.6', 'fahne:11.5', 'london:1', 'london:3', 'alpen:2', 'alpen:4', 'pisa:1.5', 'pisa:4.5', 'newyork:2', 'newyork:6', 'schlange:3', 'schlange:10', 'schlange:13', 'schlange:18', 'namen:3', 'namen:12', 'abspann:6'];
// Ein fertiger Turm mit ein paar Leuten und Zahlen für den Abspann
const FERTIG = `(async () => {
  const { GANZ } = await import('./src/daten/turm.js?v=' + (await (await fetch('src/version.js')).text()).match(/'(.*)'/)[1]);
  const g = window.__spiel.stand, NAMEN = ['Gaston', 'Colette', 'Pierre', 'Odette', 'Marcel', 'Achille', 'Yvette', 'Henri', 'Simone', 'Hugo', 'Marie', 'Basile'], BERUFE = ['ofen', 'kuehlen', 'walzwerk', 'greifarm', 'kran', 'monteur'];
  Object.assign(g, { platziert: 18038, jePfeiler: [...GANZ], gesetzt: [], guete: Array.from({ length: 18038 }, (_, i) => (i < 5000 || (i * 7919) % 10 === 0 ? 0 : (i * 104729) % 61 === 0 ? 2 : 1)).join(''), spielzeit: 41230, stuerze: 17, warBeimHaendler: true, automatik: true, gekauft: ['transport-1', 'plan-kran', 'plan-aufzug', 'aufzug'], aufzug: { ...g.aufzug, buehne: 88.152, abgebaut: true } });
  g.arbeiter = NAMEN.map((name, i) => ({ id: 100 + i, beruf: BERUFE[i % 6], selten: 'standard', stufe: 1 + i % 5, name, bart: i % 2 === 0, platz: null, lernt: null, zurueck: null }));
})()`;

module.exports = { FERTIG };
if (require.main === module) (async () => {
  const wahl = process.argv.slice(2).length ? process.argv.slice(2) : ALLE, je = Math.ceil(wahl.length / 3);
  await Promise.all([0, 1, 2].map((k) => wahl.slice(k * je, (k + 1) * je)).filter((l) => l.length).map(async (hier) => {
    const t = await starte({ breite: +(process.env.BREITE ?? 1280), hoehe: +(process.env.HOEHE ?? 720), dichte: +(process.env.DICHTE ?? 1), film: true, zeichnen: true });
    await t.oeffne();
    await t.seite.evaluate(FERTIG);
    let film = '';
    for (const w of hier) {
      const [id, sek] = w.split(':'), soll = ['flug', 'anstehen', 'nummer', 'erz'].includes(id) ? 'anfang' : 'ende';
      if (film !== soll) { film = soll; await t.seite.evaluate((n) => window.__spiel.starteFilm(n, true), soll); }
      await t.seite.evaluate(([i, s]) => { window.__spiel.tempo = 1; window.__spiel.film.springe(i, Math.max(0, s - 0.6)); }, [id, +sek]);
      // Ein paar Schritte laufen lassen, damit Bewegungen und Schatten stimmen, dann anhalten
      await t.seite.waitForFunction((s) => window.__spiel.film.wo.t >= s, +sek, { timeout: 240000 });
      await t.seite.evaluate(() => { window.__spiel.tempo = 0; });
      const n = await t.seite.evaluate(() => window.__spiel.bilder); await t.seite.waitForFunction((x) => window.__spiel.bilder > x + 4, n, { timeout: 240000 });
      await t.seite.screenshot({ path: `${require('./hilfe.cjs').AUSGABE}/film-${id}-${sek}.png` });
      console.log(id, sek, await t.seite.evaluate(() => { const z = window.__spiel.zahlen; return `${z.triangles} Dreiecke`; }));
    }
    if (t.fehler.length) { process.exitCode = 1; console.error(t.fehler.join('\n')); }
    await t.zu();
  }));
})();
