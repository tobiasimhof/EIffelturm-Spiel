// Die Fenster der beiden Händler: links Regal oder Techbaum, rechts die Erklärung zu dem, was man angetippt hat.
// Antippen kauft noch nichts. Gekauft wird erst mit dem Knopf unter der Erklärung.

import { MENGEN } from '../daten/werte.js';
import { ANGEBOT, HAENDLER, SCHRITTE, SPALTEN, WARE, WERTE } from '../daten/angebot.js';
import { alleBandstuecke, anzahl, fehltFuer, grenzeVon, koennen, lageVon, preisVon, stueckzahl } from '../regeln/ausbau.js';
import { symbol, HAKEN, SCHLOSS, PFEIL } from './symbole.js';

const el = (id) => document.getElementById(id);
const beiWem = (w) => (w.bei === 'upgrades' ? 'Upgrades' : 'Werkzeuge');
// Die drei Regalbretter beim Händler für Werkzeuge
const REGALE = [['Losschlagen', (w) => !!w.wirkt?.schlaege], ['Tragen und gießen', (w) => !!w.wirkt?.hol || w.id === 'form'], ['Maschinen', (w) => !!w.spaeter]];
const AB_WANN = `Öffnet sich, sobald du zum ersten Mal ${MENGEN.meilenstein} Träger auf einmal abgibst`;
const mitEinheit = (zahl, einheit) => `${zahl}${einheit ? ` ${einheit}` : ''}`;

