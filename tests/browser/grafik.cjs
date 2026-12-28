// Die Grafik: Fließt das Wasser? Fällt der Schatten des Turms bis über die Seine, und wird er weicher, je weiter weg er ist? Bewegen sich die Bäume im Wind? Gibt es Lichtstrahlen beim Blick zur Sonne? Spiegelt sich das andere Ufer in der Seine? Läuft alles auch dann ohne Fehler, wenn es im Menü abgeschaltet ist?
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
    // Gleich das erste Bild hat die richtigen Schatten, nicht erst das nächste, wenn alles seinen Platz gefunden hat
    const erstes = await seite.evaluate(() => { const S = window.__spiel, bild = () => schau([-9.4, 0.84, -4], [-14, 2, -7]), a = bild(); S.welt.weich(false); bild(); S.welt.weich(true); return anders(a, bild(), [0, 64, 0, 36]); });
    assert.ok(erstes < 0.3, `das erste Bild hat andere Schatten als das nächste: ${erstes}`);

    // Von der Uferstraße aus: unten rechts die Seine, unten links Sand und Mauer
    const wasser = await seite.evaluate(() => {
      const auge = [26, 1.5, -54.2], ziel = [10, 0.2, -66], messe = () => { const a = schau(auge, ziel), b = schau(auge, ziel, 0.7); return { fluss: anders(a, b, [44, 64, 22, 26]), mauer: anders(a, b, [8, 24, 28, 34]) }; };
      const an = messe(); window.__spiel.welt.fein(false); const aus = messe(); window.__spiel.welt.fein(true);
      return { an, aus };
    });
    for (const [wie, { fluss, mauer }] of Object.entries(wasser)) assert.ok(fluss > 2 && mauer < 0.5, `Feine Oberflächen ${wie}: Seine ${fluss}, Mauer ${mauer}`);

    // Bäume und Gras schwanken im Wind. Ohne „Dichtes Laub und Gras“ sind die Bäume einfacher und das Gras ist weg, aber es sind immer noch Bäume aus Blättern
    const laub = await seite.evaluate(() => {
      const S = window.__spiel, auge = [-9.4, 0.84, -4], ziel = [-14, 2, -7], messe = () => { const a = schau(auge, ziel), n = S.zahlen.triangles, b = schau(auge, ziel, 0.6); return { wind: anders(a, b, [0, 20, 6, 24]), n }; };
      const an = messe(); S.welt.laub(false); const aus = messe(); S.welt.laub(true); const wieder = messe();
      return { an, aus, wieder };
    });
    assert.ok(laub.an.wind > 0.5 && laub.aus.wind > 0.3 && laub.wieder.wind > 0.5, `Wind: ${JSON.stringify(laub)}`);
    assert.ok(Math.abs(laub.an.n - laub.wieder.n) < 500); assert.ok(laub.aus.n < laub.an.n * 0.9, `ohne dichtes Laub wird kaum weniger gezeichnet: ${JSON.stringify(laub)}`);

    // Wolken: Der Himmel ist nicht mehr einfarbig, und die Wolken ziehen. Über dem Schornstein steht weicher Rauch, der sich bewegt und wieder auflöst
    const himmel = await seite.evaluate(() => {
      const S = window.__spiel, auge = [0, 0.9, 4], ziel = [14, 12, -30], hell = (b) => { const w = []; for (let y = 0; y < 14; y++) for (let x = 0; x < 64; x++) w.push(b[(y * 64 + x) * 4]); return Math.max(...w) - Math.min(...w); };
      const a = schau(auge, ziel); for (let i = 0; i < 30; i++) schau(auge, ziel, 1); const b = schau(auge, ziel);
      S.stand.ofen.schmilzt = 1; S.stand.ofen.rest = S.stand.ofen.dauer = 60; const oben = [[-2, 1.6, 4], [-3.6, 4.4, -1.6]]; for (let i = 0; i < 12; i++) schau(...oben, 0.25);
      const c = schau(...oben), d = schau(...oben, 0.4); S.stand.ofen.schmilzt = 0;
      return { spanne: hell(a), zieht: anders(a, b, [0, 64, 0, 14]), rauch: anders(c, d, [16, 48, 0, 24]) };
    });
    assert.ok(himmel.spanne > 60 && himmel.zieht > 0.5 && himmel.rauch > 0.3, `Wolken und Rauch: ${JSON.stringify(himmel)}`);

    // Die Leute: Alle fünf Einzelnen und die Arbeiter lassen sich bauen und bewegen, sind klein geblieben und nicht zu aufwendig
    const leute = await seite.evaluate(async () => {
      const { arbeiterTeile, baueMensch, fuege, haltung } = await import('./src/welt3d/leute.js'), { Box3, Vector3 } = await import('three'), dreiecke = (g) => g.attributes.position.count / 3, heil = (g) => ['position', 'normal', 'color'].every((n) => g.attributes[n].array.every(Number.isFinite));
      const einzeln = ['werkzeuge', 'ingenieurin', 'werber', 'polizist', 'spieler'].map((wer) => {
        const m = baueMensch(wer); let n = 0, ganz = true;
        for (const art of ['steht', 'wartet', 'laeuft', 'faehrt', 'greift', 'schlaegt', 'traegtVorn']) for (const t of [0, 0.2, 0.7]) m.nimm(haltung(art, t));
        m.nimm(haltung('wartet', 0));
        m.gruppe.traverse((o) => { if (o.isMesh) { n += dreiecke(o.geometry); ganz &&= heil(o.geometry); } });
        return { wer, n, ganz, hoch: new Box3().setFromObject(m.gruppe).getSize(new Vector3()).y };
      });
      const arbeiter = [12, 6].map((fein) => { const t = arbeiterTeile(fein), g = Object.fromEntries(Object.entries(t).map(([k, x]) => [k, fuege(x)])); return { ganz: Object.values(g).every(heil), n: dreiecke(g.rumpf) + dreiecke(g.bart) + 2 * dreiecke(g.arm) + 2 * dreiecke(g.bein) }; });
      return { einzeln, arbeiter };
    });
    assert.ok(leute.einzeln.every((m) => m.ganz && m.hoch > 0.7 && m.hoch < 1.15 && m.n < 9000), `Einzelne Leute: ${JSON.stringify(leute.einzeln)}`);
    assert.ok(leute.arbeiter.every((a) => a.ganz) && leute.arbeiter[0].n < 6000 && leute.arbeiter[1].n < 2200, `Arbeiter: ${JSON.stringify(leute.arbeiter)}`);

    // Der fertige Turm: Sein Schatten fällt über den Bauplatz und die Seine. Ohne weiche Schatten reicht er nur bis kurz hinter die Figur
    const schatten = await seite.evaluate(() => {
      const S = window.__spiel, s = S.stand;
      Object.assign(s, { platziert: 18038, jePfeiler: [4532, 4502, 4502, 4502], gesetzt: [], gekauft: ['aufzug'] }); Object.assign(s.aufzug, { buehne: 88.152, abgebaut: true });
      const auge = [52, 60, -40], ziel = [52, 0, -52], bild = (weich, an = true) => { S.welt.schatten(an); S.welt.weich(weich); return schau(auge, ziel, 5); };
      const ohne = bild(true, false), wie = { weich: bild(true), hart: bild(false), wieder: bild(true) };
      return Object.fromEntries(Object.entries(wie).map(([n, b]) => [n, anders(ohne, b, [0, 64, 0, 36])]));
    });
    assert.ok(schatten.weich > 4 && schatten.hart < schatten.weich / 3, `der große Schatten fehlt: ${JSON.stringify(schatten)}`);
    assert.ok(Math.abs(schatten.weich - schatten.wieder) < 0.5, `nach dem Umschalten sieht es anders aus: ${JSON.stringify(schatten)}`);

    // Lichtstrahlen: beim Blick zur Sonne deutlich, von ihr weg kaum. Ohne weiche Schatten oder ohne Leuchten gibt es keine, und nichts geht kaputt
    const strahlen = await seite.evaluate(() => {
      const W = window.__spiel.welt, blick = (auge, ziel) => { W.strahlen(true); const an = schau(auge, ziel); W.strahlen(false); const d = anders(an, schau(auge, ziel), [0, 64, 0, 36]); W.strahlen(true); return d; };
      const hin = blick([30, 2, -70], [14, 14, -30]), weg = blick([10, 3, -30], [40, 3, -66]);
      W.weich(false); const hart = blick([30, 2, -70], [14, 14, -30]); W.weich(true); W.leuchten(false); const matt = blick([30, 2, -70], [14, 14, -30]); W.leuchten(true);
      return { hin, weg, hart, matt };
    });
    assert.ok(strahlen.hin > 4 && strahlen.weg < strahlen.hin / 3 && strahlen.hart === 0 && strahlen.matt === 0, `Lichtstrahlen: ${JSON.stringify(strahlen)}`);

    // Spiegelung: nur im Wasser, nicht am Ufer daneben. Vom Boden aus sieht man die Seine nicht, dort wird nichts dafür gezeichnet
    const spiegel = await seite.evaluate(() => {
      const S = window.__spiel, W = S.welt, blick = (auge, ziel) => { W.spiegel(true); const an = schau(auge, ziel), n = S.zahlen.triangles; W.spiegel(false); const aus = schau(auge, ziel), m = S.zahlen.triangles; W.spiegel(true); return { wasser: anders(an, aus, [8, 30, 21, 25]), himmel: anders(an, aus, [0, 64, 0, 6]), mehr: n - m }; };
      W.strahlen(false); const oben = blick([10, 5, -48], [14, 1, -70]), unten = blick([10, 0.84, -48], [14, 0.84, -70]); W.strahlen(true);
      return { oben, unten };
    });
    assert.ok(spiegel.oben.wasser > 2 && spiegel.oben.himmel < 0.1 && spiegel.oben.mehr > 5000 && spiegel.oben.mehr < 120000 && spiegel.unten.mehr === 0, `Spiegelung: ${JSON.stringify(spiegel)}`);

    assert.deepEqual(t.fehler, []);
    console.log(`ok: Grafik, die Seine fließt (${wasser.an.fluss.toFixed(1)} gegen ${wasser.an.mauer.toFixed(1)} an der Mauer), die Bäume schwanken (${laub.an.wind.toFixed(1)}), die Wolken ziehen (${himmel.zieht.toFixed(1)}), Rauch steigt auf (${himmel.rauch.toFixed(1)}), der Turm wirft einen langen Schatten, weich und hart lässt sich umschalten, Lichtstrahlen zur Sonne hin (${strahlen.hin.toFixed(1)}) und kaum von ihr weg (${strahlen.weg.toFixed(1)}), das andere Ufer spiegelt sich (${spiegel.oben.wasser.toFixed(1)}, ${spiegel.oben.mehr} Dreiecke mehr)`);
  } catch (e) { process.exitCode = 1; console.error('Grafik:', e.message, t.fehler.join('\n').slice(0, 2000)); }
  await t.zu();
})();
