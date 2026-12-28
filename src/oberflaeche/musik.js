// Spielt die Musik zum Moment (daten/musik.js): blendet weich ein und aus und lässt dazwischen lange Pausen.
// Eine Datei wird erst geladen, wenn sie dran ist. Steht der Regler auf 0, wird gar nichts geladen.

import { MOMENTE, STUECKE } from '../daten/musik.js';

const EIN = 1.6, AUS = 2.4, SCHNELL = 0.7; // Sekunden zum Ein- und Ausblenden. Schnell: wenn etwas anderes gleich losgehen soll

export function baueMusik(laut) {
  let moment = null, jetzt = null, stille = 0, versteckt = false;
  const dran = {}, gehen = []; // das wievielte Stück je Moment, und was gerade ausgeblendet wird
  const stelle = (o) => { o.ton.volume = Math.min(1, Math.max(0, o.da * o.da * MOMENTE[o.moment].laut * laut)); };
  const spiel = (o) => { o.ton.play()?.catch?.(() => { o.wartet = 1; }); }; // vor dem ersten Klick darf der Browser das ablehnen
  const weg = (o) => { o.ton.pause(); o.ton.removeAttribute('src'); o.ton.load(); };
  const ausblenden = (dauer) => { if (jetzt) { gehen.push({ ...jetzt, raus: dauer }); jetzt = null; } };
  function naechstes() {
    const m = MOMENTE[moment], n = dran[moment] = ((dran[moment] ?? -1) + 1) % m.stuecke.length, stueck = m.stuecke[n], ton = new Audio(`assets/musik/${m.datei ?? STUECKE[stueck].datei}.mp3`);
    jetzt = { stueck, moment, ton, da: 0 };
    stelle(jetzt); if (!versteckt) spiel(jetzt);
  }
  return {
    get laeuft() { return jetzt && { stueck: jetzt.stueck, moment: jetzt.moment, sek: jetzt.ton.currentTime, laut: jetzt.ton.volume, spielt: !jetzt.ton.paused }; },
    get stille() { return stille; },
    lautstaerke(w) { laut = w; if (!w) { ausblenden(0); stille = 1; } for (const o of [jetzt, ...gehen]) if (o) stelle(o); },
    // Fenster im Hintergrund: anhalten, danach an derselben Stelle weiter
    pause(an) { versteckt = an; for (const o of [jetzt, ...gehen]) if (o) { if (an) o.ton.pause(); else spiel(o); } },
    // In jedem Bild: Was für ein Moment ist gerade? null: keine Musik
    zeige(neu, dt) {
      if (neu !== moment) {
        const vorher = moment && MOMENTE[moment], m = neu && MOMENTE[neu];
        moment = neu;
        // Nach einem Streik oder einem Film ist erst einmal Ruhe. Beim Bauen spielt das Stück von vorhin zu Ende
        if (!m || !vorher || m.gleich || vorher.gleich) { ausblenden(m?.gleich ? SCHNELL : AUS); stille = m?.erst ?? 0; } else stille = Math.min(stille, m.erst);
      }
      if (versteckt) return;
      for (let i = gehen.length - 1; i >= 0; i--) { const o = gehen[i]; o.da -= dt / Math.max(0.01, o.raus); if (o.da > 0) stelle(o); else { weg(o); gehen.splice(i, 1); } }
      if (!moment || !laut) return;
      if (!jetzt) { stille -= dt; if (stille <= 0) naechstes(); return; }
      if (jetzt.wartet !== undefined && (jetzt.wartet -= dt) <= 0) { delete jetzt.wartet; spiel(jetzt); }
      if (jetzt.da < 1) jetzt.da = Math.min(1, jetzt.da + dt / EIN);
      stelle(jetzt);
      if (jetzt.ton.ended || jetzt.ton.error) { const [a, b] = MOMENTE[moment].pause; weg(jetzt); jetzt = null; stille = a + Math.random() * (b - a); }
    },
  };
}
