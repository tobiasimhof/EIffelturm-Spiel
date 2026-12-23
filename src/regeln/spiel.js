// Die Spielregeln der Herstellung. Kennt weder 3D noch Oberfläche.
//
// Der Kreislauf: Erz und Kohle holen, in den Ofen werfen, Schmelze starten, mit der Kelle in die Form gießen,
// abkühlen lassen, Block herausnehmen, walzen, Träger zum Seilzug tragen, Geld.
// Klicken löst genau einen Handgriff aus. Halten muss man nur beim Walzen.

import { ZEITEN, MENGEN } from '../daten/werte.js';
import { START, STATIONEN, ERSTE_FORM } from '../daten/baustelle.js';
import { koennen, kaufbarBei } from './ausbau.js';
import { alleStationen, hatBaute } from './bauen.js';
import { stationenInReichweite } from './bewegung.js';
import { laufeTransport, laeuftAllein, wegeVonArm } from './transport.js';
import { fertig, platziere } from './turmbau.js';

export { fertig };
export const STAND_VERSION = 3;

export function neuesSpiel() {
  return {
    version: STAND_VERSION,
    geld: 0,
    platziert: 0,
    spielzeit: 0,
    gekauft: [], // Kennungen aus angebot.js
    warBeimHaendler: false, // bis dahin zeigt der Hinweis den Weg dorthin
    hand: null, // { art: 'erz' | 'kohle' | 'kelle' | 'block' | 'traeger', menge }
    ofen: { erz: 0, kohle: 0, fluessig: 0, schmilzt: 0, rest: 0 },
    walzwerk: { bloecke: 0, traeger: 0, lauf: 0 }, // lauf: Fortschritt des Walzmotors in Sekunden
    bauten: [{ id: 1, ...ERSTE_FORM, zustand: 'leer', rest: 0 }], // Formen (leer, kuehlt, fertig) und Maschinen
    lager: [], // gekauft, aber noch nicht hingestellt
    bau: null, // was man gerade hinstellt: { baute, dreh, alt }
    baender: [], // Förderbänder: { id, zellen: [[x, z], …], ware: [{ art, ort }] }
    bandstuecke: 0, // gekauft, aber noch nicht verlegt
    bandbau: null, // man verlegt gerade ein Band: { von: [x, z] oder null }
    umbau: 0, // zählt jedes Umbauen, damit die Verbindungen neu berechnet werden
    naechsteId: 2,
    figur: { ...START },
    arbeit: null, // was man gerade hält: { id, schluessel, fortschritt (0 bis 1) }
    ereignisse: [], // für Geräusche und Effekte, wird von außen geleert
  };
}

export const formen = (s) => s.bauten.filter((b) => b.art === 'form');
const freieFormen = (s) => formen(s).filter((f) => f.zustand === 'leer').length;
const motor = (s) => hatBaute(s, 'walzmotor');

// So viele Portionen könnte der Ofen jetzt schmelzen
function schmelzbar(s, k) {
  if (s.ofen.schmilzt) return 0;
  return Math.max(0, Math.min(k.ofen - s.ofen.fluessig, Math.floor(s.ofen.erz / MENGEN.erzJeTraeger), Math.floor(s.ofen.kohle / MENGEN.kohleJeTraeger)));
}
function starteSchmelze(s, menge) {
  s.ofen.erz -= menge * MENGEN.erzJeTraeger;
  s.ofen.kohle -= menge * MENGEN.kohleJeTraeger;
  Object.assign(s.ofen, { schmilzt: menge, rest: ZEITEN.schmelzen });
}

function nimm(s, art, menge) { s.hand = { art, menge: (s.hand?.menge ?? 0) + menge }; }
function gib(s, menge = 1) { s.hand = s.hand.menge > menge ? { ...s.hand, menge: s.hand.menge - menge } : null; }
const traegt = (s, art) => s.hand?.art === art;
const platzFuer = (s, art, max) => !s.hand || (s.hand.art === art && s.hand.menge < max);

