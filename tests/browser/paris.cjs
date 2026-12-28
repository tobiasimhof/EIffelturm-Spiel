// Der Blick über Paris: Stehen Häuser und Bäume nur dort, wo sie hingehören? Kommt beim Hinaufsteigen alles dazu, ohne plötzlich aufzutauchen?
// Aufruf: node tests/browser/paris.cjs

const assert = require('node:assert/strict');
const { starte } = require('./hilfe.cjs');

(async () => {
  const t = await starte({ frisch: true }), { seite } = t;
  await t.oeffne();
  await seite.click('#spielen');
  try {
    // Jeder Eckpunkt der Stadt und jeder Baum: Nichts davon steht auf der Baustelle, im Fluss oder in den Gärten
    const lage = await seite.evaluate(async () => {
      const { TURM_MITTE: M, UFER, GRENZE_ALLE: G } = await import('./src/daten/baustelle.js'), { Vector3, Matrix4 } = await import('three');
      const szene = window.__spiel.welt.szene, v = new Vector3(), m = new Matrix4(), zahl = { haeuser: 0, baeume: 0 }, falsch = [];
      const imWeg = (x, z) => (x > G.x1 - 1 && x < G.x2 + 1 && z > G.z1 && z < G.z2 + 1 ? 'Baustelle' : Math.abs(z - UFER) < 6.5 ? 'Seine' : Math.abs(x - M.x) < 25 && z > 37 && z < 157 ? 'Marsfeld' : Math.abs(x - M.x) < 38 && z > -120 && z < -74 ? 'Trocadéro' : null);
      for (let i = 0; i < 3; i++) szene.getObjectByName(`ring-${i}`).traverse((o) => {
        if (!o.isMesh) return;
        if (o.isInstancedMesh) { for (let k = 0; k < o.count; k++) { o.getMatrixAt(k, m); v.setFromMatrixPosition(m); zahl.baeume++; const w = imWeg(v.x, v.z); if (w) falsch.push(`Baum: ${w}`); } return; }
        const p = o.geometry.attributes.position;
        zahl.haeuser += p.count / 3;
        for (let k = 0; k < p.count; k++) { const w = imWeg(p.getX(k), p.getZ(k)); if (w) falsch.push(`Haus: ${w}`); }
        if (![...o.geometry.attributes.normal.array.slice(0, 300)].every(Number.isFinite)) falsch.push('Normale');
      });
      return { zahl, falsch: [...new Set(falsch)] };
    });
    assert.deepEqual(lage.falsch, []);
    assert.ok(lage.zahl.haeuser > 60000 && lage.zahl.haeuser < 160000, `${lage.zahl.haeuser} Dreiecke für die Häuser`);

    // Die Häuserreihen rund um die Baustelle: Alle vier Sorten kommen vor, keins steht im Weg, und keins ist zu aufwendig gebaut
    const reihen = await seite.evaluate(async () => {
      const { GRENZE_ALLE: G, UFER } = await import('./src/daten/baustelle.js'), { Vector3, Matrix4 } = await import('three'), v = new Vector3(), m = new Matrix4(), aus = { haeuser: 0, formen: new Set(), teuerste: 0, falsch: 0 };
      window.__spiel.welt.szene.traverse((o) => {
        if (o.name !== 'haeuser') return;
        const p = o.geometry.attributes.position;
        aus.haeuser += o.count; aus.formen.add(o.geometry.uuid); aus.teuerste = Math.max(aus.teuerste, p.count / 3);
        for (let k = 0; k < o.count; k++) for (let i = 0; i < p.count; i += 7) { o.getMatrixAt(k, m); v.fromBufferAttribute(p, i).applyMatrix4(m); if (!Number.isFinite(v.x + v.y + v.z) || (v.x > G.x1 - 2 && v.x < G.x2 + 2 && v.z > G.z1 && v.z < G.z2 + 2) || Math.abs(v.z - UFER) < 6.5) aus.falsch++; }
      });
      return { ...aus, formen: aus.formen.size };
    });
    assert.ok(reihen.haeuser > 40 && reihen.formen === 8 && reihen.falsch === 0 && reihen.teuerste < 2000, `Häuserreihen: ${JSON.stringify(reihen)}`);

    // Hinauf in kleinen Schritten: Was gerade noch fehlt, muss ganz im Dunst oder hinter den ersten Häusern liegen
    const stufen = await seite.evaluate(() => {
      const { welt: w, kamera: auge, stand: s } = window.__spiel, { kamera } = auge, aus = [];
      for (let y = 0.84; y < 100; y += 0.5) {
        kamera.position.y = y; w.zeige(s, 0.001, { laeuft: false, arbeitet: false, ziel: null, ich: false, gang: auge.gang, kamera });
        aus.push({ y, ringe: [0, 1, 2].map((i) => w.szene.getObjectByName(`ring-${i}`).visible), dunst: w.szene.fog.far, weit: kamera.far });
      }
      return aus;
    });
    assert.deepEqual(stufen[0].ringe, [true, false, false], 'vom Boden aus reicht der innerste Ring');
    assert.deepEqual(stufen.at(-1).ringe, [true, true, true], 'von oben sieht man die ganze Stadt');
    stufen.forEach(({ y, ringe, dunst, weit }, i) => {
      if (y > 5) assert.ok(ringe[1], `der mittlere Ring fehlt auf ${y}`);
      if (!ringe[2]) assert.ok(dunst <= 330, `der äußere Ring fehlt auf ${y}, und der Dunst reicht bis ${dunst}`);
      if (i) assert.ok(dunst >= stufen[i - 1].dunst && dunst - stufen[i - 1].dunst < 5, `der Dunst springt auf ${y}`);
      assert.ok(dunst < 780 && weit > 900, 'Boden und Himmel hören auf, bevor alles im Dunst liegt');
    });

    assert.deepEqual(t.fehler, []);
    console.log(`ok: Blick über Paris, ${reihen.haeuser} Häuser am Rand mit höchstens ${reihen.teuerste} Dreiecken, ${lage.zahl.haeuser} Dreiecke für die Stadt, ${lage.zahl.baeume} Bäume, Dunst ${stufen[0].dunst} bis ${stufen.at(-1).dunst.toFixed(0)}`);
  } catch (e) { process.exitCode = 1; console.error('Paris:', e.message); await t.foto('fehler-paris'); }
  await t.zu();
})();
