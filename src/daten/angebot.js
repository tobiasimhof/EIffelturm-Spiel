// Alles, was es bei den Händlern gibt.
//
// braucht: was man vorher haben muss. wirkt: welche Werte aus werte.js (ANFANG) sich ändern.
// spaeter: gibt es erst, wenn man automatisieren darf (MENGEN.meilenstein in werte.js). arbeiter: erst, wenn es Arbeiter gibt. polieren: erst, wenn an einem Walzwerk eine Poliermaschine sitzt.
// ab: erst, wenn so viele Pfeiler stehen. etage: erst, wenn die erste Etage ganz steht. platz: braucht am Boden freien Platz in der Mitte (aufzug.js).
// bringt: eine Baute, die man selbst hinstellt. Förderbänder kauft man nicht hier, die bezahlt man beim Ziehen (BAND.preis in werte.js).
// zaehlt: Man stellt es nicht hin, es zählt nur mit (Name im Spielstand). jeWerk: höchstens so viele, wie man davon hat.
// Mit „hoechstens“ kann man etwas mehrmals kaufen, „anfangs“ ist die Grenze vor dem Automatisieren.
// „mitPfeiler“ sind die Grenzen, solange erst 0, 1, … Pfeiler stehen. Danach gilt „hoechstens“.
// Der Preis steht dann als Liste da, oder jedes weitere Stück kostet „teurer“ mehr.
// text, tipp und hilft (Arbeitsschritte) stehen in der Erklärung vor dem Kauf, „neu“ erscheint nach dem Kauf.

import { SELTEN } from './arbeiter.js';

export const HAENDLER = {
  werkzeuge: { name: 'Werkzeuge und Maschinen', gruss: 'Gutes Werkzeug spart dir Kraft.' },
  arbeiter: { name: 'Arbeiter', gruss: 'Gute Leute machen jede Maschine schneller.' },
  upgrades: { name: 'Upgrades', gruss: 'Such dir aus, was zu dir passt.' },
};

// Der Techbaum: Seiten mit ihren Spalten
export const SEITEN = {
  hand: { name: 'Handarbeit', spalten: { ofen: 'Ofen', walze: 'Walze' } },
  fabrik: { name: 'Fabrik', spalten: { hitze: 'Ofen', giessen: 'Gießen', maschinen: 'Maschinen', transport: 'Transport' } },
  turm: { name: 'Baustelle', spalten: { sammeln: 'Sammelstation', kran: 'Kran', einsetzen: 'Einsetzen', aufzug: 'Aufzug' } },
  glueck: { name: 'Glück', spalten: { glueck: 'Kleines Glück', mehrglueck: 'Großes Glück' } },
  leute: { name: 'Arbeiter', spalten: { lehre: 'Ausbildung', anzeige: 'Zeitung' } },
};

// Der Weg vom Erz zum Turm. Die Erklärung zeigt, wo ein Kauf hilft.
export const SCHRITTE = { losschlagen: 'Losschlagen', holen: 'Holen', schmelzen: 'Schmelzen', giessen: 'Gießen', abkuehlen: 'Abkühlen', walzen: 'Walzen', tragen: 'Tragen' };

// So heißen die Werte in der Erklärung: Name, Einheit und, falls dort etwas anderes stehen soll als die Zahl selbst, was
export const WERTE = {
  schlaege: ['Schläge für 1 kg', ''],
  hol: ['Erz oder Kohle je Gang', 'kg'],
  ofen: ['Blöcke je Schmelze', ''],
  schmelzen: ['Dauer einer Schmelze', 's'],
  lager: ['Vorrat je Sorte im Ofen', 'kg'],
  walze: ['Blöcke auf einmal walzen', ''],
  platz: ['Träger je Sammelstation', ''],
  band: ['Bandstücke je Sekunde', ''],
  hebt: ['Ebenen nach oben', ''],
  last: ['Träger auf einmal heben', ''],
  akkord: ['Träger je Sekunde beim Halten', ''],
  rad: ['Träger je Minute im Aufzug', ''],
  lehre: ['Lehrplätze', ''],
  glueck: ['Glanzstücke unter 100 Trägern', '', (n) => Math.round(n * 100)],
  ruhe: ['Ruhe bis zum nächsten Streik, mindestens', 'min'],
  anzeige: ['Mythische unter 100 Leuten', '', (n) => SELTEN.mythisch.chance[n]],
};

