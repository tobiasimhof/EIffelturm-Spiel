// Spielt mit echter Tastatur: schaut sich mit der Maus um, läuft mit W, hält E, prüft Anzeigen und Spielstand.
// Aufruf mit „anfang“ (erster Träger ab null) oder „ende“ (letzter Träger des Fußes)

const assert = require('node:assert/strict');
const { starte } = require('./hilfe.cjs');

(async () => {
  const { wegpunkt } = await import('../bot.js');
  const { STATIONEN } = await import('../../src/daten/baustelle.js');
  const ende = process.argv[2] === 'ende', anzahl = ende ? 64 : 1;
  const t = await starte({ breite: 960, hoehe: 540 });
  // Beim Laufen echtes Tempo, beim Halten von E vorspulen (die Zeiten prüfen die Regel-Tests)
  let schnell = 1;
  const tempo = async (w) => { if (w !== schnell) { schnell = w; await t.seite.evaluate((x) => { window.__spiel.tempo = x; }, w); } };
  const { seite } = t;
  const unten = new Set();
  const halte = async (tasten) => {
    for (const k of [...unten]) if (!tasten.includes(k)) { unten.delete(k); await seite.keyboard.up(k); }
    for (const k of tasten) if (!unten.has(k)) { unten.add(k); await seite.keyboard.down(k); }
  };
  try {
    await t.oeffne();
    if (ende) {
      await seite.evaluate(() => localStorage.setItem('eiffelturm-spielstand', JSON.stringify({ version: 1, geld: 63, platziert: 63, spielzeit: 1800, hand: { art: 'erz', menge: 1 }, ofen: { erz: 0, kohle: 1 }, figur: { x: -5, z: 0.5, blick: 0 } })));
      await t.oeffne();
    }

    await seite.evaluate(() => document.getElementById('spielen').click());
    const start = Date.now(), texte = new Set();
    for (;;) {
      const z = await seite.evaluate(() => {
        const s = window.__spiel;
        return { f: s.stand.figur, ziel: s.naechster().ziel, nah: s.nah().map((x) => x.name), platziert: s.stand.platziert, geld: s.stand.geld,
          a: s.stand.arbeit, zeit: s.stand.spielzeit, zustand: s.zustand,
          tun: document.getElementById('tun').hidden ? null : document.getElementById('tun-text').textContent };
      });
      assert.equal(z.zustand, 'spiel');
      if (z.tun) texte.add(z.tun);
      if (z.platziert >= anzahl) { console.log(`   ${ende ? 'letzter' : 'erster'} Träger bei ${z.zeit.toFixed(0)} s Spielzeit, ${Math.round((Date.now() - start) / 1000)} s echt`); break; }
      if (Date.now() - start > 170000) throw new Error(`Zu langsam: ${JSON.stringify(z)}`);
      const st = STATIONEN[z.ziel];
      if (z.nah.includes(st.name)) {
        await halte(['e']);
        await tempo(3);
      } else {
        await tempo(1);
        // Wie ein Mensch: mit der Maus zum Ziel schauen und W drücken
        const p = wegpunkt(z.f, st);
        await seite.evaluate((q) => {
          const s = window.__spiel, f = s.stand.figur, w = s.kamera.drehung - Math.atan2(f.x - q.x, f.z - q.z);
          const dx = Math.atan2(Math.sin(w), Math.cos(w)) / 0.0026;
          for (let i = 0; i < 4; i++) document.getElementById('bild').dispatchEvent(new PointerEvent('pointermove', { movementX: dx / 4, movementY: 0, pointerType: 'mouse' }));
        }, p);
        await halte(['w']);
      }
      await seite.waitForTimeout(15);
    }
    await halte([]);
    if (!ende) assert.deepEqual([...texte].sort(), ['Block herausnehmen', 'Eisen umrühren', 'Erz aufnehmen', 'In den Ofen werfen', 'In die Form gießen', 'Kelle füllen', 'Kohle aufnehmen', 'Träger aufnehmen', 'Träger festnieten', 'Zum Träger walzen']);
    await seite.waitForTimeout(300);
    assert.equal(await seite.textContent('#geld'), String(anzahl));
    assert.equal(await seite.textContent('#traeger'), `${anzahl} / 64`);
    if (ende) { assert.match(await seite.textContent('#ziel'), /Der erste Fuß steht!/); }
    // Neu laden: Der Spielstand ist noch da
    await t.oeffne();
    assert.equal(await seite.textContent('#spielen'), 'Weiterspielen');
    assert.equal(await seite.textContent('#geld'), String(anzahl));
    assert.ok((await seite.evaluate(() => window.__spiel.stand.spielzeit)) > 30);
    assert.deepEqual(t.fehler, []);
    console.log(`ok: Durchlauf mit Tastatur, ${ende ? 'Ende' : 'Anfang'}`);
  } catch (e) { process.exitCode = 1; console.error('FEHLGESCHLAGEN: Durchlauf', e); await t.foto('durchlauf-fehler'); }
  await t.zu();
})();
