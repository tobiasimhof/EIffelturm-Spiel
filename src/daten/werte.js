// Alle Zahlen für Tempo, Mengen und Geld. Preise stehen in angebot.js.

export const ZEITEN = {
  schlag: 0.25, // Sekunden zwischen zwei Schlägen. Schneller klicken bringt nichts.
};

export const MENGEN = {
  erzJeTraeger: 1,
  kohleJeTraeger: 1,
  kelle: 5, // So viele Formen füllt eine Kelle höchstens, auch wenn der Ofen mehr schmilzt
  tisch: 20, // So viele fertige Träger liegen höchstens auf dem Walztisch. Dann wartet der Walzmotor
  meilenstein: 5, // Liegen so viele fertige Träger auf dem Walztisch, darf man automatisieren
};

// Was man ohne Käufe kann. Käufe überschreiben einzelne Werte (angebot.js, „wirkt“).
export const ANFANG = {
  schlaege: 10, // Schläge, bis 1 kg Erz oder Kohle losbricht
  hol: 1, // kg Erz oder Kohle je Gang
  ofen: 1, // Blöcke je Schmelze. So viele Formen füllt auch eine Kelle.
  schmelzen: 5, // Sekunden je Schmelze, läuft von allein
  lager: 12, // kg Erz und kg Kohle, bis zu denen Greifarme und Bänder den Ofen füllen. Von Hand geht mehr hinein.
  walze: 1, // Blöcke auf einmal durch die Walze ziehen. So viele Träger passen auch auf den Tisch.
  abkuehlen: 5, // Sekunden in der Form
  walzen: 4, // Sekunden je Zug. Das ist der einzige Handgriff, bei dem man die Taste hält.
  arm: 2, // Sekunden, bis ein Greifarm ein Stück umgeladen hat und wieder zurück ist
  greift: 1, // so viele Stücke nimmt ein Greifarm auf einmal
  platz: 10, // so viele Träger fasst eine Sammelstation
  band: 2.4, // Bandstücke je Sekunde, so schnell fahren die Förderbänder
};

// Trainingspark. Wie viel Eisen (Blöcke oder Träger) man trägt, hängt nur von der Stärke ab: Stufe 1 trägt eins, jede weitere eins mehr.
export const TRAINING = {
  staerke: [80, 105, 140, 180], // XP bis zur nächsten Stufe
  treffer: [2, 2, 2, 3, 3, 4, 4, 5], // XP für den ersten, zweiten, dritten … Treffer in Folge, danach immer so viel wie der letzte. Daneben gibt es nichts.
  tempo: 0.85, // so viel der Skala schafft der Zeiger je Sekunde
  breit: 0.3, // Anteil der Skala, der am Anfang grün ist
  kleiner: 0.88, // so viel davon bleibt nach jedem Treffer
  schmal: 0.12, // schmaler wird er nicht
  voraus: [0.42, 0.7], // so weit läuft der Zeiger bis zur Mitte des nächsten grünen Bereichs
  sperre: 0.6, // Sekunden nach einem Fehler, in denen kein Klick zählt. Der Zeiger läuft weiter.
  anfang: 0.3, // Sekunden am Anfang, in denen noch kein Klick zählt
};

// Förderbänder
export const BAND = {
  zelle: 0.5, // Kantenlänge eines Bandstücks
  abstand: 0.95, // Bandstücke zwischen zwei Waren
  preis: 1, // Geld je Bandstück, bezahlt beim Ziehen. Beim Aufheben gibt es alles zurück.
};
// Gießrinnen verlegt man genauso wie Förderbänder
export const RINNE = {
  preis: 2, // Geld je Stück, beim Aufheben gibt es alles zurück
  tempo: 3, // so viele Stücke fließt das Eisen je Sekunde
  nah: 0.6, // so weit von der Mitte eines Stücks darf die Form liegen
};

export const GELD = {
  jeTraeger: 1, // immer gleich, egal wie hoch
  // Prämie für jeden fertigen Bauabschnitt (turm.js, ABSCHNITTE), auf einen Schlag
  praemien: [28, 34, 44, 115, 120, 120, 120, 120, 120, 120, 120, 120, 120, 120, 120, 120, 125, 125, 125, 130, 130, 130, 130, 150, 250],
};

export const FIGUR = {
  tempo: 3.4, // Einheiten je Sekunde (die Figur ist etwa 0,8 Einheiten groß)
  radius: 0.24,
  auge: 0.84, // Augenhöhe
  schritt: 0.29, // Sekunden je Schritt, für Ton und Wippen
  reichweite: 0.75, // so nah muss man am Rand einer Station stehen
  sprung: 0.65, // so hoch springt man
  schwere: 11, // so schnell fällt man (Einheiten je Sekunde, jede Sekunde mehr)
  fallHoechstens: 16,
  stufe: 0.22, // so hohe Stufen steigt man einfach hinauf
};

// Träger am Turm einsetzen: so weit reicht man
export const REICHT = {
  hoch: 2.95, // vom Fuß bis zum oberen Ende des Trägers. Eine Ebene ist 2,2 hoch
  tief: 0.9, // so weit unter dem Fuß darf es höchstens liegen
  weit: 2.7, // zur Seite
};

export const STURZ = {
  frei: 2.9, // so tief fällt man, ohne dass etwas passiert: eine Ebene
  kurz: 1, lang: 3, // Sekunden zum Aufrappeln, je tiefer, desto länger
  ganz: 14, // ab hier dauert es am längsten
};

// So viele Teile hat der echte Eiffelturm, und so viele soll unser fertiger Turm haben
export const TURM_TEILE_ZIEL = 18038;