// Jede Aktion: wann sie geht und was sie bewirkt. Mit „dauer“ muss man halten, sonst reicht ein Klick.
// An jeder Station gilt die erste Aktion, die gerade möglich ist.
const AKTIONEN = [
  ...['erz', 'kohle'].map((art) => ({
    id: `${art}-nehmen`, art, text: art === 'erz' ? 'Erz nehmen' : 'Kohle nehmen',
    geht: (s, st, k) => platzFuer(s, art, k.hol),
    tu: (s, st, k) => nimm(s, art, k.hol - (s.hand?.menge ?? 0)),
  })),
  {
    id: 'einwerfen', art: 'ofen', text: 'In den Ofen werfen',
    geht: (s) => traegt(s, 'erz') || traegt(s, 'kohle'),
    tu: (s) => { s.ofen[s.hand.art] += s.hand.menge; s.hand = null; },
  },
  {
    id: 'zurueckgiessen', art: 'ofen', text: 'Zurück in den Ofen gießen',
    geht: (s) => traegt(s, 'kelle') && !freieFormen(s), // sonst stünde man mit voller Kelle da
    tu: (s) => { s.ofen.fluessig += s.hand.menge; s.hand = null; },
  },
  {
    id: 'herauslassen', art: 'ofen', text: 'Eisen herauslassen',
    geht: (s) => !s.hand && s.ofen.fluessig > 0 && freieFormen(s) > 0,
    tu: (s, st, k) => {
      const menge = Math.min(k.kelle, s.ofen.fluessig, freieFormen(s));
      s.ofen.fluessig -= menge;
      nimm(s, 'kelle', menge);
    },
  },
  {
    id: 'schmelzen', art: 'ofen', text: 'Rühren und schmelzen',
    geht: (s, st, k) => !s.hand && schmelzbar(s, k) > 0,
    tu: (s, st, k) => starteSchmelze(s, schmelzbar(s, k)),
  },
  {
    id: 'giessen', art: 'form', text: 'In die Form gießen',
    geht: (s, st) => traegt(s, 'kelle') && st.baute.zustand === 'leer',
    tu: (s, st, k) => { Object.assign(st.baute, { zustand: 'kuehlt', rest: k.abkuehlen, dauer: k.abkuehlen }); gib(s); },
  },
  {
    id: 'block-nehmen', art: 'form', text: 'Block herausnehmen',
    geht: (s, st, k) => st.baute.zustand === 'fertig' && platzFuer(s, 'block', k.zange),
    tu: (s, st) => { Object.assign(st.baute, { zustand: 'leer', rest: 0 }); nimm(s, 'block', 1); },
  },
  {
    id: 'auflegen', art: 'walzwerk', text: 'Auf den Tisch legen',
    geht: (s) => traegt(s, 'block') && motor(s),
    tu: (s) => { s.walzwerk.bloecke += s.hand.menge; s.hand = null; },
  },
  {
    id: 'walzen', art: 'walzwerk', text: 'Durch die Walze ziehen', dauer: (k) => k.walzen,
    geht: (s, st, k) => !motor(s) && (traegt(s, 'block') || (!s.hand && s.walzwerk.bloecke > 0 && s.walzwerk.traeger < k.gurt)),
    tu: (s, st, k) => {
      const menge = Math.min(k.walze, s.hand?.menge ?? s.walzwerk.bloecke);
      if (s.hand) gib(s, menge); else s.walzwerk.bloecke -= menge;
      s.walzwerk.traeger += menge;
    },
  },
  {
    id: 'traeger-nehmen', art: 'walzwerk', text: 'Träger nehmen',
    geht: (s, st, k) => s.walzwerk.traeger > 0 && platzFuer(s, 'traeger', k.gurt),
    tu: (s, st, k) => { const m = Math.min(s.walzwerk.traeger, k.gurt - (s.hand?.menge ?? 0)); s.walzwerk.traeger -= m; nimm(s, 'traeger', m); },
  },
  {
    id: 'abgeben', art: 'seilzug', text: 'Hochziehen lassen',
    geht: (s) => traegt(s, 'traeger') && !fertig(s),
    tu: (s) => { platziere(s, s.hand.menge); s.hand = null; },
  },
  {
    id: 'sprechen', art: 'haendler', text: 'Ansehen, was es gibt',
    geht: () => true,
    tu: (s, st) => { s.warBeimHaendler = true; s.ereignisse.push({ typ: 'haendler', haendler: st.haendler }); },
  },
];

