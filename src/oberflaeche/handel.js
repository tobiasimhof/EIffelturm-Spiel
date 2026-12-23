// Die Fenster der beiden Händler: Regal mit Werkzeugen und Maschinen, Techbaum mit Upgrades

import { ANGEBOT, HAENDLER, SPALTEN } from '../daten/angebot.js';
import { lageVon, preisVon, fehltFuer, anzahl } from '../regeln/ausbau.js';
import { symbol, HAKEN, SCHLOSS } from './symbole.js';

const el = (id) => document.getElementById(id);

export function baueHandel({ kaufen, zu }) {
  let offen = null, stand = null, alt = '';
  const karten = new Map();

  function karte(w) {
    const k = document.createElement('button');
    k.className = 'ware';
    k.dataset.ware = w.id;
    k.innerHTML = `<span class="bild">${symbol(w.id)}</span><b>${w.name}</b><span class="text">${w.text}</span><span class="preis"></span>`;
    k.addEventListener('click', () => kaufen(w.id));
    karten.set(w.id, k);
    return k;
  }

  // Beide Fenster nur einmal bauen, danach nur noch auffrischen
  const regal = document.createElement('div');
  regal.className = 'regal';
  regal.append(...ANGEBOT.filter((w) => w.bei === 'werkzeuge').map(karte));
  const baum = document.createElement('div');
  baum.className = 'baum';
  for (const [spalte, name] of Object.entries(SPALTEN)) {
    const s = document.createElement('section');
    s.innerHTML = `<h3>${name}</h3>`;
    s.append(...ANGEBOT.filter((w) => w.spalte === spalte).map(karte));
    baum.append(s);
  }
  const inhalt = { werkzeuge: regal, upgrades: baum };
  el('handel-inhalt').append(regal, baum);
  el('handel-zu').addEventListener('click', zu);
  // E öffnet das Fenster und schließt es auch wieder
  addEventListener('keydown', (e) => { if (offen && !e.repeat && (e.code === 'KeyE' || e.key?.toLowerCase() === 'e')) { e.preventDefault(); zu(); } });

  const api = {
    get offen() { return offen; },
    oeffne(haendler, s) {
      offen = haendler; stand = s; alt = '';
      el('handel-name').textContent = HAENDLER[haendler].name;
      el('handel-gruss').textContent = HAENDLER[haendler].gruss;
      for (const [id, o] of Object.entries(inhalt)) o.hidden = id !== haendler;
      el('handel').hidden = false;
      el('handel-inhalt').scrollTop = 0;
      api.zeige();
    },
    schliesse() { offen = null; el('handel').hidden = true; },
    zeige() {
      if (!offen) return;
      const neu = `${stand.geld}|${stand.gekauft.length}|${stand.lager.length}|${stand.bauten.length}`;
      if (neu === alt) return;
      alt = neu;
      el('handel-geld').textContent = stand.geld.toLocaleString('de-DE');
      for (const w of ANGEBOT) {
        const k = karten.get(w.id), lage = lageVon(stand, w), preis = k.querySelector('.preis');
        k.dataset.lage = lage;
        k.setAttribute('aria-disabled', lage !== 'kaufbar');
        const fehlt = fehltFuer(stand, w).at(-1);
        // Gesperrtes steht oft beim anderen Händler: dann dazusagen
        const wo = fehlt && fehlt.bei !== w.bei ? ` (bei ${fehlt.bei === 'upgrades' ? 'Upgrades' : 'Werkzeuge'})` : '';
        preis.innerHTML = lage === 'gekauft' ? `${HAKEN}<span>Hast du</span>`
          : lage === 'voll' ? `${HAKEN}<span>Mehr als ${w.hoechstens} geht nicht</span>`
            : lage === 'gesperrt' ? `${SCHLOSS}<span>Erst „${fehlt.name}“${wo}</span>`
              : `<i class="muenze"></i><span>${preisVon(stand, w)}</span>${lage === 'teuer' ? `<em>noch ${preisVon(stand, w) - stand.geld}</em>` : ''}`;
        if (w.hoechstens > 1) k.querySelector('.text').textContent = `${w.text}. Du hast ${anzahl(stand, w.bringt)} von ${w.hoechstens}`;
      }
    },
    // Kurzes Wackeln, wenn etwas nicht geht
    nein(id) {
      const k = karten.get(id);
      k.classList.remove('nein'); void k.offsetWidth; k.classList.add('nein');
    },
  };
  return api;
}
