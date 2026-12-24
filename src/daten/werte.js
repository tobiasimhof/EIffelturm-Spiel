// Alle Zahlen für Tempo, Mengen und Geld. Preise stehen in angebot.js.

export const ZEITEN = {
  schmelzen: 5, // Sekunden, läuft von allein
  schlag: 0.25, // Sekunden zwischen zwei Schlägen. Schneller klicken bringt nichts.
};

export const MENGEN = {
  erzJeTraeger: 1,
  kohleJeTraeger: 1,
  meilenstein: 5, // Liegen so viele fertige Träger auf dem Walztisch, darf man automatisieren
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

// Trainingspark. Wie viel Eisen (Blöcke oder Träger) man trägt, hängt nur von der Stärke ab: Stufe 1 trägt eins, jede weitere eins mehr.
export const TRAINING = {
  staerke: [30, 45, 70, 90], // XP bis zur nächsten Stufe
  treffer: 2, // XP, wenn man den grünen Bereich trifft. Daneben gibt es nichts.
  tempo: 0.85, // so viel der Skala schafft der Zeiger je Sekunde
  breit: 0.3, // Anteil der Skala, der am Anfang grün ist
  kleiner: 0.88, // so viel davon bleibt nach jedem Treffer
  schmal: 0.12, // schmaler wird er nicht
  oben: 0.42, // Sekunden nach einem Treffer, so lange ist die Hantel oben
  daneben: 0.75, // Sekunden nach einem Fehler
  anfang: 0.5, // Sekunden, bis der Zeiger losläuft
  schauen: 0.28, // so lange vorher sieht man den nächsten grünen Bereich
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