// Was kann man an dieser Station gerade tun? (null = nichts)
export function aktionAn(s, st) {
  if (s.bau || s.bandbau) return null;
  const k = koennen(s);
  return AKTIONEN.find((a) => a.art === st.art && a.geht(s, st, k)) ?? null;
}

// Von allen Stationen in Reichweite die nächste, an der man etwas tun kann
export function stationHier(s) {
  const nah = stationenInReichweite(s.figur, alleStationen(s));
  return nah.find((st) => aktionAn(s, st)) ?? nah[0] ?? null;
}

const SCHON = { erz: 'Du trägst schon Erz', kohle: 'Du trägst schon Kohle', kelle: 'Erst die Kelle ausgießen', block: 'Der Block muss zum Walzwerk', traeger: 'Der Träger muss zum Seilzug' };

// Warum geht an dieser Station gerade nichts?
const HOLT = { erz: 'Erz', kohle: 'Kohle', block: 'Blöcke', traeger: 'Träger' };
export function hinweisAn(s, st) {
  if (s.bau || s.bandbau) return null;
  if (st.art === 'form' && st.baute.zustand === 'kuehlt') return `Kühlt ab: noch ${Math.ceil(st.baute.rest)} s`;
  if (s.hand) return st.art === s.hand.art || BRAUCHT_FREIE_HAND.includes(st.art) ? SCHON[s.hand.art] : null;
  if (st.art === 'ofen') {
    if (s.ofen.schmilzt) return `Schmilzt: noch ${Math.ceil(s.ofen.rest)} s`;
    if (s.ofen.fluessig) return 'Gerade ist keine Form frei';
    if (!s.ofen.erz && !s.ofen.kohle) return 'Der Ofen braucht Erz und Kohle';
    return s.ofen.erz ? 'Es fehlt noch Kohle' : 'Es fehlt noch Erz';
  }
  if (st.art === 'form') return 'Hier kommt flüssiges Eisen hinein';
  if (st.art === 'walzwerk') return s.walzwerk.bloecke ? 'Der Walzmotor arbeitet' : 'Hier wird ein Block zum Träger';
  if (st.art === 'seilzug') return fertig(s) ? 'Der erste Pfeiler steht!' : 'Hier gibst du Träger ab';
  if (st.art === 'ruehrmaschine') return 'Startet den Ofen von allein';
  if (st.art === 'walzmotor') return 'Walzt, was auf dem Tisch liegt';
  if (st.art === 'greifarm') {
    const wege = wegeVonArm(s, st.baute);
    return wege.length ? `Greifarm: lädt ${wege.map((w) => HOLT[w.art]).filter((w, i, a) => a.indexOf(w) === i).join(' und ')} um` : 'Der Greifarm braucht ein Band, das zum Ziel führt';
  }
  return null;
}
const BRAUCHT_FREIE_HAND = ['erz', 'kohle', 'ofen', 'form', 'walzwerk'];

// Was ohne einen Handgriff weiterläuft: Ofen, Formen, Walzmotor
export function laufenLassen(s, dt) {
  s.spielzeit += dt;
  const k = koennen(s);
  if (s.ofen.schmilzt) {
    s.ofen.rest -= dt;
    if (s.ofen.rest <= 0) {
      s.ofen.fluessig += s.ofen.schmilzt;
      Object.assign(s.ofen, { schmilzt: 0, rest: 0 });
      s.ereignisse.push({ typ: 'geschmolzen' });
    }
  } else if (hatBaute(s, 'ruehrmaschine')) {
    const menge = schmelzbar(s, k);
    if (menge) { starteSchmelze(s, menge); s.ereignisse.push({ typ: 'ruehrt' }); }
  }
  for (const f of formen(s)) {
    if (f.zustand !== 'kuehlt') continue;
    f.rest -= dt;
    if (f.rest <= 0) {
      Object.assign(f, { zustand: 'fertig', rest: 0 });
      s.ereignisse.push({ typ: 'abgekuehlt', baute: f });
    }
  }
  laufeTransport(s, dt);
  if (motor(s) && s.walzwerk.bloecke > 0) {
    s.walzwerk.lauf += dt;
    if (s.walzwerk.lauf >= k.walzen) {
      s.walzwerk.lauf = 0;
      const menge = Math.min(k.walze, s.walzwerk.bloecke);
      s.walzwerk.bloecke -= menge;
      s.walzwerk.traeger += menge;
      s.ereignisse.push({ typ: 'gewalzt' });
    }
  } else s.walzwerk.lauf = 0;
}

