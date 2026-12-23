// Alle Zahlen für Tempo, Mengen und Geld. Preise stehen in angebot.js.

// Sekunden. „herauslassen“ und „walzen“ muss man halten, der Rest läuft von allein.
export const ZEITEN = {
  schmelzen: 5,
  herauslassen: 1.5,
};

export const MENGEN = {
  erzJeTraeger: 1,
  kohleJeTraeger: 1,
};

// Was man ohne Käufe kann. Käufe überschreiben einzelne Werte (angebot.js, „wirkt“).
export const ANFANG = {
  hol: 1, // kg Erz oder Kohle auf einmal
  kelle: 1, // Formen, die eine Kelle füllt
  zange: 1, // Blöcke auf einmal
  gurt: 1, // Träger auf einmal
  ofen: 1, // Portionen je Schmelze (1 Portion = 1 Träger)
  abkuehlen: 12, // Sekunden in der Form
  walzen: 4, // Sekunden je Block
};

export const GELD = { jeTraeger: 1 };

export const FIGUR = {
  tempo: 3.4, // Einheiten je Sekunde (die Figur ist etwa 0,8 Einheiten groß)
  radius: 0.24,
  reichweite: 0.75, // so nah muss man am Rand einer Station stehen
};

// So viele Teile hat der echte Eiffelturm, und so viele soll unser fertiger Turm haben
export const TURM_TEILE_ZIEL = 18038;
