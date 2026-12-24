// Alle Zahlen für Tempo, Mengen und Geld. Preise stehen in angebot.js.

export const ZEITEN = {
  schmelzen: 5, // Sekunden, läuft von allein
  schlag: 0.25, // Sekunden zwischen zwei Schlägen. Schneller klicken bringt nichts.
};

export const MENGEN = {
  erzJeTraeger: 1,
  kohleJeTraeger: 1,
  tragen: 5, // so viele Blöcke oder Träger trägt man höchstens
  meilenstein: 5, // Wer so viele Träger auf einmal abgibt, darf automatisieren
};

// Was man ohne Käufe kann. Käufe überschreiben einzelne Werte (angebot.js, „wirkt“).
export const ANFANG = {
  schlaege: 10, // Schläge, bis 1 kg Erz oder Kohle losbricht
  hol: 1, // kg Erz oder Kohle je Gang
  ofen: 1, // Blöcke je Schmelze. So viele Formen füllt auch eine Kelle.
  walze: 1, // Blöcke auf einmal durch die Walze ziehen. So viele Träger passen auch auf den Tisch.
  abkuehlen: 5, // Sekunden in der Form
  walzen: 4, // Sekunden je Zug. Das ist der einzige Handgriff, bei dem man die Taste hält.
  arm: 2, // Sekunden, bis ein Greifarm ein Stück umgeladen hat und wieder zurück ist
};

// Förderbänder
export const BAND = {
  zelle: 0.5, // Kantenlänge eines Bandstücks
  tempo: 2.4, // Bandstücke je Sekunde
  abstand: 0.95, // Bandstücke zwischen zwei Waren
  preis: 1, // Geld je Bandstück, bezahlt beim Ziehen. Beim Aufheben gibt es alles zurück.
};

export const GELD = {
  jeTraeger: 1, // immer gleich, egal wie hoch
  // Prämie für jeden fertigen Bauabschnitt (turm.js, ABSCHNITTE), auf einen Schlag
  praemien: [20, 24, 28, 34, 40, 46, 50, 50, 50, 50, 50, 50, 55, 55, 55, 55, 65, 75, 75, 80, 80, 90, 90, 100, 200],
};

export const FIGUR = {
  tempo: 3.4, // Einheiten je Sekunde (die Figur ist etwa 0,8 Einheiten groß)
  radius: 0.24,
  auge: 0.84, // Augenhöhe
  schritt: 0.29, // Sekunden je Schritt, für Ton und Wippen
  reichweite: 0.75, // so nah muss man am Rand einer Station stehen
};

// So viele Teile hat der echte Eiffelturm, und so viele soll unser fertiger Turm haben
export const TURM_TEILE_ZIEL = 18038;
