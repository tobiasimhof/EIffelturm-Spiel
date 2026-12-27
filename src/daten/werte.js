// Alle Zahlen für Tempo, Mengen und Geld. Preise stehen in angebot.js.

export const ZEITEN = {
  schlag: 0.25, // Sekunden zwischen zwei Schlägen. Schneller klicken bringt nichts.
  anlauf: 0.35, // Sekunden nach einem Klick, bis es beim Halten von selbst weitergeht („Im Akkord“)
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
  platz: 10, // so viele Träger fasst eine Sammelstation
  band: 2.4, // Bandstücke je Sekunde, so schnell fahren die Förderbänder
  hebt: 2, // über so viele Ebenen hebt ein Kran
  last: 10, // so viele Träger hebt er auf einmal
  winde: 1.1, // so schnell zieht er sie hoch (Einheiten je Sekunde)
  rad: 150, // so viele Träger hebt das Wasserrad im Aufzug je Minute
  lehre: 1, // so viele Arbeiter lernen gleichzeitig
  anzeige: 0, // die wievielte Zeitungsanzeige läuft: Dann melden sich mehr seltene Leute (SELTEN.chance in arbeiter.js)
  akkord: 0, // so viele Träger setzt man je Sekunde ein, solange man die Taste hält. 0: jeder braucht einen Klick
  glueck: 0, // so oft wird ein Träger beim Polieren zum Glanzstück (0 bis 1)
  ruhe: 5, // Minuten, die bis zum nächsten Streik mindestens vergehen (streik.js)
};

// Trainingspark. Wie viel Eisen (Blöcke oder Träger) man trägt, hängt nur von der Stärke ab: Stufe 1 trägt eins, jede weitere eins mehr.
export const TRAINING = {
  // XP bis zur nächsten Stufe. Stärke geht bis 16, damit man beim Einsetzen auch mit vollen Sammelstationen Schritt hält.
  // Ab Stufe 8 wächst es langsamer: Die zweite Hälfte dauert zusammen etwa zehn Minuten
  xp: {
    staerke: [80, 105, 140, 180, 235, 305, 400, 460, 520, 580, 640, 700, 760, 820, 880],
    tempo: [80, 105, 140, 180, 210, 240, 270, 300, 330], sprung: [80, 105, 140, 180, 210, 240, 270, 300, 330],
  },
  sperre: 0.6, // Sekunden nach einem Fehler, in denen kein Klick zählt. Es läuft weiter
  anfang: 0.3, // Sekunden am Anfang, in denen noch kein Klick zählt
};
// treffer: XP für den ersten, zweiten, dritten … Treffer in Folge, danach immer so viel wie der letzte. Daneben gibt es nichts.
// Hantel: Der Zeiger läuft hin und her, geklickt wird im grünen Bereich
export const HANTEL = {
  treffer: [2, 2, 2, 3, 3, 4, 4, 5, 6, 7, 8, 9, 10, 11, 12],
  tempo: 0.85, // so viel der Skala schafft der Zeiger am Anfang je Sekunde
  schneller: 0.05, // so viel mehr mit jedem Treffer in Folge
  schnellster: 1.5, // schneller wird er nicht
  breit: 0.3, // Anteil der Skala, der am Anfang grün ist
  kleiner: 0.88, // so viel davon bleibt nach jedem Treffer
  schmal: 0.15, // schmaler wird er nicht
  voraus: [0.42, 0.7], // so weit läuft der Zeiger bis zur Mitte des nächsten grünen Bereichs
};
// Laufband: Fußspuren kommen im Takt angelaufen, geklickt wird, wenn eine im grünen Bereich ist
export const LAUFBAND = {
  treffer: [1, 1, 1, 1, 2, 2, 2, 2, 2, 3],
  takt: 0.82, // Sekunden von Schritt zu Schritt
  schneller: 0.93, // so viel davon bleibt nach jedem Treffer
  kuerzester: 0.45, // schneller wird es nicht
  breit: 0.2, // so weit vor und nach dem Schritt zählt der Klick, als Anteil des Takts
  abstand: 0.32, // von Spur zu Spur, als Anteil der Skala
  ziel: 0.2, // dort liegt der grüne Bereich
  spaet: 0.2, // Sekunden: So lange kann der Stift den Klick noch nachreichen
  bringt: 0.08, // so viel schneller läuft man mit jeder Stufe
};
// Sprungglocke: halten, die Kraft steigt, im grünen Bereich loslassen
export const SPRUNG = {
  treffer: [4, 4, 5, 5, 6, 7, 8, 9],
  dauer: 1.15, // Sekunden bis zur vollen Kraft
  breit: 0.24, kleiner: 0.9, schmal: 0.11, // wie bei der Hantel
  mitte: [0.45, 0.86], // dazwischen liegt die Mitte des grünen Bereichs
  daneben: 0.12, // so hoch hüpft man, wenn es nicht klappt
  hoch: [0.65, 0.8, 0.95, 1.1, 1.3, 1.5, 1.7, 1.85, 2, 2.4], // so hoch springt man auf jeder Stufe. Die Bretter mit rotem Rand liegen 1,1 hoch, von Steg zu Steg sind es 2,32
};

