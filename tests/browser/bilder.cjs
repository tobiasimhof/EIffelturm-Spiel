// Macht Bilder von allen Arbeitsschritten zum Ansehen (test-output/).
// Aufruf: node tests/browser/bilder.cjs [name …]. Prüft nichts selbst, außer dass keine Fehler gemeldet werden.

const { starte } = require('./hilfe.cjs');

const f = (id, x, z, zustand = 'leer', rest = 0, dreh = 0) => ({ id, art: 'form', x, z, dreh, zustand, rest, dauer: 5 });
// Ein gerades Band von a nach b, dazu die Waren darauf
const band = (id, [ax, az], [bx, bz], ware = []) => { const n = Math.round(Math.hypot(bx - ax, bz - az) / 0.5); return { id, zellen: Array.from({ length: n + 1 }, (_, i) => [ax + ((bx - ax) * i) / n, az + ((bz - az) * i) / n]), ware: ware.map(([art, ort]) => ({ art, ort })) }; };
const arm = (id, x, z) => ({ id, art: 'greifarm', x, z, dreh: 0, rest: 0, hand: null });
const VIELE = [f(1, -0.9, -1.2, 'kuehlt', 4.5), f(2, -0.9, -2.2, 'fertig'), f(3, -0.9, -3.2, 'kuehlt', 1.5), f(4, -0.8, 0.4, 'leer', 0, 1),
  { id: 5, art: 'ruehrmaschine', x: -4.95, z: -1.6, dreh: 0 }, { id: 6, art: 'walzmotor', x: 3.9, z: -1.3, dreh: 0 }];
const bis = (name, n) => Array.from({ length: n - 1 }, (_, i) => `${name}-${i + 2}`);
const HAND = [...bis('schlag', 5), ...bis('trag', 4), ...bis('ofen', 5), ...bis('walze', 5)]; // alles aus der Anfangsphase
const ALLES = [...HAND, 'tempo-1', 'tempo-2', 'kuehl-1', 'plan-ruehren', 'plan-walzen', 'transport-1'];
const reihe = (n, zustand = 'fertig') => Array.from({ length: n }, (_, i) => f(i + 1, i < 3 ? -0.9 : 0.5, -1.2 - (i % 3), zustand, zustand === 'kuehlt' ? 3 : 0));
// Am Erzhaufen, von vorn gesehen. taste: so lange klicken, bis das Bild gemacht ist
const amErz = (schlag, trag, menge) => ({ figur: { x: -5.6, z: 1.7, blick: 3.1 }, los: { erz: 0.4, kohle: 0 }, hand: menge ? { art: 'erz', menge } : null, gekauft: [...bis('schlag', schlag), ...bis('trag', trag)], klopfe: true, kamera: [-2.2, 0, -4] });

