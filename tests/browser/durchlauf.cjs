// Spielt einen ganzen Kreislauf im Browser: schaut sich mit der Maus um, läuft mit W, drückt oder hält E.
// Aufruf mit „anfang“ (erster Träger ab null) oder „ende“ (den letzten Träger zu Fuß bis ganz nach oben tragen)
//
// Gelenkt wird in der Seite selbst, mit denselben Ereignissen wie von einer echten Tastatur und Maus.
// Von außen kämen sie auf einem Testrechner ohne Grafikkarte sekundenlang verspätet an.

const assert = require('node:assert/strict');
const { starte } = require('./hilfe.cjs');

async function spiele(anzahl) {
  const { wegpunkt } = await import('/tests/bot.js');
  const { imWeg, kletterpunkt } = await import('/tests/kletterer.js');
  const { abstandZu } = await import('/src/regeln/bewegung.js');
  const { SOCKEL } = await import('/src/daten/baustelle.js');
  const s = window.__spiel, unten = new Set(), texte = new Set();
  const taste = (art, k) => window.dispatchEvent(new KeyboardEvent(art, { code: k === ' ' ? 'Space' : `Key${k}`, key: k.toLowerCase(), bubbles: true }));
  const halte = (...tasten) => {
    for (const k of [...unten]) if (!tasten.includes(k)) { unten.delete(k); taste('keyup', k); }
    for (const k of tasten) if (!unten.has(k)) { unten.add(k); taste('keydown', k); }
  };
  const sichtbar = (id) => !document.getElementById(id).hidden;
  let klickPause = 0;
  // Wie ein Mensch: mit der Maus hinschauen, höchstens ein Stück je Bewegung
  const schaue = (p, hoch) => {
    const f = s.stand.figur, w = s.kamera.drehung - Math.atan2(f.x - p.x, f.z - p.z), n = Math.atan2(0.84 + f.y - hoch, Math.hypot(f.x - p.x, f.z - p.z)) - s.kamera.neigung;
    const dx = Math.atan2(Math.sin(w), Math.cos(w)) / 0.0026, dy = n / 0.0026;
    for (let i = 0; i < 4; i++) document.getElementById('bild').dispatchEvent(new PointerEvent('pointermove', { movementX: dx / 4, movementY: dy / 4, pointerType: 'mouse' }));
  };
  return new Promise((fertig) => {
    const uhr = setInterval(() => {
      if (s.stand.platziert >= anzahl) { clearInterval(uhr); halte(); s.tempo = 1; fertig([...texte].sort()); return; }
      const { ziel, text, am } = s.naechster(), st = s.stationen().find((x) => x.schluessel === ziel), hier = s.hier();
      if (hier?.schluessel !== ziel || hier.teil === null) {
        s.tempo = 1;
        const f = s.stand.figur;
        if (am) {
          // Zum Turm: auf der richtigen Ebene an der Stelle stehen bleiben und sie ansehen, sonst weiter hinauf
          if (!am.hinauf && Math.hypot(am.x - f.x, am.z - f.z) < 0.9) { halte(); schaue(am.punkt, am.punkt.y - 0.35); } else { const p = kletterpunkt(s.stand, am, imWeg(s.stand)); schaue(p, f.y + 0.7); halte('W'); }
          return;
        }
        // Nah genug: stehen bleiben und die Station anschauen. Sonst zum nächsten Wegpunkt laufen
        if (abstandZu(st, f.x, f.z).d < 0.6) { halte(); schaue(st, st.h / 2); }
        else { schaue(wegpunkt(f, st, [...SOCKEL, ...s.stationen()]), 0.7); halte('W'); }
      } else if (!sichtbar('tun')) { halte(); s.tempo = /^Warte/.test(text) ? 3 : 1; }
      else if (sichtbar('tun-halten')) {
        // Beim Halten und Warten vorspulen, die Zeiten prüfen die Regel-Tests
        texte.add(`${document.getElementById('tun-text').textContent} (halten)`);
        s.tempo = 3; halte('E');
      } else {
        texte.add(document.getElementById('tun-text').textContent);
        s.tempo = 1; halte();
        if (klickPause-- <= 0) { klickPause = 5; taste('keydown', 'E'); taste('keyup', 'E'); }
      }
    }, 30);
  });
}

(async () => {
  const ende = process.argv[2] === 'ende', anzahl = ende ? 1500 : 1;
  const t = await starte({ breite: 960, hoehe: 540 }), { seite } = t;
  seite.setDefaultTimeout(80000);
  try {
    await t.oeffne();
    if (ende) {
      // kenntArbeiter: Sonst führt der Hinweis zuerst an ihren Stand
      await seite.evaluate(() => localStorage.setItem('eiffelturm-spielstand', JSON.stringify({ version: 4, geld: 700, platziert: 1499, spielzeit: 9000, warBeimHaendler: true, kenntArbeiter: true, walzwerk: { bloecke: 0, traeger: 1 }, bauten: [{ art: 'form', x: -0.9, z: -1.2 }], figur: { x: 1.9, z: 0.5, blick: 0 } })));
      await t.oeffne();
    }
    await seite.click('#spielen');
    await seite.waitForFunction(() => !!document.pointerLockElement);
    const start = Date.now();
    const zuLange = new Promise((_, nein) => { setTimeout(() => nein(new Error('Zu langsam')), 75000).unref(); });
    const texte = await Promise.race([seite.evaluate(spiele, anzahl), zuLange]);
    console.log(`   ${ende ? 'letzter' : 'erster'} Träger bei ${Math.round(await seite.evaluate(() => window.__spiel.stand.spielzeit))} s Spielzeit, ${Math.round((Date.now() - start) / 1000)} s echt`);
    if (!ende) assert.deepEqual(texte, ['Block auf den Tisch legen', 'Block durch die Walze ziehen (halten)', 'Block herausnehmen', 'Eisen herauslassen', 'Erz losschlagen', 'In den Ofen werfen', 'In die Form gießen', 'Kohle losschlagen', 'Rühren und schmelzen', 'Träger einsetzen', 'Träger nehmen']);
    const geld = ende ? '951' : '1'; // am Ende mit der Prämie für den letzten Abschnitt
    await seite.waitForFunction((g) => document.getElementById('geld').textContent === g, geld);
    // Nach dem letzten Träger zählt es am zweiten Pfeiler von vorn
    assert.deepEqual([await seite.textContent('#pfeiler'), await seite.textContent('#traeger')], ende ? ['Pfeiler 2:', '0 / 1.500'] : ['Pfeiler 1:', '1 / 1.500']);
    assert.deepEqual([await seite.textContent('#abschnitt'), await seite.textContent('#abschnitt-zahl')], ['Die vier Füße', `${ende ? 0 : 1} / 16`]);
    // Neu laden: Der Spielstand ist noch da
    await t.oeffne();
    assert.equal(await seite.textContent('#spielen'), 'Weiterspielen');
    assert.equal(await seite.textContent('#geld'), geld);
    assert.ok((await seite.evaluate(() => window.__spiel.stand.spielzeit)) > 20);
    assert.deepEqual(t.fehler, []);
    console.log(`ok: Durchlauf mit Tastatur, ${ende ? 'Ende' : 'Anfang'}`);
  } catch (e) {
    process.exitCode = 1;
    console.error('FEHLGESCHLAGEN: Durchlauf', e, await seite.evaluate(() => JSON.stringify([window.__spiel?.naechster(), window.__spiel?.stand])).catch(() => ''));
    await t.foto('durchlauf-fehler');
  }
  await t.zu();
})();
