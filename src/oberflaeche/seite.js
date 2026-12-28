// Übersetzt, was fest in index.html steht. Läuft als Erstes, damit man den deutschen Text gar nicht erst sieht.
// Alles mit eigenem lang="…" bleibt, wie es ist

import { L, SPRACHE } from '../daten/sprache.js';

if (SPRACHE !== 'de') {
  const glatt = (t) => t.replace(/\s+/g, ' ').trim();
  const gang = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  const texte = [];
  while (gang.nextNode()) texte.push(gang.currentNode);
  for (const o of texte) {
    const t = glatt(o.data);
    if (t && !o.parentElement.closest('script, body [lang]')) { const neu = L(t); if (neu !== t) o.data = o.data.replace(/\S[\s\S]*\S|\S/, () => neu); }
  }
  for (const wie of ['title', 'aria-label']) for (const o of document.body.querySelectorAll(`[${wie}]`)) o.setAttribute(wie, L(o.getAttribute(wie)));
  const was = document.querySelector('meta[name="description"]');
  was.content = L(was.content);
}
document.documentElement.classList.add('uebersetzt');
