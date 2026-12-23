// Die Anzeigen über dem 3D-Bild: Geld, Träger, Hinweis, Hand, Fortschrittsbalken

import { TURMTEILE } from '../daten/turm.js';
import { BAUARTEN } from '../daten/baustelle.js';

const el = (id) => document.getElementById(id);
const TRAEGT = {
  erz: (m) => `Erz, ${m} kg`, kohle: (m) => `Kohle, ${m} kg`,
  kelle: (m) => (m > 1 ? `Volle Kelle für ${m} Formen` : 'Volle Kelle'),
  block: (m) => (m > 1 ? `${m} Eisenblöcke` : 'Eisenblock'), traeger: (m) => (m > 1 ? `${m} Träger` : 'Träger'),
};
const GESAMT = TURMTEILE.length.toLocaleString('de-DE');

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
    // umstellen: { art, was } für die Taste Q. bau: beim Hinstellen, mit { passt }. zug: beim Bandverlegen, mit { text, geht }
    zeige(s, { schritt, aktion, hinweis, haelt, klick, umstellen, bau, zug }) {
      setze('geld', s.geld.toLocaleString('de-DE'));
      setze('traeger', `${s.platziert.toLocaleString('de-DE')} / ${GESAMT}`);
      const b = `${(s.platziert / TURMTEILE.length) * 100}%`;
      if (alt.balken !== b) { alt.balken = b; el('turmbalken').style.width = b; }
      setze('ziel', schritt.text);
      zeige('hand', !!s.hand);
      if (s.hand) setze('hand-text', TRAEGT[s.hand.art](s.hand.menge));
      if (s.hand && alt.handArt !== s.hand.art) { alt.handArt = s.hand.art; el('hand').dataset.art = s.hand.art; }
      zeige('tun', !!aktion || !!bau || !!zug);
      zeige('band', s.bandstuecke > 0 && !bau && !zug);
      setze('band-text', `Förderband verlegen (${s.bandstuecke} Stück)`);
      zeige('drehen', !!bau && s.bau.baute.art !== 'greifarm');
      zeige('umstellen', !!umstellen);
      if (umstellen) setze('umstellen-text', umstellen.art === 'abbrechen' ? 'Doch nicht' : umstellen.art === 'band' ? 'Förderband aufheben' : `${BAUARTEN[umstellen.was].name} ${umstellen.art === 'aufstellen' ? 'aufstellen' : 'umstellen'}`);
      if (bau) {
        setze('tun-text', bau.passt ? 'Hier hinstellen' : 'Hier passt es nicht');
        zeige('tun-halten', false);
      }
      if (zug) { setze('tun-text', zug.text); zeige('tun-halten', false); }
      const nein = (!!bau && !bau.passt) || (!!zug && !zug.geht);
      if (alt.nein !== nein) { alt.nein = nein; el('tun').classList.toggle('nein', nein); }
      zeige('info', !aktion && !bau && !zug && !!hinweis);
      if (hinweis) setze('info', hinweis);
      if (aktion) {
        setze('tun-text', aktion.text);
        zeige('tun-halten', !!aktion.dauer);
        const w = Math.round((s.arbeit?.fortschritt ?? 0) * 100);
        if (alt.w !== w) { alt.w = w; el('tun-balken').style.width = `${w}%`; }
        if (alt.haelt !== haelt) { alt.haelt = haelt; el('tun').classList.toggle('haelt', haelt); }
      }
      zeige('klick', klick);
    },
  };
}
