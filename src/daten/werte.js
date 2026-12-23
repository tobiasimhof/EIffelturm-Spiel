// Alle Zahlen für Tempo, Mengen und Geld. Preise stehen in angebot.js.

export const ZEITEN = { schmelzen: 5 }; // Sekunden, läuft von allein

export const MENGEN = {
  erzJeTraeger: 1,
  kohleJeTraeger: 1,
};

// Was man ohne Käufe kann. Käufe überschreiben einzelne Werte (angebot.js, „wirkt“).
export const ANFANG = {
  hol: 1, // kg Erz oder Kohle auf einmal
  kelle: 1, // Formen, die eine Kelle füllt
  zange: 1, // Blöcke auf einmal tragen
  walze: 1, // Blöcke auf einmal durch die Walze ziehen
  gurt: 1, // Träger auf einmal tragen
  ofen: 1, // Portionen je Schmelze (1 Portion = 1 Träger)
  abkuehlen: 10, // Sekunden in der Form
  walzen: 4, // Sekunden je Zug. Das ist der einzige Handgriff, bei dem man die Taste hält.
  arm: 2, // Sekunden, bis ein Greifarm ein Stück umgeladen hat und wieder zurück ist
};

// Förderbänder
export const BAND = {
  zelle: 0.5, // Kantenlänge eines Bandstücks
  tempo: 2.4, // Bandstücke je Sekunde
  abstand: 0.95, // Bandstücke zwischen zwei Waren
};

export const GELD = { jeTraeger: 1 };

export const FIGUR = {
  tempo: 3.4, // Einheiten je Sekunde (die Figur ist etwa 0,8 Einheiten groß)
  radius: 0.24,
  reichweite: 0.75, // so nah muss man am Rand einer Station stehen
};

// So viele Teile hat der echte Eiffelturm, und so viele soll unser fertiger Turm haben
export const TURM_TEILE_ZIEL = 18038;
