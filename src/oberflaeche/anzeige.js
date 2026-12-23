// Die Anzeigen über dem 3D-Bild: Geld, Träger, Hinweis, Hand, Fortschrittsbalken

import { TURMTEILE } from '../daten/turm.js';

const el = (id) => document.getElementById(id);
const TRAEGT = { erz: 'Erz', kohle: 'Kohle', kelle: 'Volle Kelle', block: 'Eisenblock', traeger: 'Träger' };

export function baueAnzeige() {
  const alt = {};
  // Nur ändern, was sich wirklich geändert hat
  const setze = (id, text) => { if (alt[id] !== text) { alt[id] = text; el(id).textContent = text; } };
  const zeige = (id, an) => { if (alt[`${id}?`] !== an) { alt[`${id}?`] = an; el(id).hidden = !an; } };
  return {
    geldPlus(betrag) {
      const o = document.createElement('span');
      o.className = 'plus'; o.textContent = `+${betrag}`;
      el('geldkasten').append(o);
      setTimeout(() => o.remove(), 1100);
    },
    // Liegt das Ziel außerhalb des Bildes, zeigt ein Pfeil am Rand die Richtung
    richtung(p) {
      const weg = !!p && (p.hinten || Math.abs(p.x) > 1 || Math.abs(p.y) > 1);
      zeige('richtung', weg);
      if (!weg) return;
      const rechts = p.hinten || Math.abs(p.x) > 1 ? Math.sign(p.seite) || 1 : 0;
      const hoch = rechts ? 0 : Math.sign(p.y);
      const y = p.hinten ? 0 : Math.max(-0.5, Math.min(0.5, p.y));
      const o = el('richtung');
      o.style.left = rechts ? (rechts > 0 ? 'calc(100% - 44px)' : '44px') : `${(p.x + 1) * 50}%`;
      o.style.top = rechts ? `${(1 - y) * 50}%` : hoch > 0 ? '104px' : 'calc(100% - 110px)';
      o.style.setProperty('--dreh', rechts ? (rechts > 0 ? '90deg' : '-90deg') : hoch > 0 ? '0deg' : '180deg');
    },
    zeige(s, { schritt, aktion, hinweis, haelt, klick }) {
      setze('geld', s.geld.toLocaleString('de-DE'));
      setze('traeger', `${s.platziert} / ${TURMTEILE.length}`);
      const b = `${(s.platziert / TURMTEILE.length) * 100}%`;
      if (alt.balken !== b) { alt.balken = b; el('turmbalken').style.width = b; }
      setze('ziel', schritt.text);
      zeige('hand', !!s.hand);
      if (s.hand) setze('hand-text', s.hand.art === 'erz' || s.hand.art === 'kohle' ? `${TRAEGT[s.hand.art]}, ${s.hand.menge} kg` : TRAEGT[s.hand.art]);
      if (s.hand && alt.handArt !== s.hand.art) { alt.handArt = s.hand.art; el('hand').dataset.art = s.hand.art; }
      zeige('tun', !!aktion);
      zeige('info', !aktion && !!hinweis);
      if (hinweis) setze('info', hinweis);
      if (aktion) {
        setze('tun-text', aktion.text);
        const w = Math.round((s.arbeit?.fortschritt ?? 0) * 100);
        if (alt.w !== w) { alt.w = w; el('tun-balken').style.width = `${w}%`; }
        if (alt.haelt !== haelt) { alt.haelt = haelt; el('tun').classList.toggle('haelt', haelt); }
      }
      zeige('klick', klick);
    },
  };
}
