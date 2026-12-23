// Die Spielregeln der Handarbeit. Kennt weder 3D noch Oberfläche.
//
// Der Kreislauf: Erz und Kohle holen, in den Ofen werfen, rühren, mit der Kelle in die Form gießen,
// abkühlen lassen, Block herausnehmen, walzen, Träger zum Turm tragen, platzieren, Geld.

import { ZEITEN, MENGEN, GELD } from '../daten/werte.js';
import { START } from '../daten/baustelle.js';
import { TURMTEILE } from '../daten/turm.js';

export const STAND_VERSION = 1;

export function neuesSpiel() {
  return {
    version: STAND_VERSION,
    geld: 0,
    platziert: 0,
    spielzeit: 0,
    hand: null, // { art: 'erz' | 'kohle' | 'kelle' | 'block' | 'traeger', menge }
    ofen: { erz: 0, kohle: 0, fluessig: false },
    formen: Array.from({ length: MENGEN.formen }, () => ({ zustand: 'leer', rest: 0 })), // leer, kuehlt, fertig
    walzwerk: { traeger: 0 },
    figur: { ...START },
    arbeit: null, // { id, station, fortschritt (0 bis 1) }
    ereignisse: [], // für Geräusche und Effekte, wird von außen geleert
  };
}

export const fertig = (s) => s.platziert >= TURMTEILE.length;
const ofenBereit = (s) => s.ofen.erz >= MENGEN.erzJeTraeger && s.ofen.kohle >= MENGEN.kohleJeTraeger;
const freieForm = (s) => s.formen.some((f) => f.zustand === 'leer');

function nimm(s, art, menge = 1) {
  s.hand = { art, menge: (s.hand?.menge ?? 0) + menge };
}

// Jede Aktion: wann sie geht, wie lange sie dauert und was sie bewirkt.
// Steht eine Station mehrfach da, gilt die erste Aktion, die gerade möglich ist.
const AKTIONEN = [
  ...['erz', 'kohle'].map((art) => ({
    id: `${art}-nehmen`, art, text: art === 'erz' ? 'Erz aufnehmen' : 'Kohle aufnehmen', dauer: ZEITEN.aufnehmen,
    geht: (s) => !s.hand || (s.hand.art === art && s.hand.menge < MENGEN.handKg),
    tu: (s) => nimm(s, art, MENGEN.handKg - (s.hand?.menge ?? 0)),
  })),
  {
    id: 'einwerfen', art: 'ofen', text: 'In den Ofen werfen', dauer: ZEITEN.einwerfen,
    geht: (s) => s.hand?.art === 'erz' || s.hand?.art === 'kohle',
    tu: (s) => { s.ofen[s.hand.art] += s.hand.menge; s.hand = null; },
  },
  {
    id: 'kelle-fuellen', art: 'ofen', text: 'Kelle füllen', dauer: ZEITEN.kelleFuellen,
    // Nur mit freier Form, sonst stünde man mit voller Kelle da und käme nicht weiter
    geht: (s) => !s.hand && s.ofen.fluessig && freieForm(s),
    tu: (s) => { s.ofen.fluessig = false; nimm(s, 'kelle'); },
  },
  {
    id: 'ruehren', art: 'ofen', text: 'Eisen umrühren', dauer: ZEITEN.ruehren,
    geht: (s) => !s.hand && !s.ofen.fluessig && ofenBereit(s),
    tu: (s) => {
      s.ofen.erz -= MENGEN.erzJeTraeger;
      s.ofen.kohle -= MENGEN.kohleJeTraeger;
      s.ofen.fluessig = true;
    },
  },
  {
    id: 'giessen', art: 'form', text: 'In die Form gießen', dauer: ZEITEN.giessen,
    geht: (s, st) => s.hand?.art === 'kelle' && s.formen[st.nr].zustand === 'leer',
    tu: (s, st) => { s.formen[st.nr] = { zustand: 'kuehlt', rest: ZEITEN.abkuehlen }; s.hand = null; },
  },
  {
    id: 'block-nehmen', art: 'form', text: 'Block herausnehmen', dauer: ZEITEN.blockNehmen,
    geht: (s, st) => !s.hand && s.formen[st.nr].zustand === 'fertig',
    tu: (s, st) => { s.formen[st.nr] = { zustand: 'leer', rest: 0 }; nimm(s, 'block'); },
  },
  {
    id: 'walzen', art: 'walzwerk', text: 'Zum Träger walzen', dauer: ZEITEN.walzen,
    geht: (s) => s.hand?.art === 'block',
    tu: (s) => { s.hand = null; s.walzwerk.traeger += 1; },
  },
  {
    id: 'traeger-nehmen', art: 'walzwerk', text: 'Träger aufnehmen', dauer: ZEITEN.traegerNehmen,
    geht: (s) => s.walzwerk.traeger > 0 && (!s.hand || (s.hand.art === 'traeger' && s.hand.menge < MENGEN.traegerTragen)),
    tu: (s) => { s.walzwerk.traeger -= 1; nimm(s, 'traeger'); },
  },
  {
    id: 'platzieren', art: 'turm', text: 'Träger festnieten', dauer: ZEITEN.platzieren,
    geht: (s) => s.hand?.art === 'traeger' && !fertig(s),
    tu: (s) => {
      s.platziert += 1;
      s.geld += GELD.jeTraeger;
      s.hand = s.hand.menge > 1 ? { art: 'traeger', menge: s.hand.menge - 1 } : null;
      if (fertig(s)) s.ereignisse.push({ typ: 'fuss-fertig' });
    },
  },
];

