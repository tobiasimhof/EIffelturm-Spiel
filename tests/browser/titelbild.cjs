// Macht das Titelbild für itch.io (docs/itch/titelbild.png, 1260 × 1000): der fertige Turm, davor der Tisch vom Vorarbeiter und Nummer 73, dazu der Schriftzug.
// Alles stammt aus dem Spiel. Der Tisch ist nur nach hinten auf das Marsfeld gerückt, damit der ganze Turm ins Bild passt

const path = require('node:path');
const { starte, AUSGABE } = require('./hilfe.cjs');
const { FERTIG } = require('./filmbilder.cjs');

const B = { // bei: dorthin rückt die ganze Szene mit dem Tisch, dreh: um die Hochachse. von, nach: Kamera und wohin sie schaut, feld: Sichtfeld
  bei: [18.6, 72], dreh: 0, von: [19.9, 0.8, 74.2], nach: [18.3, 2, 68], feld: 74, sek: 4.2,
  ...JSON.parse(process.env.BILD ?? '{}'),
};
(async () => {
  const t = await starte({ breite: 630, hoehe: 500, dichte: +(process.env.DICHTE ?? 2), film: true, zeichnen: false, sprache: 'en' }), { seite } = t;
  await t.oeffne(); await seite.evaluate(FERTIG);
  await seite.evaluate((b) => {
    const { welt } = window.__spiel, vorher = new Set(welt.szene.children), film = welt.film.bind(welt), zeichne = welt.zeichne.bind(welt);
    welt.film = (s, id, sek, dauer, dt, kamera, feld) => {
      film(s, 'nummer', b.sek, 11, dt, kamera, feld);
      // Was erst mit dem Film dazugekommen ist, rückt zusammen an die neue Stelle. (0,7 | 9,9) ist die Mitte vom Tisch
      const buehne = welt.szene.children.find((o) => !vorher.has(o) && o.type === 'Group');
      buehne.rotation.y = b.dreh; buehne.position.set(b.bei[0] - 0.7 * Math.cos(b.dreh) - 9.9 * Math.sin(b.dreh), 0, b.bei[1] + 0.7 * Math.sin(b.dreh) - 9.9 * Math.cos(b.dreh));
      window.__buehne = welt.szene.children.filter((o) => !vorher.has(o)).map((o) => `${o.type}:${o.name}:${o.children.length}`);
      kamera.position.set(...b.von); kamera.up.set(0, 1, 0); kamera.lookAt(...b.nach); kamera.fov = b.feld; kamera.updateProjectionMatrix(); kamera.updateMatrixWorld();
    };
    window.__spiel.starteFilm('ende', true);
    const st = document.createElement('style');
    st.textContent = `#film > *, #film::before, #film::after, #hud { display: none !important; }
      #titel { position: fixed; left: 26px; top: 20px; z-index: 99; font: 700 66px/0.92 var(--kopf); letter-spacing: -.5px; color: #fff8ea; text-shadow: 0 0 1px #38291f, 0 2px 0 #38291f, 0 3px 14px rgba(56, 41, 31, .55); }
      #titel em { color: #ffb347; }`;
    const o = document.createElement('div'); o.id = 'titel'; o.innerHTML = 'Build<br><em>a</em> French<br>Tower'; document.head.append(st); document.body.append(o);
    window.__spiel.film.springe('fahne', 1); window.__spiel.tempo = 0;
  }, B);
  const n = await seite.evaluate(() => { window.__spiel.zeichnen = true; return window.__spiel.bilder; });
  await seite.waitForFunction((x) => window.__spiel.bilder > x + 5, n, { timeout: 110000 });
  await seite.screenshot({ path: process.env.ZIEL ?? path.join(AUSGABE, 'titelbild.png') });
  console.log(await seite.evaluate(() => window.__buehne), t.fehler);
  await t.zu();
})();
