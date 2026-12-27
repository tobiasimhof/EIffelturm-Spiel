// Die Grafik: Fließt das Wasser? Läuft alles auch dann ohne Fehler, wenn es im Menü abgeschaltet ist?
// Aufruf: node tests/browser/grafik.cjs

const assert = require('node:assert/strict');
const { starte } = require('./hilfe.cjs');

(async () => {
  const t = await starte({ breite: 640, hoehe: 360, frisch: true }), { seite } = t;
  await t.oeffne();
  await seite.click('#spielen');
  // Hält das Spiel an und schaut mit einer freien Kamera. zeige: [auge, ziel, Sekunden, die inzwischen vergehen]. Liefert die Helligkeit an Punkten im Bild
  await seite.waitForFunction(() => window.__spiel.zustand === 'spiel');
  await seite.evaluate(async () => {
    const S = window.__spiel;
    S.tempo = 0; S.zeichnen = false; window.requestAnimationFrame = () => 0;
    await new Promise((f) => setTimeout(f, 60));
    window.schau = (auge, ziel, sekunden = 0) => {
      const k = S.kamera.kamera.clone(), c = document.createElement('canvas'), bild = document.getElementById('bild');
      k.position.set(...auge); k.lookAt(...ziel); k.updateMatrixWorld(true);
      const p = { laeuft: false, arbeitet: false, station: null, ich: false, gang: S.kamera.gang, kamera: k, ziel: null };
      S.welt.zeige(S.stand, sekunden, p); S.welt.zeichne(k); S.welt.zeichne(k);
      c.width = 64; c.height = 36;
      const z = c.getContext('2d'); z.drawImage(bild, 0, 0, 64, 36);
      return [...z.getImageData(0, 0, 64, 36).data];
    };
    window.anders = (a, b, [x1, x2, y1, y2]) => { let n = 0, d = 0; for (let y = y1; y < y2; y++) for (let x = x1; x < x2; x++) for (let i = 0; i < 3; i++) { d += Math.abs(a[(y * 64 + x) * 4 + i] - b[(y * 64 + x) * 4 + i]); n++; } return d / n; };
  });
  try {
    // Von der Uferstraße aus: unten rechts die Seine, unten links Sand und Mauer
    const wasser = await seite.evaluate(() => {
      const auge = [26, 1.5, -54.2], ziel = [10, 0.2, -66], messe = () => { const a = schau(auge, ziel), b = schau(auge, ziel, 0.7); return { fluss: anders(a, b, [44, 64, 22, 26]), mauer: anders(a, b, [8, 24, 28, 34]) }; };
      const an = messe(); window.__spiel.welt.fein(false); const aus = messe(); window.__spiel.welt.fein(true);
      return { an, aus };
    });
    for (const [wie, { fluss, mauer }] of Object.entries(wasser)) assert.ok(fluss > 2 && mauer < 0.5, `Feine Oberflächen ${wie}: Seine ${fluss}, Mauer ${mauer}`);

    assert.deepEqual(t.fehler, []);
    console.log(`ok: Grafik, die Seine fließt (${wasser.an.fluss.toFixed(1)} gegen ${wasser.an.mauer.toFixed(1)} an der Mauer)`);
  } catch (e) { process.exitCode = 1; console.error('Grafik:', e.message, t.fehler.join('\n').slice(0, 2000)); }
  await t.zu();
})();
