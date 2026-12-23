// Startbild und Menü (Esc): Pause, Ton, Bild, Steuerung, Spielstand

import { VERSION } from '../version.js';

const el = (id) => document.getElementById(id);
const dauer = (sek) => {
  const m = Math.floor(sek / 60), h = Math.floor(m / 60);
  return h ? `${h} Std. ${m % 60} Min.` : `${m}:${String(Math.floor(sek % 60)).padStart(2, '0')} Min.`;
};

export function baueMenue(einst, { weiter, speichern, neu, geaendert, klick }) {
  let sicher = false;
  for (const o of document.querySelectorAll('[data-version]')) o.textContent = `Version ${VERSION}`;
  const regler = { laut: el('laut'), umsehen: el('umsehen'), schatten: el('schatten') };
  regler.laut.value = einst.laut * 100;
  regler.umsehen.value = einst.umsehen * 100;
  regler.schatten.checked = einst.schatten;
  const werte = () => {
    el('laut-wert').textContent = `${Math.round(einst.laut * 100)} %`;
    el('umsehen-wert').textContent = `${Math.round(einst.umsehen * 100)} %`;
  };
  werte();
  regler.laut.addEventListener('input', () => { einst.laut = regler.laut.value / 100; werte(); geaendert(); });
  regler.laut.addEventListener('change', klick);
  regler.umsehen.addEventListener('input', () => { einst.umsehen = regler.umsehen.value / 100; werte(); geaendert(); });
  regler.schatten.addEventListener('change', () => { einst.schatten = regler.schatten.checked; klick(); geaendert(); });
  el('weiter').addEventListener('click', () => { klick(); weiter(); });
  el('speichern').addEventListener('click', () => { klick(); el('gespeichert').textContent = speichern() ? 'Gespeichert' : 'Speichern ist in diesem Browser nicht möglich'; });
  el('neu').addEventListener('click', () => {
    klick();
    if (!sicher) { sicher = true; el('neu').textContent = 'Wirklich alles löschen?'; el('neu').classList.add('warnung'); return; }
    neu();
  });
  const kannVollbild = !!document.documentElement.requestFullscreen;
  el('vollbild').hidden = !kannVollbild;
  el('vollbild').addEventListener('click', () => { klick(); document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen().catch(() => {}); });
  document.addEventListener('fullscreenchange', () => { el('vollbild').textContent = document.fullscreenElement ? 'Vollbild beenden' : 'Vollbild'; });

  return {
    oeffne(s) {
      sicher = false;
      el('neu').textContent = 'Von vorn beginnen'; el('neu').classList.remove('warnung');
      el('gespeichert').textContent = 'Speichert auch von allein';
      el('statistik').textContent = `Spielzeit ${dauer(s.spielzeit)}, ${s.platziert} Träger platziert, ${s.geld} Geld`;
      el('menue').hidden = false;
      el('weiter').focus({ preventScroll: true });
    },
    schliesse() { el('menue').hidden = true; },
  };
}