// Was kann man an dieser Station gerade tun? (null = nichts)
export function aktionAn(s, station) {
  return AKTIONEN.find((a) => a.art === station.art && a.geht(s, station)) ?? null;
}

// Warum geht an dieser Station gerade nichts?
export function hinweisAn(s, station) {
  if (station.art === 'ofen') {
    if (s.hand) return null;
    if (s.ofen.fluessig) return 'Die Form ist noch belegt';
    if (!s.ofen.erz && !s.ofen.kohle) return 'Der Ofen braucht Erz und Kohle';
    return s.ofen.erz ? 'Es fehlt noch Kohle' : 'Es fehlt noch Erz';
  }
  if (station.art === 'form') {
    const f = s.formen[station.nr];
    if (f.zustand === 'kuehlt') return `Kühlt ab: noch ${Math.ceil(f.rest)} s`;
    if (f.zustand === 'leer' && !s.hand) return 'Hier kommt flüssiges Eisen hinein';
  }
  if (station.art === 'walzwerk' && !s.hand) return 'Hier wird ein Block zum Träger';
  if (station.art === 'turm') {
    if (fertig(s)) return 'Der erste Fuß steht!';
    if (!s.hand) return 'Hier kommt der nächste Träger hin';
  }
  return null;
}

// Ein Zeitschritt. station = wo die Figur steht (oder null), haelt = E gedrückt
export function schritt(s, dt, station, haelt) {
  s.spielzeit += dt;
  s.formen.forEach((f, nr) => {
    if (f.zustand !== 'kuehlt') return;
    f.rest -= dt;
    if (f.rest <= 0) {
      s.formen[nr] = { zustand: 'fertig', rest: 0 };
      s.ereignisse.push({ typ: 'abgekuehlt', nr });
    }
  });

  const aktion = station && aktionAn(s, station);
  if (!aktion) { s.arbeit = null; return; }
  if (s.arbeit?.id !== aktion.id || s.arbeit.station !== station) {
    s.arbeit = { id: aktion.id, station, fortschritt: 0 };
  }
  if (haelt) {
    s.arbeit.fortschritt += dt / aktion.dauer;
    if (s.arbeit.fortschritt >= 1) {
      s.arbeit = null;
      aktion.tu(s, station);
      s.ereignisse.push({ typ: 'erledigt', id: aktion.id });
    }
  } else {
    // Losgelassen: Der Balken läuft langsam zurück, man verliert nicht alles
    s.arbeit.fortschritt = Math.max(0, s.arbeit.fortschritt - dt * 0.5);
  }
}

// Der nächste sinnvolle Schritt, für den Hinweis und den Pfeil in der Welt
export function naechsterSchritt(s) {
  if (fertig(s)) return { ziel: null, text: 'Der erste Fuß steht! Wie es weitergeht, kommt in der nächsten Version.' };
  switch (s.hand?.art) {
    case 'erz': return { ziel: 'ofen', text: 'Wirf das Erz in den Ofen' };
    case 'kohle': return { ziel: 'ofen', text: 'Wirf die Kohle in den Ofen' };
    case 'kelle': return { ziel: 'form1', text: 'Gieß das flüssige Eisen in die Form' };
    case 'block': return { ziel: 'walzwerk', text: 'Bring den Block zum Walzwerk' };
    case 'traeger': return { ziel: 'turm', text: 'Trag den Träger zum Turm und niete ihn fest' };
  }
  if (s.walzwerk.traeger > 0) return { ziel: 'walzwerk', text: 'Nimm den fertigen Träger mit' };
  if (s.formen[0].zustand === 'fertig') return { ziel: 'form1', text: 'Nimm den Block aus der Form' };
  if (s.ofen.fluessig && freieForm(s)) return { ziel: 'ofen', text: 'Füll die Kelle mit flüssigem Eisen' };
  if (!s.ofen.fluessig && ofenBereit(s)) return { ziel: 'ofen', text: 'Rühr das Eisen im Ofen um' };
  if (s.ofen.erz < MENGEN.erzJeTraeger) return { ziel: 'erz', text: 'Hol Erz' };
  if (s.ofen.kohle < MENGEN.kohleJeTraeger) return { ziel: 'kohle', text: 'Hol Kohle' };
  return { ziel: 'form1', text: 'Warte, bis das Eisen abgekühlt ist' };
}
