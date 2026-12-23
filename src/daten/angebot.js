// Alles, was es bei den Händlern gibt.
//
// braucht: was man vorher haben muss. wirkt: welche Werte aus werte.js (ANFANG) sich ändern.
// bringt: eine Baute, die man selbst hinstellt. baender: so viele Bandstücke sind dabei.
// Mit „hoechstens“ kann man etwas mehrmals kaufen. Ab dem Stück nach „frei“ kostet jedes weitere „teurer“ mehr.
// text, tipp und hilft (Arbeitsschritte) stehen in der Erklärung vor dem Kauf.

export const HAENDLER = {
  werkzeuge: { name: 'Werkzeuge und Maschinen', gruss: 'Gutes Werkzeug spart dir Wege.' },
  upgrades: { name: 'Upgrades', gruss: 'Such dir aus, was zu dir passt.' },
};

// Die Spalten des Techbaums
export const SPALTEN = { formen: 'Formen', ofen: 'Ofen', werkzeuge: 'Werkzeuge', walzwerk: 'Walzwerk', transport: 'Transport' };

// Der Weg vom Erz zum Turm. Die Erklärung zeigt, wo ein Kauf hilft.
export const SCHRITTE = { holen: 'Holen', schmelzen: 'Schmelzen', giessen: 'Gießen', abkuehlen: 'Abkühlen', walzen: 'Walzen', tragen: 'Tragen' };

// So heißen die Werte in der Erklärung
export const WERTE = {
  hol: ['Erz oder Kohle je Gang', 'kg'],
  ofen: ['Blöcke je Schmelze', ''],
  kelle: ['Formen je Kelle', ''],
  zange: ['Blöcke auf einmal tragen', ''],
  walze: ['Blöcke auf einmal walzen', ''],
  gurt: ['Träger auf einmal tragen', ''],
  abkuehlen: ['Abkühlen in der Form', 's'],
  walzen: ['Einmal durch die Walze', 's'],
  arm: ['Ein Stück umladen', 's'],
};

