// Die Fenster der Händler: links Regal oder Techbaum, rechts die Erklärung zu dem, was man angetippt hat.
// Beim dritten Händler steht dort die Mannschaft (mannschaft.js).
// Antippen kauft noch nichts. Gekauft wird erst mit dem Knopf unter der Erklärung.

import { L, LAND, zitat } from '../daten/sprache.js';
import { ARBEITER_AB } from '../daten/baustelle.js';
import { GELD, MENGEN } from '../daten/werte.js';
import { ANGEBOT, HAENDLER, SCHRITTE, SEITEN, WARE, WERTE } from '../daten/angebot.js';
import { fehltFuer, grenzeVon, koennen, lageVon, ohnePlatz, preisVon, stueckzahl, zuFrueh } from '../regeln/ausbau.js';
import { pfeilerFertig } from '../regeln/turmbau.js';
import { baueMannschaft } from './mannschaft.js';
import { symbol, HAKEN, SCHLOSS, PFEIL } from './symbole.js';

const el = (id) => document.getElementById(id);
const beiWem = (w) => (w.bei === 'upgrades' ? 'Upgrades' : L('Werkzeuge'));
// Die drei Regalbretter beim Händler für Werkzeuge
const REGALE = [[L('Losschlagen'), (w) => !!w.wirkt?.schlaege], [L('Tragen und gießen'), (w) => !!w.wirkt?.hol || w.id === 'form'], [L('Maschinen'), (w) => !!w.spaeter]];
const abWann = (s) => L`Öffnet sich, sobald zum ersten Mal ${MENGEN.meilenstein} fertige Träger auf dem Walztisch liegen.${koennen(s).walze < MENGEN.meilenstein ? L(' So viele passen erst mit der Großen Walzstraße darauf.') : ''}`;
const geld = (n) => n.toLocaleString(LAND);
const mitEinheit = (zahl, einheit) => `${zahl.toLocaleString(LAND)}${einheit ? ` ${einheit}` : ''}`;

