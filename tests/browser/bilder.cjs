// Macht Bilder von allen Arbeitsschritten zum Ansehen (test-output/).
// Aufruf: node tests/browser/bilder.cjs [name …]. Prüft nichts selbst, außer dass keine Fehler gemeldet werden.

const { starte } = require('./hilfe.cjs');

const f = (id, x, z, zustand = 'leer', rest = 0, dreh = 0) => ({ id, art: 'form', x, z, dreh, zustand, rest, dauer: 12 });
const VIELE = [f(1, -0.9, -1.2, 'kuehlt', 9), f(2, -0.9, -2.2, 'fertig'), f(3, -0.9, -3.2, 'kuehlt', 3), f(4, -0.8, 0.4, 'leer', 0, 1),
  { id: 5, art: 'ruehrmaschine', x: -4.95, z: -1.6, dreh: 0 }, { id: 6, art: 'walzmotor', x: 3.9, z: -1.3, dreh: 0 }];
const ALLES = ['schaufel', 'eimer', 'gurt-2', 'gurt-3', 'kelle-2', 'kelle-3', 'zange-2', 'zange-3', 'werkzeuge-1', 'werkzeuge-2', 'ofen-1', 'ofen-2', 'ofen-3', 'formen-1', 'walzwerk-1', 'walzwerk-2', 'walzwerk-3'];

// kamera: [Drehung, Neigung, Abstand als Mausrad]. taste: gedrückt halten. warte: Millisekunden bis zum Bild
const BILDER = {
  anfang: {},
  schmelzen: { figur: { x: -2.6, z: 0.1, blick: 3.4 }, ofen: { schmilzt: 1, rest: 3 }, kamera: [0.3, 0, -2] },
  giessen: { figur: { x: -0.9, z: -0.4, blick: 3.1 }, hand: { art: 'kelle', menge: 2 }, kamera: [0.6, 0, -4] },
  schaufel: { figur: { x: -5.2, z: 1.6, blick: 0.6 }, hand: { art: 'erz', menge: 3 }, gekauft: ['schaufel'], kamera: [-2.4, 0, -4] },
  walzen: { figur: { x: 1.9, z: -0.3, blick: 3.1 }, hand: { art: 'block', menge: 3 }, walzwerk: { traeger: 2 }, taste: 'e', kamera: [0.5, 0, -4] },
  seilzug: { figur: { x: 0.4, z: -3.9, blick: 3.1 }, platziert: 380, plus: 1, kamera: [0.5, -0.15, 2] },
  maschinen: { figur: { x: 0.6, z: 1.6, blick: 3.1 }, bauten: VIELE, gekauft: ALLES, ofen: { schmilzt: 3, rest: 3 }, walzwerk: { bloecke: 3, traeger: 2 }, hand: { art: 'traeger', menge: 3 }, platziert: 700, kamera: [0, 0.1, 1] },
  hinstellen: { figur: { x: -0.3, z: 1.6, blick: 3.1 }, lager: [f(9, 0, 0)], bau: true, kamera: [0.4, 0.1, 0] },
  'passt-nicht': { figur: { x: -1.6, z: 0.6, blick: 3.1 }, lager: [f(9, 0, 0)], bau: true, kamera: [-0.4, 0.05, 0] },
  einrasten: { figur: { x: -4.6, z: 1.2, blick: 3.1 }, lager: [{ id: 9, art: 'ruehrmaschine' }], bau: true, kamera: [0, 0.1, 0] },
  haendler: { figur: { x: 7.6, z: 2.2, blick: 3.1 }, geld: 30, kamera: [0, -0.1, -1] },
  werkzeuge: { figur: { x: 6.4, z: 0.5, blick: 3.1 }, geld: 21, gekauft: ['werkzeuge-1', 'schaufel', 'formen-1', 'gurt-2'], taste: 'e' },
  techbaum: { figur: { x: 9.2, z: 0.5, blick: 3.1 }, geld: 26, gekauft: ['werkzeuge-1', 'ofen-1', 'ofen-2', 'formen-1'], taste: 'e' },
  halb: { figur: { x: -4, z: 5, blick: 2.5 }, platziert: 800, kamera: [0.1, -0.75, 6] },
  fertig: { figur: { x: -7, z: 5.5, blick: 2.3 }, platziert: 1500, geld: 640, gekauft: ALLES, bauten: VIELE, kamera: [0.45, -0.95, 6], zahlen: true },
};

(async () => {
  const namen = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(BILDER);
  // Zwei Browser teilen sich die Arbeit, mehr macht ein Rechner ohne Grafikkarte nicht schneller
  await Promise.all([0, 1].map(async (nr) => {
    const meine = namen.filter((_, i) => i % 2 === nr);
    if (!meine.length) return;
    const t = await starte({ breite: 1120, hoehe: 630, frisch: true }), { seite } = t;
    for (const name of meine) {
      try {
        await t.oeffne();
        await seite.click('#spielen');
        await seite.evaluate(({ kamera, taste, bau, plus, zahlen, ...b }) => {
          const s = window.__spiel;
          s.tempo = 0.05;
          for (const [k, v] of Object.entries(b)) s.stand[k] = typeof v === 'object' && !Array.isArray(v) && s.stand[k] ? { ...s.stand[k], ...v } : v;
          if (kamera) s.kamera.drehe(...kamera);
        }, BILDER[name]);
        const { taste, bau, plus } = BILDER[name];
        await seite.waitForTimeout(300);
        if (bau) await seite.keyboard.press('q');
        if (taste) { await seite.keyboard.down(taste); await seite.waitForTimeout(300); }
        await seite.waitForTimeout(900);
        if (plus) await seite.evaluate((n) => { window.__spiel.stand.platziert += n; }, plus);
        await t.foto(`szene-${name}`);
        if (BILDER[name].zahlen) console.log(`${name}:`, await seite.evaluate(() => { const z = window.__spiel.zahlen; return `${z.calls} Zeichenaufrufe, ${z.triangles} Dreiecke`; }));
        if (taste) await seite.keyboard.up(taste);
      } catch (e) { process.exitCode = 1; console.error(`Bild ${name}:`, e.message); }
    }
    if (t.fehler.length) { process.exitCode = 1; console.error(t.fehler.join('\n')); }
    await t.zu();
  }));
})();