// kamera: [Drehung, Neigung, Abstand als Mausrad]. taste: gedrückt halten. warte: Millisekunden bis zum Bild
const BILDER = {
  anfang: {},
  schmelzen: { figur: { x: -2.6, z: 0.1, blick: 3.4 }, ofen: { schmilzt: 1, rest: 3 }, kamera: [0.3, 0, -2] },
  giessen: { figur: { x: -0.9, z: -0.4, blick: 3.1 }, hand: { art: 'kelle', menge: 2 }, kamera: [0.6, 0, -4] },
  schlag1: amErz(1, 1, 0), schlag2: amErz(2, 2, 1), schlag3: amErz(3, 2, 1), schlag4: amErz(4, 3, 2), schlag5: amErz(5, 4, 3),
  korb: { ...amErz(3, 2, 2), klopfe: false, figur: { x: -2.6, z: 1.2, blick: 0.6 }, kamera: [-2.4, 0, -5] },
  eimer: { ...amErz(4, 3, 3), klopfe: false, figur: { x: -2.6, z: 1.2, blick: 0.6 }, kamera: [-2.4, 0, -5] },
  karre: { ...amErz(5, 4, 5), klopfe: false, figur: { x: -2.6, z: 1.2, blick: 0.6 }, kamera: [-2.0, 0, -4] },
  auflegen: { figur: { x: 1.9, z: -0.3, blick: 3.1 }, hand: { art: 'block', menge: 5 }, walzwerk: { bloecke: 2 }, gekauft: HAND, bauten: reihe(5, 'leer'), kamera: [0.5, 0, -3] },
  walzen: { figur: { x: 1.9, z: -0.3, blick: 3.1 }, gekauft: bis('walze', 3), walzwerk: { bloecke: 5 }, taste: 'e', kamera: [0.5, 0, -4] },
  walzen5: { figur: { x: 1.9, z: -0.3, blick: 3.1 }, gekauft: HAND, walzwerk: { bloecke: 5 }, taste: 'e', kamera: [0.5, 0, -4] },
  'traeger-tragen': { figur: { x: 1.4, z: -2.8, blick: 2.4 }, gekauft: HAND, bauten: reihe(5, 'kuehlt'), hand: { art: 'traeger', menge: 5 }, kamera: [0.4, 0.1, 0] },
  ofen5: { figur: { x: -2.6, z: 0.6, blick: 3.4 }, gekauft: HAND, bauten: reihe(5), ofen: { schmilzt: 5, rest: 3 }, kamera: [0.2, 0, 1] },
  ofen3: { figur: { x: -2.6, z: 0.6, blick: 3.4 }, gekauft: [...bis('ofen', 3), ...bis('walze', 3)], ofen: { schmilzt: 3, rest: 3 }, kamera: [0.2, 0, 1] },
  seilzug: { figur: { x: 0.4, z: -3.9, blick: 3.1 }, platziert: 380, plus: 1, kamera: [0.5, -0.15, 2] },
  maschinen: { figur: { x: 0.6, z: 1.6, blick: 3.1 }, bauten: VIELE, gekauft: ALLES, ofen: { schmilzt: 3, rest: 3 }, walzwerk: { bloecke: 3, traeger: 2 }, hand: { art: 'traeger', menge: 3 }, platziert: 700, kamera: [0, 0.1, 1] },
  hinstellen: { figur: { x: -0.3, z: 1.6, blick: 3.1 }, lager: [f(9, 0, 0)], bau: true, kamera: [0.4, 0.1, 0] },
  'passt-nicht': { figur: { x: -1.6, z: 0.6, blick: 3.1 }, lager: [f(9, 0, 0)], bau: true, kamera: [-0.4, 0.05, 0] },
  einrasten: { figur: { x: -4.6, z: 1.2, blick: 3.1 }, lager: [{ id: 9, art: 'ruehrmaschine' }], bau: true, kamera: [0, 0.1, 0] },
  haendler: { figur: { x: 7.6, z: 2.2, blick: 3.1 }, geld: 30, kamera: [0, -0.1, -1] },
  werkzeuge: { figur: { x: 6.4, z: 0.5, blick: 3.1 }, geld: 9, gekauft: ['schlag-2', 'schlag-3', 'trag-2'], taste: 'e', ware: 'schlag-4' },
  techbaum: { figur: { x: 9.2, z: 0.5, blick: 3.1 }, geld: 16, gekauft: ['ofen-2', 'walze-2', 'walze-3'], taste: 'e', ware: 'ofen-3' },
  'techbaum-spaeter': { figur: { x: 9.2, z: 0.5, blick: 3.1 }, geld: 60, gekauft: HAND, taste: 'e', ware: 'plan-ruehren' },
  meldung: { figur: { x: 6.4, z: 0.5, blick: 3.1 }, geld: 9, gekauft: ['schlag-2', 'schlag-3'], taste: 'e', ware: 'schlag-4', kauf: true },
  meilenstein: { figur: { x: 0.4, z: -3.9, blick: 3.1 }, gekauft: HAND, bauten: reihe(5, 'leer'), hand: { art: 'traeger', menge: 5 }, platziert: 260, taste: 'e', kamera: [0.5, -0.15, 1] },
  'arm-hinstellen': { figur: { x: -0.6, z: 0.8, blick: 3.1 }, lager: [{ id: 9, art: 'greifarm' }], bau: true, kamera: [-0.5, 0.1, -1] },
  band: { figur: { x: 3.4, z: -3.6, blick: 3.9 }, bauten: [f(1, -0.9, -1.2), arm(2, 2, -2.26)], baender: [band(3, [2, -3], [2, -4.5], [['traeger', 2.4], ['traeger', 0.9]])], walzwerk: { traeger: 4 }, kamera: [0.9, 0.05, -2] },
  'band-ecke': { figur: { x: -5.6, z: 2.6, blick: 3.1 }, bauten: [f(1, -0.9, -1.2), arm(2, -5.65, 0.62)], baender: [{ id: 3, zellen: [[-5, 0.5], [-4.5, 0.5], [-4, 0.5], [-4, 0]], ware: [{ art: 'erz', ort: 2.5 }, { art: 'erz', ort: 1 }] }, band(4, [-1, 3], [-4, 3], [['kohle', 5], ['kohle', 4], ['block', 2.5], ['traeger', 1]])], kamera: [0.3, 0.2, -2] },
  'band-ziehen': { figur: { x: 0.4, z: 3, blick: 3.1 }, bandstuecke: 20, zieh: [260, -60], kamera: [0.2, 0.25, 1] },
  'band-zu-lang': { figur: { x: 0.4, z: 3, blick: 3.1 }, bandstuecke: 5, zieh: [400, -60], kamera: [0.2, 0.25, 1] },
  fabrik: { bot: true, figur: { x: -2, z: 3.4, blick: 3.1 }, kamera: [0.15, 0.25, 4], zahlen: true },
  halb: { figur: { x: -4, z: 5, blick: 2.5 }, platziert: 800, kamera: [0.1, -0.75, 6] },
  fertig: { figur: { x: -7, z: 5.5, blick: 2.3 }, platziert: 1500, geld: 640, gekauft: ALLES, bauten: VIELE, kamera: [0.45, -0.95, 6], zahlen: true },
};

