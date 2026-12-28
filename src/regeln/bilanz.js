// Die Zahlen für den Abspann: wie lange, wie viele Träger von welcher Sorte, wie viele Stürze und wer geholfen hat

import { BERUFE } from '../daten/arbeiter.js';

export function bilanz(s) {
  const zahl = (ziffer) => s.guete.split(ziffer).length - 1, poliert = zahl('1'), glanz = zahl('2');
  const reihe = Object.keys(BERUFE);
  return {
    spielzeit: s.spielzeit,
    traeger: { alle: s.platziert, normal: s.platziert - poliert - glanz, poliert, glanz },
    stuerze: s.stuerze,
    spaeter: s.stuerzeAb > 0, // ein alter Spielstand: Gezählt wird erst, seit es das gibt
    arbeiter: [...s.arbeiter].sort((a, b) => reihe.indexOf(a.beruf) - reihe.indexOf(b.beruf) || b.stufe - a.stufe).map((a) => ({ name: a.name, beruf: BERUFE[a.beruf].name, stufe: a.stufe })),
  };
}
