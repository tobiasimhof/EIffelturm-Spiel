// Übersetzt, was fest in index.html steht. Alles mit eigenem lang="…" bleibt, wie es ist

import { L, SPRACHE } from '../texte/sprache.js';

if (SPRACHE !== 'de') {
  const gang = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT), texte = [];
  while (gang.nextNode()) texte.push(gang.currentNode);
  for (const o of texte) {
    const t = o.data.replace(/\s+/g, ' ').trim();
    if (t && !o.parentElement.closest('script, body [lang]')) o.data = o.data.replace(/\S[\s\S]*\S|\S/, () => L(t));
  }
}
document.documentElement.classList.add('uebersetzt');
