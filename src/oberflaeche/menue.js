// Startbild und Menü (Esc): Pause, Ton, Bild, Steuerung, Spielstand

import { L, PROZENT, SPRACHE } from '../daten/sprache.js';
import { ABSCHNITTE } from '../daten/turm.js';
import { fertigeAbschnitte } from '../regeln/turmbau.js';
import { VERSION } from '../version.js';
import { KOENNEN, ausgelernt, brauchtXp } from '../regeln/training.js';
import { dankListe } from './dank.js';

const el = (id) => document.getElementById(id);
export const dauer = (sek) => {
  const m = Math.floor(sek / 60), h = Math.floor(m / 60);
  return h ? L`${h} Std. ${m % 60} Min.` : L`${m}:${String(Math.floor(sek % 60)).padStart(2, '0')} Min.`;
};

// Esc gehört im Vollbild dem Spiel, lange drücken beendet es (wo der Browser das kann)
export const kannVollbild = () => !!document.documentElement.requestFullscreen && document.fullscreenEnabled !== false;
export const vollbildAn = () => document.documentElement.requestFullscreen().then(() => navigator.keyboard?.lock?.(['Escape'])).catch(() => {});

export function baueMenue(einst, { weiter, speichern, neu, mitnehmen, geaendert, klick, film, neuLaden }) {
  let sicher = false;
  for (const o of document.querySelectorAll('[data-version]')) o.textContent = L`Version ${VERSION}`;
  const regler = { laut: el('laut'), musik: el('musik'), umsehen: el('umsehen'), schatten: el('schatten'), weich: el('weich'), laub: el('laub'), strahlen: el('strahlen'), spiegel: el('spiegel'), leuchten: el('leuchten'), fein: el('fein'), sichtfeld: el('sichtfeld'), wackeln: el('wackeln') };
  regler.laut.value = einst.laut * 100;
  regler.musik.value = einst.musik * 100;
  regler.umsehen.value = einst.umsehen * 100;
  const GRAFIK = ['schatten', 'weich', 'laub', 'leuchten', 'strahlen', 'spiegel', 'fein'];
  const haken = () => { for (const name of GRAFIK) regler[name].checked = einst[name]; regler.weich.disabled = !einst.schatten; regler.strahlen.disabled = !(einst.schatten && einst.weich && einst.leuchten); };
  haken();
  regler.sichtfeld.value = einst.sichtfeld;
  regler.wackeln.checked = einst.wackeln;
  const werte = () => {
    el('laut-wert').textContent = `${Math.round(einst.laut * 100)}${PROZENT}`;
    el('musik-wert').textContent = einst.musik ? `${Math.round(einst.musik * 100)}${PROZENT}` : L('aus');
    el('umsehen-wert').textContent = `${Math.round(einst.umsehen * 100)}${PROZENT}`;
    el('sichtfeld-wert').textContent = `${einst.sichtfeld}°`;
  };
  werte();
  regler.laut.addEventListener('input', () => { einst.laut = regler.laut.value / 100; werte(); geaendert(); });
  regler.laut.addEventListener('change', klick);
  regler.musik.addEventListener('input', () => { einst.musik = regler.musik.value / 100; werte(); geaendert(); });
  el('mitwirkende-liste').append(...dankListe());
  regler.umsehen.addEventListener('input', () => { einst.umsehen = regler.umsehen.value / 100; werte(); geaendert(); });
  regler.sichtfeld.addEventListener('input', () => { einst.sichtfeld = +regler.sichtfeld.value; werte(); geaendert(); });
  for (const name of [...GRAFIK, 'wackeln']) regler[name].addEventListener('change', () => { einst[name] = regler[name].checked; haken(); klick(); geaendert(); });
  for (const an of [true, false]) el(an ? 'grafik-an' : 'grafik-aus').addEventListener('click', () => { for (const name of GRAFIK) einst[name] = an; haken(); klick(); geaendert(); });
  el('weiter').addEventListener('click', () => { klick(); weiter(); });
  el('speichern').addEventListener('click', () => { klick(); el('gespeichert').textContent = speichern() ? L('Gespeichert') : L('Speichern ist in diesem Browser nicht möglich'); });
  el('zum-mitnehmen').addEventListener('click', () => { klick(); mitnehmen(); });
  el('neu').addEventListener('click', () => {
    klick();
    if (!sicher) { sicher = true; el('neu').textContent = L('Wirklich alles löschen?'); el('neu').classList.add('warnung'); return; }
    neu();
  });
  for (const f of ['anfang', 'ende']) el(`film-${f}`).addEventListener('click', () => { klick(); film(f); });
  // Die Sprache wechselt erst mit dem nächsten Laden, deshalb gleich neu laden
  for (const o of document.querySelectorAll('[data-sprache]')) {
    o.setAttribute('aria-pressed', o.dataset.sprache === SPRACHE);
    o.addEventListener('click', () => { klick(); if (o.dataset.sprache === SPRACHE) return; einst.sprache = o.dataset.sprache; geaendert(); neuLaden(); });
  }
  el('vollbild').hidden = !kannVollbild();
  el('vollbild').addEventListener('click', () => { klick(); document.fullscreenElement ? document.exitFullscreen() : vollbildAn(); });
  document.addEventListener('fullscreenchange', () => { el('vollbild').textContent = document.fullscreenElement ? L('Vollbild beenden') : L('Vollbild'); });

  return {
    oeffne(s) {
      sicher = false;
      el('neu').textContent = L('Von vorn beginnen'); el('neu').classList.remove('warnung');
      el('gespeichert').textContent = L('Speichert auch von allein');
      el('film-ende').hidden = !s.ende; // Wer noch baut, soll es nicht vorher sehen
      el('statistik').textContent = L`Spielzeit ${dauer(s.spielzeit)}, ${s.platziert} Träger platziert, ${fertigeAbschnitte(s)} von ${ABSCHNITTE.length} Bauabschnitten fertig, ${s.geld} Geld,${s.entdeckt.length ? L` ${s.entdeckt.length} von 10 Dingen durch das Fernrohr entdeckt,` : ''} ${Object.entries(KOENNEN).map(([was, name]) => `${name} ${s[was].stufe}${ausgelernt(s, was) ? '' : L` (${s[was].xp} von ${brauchtXp(s, was)} XP)`}`).join(', ')}`;
      el('menue').hidden = false;
      el('weiter').focus({ preventScroll: true });
    },
    schliesse() { el('menue').hidden = true; },
  };
}
