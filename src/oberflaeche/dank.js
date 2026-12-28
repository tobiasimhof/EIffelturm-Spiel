// Wer mitgemacht hat, als Liste: im Abspann und im Menü. Die Texte stehen in daten/geschichte.js

import { DANK } from '../daten/geschichte.js';

const teil = (art, klasse, text = '') => { const o = document.createElement(art); if (klasse) o.className = klasse; o.textContent = text; return o; };
export function dankListe() {
  return DANK.flatMap(({ titel, zeilen }) => {
    const o = teil('dl', 'dank');
    for (const [was, wer, lizenz] of zeilen) {
      if (wer) o.append(teil('dt', '', was));
      const d = teil('dd', wer ? '' : 'allein', wer || was);
      if (lizenz) { const a = teil('a', '', lizenz[0]); Object.assign(a, { href: lizenz[1], target: '_blank', rel: 'noopener' }); d.append(', ', a); }
      o.append(d);
    }
    return [teil('h3', '', titel), o];
  });
}