// Förderbänder
export const BAND = {
  zelle: 0.5, // Kantenlänge eines Bandstücks
  abstand: 0.95, // Bandstücke zwischen zwei Waren
  preis: 1, // Geld je Bandstück, bezahlt beim Ziehen. Beim Aufheben gibt es alles zurück.
};
export const GREIFARM = {
  weit: 1.3, // Radius: So weit reicht er rundum, zum Nehmen und zum Ablegen. Er wächst nicht, ein Arbeiter macht ihn schneller
};
// Gießrinnen verlegt man genauso wie Förderbänder
// Eine Brücke entsteht von selbst, wenn man ein Band über ein anderes oder über eine Gießrinne zieht
export const BRUECKE = {
  lang: 4, // höchstens so viele Bandstücke liegen oben
  umweg: 4, // so viele Halbschritte Umweg nimmt ein Band in Kauf, bevor es eine Brücke baut. Ein Stück sind 2, eine Ecke 3
};
export const RINNE = {
  preis: 2, // Geld je Stück, beim Aufheben gibt es alles zurück
  tempo: 3, // so viele Stücke fließt das Eisen je Sekunde
  nah: 0.6, // so weit von der Mitte eines Stücks darf die Form liegen
};

export const KRAN = {
  weit: 6, // so weit reicht der Ausleger zur Seite. Für mehr gibt es Förderbänder
  nah: 3, // so nah muss die untere Sammelstation stehen
  schwenk: 2.4, // Sekunden, um den Ausleger zu drehen
  halt: 0.7, // Sekunden zum Anhängen und Abladen
  leer: 1.6, // so viel schneller geht es ohne Last zurück
  geduld: 8, // Sekunden, die er auf eine volle Last wartet
};

export const GELD = {
  jeTraeger: 1, // immer gleich, egal wie hoch
  poliert: 2, // wenn er poliert ist (Poliermaschine am Walzwerk)
  glanz: 30, // ein Glanzstück
  // Prämie für jeden fertigen Bauabschnitt (turm.js, ABSCHNITTE), auf einen Schlag
  praemien: [28, 34, 44, 115, 120, 120, 120, 120, 120, 120, 120, 120, 120, 120, 120, 120, 125, 125, 125, 130, 130, 130, 130, 150, 250, /* die erste Etage */ 90, 95, 95, 100, 120, /* bis zur zweiten */ 100, 100, 105, 105, 110, 110, 115, 115, 120, 120, 125, 125, 130, 130, 140, 250, /* die zweite Etage */ 90, 120, /* der Schaft */ 115, 115, 120, 120, 125, 125, 130, 130, 135, 135, 135, 135, 140, 140, 140, 140, 145, 145, 145, 145, 150, 190, /* die Spitze */ 60, 70, 80, 90, /* der Fahnenmast */ 60],
};

// Bis zu diesem Glück funkelt und klingelt es, wenn ein Glanzstück entsteht. Danach käme es zu oft
export const FUNKELT_BIS = 0.05;

export const FIGUR = {
  tempo: 3.4, // Einheiten je Sekunde (die Figur ist etwa 0,8 Einheiten groß). Auf dem Laufband wird es mehr
  radius: 0.24,
  auge: 0.84, // Augenhöhe
  schritt: 0.29, // Sekunden je Schritt, für Ton und Wippen
  reichweite: 0.75, // so nah muss man am Rand einer Station stehen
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
