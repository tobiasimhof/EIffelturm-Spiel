// Was bei einem Film über dem Bild liegt: Balken, Untertitel, Ortsnamen, schwarze Blenden und der Abspann. Dazu läuft hier die Uhr.
// Welche Bilder es gibt und was gesagt wird, steht in daten/geschichte.js.

import { DANK, FILME, WIDMUNG } from '../daten/geschichte.js';
import { bilanz } from '../regeln/bilanz.js';
import { dauer } from './menue.js';

const el = (id) => document.getElementById(id);
const ZAHL = (n) => n.toLocaleString('de-DE');
const AUF = 0.45, ZU = 0.35; // Sekunden, bis es nach einem Schnitt hell ist und davor dunkel wird
const TEMPO = 30; // so schnell läuft der Abspann, Bildpunkte je Sekunde
// Geht ohne schwarze Blende weiter: vom Vorarbeiter zum Erzhaufen und von dort ins Spiel
const OHNE_ENDE = ['erz'];
// Geräusche: [wann, was, wie]
const TOENE = {
  nummer: [[1.5, 'hammer', { hoehe: 2.2, leiser: 0.12 }], [7.7, 'klick', { leiser: 0.5 }]],
  fahne: [[0.2, 'glocke', { hoehe: 0.8, leiser: 0.7 }], [8.4, 'glocke', { hoehe: 1.2, leiser: 0.9 }], [10, 'glocke', { hoehe: 1.8, leiser: 0.8 }]],
  london: [[1.2, 'glocke', { hoehe: 2.2, leiser: 0.35 }], [5.6, 'hinstellen', { hoehe: 1.2, leiser: 0.6 }]],
  alpen: [[1, 'glocke', { hoehe: 2.2, leiser: 0.35 }], [5.3, 'hinstellen', { hoehe: 1.2, leiser: 0.6 }]],
  pisa: [[2.8, 'glocke', { hoehe: 2.2, leiser: 0.35 }], [3.6, 'werfen', { hoehe: 0.5, leiser: 1.1 }], [5.9, 'hinstellen', { hoehe: 1.2, leiser: 0.6 }]],
  newyork: [[0.9, 'glocke', { hoehe: 2.2, leiser: 0.35 }], [4.9, 'hinstellen', { hoehe: 1.2, leiser: 0.6 }]],
  schlange: [[2.4, 'hammer', { hoehe: 2.2, leiser: 0.12 }]],
  namen: [[8.4, 'schritt', { hoehe: 1.8, leiser: 0.8 }], [9.1, 'schritt', { hoehe: 1.9, leiser: 0.8 }], [9.9, 'schritt', { hoehe: 1.7, leiser: 0.8 }]],
};