export const ANGEBOT = [
  // Händler für Werkzeuge und Maschinen
  { id: 'schaufel', bei: 'werkzeuge', name: 'Schaufel', preis: 15, wirkt: { hol: 3 }, hilft: ['holen'],
    text: 'Du musst dreimal seltener zu den Haufen laufen. Was zu viel ist, wartet im Kasten auf dem Ofen.' },
  { id: 'eimer', bei: 'werkzeuge', name: 'Eimer', preis: 35, braucht: ['schaufel'], wirkt: { hol: 5 }, hilft: ['holen'],
    text: 'Fasst noch mehr als die Schaufel. Ein Gang zu jedem Haufen reicht dann für fünf Träger.' },
  { id: 'form', bei: 'werkzeuge', name: 'Weitere Form', preis: 14, teurer: 4, frei: 2, hoechstens: 8, braucht: ['formen-1'], bringt: 'form', hilft: ['giessen', 'abkuehlen'],
    text: 'In jeder Form kühlt ein Block ab. Mit mehr Formen kühlen mehr Blöcke gleichzeitig, und du wartest weniger.', tipp: 'Du stellst sie selbst hin und kannst sie jederzeit umstellen.' },
  { id: 'ruehrmaschine', bei: 'werkzeuge', name: 'Rührmaschine', preis: 40, hoechstens: 1, braucht: ['ofen-3'], bringt: 'ruehrmaschine', hilft: ['schmelzen'],
    text: 'Startet den Ofen von allein, sobald Erz und Kohle darin liegen.', tipp: 'Sie gehört direkt neben den Ofen.' },
  { id: 'walzmotor', bei: 'werkzeuge', name: 'Walzmotor', preis: 50, hoechstens: 1, braucht: ['walzwerk-3'], bringt: 'walzmotor', hilft: ['walzen'],
    text: 'Walzt alles, was auf dem Tisch liegt. Du legst die Blöcke nur noch hin und musst nicht mehr halten.', tipp: 'Er gehört direkt neben das Walzwerk.' },
  { id: 'band', bei: 'werkzeuge', name: 'Förderband', preis: 10, hoechstens: 12, braucht: ['transport-1'], baender: 10, hilft: ['holen', 'tragen'],
    text: '10 Bandstücke zum Verlegen. Was auf dem Band liegt, fährt von allein bis zur Station am Ende.', tipp: 'Taste B, dann vom Anfang bis zum Ende ziehen. Umlegen kostet nichts.' },
  { id: 'greifarm', bei: 'werkzeuge', name: 'Greifarm', preis: 18, teurer: 3, frei: 1, hoechstens: 12, braucht: ['transport-1'], bringt: 'greifarm', hilft: ['holen', 'tragen'],
    text: 'Hebt Erz, Kohle, Blöcke oder Träger auf ein Förderband. Steht das Ziel direkt daneben, legt er es gleich dort ab.', tipp: 'Er gehört neben einen Haufen, eine Form oder das Walzwerk und nimmt nur, was gebraucht wird.' },

  // Händler für Upgrades: der Techbaum
  { id: 'formen-1', bei: 'upgrades', spalte: 'formen', name: 'Mehr Formen', preis: 12, braucht: [], bringt: 'form', hilft: ['giessen', 'abkuehlen'],
    text: 'Du bekommst eine zweite Form. Während in der einen ein Block abkühlt, kannst du die andere schon füllen.', tipp: 'Du stellst sie selbst hin.' },
  { id: 'formen-2', bei: 'upgrades', spalte: 'formen', name: 'Feuchter Sand', preis: 30, braucht: ['formen-1'], wirkt: { abkuehlen: 8 }, hilft: ['abkuehlen'],
    text: 'Feuchter Sand zieht die Hitze schneller heraus. Das gilt für alle deine Formen.' },
  { id: 'formen-3', bei: 'upgrades', spalte: 'formen', name: 'Kühlwasser', preis: 55, braucht: ['formen-2'], wirkt: { abkuehlen: 5 }, hilft: ['abkuehlen'],
    text: 'Wasser aus der Seine kühlt alle deine Formen.' },
  { id: 'ofen-1', bei: 'upgrades', spalte: 'ofen', name: 'Größerer Ofen', preis: 15, braucht: [], wirkt: { ofen: 2 }, hilft: ['schmelzen'],
    text: 'Der Ofen schmilzt mehr auf einmal und braucht dafür genauso lange.', tipp: 'Er braucht je Block 1 kg Erz und 1 kg Kohle.' },
  { id: 'ofen-2', bei: 'upgrades', spalte: 'ofen', name: 'Zweiter Schornstein', preis: 30, braucht: ['ofen-1'], wirkt: { ofen: 3 }, hilft: ['schmelzen'],
    text: 'Mehr Zug, mehr Hitze: Der Ofen schmilzt noch mehr auf einmal.' },
  { id: 'ofen-3', bei: 'upgrades', spalte: 'ofen', name: 'Rührmaschine', preis: 40, braucht: ['ofen-2'], hilft: ['schmelzen'],
    text: 'Der Bauplan für eine Maschine, die den Ofen von allein startet. Die Maschine selbst kaufst du danach beim Händler für Werkzeuge.' },
  { id: 'ofen-4', bei: 'upgrades', spalte: 'ofen', name: 'Riesenofen', preis: 60, braucht: ['ofen-3'], wirkt: { ofen: 5 }, hilft: ['schmelzen'],
    text: 'Der größte Ofen der Baustelle: fünf Blöcke in einer Schmelze.', tipp: 'Er lohnt sich, wenn du genug Formen hast, um alles auszugießen.' },
  { id: 'werkzeuge-1', bei: 'upgrades', spalte: 'werkzeuge', name: 'Zu zweit statt einzeln', preis: 25, braucht: [], wirkt: { kelle: 2, zange: 2, walze: 2, gurt: 2 }, hilft: ['giessen', 'walzen', 'tragen'],
    text: 'Größere Kelle, Zange, Walze und Tragegurt. Du gießt, walzt und trägst zwei Stück auf einmal.', tipp: 'Wirkt, sobald du zwei Formen und den größeren Ofen hast.' },
  { id: 'werkzeuge-2', bei: 'upgrades', spalte: 'werkzeuge', name: 'Schweres Werkzeug', preis: 50, braucht: ['werkzeuge-1'], wirkt: { kelle: 3, zange: 3, walze: 3, gurt: 3 }, hilft: ['giessen', 'walzen', 'tragen'],
    text: 'Alles noch eine Nummer größer: drei Stück auf einmal gießen, walzen und tragen.', tipp: 'Wirkt ab drei Formen.' },
  { id: 'walzwerk-1', bei: 'upgrades', spalte: 'walzwerk', name: 'Geölte Walzen', preis: 20, braucht: [], wirkt: { walzen: 3 }, hilft: ['walzen'],
    text: 'Die Walzen laufen leichter, und du musst kürzer halten.' },
  { id: 'walzwerk-2', bei: 'upgrades', spalte: 'walzwerk', name: 'Lange Kurbel', preis: 40, braucht: ['walzwerk-1'], wirkt: { walzen: 2 }, hilft: ['walzen'],
    text: 'Mehr Hebel, weniger Mühe: Das Walzen geht noch schneller, später auch mit dem Walzmotor.' },
  { id: 'walzwerk-3', bei: 'upgrades', spalte: 'walzwerk', name: 'Walzmotor', preis: 50, braucht: ['walzwerk-2'], hilft: ['walzen'],
    text: 'Der Bauplan für eine Maschine, die ohne dich walzt. Die Maschine selbst kaufst du danach beim Händler für Werkzeuge.' },
  { id: 'transport-1', bei: 'upgrades', spalte: 'transport', name: 'Förderband', preis: 40, braucht: [], bringt: 'greifarm', baender: 10, hilft: ['holen', 'tragen'],
    text: 'Dinge fahren von allein von einer Station zur nächsten. 10 Bandstücke und der erste Greifarm sind dabei.', tipp: 'Zum Beispiel vom Walzwerk zum Seilzug. Mehr davon gibt es danach beim Händler für Werkzeuge.' },
  { id: 'transport-2', bei: 'upgrades', spalte: 'transport', name: 'Flinke Greifarme', preis: 45, braucht: ['transport-1'], wirkt: { arm: 1 }, hilft: ['holen', 'tragen'],
    text: 'Alle deine Greifarme arbeiten doppelt so schnell.' },
];

export const WARE = Object.fromEntries(ANGEBOT.map((w) => [w.id, w]));

// Gab es bis v0.3: Das kann man jetzt alles mit „Zu zweit statt einzeln“ und „Schweres Werkzeug“.
// Beim Laden alter Spielstände kommt das Geld zurück.
export const ENTFALLEN = { 'gurt-2': 15, 'kelle-2': 15, 'zange-2': 15, 'gurt-3': 30, 'kelle-3': 30, 'zange-3': 30 };
