// Was beim Spielen im Bild steht

import { L } from '../texte/sprache.js';

const el = (id) => document.getElementById(id);
// Nur schreiben, wenn sich etwas ändert: Das ist viel schneller
const setze = (o, text) => { if (o.textContent !== text) o.textContent = text; };

export function baueAnzeige() {
  return {
    zeige(s, wer, { kannNehmen, brauchtKlick }) {
      setze(el('zaehler'), L`Kisten: ${s.spieler[wer].kisten}`);
      setze(el('hinweis'), brauchtKlick ? L('Klick ins Bild, um dich umzusehen') : kannNehmen ? L('E: Kiste aufheben') : '');
    },
  };
}
