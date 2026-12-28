// Was man sieht, während man durch ein Fernrohr schaut: runder Ausschnitt, wie viel schon entdeckt ist und die Erklärung zum Fund

import { L } from '../daten/sprache.js';
import { FUNDE } from '../daten/fernrohr.js';
import { offenVon } from '../regeln/fernrohr.js';

const el = (id) => document.getElementById(id);
export function baueFernrohrBild({ zurueck, zoome }) {
  let da = null, halten = 0;
  const setze = (id, text) => { if (el(id).textContent !== text) el(id).textContent = text; };
  el('rohr-zu').addEventListener('click', zurueck);
  for (const [id, wohin] of [['rohr-nah', -1], ['rohr-weit', 1]]) { const o = el(id); o.addEventListener('pointerdown', (e) => { e.preventDefault(); clearInterval(halten); zoome(wohin * 0.05); halten = setInterval(() => zoome(wohin * 0.05), 50); }); for (const art of ['pointerup', 'pointercancel', 'pointerleave']) o.addEventListener(art, () => clearInterval(halten)); }
  return {
    // fund: was gerade in der Mitte ist und schon entdeckt wurde
    zeige(s, nr, fund) {
      el('fernrohr').hidden = false;
      const rest = offenVon(s, nr).length;
      setze('rohr-gefunden', L`${s.entdeckt.length} von ${FUNDE.length} entdeckt`);
      setze('rohr-rest', rest ? L`Von hier aus fehlt dir noch ${rest === 1 ? L('eins') : rest}` : L('Von hier aus hast du alles gesehen'));
      if (fund === da) return;
      da = fund;
      el('fund').hidden = !fund;
      if (!fund) return;
      setze('fund-titel', fund.titel); setze('fund-text', fund.text);
      el('fund').classList.remove('da'); void el('fund').offsetWidth; el('fund').classList.add('da');
    },
    weg() { clearInterval(halten); da = null; el('fund').hidden = true; el('fernrohr').hidden = true; },
  };
}