// Ein Zeitschritt. haelt = Taste unten, klick = gerade gedrückt. Gibt zurück, ob der Klick etwas ausgelöst hat.
export function schritt(s, dt, st, { haelt = false, klick = false } = {}) {
  laufenLassen(s, dt);
  const aktion = st && aktionAn(s, st);
  if (!aktion?.dauer) s.arbeit = null;
  if (!aktion) return false;
  const k = koennen(s);
  if (!aktion.dauer) {
    if (!klick) return false;
    aktion.tu(s, st, k);
    s.ereignisse.push({ typ: 'erledigt', id: aktion.id, station: st });
    return true;
  }
  if (s.arbeit?.id !== aktion.id || s.arbeit.schluessel !== st.schluessel) s.arbeit = { id: aktion.id, schluessel: st.schluessel, fortschritt: 0 };
  if (haelt) {
    s.arbeit.fortschritt += dt / aktion.dauer(k);
    if (s.arbeit.fortschritt >= 1) {
      s.arbeit = null;
      aktion.tu(s, st, k);
      s.ereignisse.push({ typ: 'erledigt', id: aktion.id, station: st });
    }
  } else {
    // Losgelassen: Der Balken läuft langsam zurück, man verliert nicht alles
    s.arbeit.fortschritt = Math.max(0, s.arbeit.fortschritt - dt * 0.5);
  }
  return klick;
}

const PLATZ = {
  form: 'Such einen Platz für die Form', ruehrmaschine: 'Stell sie direkt neben den Ofen', walzmotor: 'Stell ihn direkt neben das Walzwerk',
  greifarm: 'Stell ihn neben einen Haufen, eine Form oder das Walzwerk',
};
const naechste = (s, liste) => liste.map((f) => [f, Math.hypot(f.x - s.figur.x, f.z - s.figur.z)]).sort((a, b) => a[1] - b[1])[0]?.[0];
const zuForm = (f) => `baute-${f.id}`;

