// Alle Zahlen für Tempo, Mengen und Geld. Wer die Balance ändern will, ändert nur hier etwas.

// Sekunden, die man die Taste halten muss (Abkühlen läuft von allein)
export const ZEITEN = {
  aufnehmen: 1,
  einwerfen: 0.4,
  ruehren: 5,
  kelleFuellen: 1,
  giessen: 1,
  abkuehlen: 12,
  blockNehmen: 0.5,
  walzen: 4,
  traegerNehmen: 0.5,
  platzieren: 4,
};

export const MENGEN = {
  handKg: 1, // so viel Erz oder Kohle passt in die Hand
  erzJeTraeger: 1,
  kohleJeTraeger: 1,
  traegerTragen: 1,
  formen: 1,
};

export const GELD = { jeTraeger: 1 };

export const FIGUR = {
  tempo: 3.4, // Schritte: Einheiten je Sekunde (die Figur ist etwa 0,8 Einheiten groß)
  radius: 0.24,
  reichweite: 0.75, // so nah muss man am Rand einer Station stehen
};

// So viele Teile hat der echte Eiffelturm, und so viele soll unser fertiger Turm haben
export const TURM_TEILE_ZIEL = 18038;