export const ANGEBOT = [
  // Händler für Werkzeuge und Maschinen: erst zum Losschlagen, dann zum Tragen
  { id: 'schlag-2', bei: 'werkzeuge', name: 'Fäustel', preis: 3, wirkt: { schlaege: 5 }, hilft: ['losschlagen'],
    text: 'Viel schwerer als dein alter Hammer. Erz und Kohle brechen doppelt so schnell los.', neu: '5 Schläge für 1 kg statt 10' },
  { id: 'schlag-3', bei: 'werkzeuge', name: 'Spitzhacke', preis: 10, braucht: ['schlag-2'], wirkt: { schlaege: 3 }, hilft: ['losschlagen'],
    text: 'Die Spitze dringt tief ein und hebelt größere Brocken heraus.', neu: '3 Schläge für 1 kg statt 5' },
  { id: 'schlag-4', bei: 'werkzeuge', name: 'Stahlhacke', preis: 18, braucht: ['schlag-3'], wirkt: { schlaege: 2 }, hilft: ['losschlagen'],
    text: 'Aus hartem Stahl. Zwei Schläge, und ein ganzes Kilo liegt da.', neu: '2 Schläge für 1 kg statt 3' },
  { id: 'schlag-5', bei: 'werkzeuge', name: 'Druckluftbohrer', preis: 26, braucht: ['schlag-4'], wirkt: { schlaege: 1 }, hilft: ['losschlagen'],
    text: 'Das Neueste aus dem Tunnelbau. Jeder Stoß bricht ein ganzes Kilo los.', neu: 'Jeder Stoß bricht 1 kg los' },
  { id: 'trag-2', bei: 'werkzeuge', name: 'Korb', preis: 9, wirkt: { hol: 2 }, hilft: ['holen'],
    text: 'Du trägst 2 kg auf einmal und läufst nur halb so oft zum Ofen. Was zu viel ist, wartet dort im Kasten.', neu: 'Du trägst 2 kg auf einmal' },
  { id: 'trag-3', bei: 'werkzeuge', name: 'Eimer', preis: 20, braucht: ['trag-2'], wirkt: { hol: 3 }, hilft: ['holen'],
    text: 'Fasst 3 kg. Ein Gang zu jedem Haufen reicht dann für drei Träger.', tipp: 'Du kannst auch losgehen, wenn er noch nicht voll ist.', neu: 'Du trägst 3 kg auf einmal' },
  { id: 'trag-4', bei: 'werkzeuge', name: 'Schubkarre', preis: 32, braucht: ['trag-3'], wirkt: { hol: 5 }, hilft: ['holen'],
    text: '5 kg auf einmal, und du musst sie nicht mehr tragen, nur noch schieben.', neu: 'Du holst 5 kg auf einmal' },
  { id: 'form', bei: 'werkzeuge', name: 'Weitere Form', preis: [15, 22, 28, 36, 42, 50, 58, 66, 74, 82, 90, 98, 106, 114, 122, 130, 138, 146, 154, 162, 170, 178, 186], anfangs: 5, mitPfeiler: [12, 18], hoechstens: 24, bringt: 'form', hilft: ['giessen', 'abkuehlen'],
    text: 'In jeder Form kühlt ein Block ab. Mit mehr Formen kühlen mehr Blöcke gleichzeitig, und du wartest weniger.', tipp: 'Du stellst sie selbst hin und kannst sie jederzeit umstellen.' },
  { id: 'ruehrmaschine', bei: 'werkzeuge', name: 'Rührmaschine', preis: 65, hoechstens: 1, spaeter: true, braucht: ['plan-ruehren'], bringt: 'ruehrmaschine', hilft: ['schmelzen'],
    text: 'Startet den Ofen von allein, sobald Erz und Kohle darin liegen.', tipp: 'Sie rastet vorn am Ofen ein und zieht mit ihm um.' },
  { id: 'walzmotor', bei: 'werkzeuge', name: 'Walzmotor', preis: 80, hoechstens: 1, spaeter: true, braucht: ['plan-walzen'], bringt: 'walzmotor', hilft: ['walzen'],
    text: 'Walzt alles, was auf dem Tisch liegt. Du legst die Blöcke nur noch hin und musst nicht mehr halten.', tipp: 'Er rastet hinten auf dem Walzwerk ein und zieht mit ihm um.' },
  { id: 'noch-ein-ofen', bei: 'werkzeuge', name: 'Weiterer Ofen', preis: [500, 900, 1400], ab: 1, mitPfeiler: [1, 2], hoechstens: 4, spaeter: true, bringt: 'ofen', hilft: ['schmelzen'],
    text: 'Ein ganzer Ofen mit eigenem Vorrat. Die Rührmaschine ist schon eingebaut, er startet also von allein. Alles, was du am Ofen verbessert hast, kann er auch.', tipp: 'Er steht nur auf dem ersten Bauplatz. Erz und Kohle dürfen zusammen auf einem Band fahren: Führ es an allen Öfen vorbei und zweig an jedem einmal ab. Die Haufen kannst du mit Taste Q dichter zusammenstellen.', neu: 'Erz und Kohle dürfen auf dasselbe Band. Jeder Ofen nimmt sich, was er braucht' },
  { id: 'noch-ein-walzwerk', bei: 'werkzeuge', name: 'Weiteres Walzwerk', preis: [400, 700, 1000], ab: 1, mitPfeiler: [1, 2], hoechstens: 4, spaeter: true, bringt: 'walzwerk', hilft: ['walzen'],
    text: 'Noch ein Walzwerk mit eigenem Tisch. Der Walzmotor ist schon eingebaut. Alles, was du an der Walze verbessert hast, kann es auch.', tipp: 'Lohnt sich, sobald sich vor der ersten Walze die Blöcke stauen. Es darf überall stehen, auch auf der anderen Seite.' },
  { id: 'poliermaschine', bei: 'werkzeuge', name: 'Poliermaschine', preis: 1000, hoechstens: 4, spaeter: true, zaehlt: 'polierer', jeWerk: 'walzwerk', hilft: ['walzen'],
    text: 'Bürsten aus Filz am Ausgang des Walzwerks. Jeder Träger, der dort herauskommt, ist blank poliert und bringt beim Einsetzen 2 Geld statt 1. Es ist egal, ob du ihn einsetzt oder ein Monteur.', tipp: 'Sie sitzt gleich am Walzwerk und zieht mit ihm um. An Bändern und Greifarmen musst du nichts ändern.', neu: 'Polierte Träger bringen beim Einsetzen 2 Geld' },
  { id: 'greifarm', bei: 'werkzeuge', name: 'Greifarm', preis: 28, teurer: 4, mitPfeiler: [12, 20], hoechstens: 30, spaeter: true, braucht: ['transport-1'], bringt: 'greifarm', hilft: ['losschlagen', 'holen', 'tragen'],
    text: 'Schlägt Erz oder Kohle selbst los und hebt sie auf ein Förderband, genauso Blöcke und Träger. Er reicht rundum und leert alle Formen in seinem Kreis der Reihe nach. Fangen mehrere Bänder bei ihm an, belädt er sie abwechselnd. Aus jedem Walzwerk nimmt nur einer.', tipp: 'Beim Hinstellen siehst du den Kreis am Boden. Stell ihn zwischen zwei Formen, dann bedient er gleich beide. Das Band ziehst du danach mit Taste B bis zum Ziel.' },
  { id: 'sammel', bei: 'werkzeuge', name: 'Sammelstation', preis: 25, teurer: 5, hoechstens: 30, spaeter: true, braucht: ['transport-1'], bringt: 'sammel', hilft: ['tragen'],
    text: 'Ein Zwischenlager für Träger. Förderbänder und Greifarme füllen es auf, und du nimmst dir dort, was du am Turm brauchst. Ist es voll, hält das Band an.', tipp: 'Stell sie nah an den Turm oder mitten zwischen die vier Füße. Mit einem Kran kannst du sie auch oben an einen Steg hängen.' },
  { id: 'kran', bei: 'werkzeuge', name: 'Kran', preis: 90, teurer: 20, mitPfeiler: [3, 4, 8, 8, 8], hoechstens: 16, spaeter: true, braucht: ['plan-kran'], bringt: 'kran', hilft: ['tragen'],
    text: 'Hebt Träger von einer Sammelstation zu einer anderen, die höher am Turm hängt. Oben nimmst du sie dir und läufst nicht mehr jedes Mal hinunter.', tipp: 'Stell ihn außen an einen Pfeiler, neben eine Sammelstation. Dann häng eine zweite darüber an den Steg: hinaufgehen, Taste Q.' },
  { id: 'aufzug', bei: 'werkzeuge', name: 'Aufzug', preis: 1000, etage: true, spaeter: true, braucht: ['plan-aufzug'], platz: true, hilft: ['tragen'],
    text: 'Deine eigene Kabine in der Mitte des Turms, vom Boden zur ersten Etage und weiter zur Hebebühne. Die Bühne steigt von selbst mit dem Turm und verbindet oben alle vier Pfeiler. Hinter der Kabine hebt ein Wasserrad deine Träger hinauf, immer fünf an einem Haken und bis zu 150 in der Minute.', tipp: 'Stell dich vor die Tür, dann kommt die Kabine. Auf der Etage ziehst du Förderbänder von den Sammelstationen am Steg zum Wasserrad, auf der Bühne von dort weiter: Taste B.', neu: 'Der Aufzug steht in der Mitte zwischen den vier Pfeilern. Die Hebebühne kommt dazu, sobald alle vier zwei Ebenen über der ersten Etage sind, also auf Ebene\u00a010' },

  // Händler für Upgrades: der Techbaum
  { id: 'ofen-2', bei: 'upgrades', spalte: 'ofen', name: 'Größerer Ofen', preis: 20, wirkt: { ofen: 2, schmelzen: 6.5 }, hilft: ['schmelzen', 'giessen'],
    text: 'Der Ofen schmilzt zwei Blöcke auf einmal und braucht dafür nur wenig länger. Auch die Kelle wird größer und füllt zwei Formen.', tipp: 'Lohnt sich, sobald du eine zweite Form hast.', neu: 'Schmilzt und gießt 2 Blöcke auf einmal' },
  { id: 'ofen-3', bei: 'upgrades', spalte: 'ofen', name: 'Zweiter Schornstein', preis: 28, braucht: ['ofen-2'], wirkt: { ofen: 3, schmelzen: 8 }, hilft: ['schmelzen', 'giessen'],
    text: 'Mehr Zug, mehr Hitze: drei Blöcke in einer Schmelze und in einer Kelle.', tipp: 'Lohnt sich ab drei Formen.', neu: 'Schmilzt und gießt 3 Blöcke auf einmal' },
  { id: 'ofen-4', bei: 'upgrades', spalte: 'ofen', name: 'Großer Blasebalg', preis: 36, braucht: ['ofen-3'], wirkt: { ofen: 4, schmelzen: 9 }, hilft: ['schmelzen', 'giessen'],
    text: 'Bläst kräftig Luft ins Feuer. Der Ofen schafft vier Blöcke auf einmal, die Kelle auch.', tipp: 'Lohnt sich ab vier Formen.', neu: 'Schmilzt und gießt 4 Blöcke auf einmal' },
  { id: 'ofen-5', bei: 'upgrades', spalte: 'ofen', name: 'Riesenofen', preis: 42, braucht: ['ofen-4'], wirkt: { ofen: 5, schmelzen: 10 }, hilft: ['schmelzen', 'giessen'],
    text: 'So groß, wie ein Ofen ohne Gießrinne werden kann: fünf Blöcke in einer Schmelze und in einer Kelle.', tipp: 'Lohnt sich ab fünf Formen.', neu: 'Schmilzt und gießt 5 Blöcke auf einmal' },
  { id: 'walze-2', bei: 'upgrades', spalte: 'walze', name: 'Breitere Walze', preis: 22, wirkt: { walze: 2 }, hilft: ['walzen'],
    text: 'Zwei Blöcke gehen nebeneinander durch, in der gleichen Zeit. Auch zwei fertige Träger haben auf dem Tisch Platz.', tipp: 'Wie viele Träger du auf einmal wegträgst, bestimmt deine Stärke.', neu: 'Walzt 2 Blöcke auf einmal' },
  { id: 'walze-3', bei: 'upgrades', spalte: 'walze', name: 'Stärkeres Gestell', preis: 30, braucht: ['walze-2'], wirkt: { walze: 3 }, hilft: ['walzen'],
    text: 'Hält mehr Druck aus: drei Blöcke gehen auf einmal durch.', tipp: 'Wie viele Träger du auf einmal wegträgst, bestimmt deine Stärke.', neu: 'Walzt 3 Blöcke auf einmal' },
  { id: 'walze-4', bei: 'upgrades', spalte: 'walze', name: 'Schwungrad', preis: 40, braucht: ['walze-3'], wirkt: { walze: 4 }, hilft: ['walzen'],
    text: 'Einmal in Fahrt, zieht es vier Blöcke auf einmal durch, ohne dass du länger kurbelst.', tipp: 'Wie viele Träger du auf einmal wegträgst, bestimmt deine Stärke.', neu: 'Walzt 4 Blöcke auf einmal' },
  { id: 'walze-5', bei: 'upgrades', spalte: 'walze', name: 'Große Walzstraße', preis: 65, braucht: ['walze-4'], wirkt: { walze: 5 }, hilft: ['walzen'],
    text: 'Fünf Blöcke auf einmal. Mehr geht von Hand nicht.', tipp: 'Liegen zum ersten Mal 5 fertige Träger auf dem Tisch, darfst du automatisieren.', neu: 'Walzt 5 Blöcke auf einmal' },
  { id: 'lager-1', bei: 'upgrades', spalte: 'hitze', name: 'Vorratskasten', preis: 35, spaeter: true, wirkt: { lager: 30 }, hilft: ['holen', 'schmelzen'],
    text: 'Ein höherer Kasten auf dem Ofen. Greifarme und Bänder füllen ihn weiter auf, bis 30 kg Erz und 30 kg Kohle darin liegen.', tipp: 'Läuft der Ofen trotzdem leer, kommt zu wenig an: Stell einen zweiten Greifarm an den Haufen.', neu: 'Der Ofen fasst 30 kg Erz und 30 kg Kohle' },
  { id: 'lager-2', bei: 'upgrades', spalte: 'hitze', name: 'Vorratsbunker', preis: 110, spaeter: true, braucht: ['lager-1'], wirkt: { lager: 100 }, hilft: ['holen', 'schmelzen'],
    text: 'Ein großer Bunker mit Eisenbändern. 100 kg von jeder Sorte reichen für 100 Träger.', neu: 'Der Ofen fasst 100 kg Erz und 100 kg Kohle' },
  { id: 'rinne', bei: 'upgrades', spalte: 'giessen', name: 'Gießrinne', preis: 70, spaeter: true, braucht: ['transport-1'], hilft: ['giessen'],
    text: 'Das flüssige Eisen läuft von allein in die Formen. Leg sie mit Taste B vom Ofen dicht an den Formen vorbei. Von jedem Stück kannst du abzweigen, so läuft sie in mehrere Richtungen. Jedes Stück kostet 2 Geld, beim Aufheben bekommst du es zurück.', tipp: 'Zum Abzweigen klickst du beim Legen auf eine Stelle der Rinne und führst sie von dort weiter.', neu: 'Taste B: Wähle Gießrinne und fang vorn am Ofen an' },
  { id: 'ofen-6', bei: 'upgrades', spalte: 'giessen', name: 'Hochofen', preis: 220, spaeter: true, braucht: ['rinne', 'ofen-5'], wirkt: { ofen: 8, schmelzen: 13.3 }, hilft: ['schmelzen', 'giessen'],
    text: 'Acht Blöcke in einer Schmelze. Das schafft nur die Gießrinne weg, in die Kelle passt nicht mehr als bisher.', tipp: 'Lohnt sich ab acht Formen an der Rinne.', neu: 'Schmilzt 8 Blöcke auf einmal' },
  { id: 'plan-ruehren', bei: 'upgrades', spalte: 'maschinen', name: 'Bauplan Rührmaschine', preis: 60, spaeter: true, hilft: ['schmelzen'],
    text: 'Der Bauplan für eine Maschine, die den Ofen von allein startet. Die Maschine selbst kaufst du danach beim Händler für Werkzeuge.', neu: 'Die Maschine gibt es jetzt beim Händler für Werkzeuge' },
  { id: 'plan-walzen', bei: 'upgrades', spalte: 'maschinen', name: 'Bauplan Walzmotor', preis: 80, spaeter: true, braucht: ['plan-ruehren'], hilft: ['walzen'],
    text: 'Der Bauplan für eine Maschine, die ohne dich walzt. Die Maschine selbst kaufst du danach beim Händler für Werkzeuge.', neu: 'Die Maschine gibt es jetzt beim Händler für Werkzeuge' },
  { id: 'transport-1', bei: 'upgrades', spalte: 'transport', name: 'Förderband', preis: 30, spaeter: true, hilft: ['holen', 'tragen'],
    text: 'Was auf dem Band liegt, fährt von allein zur nächsten Station. Du legst es mit Taste B, Stück für Stück oder in einem Zug. Zum Abzweigen drückst du B und klickst mitten auf ein Band, das schon liegt. Von dort legst du in eine andere Richtung weiter. Liegt ein Band im Weg, zieh einfach darüber hinweg, dann entsteht eine Brücke. Jedes Stück kostet 1 Geld, beim Aufheben bekommst du es zurück.', tipp: 'Damit etwas auf das Band kommt, brauchst du am Anfang einen Greifarm.', neu: 'Band ziehen mit Taste B. Greifarme und Sammelstationen gibt es jetzt beim Händler für Werkzeuge' },
  { id: 'band-1', bei: 'upgrades', spalte: 'transport', name: 'Flotte Bänder', preis: 100, spaeter: true, braucht: ['transport-1'], wirkt: { band: 4 }, hilft: ['holen', 'tragen'],
    text: 'Alle deine Förderbänder fahren fast doppelt so schnell. So passt auch mehr darüber.', neu: 'Alle Förderbänder fahren schneller' },
  { id: 'band-2', bei: 'upgrades', spalte: 'transport', name: 'Dampfantrieb', preis: 400, ab: 1, spaeter: true, braucht: ['band-1'], wirkt: { band: 8 }, hilft: ['holen', 'tragen'],
    text: 'Eine Dampfmaschine zieht alle deine Förderbänder, noch einmal doppelt so schnell. Dann schafft ein einziges Band auch vier Öfen.', tipp: 'Lohnt sich ab dem dritten Ofen. Damit das Band voll wird, brauchst du mehrere Greifarme an jedem Haufen.', neu: 'Alle Förderbänder fahren doppelt so schnell' },
  { id: 'platz-1', bei: 'upgrades', spalte: 'sammeln', name: 'Höhere Rungen', preis: 60, spaeter: true, braucht: ['transport-1'], wirkt: { platz: 25 }, hilft: ['tragen'],
    text: 'Die Holme an der Seite sind höher, also passt mehr dazwischen. Das gilt für alle deine Sammelstationen.', neu: 'Jede Sammelstation fasst 25 Träger' },
  { id: 'platz-2', bei: 'upgrades', spalte: 'sammeln', name: 'Eisenrungen', preis: 100, spaeter: true, braucht: ['platz-1'], wirkt: { platz: 50 }, hilft: ['tragen'],
    text: 'Holme aus Eisen halten auch einen großen Stapel. Während du oben baust, arbeitet unten die Fabrik weiter.', neu: 'Jede Sammelstation fasst 50 Träger' },
  { id: 'platz-3', bei: 'upgrades', spalte: 'sammeln', name: 'Trägerlager', preis: 150, spaeter: true, braucht: ['platz-2'], wirkt: { platz: 100 }, hilft: ['tragen'],
    text: 'Ein Stapel, der höher ist als du. 100 Träger reichen für einen ganzen Bauabschnitt.', neu: 'Jede Sammelstation fasst 100 Träger' },
  { id: 'plan-kran', bei: 'upgrades', spalte: 'kran', name: 'Bauplan Kran', preis: 60, spaeter: true, braucht: ['transport-1'], hilft: ['tragen'],
    text: 'Der Bauplan für einen Kran, der Träger bis zu zwei Ebenen hoch hebt. Er braucht unten eine Sammelstation und oben am Steg noch eine. Den Kran selbst kaufst du danach beim Händler für Werkzeuge.', tipp: 'Lohnt sich, sobald die erste Treppe steht.', neu: 'Den Kran gibt es jetzt beim Händler für Werkzeuge' },
  { id: 'kran-2', bei: 'upgrades', spalte: 'kran', name: 'Hoher Mast', preis: 100, spaeter: true, braucht: ['plan-kran'], wirkt: { hebt: 3 }, hilft: ['tragen'],
    text: 'Der Mast wächst, sobald weiter oben eine Sammelstation hängt. Das gilt für alle deine Kräne.', neu: 'Kräne heben 3 Ebenen hoch' },
  { id: 'kran-3', bei: 'upgrades', spalte: 'kran', name: 'Riesenmast', preis: 140, spaeter: true, braucht: ['kran-2'], wirkt: { hebt: 4 }, hilft: ['tragen'],
    text: 'Noch höher trägt ein Mast sich nicht. Weiter oben hängst du den nächsten Kran an den Steg, der dort weiterhebt.', neu: 'Kräne heben 4 Ebenen hoch' },
  { id: 'winde', bei: 'upgrades', spalte: 'kran', name: 'Dampfwinde', preis: 120, spaeter: true, braucht: ['plan-kran'], wirkt: { last: 20 }, hilft: ['tragen'],
    text: 'Eine kräftige Winde mit eigenem Kessel. Sie hebt doppelt so viel auf einmal.', neu: 'Kräne heben 20 Träger auf einmal' },
  { id: 'akkord', bei: 'upgrades', spalte: 'einsetzen', name: 'Im Akkord', preis: 500, ab: 1, spaeter: true, wirkt: { akkord: 5 }, hilft: ['tragen'],
    text: 'Jeder Handgriff sitzt: Halte E gedrückt, und du setzt am Turm einen Träger nach dem anderen ein, bis deine Hände leer sind. Mit Maus und Stift geht es genauso.', tipp: 'Du kannst dabei weiterlaufen und dich umsehen. Eingesetzt wird immer dort, wohin du schaust.', neu: 'E halten setzt Träger ohne Pause ein' },
  { id: 'plan-aufzug', bei: 'upgrades', spalte: 'aufzug', name: 'Bauplan Aufzug', preis: 500, etage: true, spaeter: true, hilft: ['tragen'],
    text: 'Der Bauplan für einen Aufzug mitten im Turm. Oben hält er an einer Hebebühne, die mit dem Turm wächst. Den Aufzug selbst kaufst du danach beim Händler für Werkzeuge.', tipp: 'Sein Platz ist am Boden genau in der Mitte zwischen den vier Pfeilern. Steht dort etwas, stell es woandershin.', neu: 'Den Aufzug gibt es jetzt beim Händler für Werkzeuge. Sein Platz am Boden ist markiert' },
  { id: 'rad-2', bei: 'upgrades', spalte: 'aufzug', name: 'Größeres Zahnrad', preis: 500, etage: true, spaeter: true, braucht: ['plan-aufzug'], wirkt: { rad: 300 }, hilft: ['tragen'],
    text: 'Das Wasserrad im Aufzug dreht sich doppelt so schnell und hebt bis zu 300 Träger in der Minute.', tipp: 'Lohnt sich vor allem weit oben: Bis zur Spitze sind die Träger dann knapp eineinhalb Minuten unterwegs statt fast drei.', neu: 'Das Wasserrad hebt bis zu 300 Träger in der Minute' },
  { id: 'rad-3', bei: 'upgrades', spalte: 'aufzug', name: 'Stahlkette', preis: 1000, etage: true, spaeter: true, braucht: ['rad-2'], wirkt: { rad: 600 }, hilft: ['tragen'],
    text: 'Eine Kette aus bestem Stahl. Damit läuft das Wasserrad noch einmal doppelt so schnell: bis zu 600 Träger in der Minute, und bis zur Spitze brauchen sie nur noch 40 Sekunden.', tipp: 'Mit mehreren Bändern an derselben Sammelstation kommt oben auch alles weiter.', neu: 'Das Wasserrad hebt bis zu 600 Träger in der Minute' },
  // Glück: So oft wird ein Träger beim Polieren zum Glanzstück
  { id: 'glueck-1', bei: 'upgrades', spalte: 'glueck', name: 'Kleeblatt', preis: 1000, polieren: true, spaeter: true, wirkt: { glueck: 0.01 }, hilft: ['walzen'],
    text: 'Ein vierblättriges Kleeblatt, festgeklemmt an der Poliermaschine. Einer von hundert Trägern wird jetzt beim Polieren zum Glanzstück: Er ist golden und bringt beim Einsetzen 30 Geld.', tipp: 'Kommt eins aus dem Walzwerk, funkelt und klingelt es. Auch am Turm bleibt es golden.', neu: 'Einer von 100 Trägern wird golden und bringt 30 Geld' },
  { id: 'glueck-2', bei: 'upgrades', spalte: 'glueck', name: 'Hufeisen', preis: 2000, polieren: true, spaeter: true, braucht: ['glueck-1'], wirkt: { glueck: 0.05 }, hilft: ['walzen'],
    text: 'Eisen, das schon Glück gebracht hat, färbt ab. Fünf von hundert Trägern werden zum Glanzstück.', neu: '5 von 100 Trägern werden zum Glanzstück' },
  { id: 'glueck-3', bei: 'upgrades', spalte: 'glueck', name: 'Glücksmünze', preis: 3000, polieren: true, spaeter: true, braucht: ['glueck-2'], wirkt: { glueck: 0.15 }, hilft: ['walzen'],
    text: 'In die Seine geworfen, wieder herausgeholt, wirkt dreimal so gut. 15 von hundert Trägern werden zum Glanzstück.', tipp: 'Ab hier sind es so viele, dass es nicht mehr jedes Mal funkelt und klingelt.', neu: '15 von 100 Trägern werden zum Glanzstück' },
  { id: 'glueck-4', bei: 'upgrades', spalte: 'mehrglueck', name: 'Marienkäfer', preis: 5000, polieren: true, spaeter: true, braucht: ['glueck-3'], wirkt: { glueck: 0.35 }, hilft: ['walzen'],
    text: 'Er sitzt auf der Bürste und will nicht mehr weg. 35 von hundert Trägern werden zum Glanzstück.', neu: '35 von 100 Trägern werden zum Glanzstück' },
  { id: 'glueck-5', bei: 'upgrades', spalte: 'mehrglueck', name: 'Schornsteinfeger', preis: 8000, polieren: true, spaeter: true, braucht: ['glueck-4'], wirkt: { glueck: 0.65 }, hilft: ['walzen'],
    text: 'Er kommt jeden Morgen vorbei, und alle dürfen einmal an seinen Knopf fassen. 65 von hundert Trägern werden zum Glanzstück.', neu: '65 von 100 Trägern werden zum Glanzstück' },
  { id: 'glueck-6', bei: 'upgrades', spalte: 'mehrglueck', name: 'Goldenes Händchen', preis: 11000, polieren: true, spaeter: true, braucht: ['glueck-5'], wirkt: { glueck: 1 }, hilft: ['walzen'],
    text: 'Das ist kein Glück mehr, das ist Können. Jeder polierte Träger wird zum Glanzstück.', neu: 'Jeder polierte Träger ist jetzt ein Glanzstück' },
  { id: 'lehre-2', bei: 'upgrades', spalte: 'lehre', name: 'Zweiter Lehrplatz', preis: 250, arbeiter: true, wirkt: { lehre: 2 }, hilft: [],
    text: 'Ein zweiter Amboss in der Ausbildung. So lernen zwei Arbeiter gleichzeitig.', neu: 'Zwei Arbeiter lernen gleichzeitig' },
  { id: 'lehre-3', bei: 'upgrades', spalte: 'lehre', name: 'Dritter Lehrplatz', preis: 450, arbeiter: true, braucht: ['lehre-2'], wirkt: { lehre: 3 }, hilft: [],
    text: 'Noch ein Amboss. Mehr passen nicht auf den Platz.', neu: 'Drei Arbeiter lernen gleichzeitig' },
  { id: 'kantine', bei: 'upgrades', spalte: 'lehre', name: 'Kantine', preis: 320, arbeiter: true, wirkt: { ruhe: 10 }, hilft: [],
    text: 'Warmes Essen für alle, direkt auf der Baustelle. Beim echten Turm hat das 1888 auch geholfen. Bis zum nächsten Streik dauert es 10 bis 15 Minuten statt 5 bis 10.', neu: 'Streiks kommen nur noch alle 10 bis 15 Minuten' },
  { id: 'anzeige-1', bei: 'upgrades', spalte: 'anzeige', name: 'Zeitungsanzeige', preis: 1500, arbeiter: true, wirkt: { anzeige: 1 }, hilft: [],
    text: 'Ganz Paris liest, dass du gute Leute suchst. Unter allen, die sich melden, sind mehr als doppelt so viele Mythische, und auch Super und Premium kommen öfter.', tipp: 'Bei den Arbeitern siehst du, wie oft sich wer meldet. Wer nicht warten will, holt sich dort sofort neue Leute.', neu: 'Seltene Leute melden sich öfter' },
  { id: 'anzeige-2', bei: 'upgrades', spalte: 'anzeige', name: 'Ganze Titelseite', preis: 4000, arbeiter: true, braucht: ['anzeige-1'], wirkt: { anzeige: 2 }, hilft: [],
    text: 'Dein Turm auf der ersten Seite, darunter in großen Buchstaben: „Die Besten gesucht!“ Im Schnitt steht dann alle acht Minuten jemand Mythisches vor deinem Stand.', neu: 'Mythische melden sich fast fünfmal so oft wie am Anfang' },
];

export const WARE = Object.fromEntries(ANGEBOT.map((w) => [w.id, w]));

// Diese Verbesserungen gab es bis v0.21.0. Seitdem machen Arbeiter die Maschinen schneller, und wer sie hatte, bekommt das Geld zurück
export const WEGGEFALLEN = { 'wind-1': 90, 'wind-2': 170, 'kuehl-1': 55, 'kuehl-2': 95, 'tempo-1': 45, 'tempo-2': 80, 'transport-2': 80, 'transport-3': 140 };
