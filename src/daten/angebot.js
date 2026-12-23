// Alles, was es bei den Händlern gibt.
//
// braucht: was man vorher haben muss. wirkt: welche Werte aus werte.js (ANFANG) sich ändern.
// bringt: eine Baute, die man selbst hinstellt. Mit „hoechstens“ kann man sie mehrmals kaufen,
// jede weitere kostet „teurer“ mehr.

export const HAENDLER = {
  werkzeuge: { name: 'Werkzeuge und Maschinen', gruss: 'Gutes Werkzeug spart dir Wege.' },
  upgrades: { name: 'Upgrades', gruss: 'Womit wollen wir anfangen?' },
};

// Die Spalten des Techbaums
export const SPALTEN = { werkzeuge: 'Werkzeuge', ofen: 'Ofen', formen: 'Formen', walzwerk: 'Walzwerk' };

export const ANGEBOT = [
  // Händler für Werkzeuge und Maschinen
  { id: 'schaufel', bei: 'werkzeuge', name: 'Schaufel', text: 'Trägt 3 kg Erz oder Kohle', preis: 12, wirkt: { hol: 3 } },
  { id: 'eimer', bei: 'werkzeuge', name: 'Eimer', text: 'Trägt 5 kg Erz oder Kohle', preis: 35, braucht: ['schaufel', 'werkzeuge-2'], wirkt: { hol: 5 } },
  { id: 'gurt-2', bei: 'werkzeuge', name: 'Tragegurt', text: '2 Träger auf einmal tragen', preis: 15, braucht: ['werkzeuge-1'], wirkt: { gurt: 2 } },
  { id: 'gurt-3', bei: 'werkzeuge', name: 'Breiter Tragegurt', text: '3 Träger auf einmal tragen', preis: 30, braucht: ['gurt-2', 'werkzeuge-2'], wirkt: { gurt: 3 } },
  { id: 'kelle-2', bei: 'werkzeuge', name: 'Große Kelle', text: 'Füllt 2 Formen', preis: 15, braucht: ['werkzeuge-1'], wirkt: { kelle: 2 } },
  { id: 'kelle-3', bei: 'werkzeuge', name: 'Riesige Kelle', text: 'Füllt 3 Formen', preis: 30, braucht: ['kelle-2', 'werkzeuge-2'], wirkt: { kelle: 3 } },
  { id: 'zange-2', bei: 'werkzeuge', name: 'Blockzange', text: '2 Blöcke auf einmal tragen', preis: 15, braucht: ['werkzeuge-1'], wirkt: { zange: 2 } },
  { id: 'zange-3', bei: 'werkzeuge', name: 'Lange Blockzange', text: '3 Blöcke auf einmal tragen', preis: 30, braucht: ['zange-2', 'werkzeuge-2'], wirkt: { zange: 3 } },
  { id: 'form', bei: 'werkzeuge', name: 'Weitere Form', text: 'Ein Block mehr kühlt gleichzeitig ab', preis: 12, teurer: 4, hoechstens: 8, braucht: ['formen-1'], bringt: 'form' },
  { id: 'ruehrmaschine', bei: 'werkzeuge', name: 'Rührmaschine', text: 'Der Ofen startet von allein', preis: 40, hoechstens: 1, braucht: ['ofen-3'], bringt: 'ruehrmaschine' },
  { id: 'walzmotor', bei: 'werkzeuge', name: 'Walzmotor', text: 'Walzt von allein, was auf dem Tisch liegt', preis: 50, hoechstens: 1, braucht: ['walzwerk-3'], bringt: 'walzmotor' },

  // Händler für Upgrades: der Techbaum
  { id: 'werkzeuge-1', bei: 'upgrades', spalte: 'werkzeuge', name: 'Zu zweit statt einzeln', text: 'Schaltet Tragegurt, große Kelle und Blockzange frei', preis: 8, braucht: [] },
  { id: 'werkzeuge-2', bei: 'upgrades', spalte: 'werkzeuge', name: 'Schweres Werkzeug', text: 'Schaltet Eimer und Werkzeug für 3 Stück frei', preis: 30, braucht: ['werkzeuge-1'] },
  { id: 'ofen-1', bei: 'upgrades', spalte: 'ofen', name: 'Größerer Ofen', text: 'Schmilzt 2 Portionen auf einmal', preis: 15, braucht: [], wirkt: { ofen: 2 } },
  { id: 'ofen-2', bei: 'upgrades', spalte: 'ofen', name: 'Zweiter Schornstein', text: 'Schmilzt 3 Portionen auf einmal', preis: 30, braucht: ['ofen-1'], wirkt: { ofen: 3 } },
  { id: 'ofen-3', bei: 'upgrades', spalte: 'ofen', name: 'Rührmaschine', text: 'Schaltet die Rührmaschine frei', preis: 40, braucht: ['ofen-2'] },
  { id: 'ofen-4', bei: 'upgrades', spalte: 'ofen', name: 'Riesenofen', text: 'Schmilzt 5 Portionen auf einmal', preis: 60, braucht: ['ofen-3'], wirkt: { ofen: 5 } },
  { id: 'formen-1', bei: 'upgrades', spalte: 'formen', name: 'Mehr Formen', text: 'Die zweite Form ist gleich dabei', preis: 20, braucht: [], bringt: 'form' },
  { id: 'formen-2', bei: 'upgrades', spalte: 'formen', name: 'Feuchter Sand', text: 'Abkühlen dauert nur noch 9 Sekunden', preis: 30, braucht: ['formen-1'], wirkt: { abkuehlen: 9 } },
  { id: 'formen-3', bei: 'upgrades', spalte: 'formen', name: 'Kühlwasser', text: 'Abkühlen dauert nur noch 6 Sekunden', preis: 55, braucht: ['formen-2'], wirkt: { abkuehlen: 6 } },
  { id: 'walzwerk-1', bei: 'upgrades', spalte: 'walzwerk', name: 'Geölte Walzen', text: 'Walzen dauert nur noch 3 Sekunden', preis: 20, braucht: [], wirkt: { walzen: 3 } },
  { id: 'walzwerk-2', bei: 'upgrades', spalte: 'walzwerk', name: 'Lange Kurbel', text: 'Walzen dauert nur noch 2 Sekunden', preis: 40, braucht: ['walzwerk-1'], wirkt: { walzen: 2 } },
  { id: 'walzwerk-3', bei: 'upgrades', spalte: 'walzwerk', name: 'Walzmotor', text: 'Schaltet den Walzmotor frei', preis: 50, braucht: ['walzwerk-2'] },
];

export const WARE = Object.fromEntries(ANGEBOT.map((w) => [w.id, w]));
