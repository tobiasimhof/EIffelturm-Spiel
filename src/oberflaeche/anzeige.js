// Die Anzeigen über dem 3D-Bild: Geld, Träger, Hinweis, Hand, Fortschrittsbalken

import { TURMTEILE } from '../daten/turm.js';
import { BAUARTEN } from '../daten/baustelle.js';
import { koennen } from '../regeln/ausbau.js';

const el = (id) => document.getElementById(id);
const kilo = (m, k) => (k.hol > 1 ? `${m} von ${k.hol} kg` : `${m} kg`);
const TRAEGT = {
  erz: (m, k) => `Erz, ${kilo(m, k)}`, kohle: (m, k) => `Kohle, ${kilo(m, k)}`,
  kelle: (m) => (m > 1 ? `Volle Kelle für ${m} Formen` : 'Volle Kelle'),
  block: (m) => (m > 1 ? `${m} Eisenblöcke` : 'Eisenblock'), traeger: (m) => (m > 1 ? `${m} Träger` : 'Träger'),
};
const GESAMT = TURMTEILE.length.toLocaleString('de-DE');

export function baueAnzeige() {
  const alt = {};
  // Nur ändern, was sich wirklich geändert hat
  const setze = (id, text) => { if (alt[id] !== text) { alt[id] = text; el(id).textContent = text; } };
  const zeige = (id, an) => { if (alt[`${id}?`] !== an) { alt[`${id}?`] = an; el(id).hidden = !an; } };
  let meldungWeg = 0;
  return {
    // Kurz sagen, was neu ist: [[Name, was es bringt], …]
    melde(titel, zeilen) {
      const m = el('meldung');
      m.replaceChildren(...[titel, ...zeilen].map((z, i) => {
        const o = document.createElement(i ? 'p' : 'b');
        if (Array.isArray(z)) { const n = document.createElement('strong'); n.textContent = z[0]; o.append(n, z[1]); } else o.textContent = z;
        return o;
      }));
      m.hidden = false;
      m.classList.remove('da'); void m.offsetWidth; m.classList.add('da');
      clearTimeout(meldungWeg);
      meldungWeg = setTimeout(() => { m.hidden = true; }, 4500 + zeilen.length * 1500);
    },
    // Ein Kilo ist losgebrochen: Die Anzeige unten links hüpft kurz
    kiloPlus() { const h = el('hand'); h.classList.remove('plus1'); void h.offsetWidth; h.classList.add('plus1'); },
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
      const k = koennen(s);
      setze('ziel', schritt.text);
      zeige('hand', !!s.hand);
      if (s.hand) setze('hand-text', TRAEGT[s.hand.art](s.hand.menge, k));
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
      // Am Haufen: wie viel vom nächsten Kilo schon los ist. Ein Feld je Schlag
      const schlaegt = !!aktion?.schlag && k.schlaege > 1;
      zeige('tun-schlag', schlaegt);
      if (schlaegt) {
        if (alt.felder !== k.schlaege) { alt.felder = k.schlaege; el('tun-schlag').style.setProperty('--felder', k.schlaege); }
        const los = Math.round(s.los[aktion.art] * 100);
        if (alt.los !== los) { alt.los = los; el('schlag-balken').style.width = `${los}%`; }
      }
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