export function baueHandel({ kaufen, zu, leute, angesehen = () => {} }) {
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
  // Der Techbaum hat mehrere Seiten, oben blättert man um
  const baum = document.createElement('div'), reiter = document.createElement('div'), seiten = {};
  reiter.className = 'reiter';
  document.querySelector('#handel .titel').after(reiter);
  for (const [id, { name: titel, spalten }] of Object.entries(SEITEN)) {
    const seite = document.createElement('div'), knopf = document.createElement('button');
    seite.className = 'baum';
    seite.style.setProperty('--spalten', Object.keys(spalten).length);
    knopf.textContent = titel; knopf.dataset.seite = id;
    knopf.addEventListener('click', () => { angesehen(); blaettere(id); });
    for (const [spalte, name] of Object.entries(spalten)) {
      const s = document.createElement('section');
      s.innerHTML = `<h3>${name}</h3>`;
      const waren = ANGEBOT.filter((w) => w.spalte === spalte);
      s.append(...waren.map(karte));
      // Eine Linie nur dorthin, wo das Nächste das Vorige braucht
      waren.forEach((w, i) => karten.get(w.id).classList.toggle('kette', !!waren[i + 1]?.braucht?.includes(w.id)));
      seite.append(s);
    }
    reiter.append(knopf); baum.append(seite);
    seiten[id] = { seite, knopf, waren: ANGEBOT.filter((w) => w.spalte in spalten) };
  }
  function blaettere(neu) { for (const [id, { seite, knopf }] of Object.entries(seiten)) { seite.hidden = id !== neu; knopf.setAttribute('aria-pressed', id === neu); } }
  const mann = baueMannschaft({ angesehen, nein: () => api.nein(), tu: { ...leute, zu } });
  reiter.after(mann.reiter);
  el('erklaerung').append(mann.karte);
  const inhalt = { werkzeuge: regal, upgrades: baum, arbeiter: mann.inhalt };
  el('handel-inhalt').append(...Object.values(inhalt));
  el('handel-zu').addEventListener('click', zu);
  el('kaufen').addEventListener('click', () => { if (wahl) kaufen(wahl); });
  // E öffnet das Fenster und schließt es auch wieder
  addEventListener('keydown', (e) => { if (offen && !e.repeat && (e.code === 'KeyE' || e.key?.toLowerCase() === 'e')) { e.preventDefault(); zu(); } });

  // Was sich ändert: vorher → nachher. Hat man es schon, steht nur da, was jetzt gilt.
  function aenderungen(w, hat) {
    const jetzt = koennen(stand), zeilen = [];
    const zeile = (name, vorher, nachher) => zeilen.push(`<li><span>${name}</span><strong>${hat || vorher === nachher ? nachher : `${vorher}${PFEIL}${nachher}`}</strong></li>`);
    for (const [k, neu] of Object.entries(w.wirkt ?? {})) {
      const [name, einheit, zeigt = (n) => n] = WERTE[k];
      // Eine kleinere Ausgabe nachträglich zeigen: Es zählt, was man wirklich kann
      zeile(name, mitEinheit(zeigt(jetzt[k]), einheit), mitEinheit(zeigt(hat ? jetzt[k] : neu), einheit));
    }
    const deine = { form: L('Deine Formen'), greifarm: L('Deine Greifarme'), sammel: L('Deine Sammelstationen'), kran: L('Deine Kräne'), ofen: L('Deine Öfen'), walzwerk: L('Deine Walzwerke') }[w.bringt];
    if (w.zaehlt) { const n = stueckzahl(stand, w); zeile(L('Deine Poliermaschinen'), n, hat ? n : n + 1); zeile(L('Geld je poliertem Träger'), GELD.jeTraeger, GELD.poliert); }
    if (w.wirkt?.glueck) zeile(L('Geld je Glanzstück'), GELD.glanz, GELD.glanz);
    if (deine) { const n = stueckzahl(stand, w); zeile(deine, n, hat ? n : n + 1); }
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
    el('was-anzahl').textContent = w.hoechstens > 1 ? L`Du hast ${stueckzahl(stand, w)} von ${grenzeVon(stand, w)}` : '';
    el('was-text').textContent = w.text;
    el('was-aendert').innerHTML = aenderungen(w, hat);
    el('was-hilft').hidden = !w.hilft.length;
    el('was-hilft').innerHTML = Object.entries(SCHRITTE).map(([id, name]) => `<span${w.hilft.includes(id) ? ' class="an"' : ''}>${name}</span>`).join('');
    const danach = ANGEBOT.filter((x) => x.braucht?.includes(w.id)).map((x) => (x.bei === w.bei ? x.name : L`${x.name} (bei ${beiWem(x)})`));
    el('was-danach').hidden = !danach.length;
    el('was-danach-text').textContent = danach.join(', ');
    el('was-tipp').hidden = !w.tipp;
    el('was-tipp').textContent = w.tipp ?? '';
    const fehlt = fehltFuer(stand, w);
    el('kaufen').hidden = lage !== 'kaufbar';
    el('kaufen-preis').textContent = geld(preis);
    el('kaufen-nicht').hidden = lage === 'kaufbar';
    el('kaufen-nicht').innerHTML = lage === 'gekauft' ? L`${HAKEN}<span>Hast du</span>`
      : lage === 'voll' ? `${HAKEN}<span>${stueckzahl(stand, w) >= w.hoechstens ? L('Mehr geht nicht') : w.jeWerk ? L('Jedes Walzwerk hat schon eine') : w.mitPfeiler && (stand.automatik || !w.anfangs) ? L`Mehr gibt es, sobald ${pfeilerFertig(stand) > 1 && w.mitPfeiler.length > 4 ? L('die erste Etage fertig ist') : L('der nächste Pfeiler steht')}` : L('Mehr gibt es erst, wenn du automatisieren darfst')}</span>`
        : lage === 'gesperrt' && w.spaeter && !stand.automatik ? `${SCHLOSS}<span>${abWann(stand)}</span>`
        : lage === 'gesperrt' && zuFrueh(stand, w) ? L`${SCHLOSS}<span>Öffnet sich${w.arbeiter ? L` mit den Arbeitern, sobald ${ARBEITER_AB} Träger am Turm sitzen` : w.polieren ? L(', sobald an einem Walzwerk eine Poliermaschine sitzt. Die gibt es beim Händler für Werkzeuge') : w.etage ? L(', sobald die erste Etage ganz steht') : L(', sobald der erste Pfeiler steht')}.</span>`
        : lage === 'gesperrt' && !fehlt.length && ohnePlatz(stand, w) ? L`${SCHLOSS}<span>Sein Platz ist noch belegt. Er ist in der Mitte am Boden rot markiert. Stell weg, was dort steht oder liegt.</span>`
        : lage === 'gesperrt' ? L`${SCHLOSS}<span>Vorher nötig: ${fehlt.map((f) => `${zitat(f.name)}${f.bei !== w.bei ? L` (bei ${beiWem(f)})` : ''}`).join(L(' und '))}</span>`
          : L`<i class="muenze"></i><span>Kostet ${geld(preis)}. Dir fehlen noch ${geld(preis - stand.geld)}.</span>`;
  }

  const api = {
    get offen() { return offen; },
    // mehr: beim dritten Händler, wen man angesehen hat (mannschaft.js)
    oeffne(haendler, s, mehr) {
      offen = haendler; stand = s; alt = ''; wahl = null;
      el('handel-name').textContent = HAENDLER[haendler].name;
      el('handel-gruss').textContent = HAENDLER[haendler].gruss;
      for (const [id, o] of Object.entries(inhalt)) o.hidden = id !== haendler;
      reiter.hidden = haendler !== 'upgrades';
      mann.reiter.hidden = mann.karte.hidden = haendler !== 'arbeiter';
      el('handel').dataset.bei = haendler;
      // Gleich die Seite zeigen, auf der es etwas zu kaufen gibt
      blaettere(Object.keys(seiten).find((id) => seiten[id].waren.some((w) => ['kaufbar', 'teuer'].includes(lageVon(s, w)))) ?? 'fabrik');
      el('handel').hidden = false;
      el('handel-inhalt').scrollTop = 0;
      if (haendler === 'arbeiter') { for (const id of ['handel-leer', 'handel-was', 'kaufleiste']) el(id).hidden = true; mann.oeffne(s, mehr); }
      api.zeige();
    },
    schliesse() { offen = null; el('handel').hidden = true; },
    zeige() {
      if (!offen) return;
      if (offen === 'arbeiter') { el('handel-geld').textContent = geld(stand.geld); mann.zeige(); return; }
      const neu = `${stand.geld}|${stand.gekauft.length}|${stand.lager.length}|${stand.bauten.length}|${stand.automatik}`;
      if (neu === alt) return;
      alt = neu;
      el('handel-geld').textContent = geld(stand.geld);
      for (const w of ANGEBOT) {
        const k = karten.get(w.id), lage = lageVon(stand, w);
        k.dataset.lage = lage;
        k.setAttribute('aria-pressed', wahl === w.id);
        k.querySelector('.preis').innerHTML = lage === 'gekauft' || lage === 'voll' ? HAKEN
          : `${lage === 'gesperrt' ? SCHLOSS : '<i class="muenze"></i>'}<span>${geld(preisVon(stand, w))}</span>`;
      }
      // Ein Punkt am Reiter: Dort kann man sich etwas leisten
      for (const { knopf, waren } of Object.values(seiten)) knopf.classList.toggle('lohnt', waren.some((w) => lageVon(stand, w) === 'kaufbar'));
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