// Der nächste sinnvolle Schritt, für den Hinweis und den Pfeil in der Welt.
// ziel ist der Schlüssel einer Station.
export function naechsterSchritt(s) {
  const k = koennen(s), menge = s.hand?.menge ?? 0;
  if (s.bau) return { ziel: null, text: PLATZ[s.bau.baute.art] };
  if (s.bandbau) return { ziel: null, text: s.bandbau.von ? 'Zieh das Band bis zum Ziel' : 'Fang dort an, wo das Band beginnen soll' };
  if (fertig(s)) return { ziel: null, text: 'Der erste Pfeiler steht! Bald geht es weiter.' };
  const allein = laeuftAllein(s); // das machen schon Greifarme und Bänder
  const alleFormen = formen(s), leer = alleFormen.filter((f) => f.zustand === 'leer'), fertige = alleFormen.filter((f) => f.zustand === 'fertig');
  const voll = fertige.filter((f) => !allein.formen.has(f));
  switch (s.hand?.art) {
    case 'erz': return { ziel: 'ofen', text: 'Wirf das Erz in den Ofen' };
    case 'kohle': return { ziel: 'ofen', text: 'Wirf die Kohle in den Ofen' };
    // Zuerst dorthin, wo ein Greifarm den Block danach herausholt
    case 'kelle': return leer.length ? { ziel: zuForm(naechste(s, leer.filter((f) => allein.formen.has(f))) ?? naechste(s, leer)), text: 'Gieß das flüssige Eisen in die Form' } : { ziel: 'ofen', text: 'Keine Form frei: Gieß das Eisen zurück' };
    case 'block':
      if (menge < k.zange && voll.length) return { ziel: zuForm(naechste(s, voll)), text: 'Nimm noch einen Block mit' };
      return { ziel: 'walzwerk', text: motor(s) ? 'Leg den Block auf den Tisch am Walzwerk' : `Zieh ${menge > 1 ? 'die Blöcke' : 'den Block'} durch die Walze: E halten` };
    case 'traeger': return { ziel: 'seilzug', text: `Bring ${menge > 1 ? 'die' : 'den'} Träger zum Seilzug` };
  }
  if (!s.warBeimHaendler && lohntBesuch(s).length) return { ziel: lohntBesuch(s)[0], text: 'Schau mal bei den Händlern vorbei' };
  if (s.bandstuecke && !s.baender.length && hatBaute(s, 'greifarm')) return { ziel: null, text: 'Verleg dein Förderband: Taste B' };
  if (s.walzwerk.traeger >= k.gurt && !allein.traeger) return { ziel: 'walzwerk', text: k.gurt > 1 ? 'Nimm die fertigen Träger mit' : 'Nimm den fertigen Träger mit' };
  // Was gerade geht, das Nächste zuerst: So läuft man keine unnötigen Wege
  const jetzt = [];
  if (voll.length) { const f = naechste(s, voll); jetzt.push([f, { ziel: zuForm(f), text: 'Nimm den Block aus der Form' }]); }
  if (s.walzwerk.bloecke && !motor(s) && s.walzwerk.traeger < k.gurt) jetzt.push([STATIONEN.walzwerk, { ziel: 'walzwerk', text: `Zieh ${s.walzwerk.bloecke > 1 && k.walze > 1 ? 'die Blöcke' : 'den Block'} durch die Walze: E halten` }]);
  if (s.ofen.fluessig && leer.length) jetzt.push([STATIONEN.ofen, { ziel: 'ofen', text: 'Lass das Eisen aus dem Ofen' }]);
  else if (schmelzbar(s, k) && !hatBaute(s, 'ruehrmaschine')) jetzt.push([STATIONEN.ofen, { ziel: 'ofen', text: 'Starte die Schmelze' }]);
  if (jetzt.length) { const nah = naechste(s, jetzt.map((e) => e[0])); return jetzt.find((e) => e[0] === nah)[1]; }
  // Genug für die nächste Schmelze vorholen, während Ofen und Formen arbeiten
  if (s.ofen.erz < k.ofen && !allein.erz) return { ziel: 'erz', text: 'Hol Erz' };
  if (s.ofen.kohle < k.ofen && !allein.kohle) return { ziel: 'kohle', text: 'Hol Kohle' };
  if (s.walzwerk.traeger && !allein.traeger) return { ziel: 'walzwerk', text: 'Nimm den fertigen Träger mit' };
  if (s.ofen.schmilzt && leer.length) return { ziel: 'ofen', text: 'Warte, bis das Eisen geschmolzen ist' };
  if (s.walzwerk.bloecke && !allein.traeger) return { ziel: 'walzwerk', text: 'Warte auf den Walzmotor' };
  const kuehlt = alleFormen.filter((f) => f.zustand === 'kuehlt').sort((a, b) => a.rest - b.rest)[0];
  if (!leer.length && fertige.length) return { ziel: zuForm(naechste(s, fertige)), text: 'Warte auf den Greifarm' };
  if (!leer.length && kuehlt) return { ziel: zuForm(kuehlt), text: 'Warte, bis das Eisen abgekühlt ist' };
  if (!alleFormen.length) return s.lager.length ? { ziel: null, text: 'Stell deine Form auf: Taste Q' } : { ziel: 'ofen', text: 'Warte, bis das Eisen geschmolzen ist' };
  return { ziel: 'ofen', text: s.ofen.schmilzt ? 'Warte, bis das Eisen geschmolzen ist' : 'Warte auf Nachschub vom Förderband' };
}

// Zeigt über dem Händler an, dass man sich etwas leisten kann
export const lohntBesuch = (s) => Object.values(STATIONEN).filter((st) => st.art === 'haendler' && kaufbarBei(s, st.haendler).length).map((st) => st.schluessel);