(async () => {
  // „bot“: ein fertig ausgebautes Spiel, so wie der Test-Bot es baut
  if (!process.argv[2] || process.argv.includes('fabrik')) {
    const { neuesSpiel, laufenLassen } = await import('../../src/regeln/spiel.js'), { kaufe } = await import('../../src/regeln/ausbau.js'), { spieleBis, stelleAllesAuf } = await import('../bot.js');
    const s = Object.assign(neuesSpiel(), { geld: 1e5, automatik: true, warBeimHaendler: true, platziert: 640 });
    for (const id of [...ALLES, ...Array(6).fill('greifarm'), 'band', 'form', 'form', 'form', 'form', 'ruehrmaschine', 'walzmotor']) kaufe(s, id);
    stelleAllesAuf(s);
    spieleBis((x) => x.platziert >= 700, { s, dt: 1 / 20 });
    for (let i = 0; i < 40; i++) laufenLassen(s, 0.05);
    const { ereignisse, figur, planNr, ...rest } = s;
    Object.assign(BILDER.fabrik, rest, { geld: 86, hand: null });
  }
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
        await seite.evaluate(({ kamera, taste, bau, plus, zahlen, ware, zieh, bot, klopfe, kauf, ...b }) => {
          const s = window.__spiel;
          s.tempo = 0.05;
          for (const [k, v] of Object.entries(b)) s.stand[k] = typeof v === 'object' && !Array.isArray(v) && s.stand[k] ? { ...s.stand[k], ...v } : v;
          s.stand.umbau = 99; // Bänder neu zeichnen
          if (kamera) s.kamera.drehe(...kamera);
        }, BILDER[name]);
        const { taste, bau, plus, ware, zieh, klopfe, kauf } = BILDER[name];
        await seite.waitForTimeout(300);
        if (bau) await seite.keyboard.press('q');
        if (taste) { await seite.keyboard.down(taste); await seite.waitForTimeout(300); }
        if (ware) await seite.click(`[data-ware="${ware}"]`);
        if (kauf) { await seite.keyboard.up(taste); await seite.click('#kaufen'); await seite.click('#handel-zu'); }
        // Beim Losschlagen läuft es fast normal schnell, sonst sieht man weder Schwung noch Brocken
        if (klopfe) await seite.evaluate(() => { const s = window.__spiel; s.tempo = 0.4; const hand = s.stand.hand && { ...s.stand.hand }; s.uhr = setInterval(() => { s.stand.los.erz = 0.4; s.stand.hand = hand && { ...hand }; for (const a of ['keydown', 'keyup']) window.dispatchEvent(new KeyboardEvent(a, { code: 'KeyE', key: 'e' })); }, 120); });
        if (zieh) {
          await seite.keyboard.press('b', { delay: 60 }); await seite.waitForTimeout(300);
          await seite.keyboard.down('e'); await seite.waitForTimeout(300);
          await seite.evaluate(([x, y]) => { for (let i = 0; i < 10; i++) document.getElementById('bild').dispatchEvent(new PointerEvent('pointermove', { movementX: x / 10, movementY: y / 10, pointerType: 'mouse' })); }, zieh);
        }
        await seite.waitForTimeout(900);
        if (plus) await seite.evaluate((n) => { window.__spiel.stand.platziert += n; }, plus);
        await t.foto(`szene-${name}`);
        if (BILDER[name].zahlen) console.log(`${name}:`, await seite.evaluate(() => { const z = window.__spiel.zahlen; return `${z.calls} Zeichenaufrufe, ${z.triangles} Dreiecke`; }));
        if (taste || zieh) await seite.keyboard.up(taste ?? 'e');
      } catch (e) { process.exitCode = 1; console.error(`Bild ${name}:`, e.message); }
    }
    if (t.fehler.length) { process.exitCode = 1; console.error(t.fehler.join('\n')); }
    await t.zu();
  }));
})();