// fertig(name): Der Film ist zu Ende oder wurde übersprungen
export function baueFilmBild({ fertig, spiele }) {
  let film = null, name = '', nr = 0, t = 0, satz = null, rolle = 0, ruhig = 0, gespielt = 0;
  const bild = () => film[nr];
  const teil = (art, klasse, text = '') => { const o = document.createElement(art); if (klasse) o.className = klasse; if (text) o.textContent = text; return o; };

  function baueAbspann(s) {
    const b = bilanz(s), { alle, poliert, glanz } = b.traeger, liste = el('abspann-inhalt');
    const zahlen = teil('dl', 'zahlen');
    const davon = [poliert && `${ZAHL(poliert)} poliert`, glanz && `${ZAHL(glanz)} golden`].filter(Boolean).join(' und ');
    for (const [wert, was, klein] of [
      [dauer(b.spielzeit), 'gespielt'], [ZAHL(alle), 'Träger eingesetzt', davon && `davon ${davon}`],
      [ZAHL(b.stuerze), b.stuerze === 1 ? 'Sturz' : 'Stürze', b.spaeter && 'gezählt seit Version 0.61'], [ZAHL(b.arbeiter.length), b.arbeiter.length === 1 ? 'Arbeiter' : 'Arbeiter und Arbeiterinnen'],
    ]) { const o = teil('div'); o.append(teil('dt', '', was), teil('dd', '', wert)); if (klein) o.append(teil('small', '', klein)); zahlen.append(o); }
    const aus = [teil('h2', '', 'Dein Turm steht'), zahlen];
    if (b.arbeiter.length) { const o = teil('ul', 'namen'); for (const a of b.arbeiter) { const li = teil('li'); li.append(teil('b', '', a.name), ` ${a.beruf}`); o.append(li); } aus.push(teil('h3', '', 'Mitgebaut haben'), o); }
    for (const { titel, zeilen } of DANK) { const o = teil('dl', 'dank'); for (const [was, wer] of zeilen) if (wer) o.append(teil('dt', '', was), teil('dd', '', wer)); else o.append(teil('dd', 'allein', was)); aus.push(teil('h3', '', titel), o); }
    aus.push(teil('p', 'widmung', WIDMUNG));
    liste.replaceChildren(...aus);
    rolle = ruhig = 0;
    el('abspann').scrollTop = 0;
  }
  function schreibe(zeile) {
    if (zeile === satz) return;
    satz = zeile;
    const o = el('film-text');
    o.hidden = !zeile;
    if (!zeile) return;
    const [, , text, wer] = zeile;
    el('film-wer').textContent = wer ?? ''; el('film-wer').hidden = !wer;
    el('film-satz').textContent = wer ? `„${text}“` : text;
    o.classList.toggle('sagt', !!wer);
    o.classList.remove('da'); void o.offsetWidth; o.classList.add('da');
  }
  function wechsle(n) {
    nr = n; t = 0; gespielt = 0;
    const b = bild(), ab = b.id === 'abspann', ort = el('film-ort');
    ort.hidden = !b.ort; ort.textContent = b.ort ?? '';
    ort.classList.remove('da'); void ort.offsetWidth; ort.classList.add('da');
    el('abspann').hidden = !ab;
    el('film').classList.toggle('am-ende', ab);
    el('film-weiter').textContent = ab ? 'Weiterspielen' : 'Überspringen';
    el('film-weiter').classList.toggle('haupt', ab);
  }
  function schluss() { const n = name; film = null; name = ''; schreibe(null); el('film').hidden = true; document.body.classList.remove('filmt'); fertig(n); }
  const api = {
    get laeuft() { return !!film; }, get wo() { return film ? { film: name, id: bild().id, t } : null; },
    starte(n, s) {
      film = FILME[n]; name = n;
      if (film.some((b) => b.id === 'abspann')) baueAbspann(s);
      el('film').hidden = false; document.body.classList.add('filmt');
      el('film-schwarz').style.opacity = 1;
      wechsle(0); schreibe(null);
    },
    // Überspringen. Am Ende kommt man damit erst zum Abspann, dort geht es zurück ins Spiel
    weiter() {
      if (!film) return;
      const ab = film.findIndex((b) => b.id === 'abspann');
      if (ab > nr) { wechsle(ab); schreibe(null); } else schluss();
    },
    // Für Tests und Bilder: zu einer bestimmten Stelle
    springe(id, sek = 0) { wechsle(film.findIndex((b) => b.id === id)); t = sek; gespielt = 1e9; },
    // Ein Schritt weiter. Gibt zurück, was zu sehen ist, oder null, wenn der Film gerade zu Ende gegangen ist
    laufe(dt) {
      t += dt;
      while (t >= bild().dauer) {
        const rest = t - bild().dauer;
        if (nr + 1 >= film.length) { schluss(); return null; }
        wechsle(nr + 1); t = rest;
      }
      const { id, dauer: lang, text } = bild();
      for (const [wann, was, wie] of TOENE[id] ?? []) if (wann > gespielt && wann <= t) spiele(was, wie);
      gespielt = Math.max(gespielt, t);
      schreibe(text.find(([von, bis]) => t >= von && t < bis) ?? null);
      const dunkel = Math.max(1 - t / (nr ? AUF : 1.1), OHNE_ENDE.includes(id) ? 0 : 1 - (lang - t) / ZU, 0);
      el('film-schwarz').style.opacity = Math.min(1, dunkel);
      if (id === 'abspann' && t > 2.5) {
        // Er läuft von allein. Wer selbst blättert, hält ihn kurz an
        const o = el('abspann');
        if (Math.abs(o.scrollTop - rolle) > 3) { rolle = o.scrollTop; ruhig = 3; }
        if (ruhig > 0) ruhig -= dt; else { rolle = Math.min(rolle + TEMPO * dt, o.scrollHeight - o.clientHeight); o.scrollTop = rolle; }
      }
      return { id, t, dauer: lang };
    },
  };
  el('film-weiter').addEventListener('click', () => { spiele('klick'); api.weiter(); });
  return api;
}
