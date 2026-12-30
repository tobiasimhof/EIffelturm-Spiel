// Das Menü: Einstellungen, Sprache, Spielstand als Datei, neu anfangen

import { L, SPRACHE } from '../texte/sprache.js';
import { VERSION } from '../version.js';

const el = (id) => document.getElementById(id);

export function baueMenue(einst, { weiter, geaendert, neuLaden, speichern, laden, neu }) {
  let sicher = false;
  const knopfNeu = (an) => { sicher = an; el('neu').textContent = an ? L('Wirklich? Noch einmal klicken') : L('Neu anfangen'); };
  el('version').textContent = `v${VERSION}`;
  for (const o of document.querySelectorAll('[data-einstellung]')) {
    const k = o.dataset.einstellung;
    o.value = einst[k];
    o.addEventListener('input', () => { einst[k] = Number(o.value); geaendert(); });
  }
  for (const o of document.querySelectorAll('[data-sprache]')) {
    o.setAttribute('aria-pressed', o.dataset.sprache === SPRACHE);
    o.addEventListener('click', () => { einst.sprache = o.dataset.sprache; geaendert(); neuLaden(); });
  }
  el('weiter').addEventListener('click', weiter);
  el('speichern').addEventListener('click', speichern);
  el('laden').addEventListener('click', () => el('datei').click());
  el('datei').addEventListener('change', async () => {
    const d = el('datei').files[0];
    el('datei').value = '';
    if (d) el('meldung').textContent = laden(await d.text()) ? '' : L('Diese Datei passt nicht.');
  });
  el('neu').addEventListener('click', () => { if (sicher) { knopfNeu(false); neu(); } else knopfNeu(true); });
  return {
    oeffne() { knopfNeu(false); el('meldung').textContent = ''; el('menue').hidden = false; el('weiter').focus(); },
    schliesse() { el('menue').hidden = true; },
  };
}
