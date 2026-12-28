// Startbild und Menü (Esc): Pause, Ton, Bild, Steuerung, Spielstand

import { ABSCHNITTE } from '../daten/turm.js';
import { fertigeAbschnitte } from '../regeln/turmbau.js';
import { VERSION } from '../version.js';
import { KOENNEN, ausgelernt, brauchtXp } from '../regeln/training.js';
import { dankListe } from './dank.js';

const el = (id) => document.getElementById(id);
export const dauer = (sek) => {
  const m = Math.floor(sek / 60), h = Math.floor(m / 60);
  return h ? `${h} Std. ${m % 60} Min.` : `${m}:${String(Math.floor(sek % 60)).padStart(2, '0')} Min.`;
};

export function baueMenue(einst, { weiter, speichern, neu, mitnehmen, geaendert, klick, film }) {
  let sicher = false;
  for (const o of document.querySelectorAll('[data-version]')) o.textContent = `Version ${VERSION}`;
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
    el('laut-wert').textContent = `${Math.round(einst.laut * 100)} %`;
    el('musik-wert').textContent = einst.musik ? `${Math.round(einst.musik * 100)} %` : 'aus';
    el('umsehen-wert').textContent = `${Math.round(einst.umsehen * 100)} %`;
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
  el('speichern').addEventListener('click', () => { klick(); el('gespeichert').textContent = speichern() ? 'Gespeichert' : 'Speichern ist in diesem Browser nicht möglich'; });
  el('zum-mitnehmen').addEventListener('click', () => { klick(); mitnehmen(); });
  el('neu').addEventListener('click', () => {
    klick();
    if (!sicher) { sicher = true; el('neu').textContent = 'Wirklich alles löschen?'; el('neu').classList.add('warnung'); return; }
    neu();
  });
  for (const f of ['anfang', 'ende']) el(`film-${f}`).addEventListener('click', () => { klick(); film(f); });
  const kannVollbild = !!document.documentElement.requestFullscreen;
  el('vollbild').hidden = !kannVollbild;
  el('vollbild').addEventListener('click', () => { klick(); document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen().then(() => navigator.keyboard?.lock?.(['Escape'])).catch(() => {}); }); // Esc gehört dann dem Spiel, lange drücken beendet das Vollbild (wo der Browser das kann)
  document.addEventListener('fullscreenchange', () => { el('vollbild').textContent = document.fullscreenElement ? 'Vollbild beenden' : 'Vollbild'; });

  return {
    oeffne(s) {
      sicher = false;
      el('neu').textContent = 'Von vorn beginnen'; el('neu').classList.remove('warnung');
      el('gespeichert').textContent = 'Speichert auch von allein';
      el('film-ende').hidden = !s.ende; // Wer noch baut, soll es nicht vorher sehen
      el('statistik').textContent = `Spielzeit ${dauer(s.spielzeit)}, ${s.platziert} Träger platziert, ${fertigeAbschnitte(s)} von ${ABSCHNITTE.length} Bauabschnitten fertig, ${s.geld} Geld,${s.entdeckt.length ? ` ${s.entdeckt.length} von 10 Dingen durch das Fernrohr entdeckt,` : ''} ${Object.entries(KOENNEN).map(([was, name]) => `${name} ${s[was].stufe}${ausgelernt(s, was) ? '' : ` (${s[was].xp} von ${brauchtXp(s, was)} XP)`}`).join(', ')}`;
      el('menue').hidden = false;
      el('weiter').focus({ preventScroll: true });
    },
    schliesse() { el('menue').hidden = true; },
  };
}