export function baueHandel({ kaufen, zu, angesehen = () => {} }) {
  let offen = null, stand = null, alt = '', wahl = null;
  const karten = new Map();

  function karte(w) {
    const k = document.createElement('button');
    k.className = 'ware';
    k.dataset.ware = w.id;
    k.innerHTML = `<span class="bild">${symbol(w.id)}</span><b>${w.name}</b><span class="preis"></span>`;
    k.addEventListener('click', () => { wahl = w.id; alt = ''; angesehen(); api.zeige(); });
    karten.set(w.id, k);
    return k;
  }

  // Beide Fenster nur einmal bauen, danach nur noch auffrischen
  const regal = document.createElement('div');
  regal.className = 'regal';
  for (const [name, passt] of REGALE) {
    const s = document.createElement('section');
    s.innerHTML = `<h3>${name}</h3>`;
    s.append(...ANGEBOT.filter((w) => w.bei === 'werkzeuge' && passt(w)).map(karte));
    regal.append(s);
  }
  const baum = document.createElement('div');
  baum.className = 'baum';
  for (const [spalte, name] of Object.entries(SPALTEN)) {
    const s = document.createElement('section');
    s.innerHTML = `<h3>${name}</h3>`;
    const waren = ANGEBOT.filter((w) => w.spalte === spalte);
    s.append(...waren.map(karte));
    // Eine Linie nur dorthin, wo das Nächste das Vorige braucht
    waren.forEach((w, i) => karten.get(w.id).classList.toggle('kette', !!waren[i + 1]?.braucht?.includes(w.id)));
    baum.append(s);
  }
  const inhalt = { werkzeuge: regal, upgrades: baum };
  el('handel-inhalt').append(regal, baum);
  el('handel-zu').addEventListener('click', zu);
  el('kaufen').addEventListener('click', () => { if (wahl) kaufen(wahl); });
  // E öffnet das Fenster und schließt es auch wieder
  addEventListener('keydown', (e) => { if (offen && !e.repeat && (e.code === 'KeyE' || e.key?.toLowerCase() === 'e')) { e.preventDefault(); zu(); } });

  // Was sich ändert: vorher → nachher. Hat man es schon, steht nur da, was jetzt gilt.
  function aenderungen(w, hat) {
    const jetzt = koennen(stand), zeilen = [];
    const zeile = (name, vorher, nachher) => zeilen.push(`<li><span>${name}</span><strong>${hat || vorher === nachher ? nachher : `${vorher}${PFEIL}${nachher}`}</strong></li>`);
    for (const [k, neu] of Object.entries(w.wirkt ?? {})) {
      const [name, einheit] = WERTE[k];
      // Eine kleinere Ausgabe nachträglich zeigen: Es zählt, was man wirklich kann
      zeile(name, mitEinheit(jetzt[k], einheit), mitEinheit(hat ? jetzt[k] : neu, einheit));
    }
    if (w.bringt === 'form' || w.bringt === 'greifarm') { const n = anzahl(stand, w.bringt); zeile(w.bringt === 'form' ? 'Deine Formen' : 'Deine Greifarme', n, hat ? n : n + 1); }
    if (w.baender) { const n = alleBandstuecke(stand); zeile('Deine Bandstücke', n, hat ? n : n + w.baender); }
    return zeilen.join('');
  }

  function erklaere() {
    const w = WARE[wahl];
    el('erklaerung').dataset.leer = !w;
    el('handel-leer').hidden = !!w;
    el('handel-was').hidden = el('kaufleiste').hidden = !w;
    if (!w) return;
    const lage = lageVon(stand, w), hat = lage === 'gekauft' || lage === 'voll', preis = preisVon(stand, w);
    el('was-bild').innerHTML = symbol(w.id);
    el('was-name').textContent = w.name;
    el('was-anzahl').textContent = w.hoechstens > 1 && w.bringt ? `Du hast ${stueckzahl(stand, w)} von ${grenzeVon(stand, w)}` : '';
    el('was-text').textContent = w.text;
    el('was-aendert').innerHTML = aenderungen(w, hat);
    el('was-hilft').innerHTML = Object.entries(SCHRITTE).map(([id, name]) => `<span${w.hilft.includes(id) ? ' class="an"' : ''}>${name}</span>`).join('');
    const danach = ANGEBOT.filter((x) => x.braucht?.includes(w.id)).map((x) => (x.bei === w.bei ? x.name : `${x.name} (bei ${beiWem(x)})`));
    el('was-danach').hidden = !danach.length;
    el('was-danach-text').textContent = danach.join(', ');
    el('was-tipp').hidden = !w.tipp;
    el('was-tipp').textContent = w.tipp ?? '';
    const fehlt = fehltFuer(stand, w);
    el('kaufen').hidden = lage !== 'kaufbar';
    el('kaufen-preis').textContent = preis;
    el('kaufen-nicht').hidden = lage === 'kaufbar';
    el('kaufen-nicht').innerHTML = lage === 'gekauft' ? `${HAKEN}<span>Hast du</span>`
      : lage === 'voll' ? `${HAKEN}<span>${stueckzahl(stand, w) < w.hoechstens ? 'Mehr gibt es erst, wenn du automatisieren darfst' : 'Mehr geht nicht'}</span>`
        : lage === 'gesperrt' && w.spaeter && !stand.automatik ? `${SCHLOSS}<span>${AB_WANN}</span>`
        : lage === 'gesperrt' ? `${SCHLOSS}<span>Vorher nötig: ${fehlt.map((f) => `„${f.name}“${f.bei !== w.bei ? ` (bei ${beiWem(f)})` : ''}`).join(' und ')}</span>`
          : `<i class="muenze"></i><span>Kostet ${preis}. Dir fehlen noch ${preis - stand.geld}.</span>`;
  }

  const api = {
    get offen() { return offen; },
    oeffne(haendler, s) {
      offen = haendler; stand = s; alt = ''; wahl = null;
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
      const neu = `${stand.geld}|${stand.gekauft.length}|${stand.lager.length}|${stand.bauten.length}|${stand.bandstuecke}|${stand.automatik}`;
      if (neu === alt) return;
      alt = neu;
      el('handel-geld').textContent = stand.geld.toLocaleString('de-DE');
      for (const w of ANGEBOT) {
        const k = karten.get(w.id), lage = lageVon(stand, w);
        k.dataset.lage = lage;
        k.setAttribute('aria-pressed', wahl === w.id);
        k.querySelector('.preis').innerHTML = lage === 'gekauft' || lage === 'voll' ? HAKEN
          : `${lage === 'gesperrt' ? SCHLOSS : '<i class="muenze"></i>'}<span>${preisVon(stand, w)}</span>`;
      }
      erklaere();
    },
    // Kurzes Wackeln, wenn etwas nicht geht
    nein() {
      const k = el('erklaerung');
      k.classList.remove('nein'); void k.offsetWidth; k.classList.add('nein');
    },
  };
  return api;
}
