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

import { L } from './sprache.js';
import { SELTEN } from './arbeiter.js';

export const HAENDLER = {
  werkzeuge: { name: L('Werkzeuge und Maschinen'), gruss: L('Gutes Werkzeug spart dir Kraft.') },
  arbeiter: { name: L('Arbeiter'), gruss: L('Gute Leute machen jede Maschine schneller.') },
  upgrades: { name: 'Upgrades', gruss: L('Such dir aus, was zu dir passt.') },
};

// Der Techbaum: Seiten mit ihren Spalten
export const SEITEN = {
  hand: { name: L('Handarbeit'), spalten: { ofen: L('Ofen'), walze: L('Walze') } },
  fabrik: { name: L('Fabrik'), spalten: { hitze: L('Ofen'), giessen: L('Gießen'), maschinen: L('Maschinen'), transport: L('Transport') } },
  turm: { name: L('Baustelle'), spalten: { sammeln: L('Sammelstation'), kran: L('Kran'), einsetzen: L('Einsetzen'), aufzug: L('Aufzug') } },
  glueck: { name: L('Glück'), spalten: { glueck: L('Kleines Glück'), mehrglueck: L('Großes Glück') } },
  leute: { name: L('Arbeiter'), spalten: { lehre: L('Ausbildung'), anzeige: L('Zeitung') } },
};

// Der Weg vom Erz zum Turm. Die Erklärung zeigt, wo ein Kauf hilft.
export const SCHRITTE = { losschlagen: L('Losschlagen'), holen: L('Holen'), schmelzen: L('Schmelzen'), giessen: L('Gießen'), abkuehlen: L('Abkühlen'), walzen: L('Walzen'), tragen: L('Tragen') };

// So heißen die Werte in der Erklärung: Name, Einheit und, falls dort etwas anderes stehen soll als die Zahl selbst, was
export const WERTE = {
  schlaege: [L('Schläge für 1 kg'), ''],
  hol: [L('Erz oder Kohle je Gang'), 'kg'],
  ofen: [L('Blöcke je Schmelze'), ''],
  schmelzen: [L('Dauer einer Schmelze'), 's'],
  lager: [L('Vorrat je Sorte im Ofen'), 'kg'],
  walze: [L('Blöcke auf einmal walzen'), ''],
  platz: [L('Träger je Sammelstation'), ''],
  band: [L('Bandstücke je Sekunde'), ''],
  hebt: [L('Ebenen nach oben'), ''],
  last: [L('Träger auf einmal heben'), ''],
  akkord: [L('Träger je Sekunde beim Halten'), ''],
  rad: [L('Träger je Minute im Aufzug'), ''],
  lehre: [L('Lehrplätze'), ''],
  glueck: [L('Glanzstücke unter 100 Trägern'), '', (n) => Math.round(n * 100)],
  ruhe: [L('Ruhe bis zum nächsten Streik, mindestens'), 'min'],
  anzeige: [L('Mythische unter 100 Leuten'), '', (n) => SELTEN.mythisch.chance[n]],
};

export const ANGEBOT = [
  // Händler für Werkzeuge und Maschinen: erst zum Losschlagen, dann zum Tragen
  { id: 'schlag-2', bei: 'werkzeuge', name: L('Fäustel'), preis: 3, wirkt: { schlaege: 5 }, hilft: ['losschlagen'],
    text: L('Viel schwerer als dein alter Hammer. Erz und Kohle brechen doppelt so schnell los.'), neu: L('5 Schläge für 1 kg statt 10') },
  { id: 'schlag-3', bei: 'werkzeuge', name: L('Spitzhacke'), preis: 10, braucht: ['schlag-2'], wirkt: { schlaege: 3 }, hilft: ['losschlagen'],
    text: L('Die Spitze dringt tief ein und hebelt größere Brocken heraus.'), neu: L('3 Schläge für 1 kg statt 5') },
  { id: 'schlag-4', bei: 'werkzeuge', name: L('Stahlhacke'), preis: 18, braucht: ['schlag-3'], wirkt: { schlaege: 2 }, hilft: ['losschlagen'],
    text: L('Aus hartem Stahl. Zwei Schläge, und ein ganzes Kilo liegt da.'), neu: L('2 Schläge für 1 kg statt 3') },
  { id: 'schlag-5', bei: 'werkzeuge', name: L('Druckluftbohrer'), preis: 26, braucht: ['schlag-4'], wirkt: { schlaege: 1 }, hilft: ['losschlagen'],
    text: L('Das Neueste aus dem Tunnelbau. Jeder Stoß bricht ein ganzes Kilo los.'), neu: L('Jeder Stoß bricht 1 kg los') },
  { id: 'trag-2', bei: 'werkzeuge', name: L('Korb'), preis: 9, wirkt: { hol: 2 }, hilft: ['holen'],
    text: L('Du trägst 2 kg auf einmal und läufst nur halb so oft zum Ofen. Was zu viel ist, wartet dort im Kasten.'), neu: L('Du trägst 2 kg auf einmal') },
  { id: 'trag-3', bei: 'werkzeuge', name: L('Eimer'), preis: 20, braucht: ['trag-2'], wirkt: { hol: 3 }, hilft: ['holen'],
    text: L('Fasst 3 kg. Ein Gang zu jedem Haufen reicht dann für drei Träger.'), tipp: L('Du kannst auch losgehen, wenn er noch nicht voll ist.'), neu: L('Du trägst 3 kg auf einmal') },
  { id: 'trag-4', bei: 'werkzeuge', name: L('Schubkarre'), preis: 32, braucht: ['trag-3'], wirkt: { hol: 5 }, hilft: ['holen'],
    text: L('5 kg auf einmal, und du musst sie nicht mehr tragen, nur noch schieben.'), neu: L('Du holst 5 kg auf einmal') },
  { id: 'form', bei: 'werkzeuge', name: L('Weitere Form'), preis: [15, 22, 28, 36, 42, 50, 58, 66, 74, 82, 90, 98, 106, 114, 122, 130, 138, 146, 154, 162, 170, 178, 186], anfangs: 5, mitPfeiler: [12, 18], hoechstens: 24, bringt: 'form', hilft: ['giessen', 'abkuehlen'],
    text: L('In jeder Form kühlt ein Block ab. Mit mehr Formen kühlen mehr Blöcke gleichzeitig, und du wartest weniger.'), tipp: L('Du stellst sie selbst hin und kannst sie jederzeit umstellen.') },
  { id: 'ruehrmaschine', bei: 'werkzeuge', name: L('Rührmaschine'), preis: 65, hoechstens: 1, spaeter: true, braucht: ['plan-ruehren'], bringt: 'ruehrmaschine', hilft: ['schmelzen'],
    text: L('Startet den Ofen von allein, sobald Erz und Kohle darin liegen.'), tipp: L('Sie rastet vorn am Ofen ein und zieht mit ihm um.') },
  { id: 'walzmotor', bei: 'werkzeuge', name: L('Walzmotor'), preis: 80, hoechstens: 1, spaeter: true, braucht: ['plan-walzen'], bringt: 'walzmotor', hilft: ['walzen'],
    text: L('Walzt alles, was auf dem Tisch liegt. Du legst die Blöcke nur noch hin und musst nicht mehr halten.'), tipp: L('Er rastet hinten auf dem Walzwerk ein und zieht mit ihm um.') },
  { id: 'noch-ein-ofen', bei: 'werkzeuge', name: L('Weiterer Ofen'), preis: [500, 900, 1400], ab: 1, mitPfeiler: [1, 2], hoechstens: 4, spaeter: true, bringt: 'ofen', hilft: ['schmelzen'],
    text: L('Ein ganzer Ofen mit eigenem Vorrat. Die Rührmaschine ist schon eingebaut, er startet also von allein. Alles, was du am Ofen verbessert hast, kann er auch.'), tipp: L('Er steht nur auf dem ersten Bauplatz. Erz und Kohle dürfen zusammen auf einem Band fahren: Führ es an allen Öfen vorbei und zweig an jedem einmal ab. Die Haufen kannst du mit Taste Q dichter zusammenstellen.'), neu: L('Erz und Kohle dürfen auf dasselbe Band. Jeder Ofen nimmt sich, was er braucht') },
  { id: 'noch-ein-walzwerk', bei: 'werkzeuge', name: L('Weiteres Walzwerk'), preis: [400, 700, 1000], ab: 1, mitPfeiler: [1, 2], hoechstens: 4, spaeter: true, bringt: 'walzwerk', hilft: ['walzen'],
    text: L('Noch ein Walzwerk mit eigenem Tisch. Der Walzmotor ist schon eingebaut. Alles, was du an der Walze verbessert hast, kann es auch.'), tipp: L('Lohnt sich, sobald sich vor der ersten Walze die Blöcke stauen. Es darf überall stehen, auch auf der anderen Seite.') },
  { id: 'poliermaschine', bei: 'werkzeuge', name: L('Poliermaschine'), preis: 1000, hoechstens: 4, spaeter: true, zaehlt: 'polierer', jeWerk: 'walzwerk', hilft: ['walzen'],
    text: L('Bürsten aus Filz am Ausgang des Walzwerks. Jeder Träger, der dort herauskommt, ist blank poliert und bringt beim Einsetzen 2 Geld statt 1. Es ist egal, ob du ihn einsetzt oder ein Monteur.'), tipp: L('Sie sitzt gleich am Walzwerk und zieht mit ihm um. An Bändern und Greifarmen musst du nichts ändern.'), neu: L('Polierte Träger bringen beim Einsetzen 2 Geld') },
  { id: 'greifarm', bei: 'werkzeuge', name: L('Greifarm'), preis: 28, teurer: 4, mitPfeiler: [12, 20], hoechstens: 30, spaeter: true, braucht: ['transport-1'], bringt: 'greifarm', hilft: ['losschlagen', 'holen', 'tragen'],
    text: L('Schlägt Erz oder Kohle selbst los und hebt sie auf ein Förderband, genauso Blöcke und Träger. Er reicht rundum und leert alle Formen in seinem Kreis der Reihe nach. Fangen mehrere Bänder bei ihm an, belädt er sie abwechselnd. Aus jedem Walzwerk nimmt nur einer.'), tipp: L('Beim Hinstellen siehst du den Kreis am Boden. Stell ihn zwischen zwei Formen, dann bedient er gleich beide. Das Band ziehst du danach mit Taste B bis zum Ziel.') },
  { id: 'sammel', bei: 'werkzeuge', name: L('Sammelstation'), preis: 25, teurer: 5, hoechstens: 30, spaeter: true, braucht: ['transport-1'], bringt: 'sammel', hilft: ['tragen'],
    text: L('Ein Zwischenlager für Träger. Förderbänder und Greifarme füllen es auf, und du nimmst dir dort, was du am Turm brauchst. Ist es voll, hält das Band an.'), tipp: L('Stell sie nah an den Turm oder mitten zwischen die vier Füße. Mit einem Kran kannst du sie auch oben an einen Steg hängen.') },
  { id: 'kran', bei: 'werkzeuge', name: L('Kran'), preis: 90, teurer: 20, mitPfeiler: [3, 4, 8, 8, 8], hoechstens: 16, spaeter: true, braucht: ['plan-kran'], bringt: 'kran', hilft: ['tragen'],
    text: L('Hebt Träger von einer Sammelstation zu einer anderen, die höher am Turm hängt. Oben nimmst du sie dir und läufst nicht mehr jedes Mal hinunter.'), tipp: L('Stell ihn außen an einen Pfeiler, neben eine Sammelstation. Dann häng eine zweite darüber an den Steg: hinaufgehen, Taste Q.') },
  { id: 'aufzug', bei: 'werkzeuge', name: L('Aufzug'), preis: 1000, etage: true, spaeter: true, braucht: ['plan-aufzug'], platz: true, hilft: ['tragen'],
    text: L('Deine eigene Kabine in der Mitte des Turms, vom Boden zur ersten Etage und weiter zur Hebebühne. Die Bühne steigt von selbst mit dem Turm und verbindet oben alle vier Pfeiler. Hinter der Kabine hebt ein Wasserrad deine Träger hinauf, immer fünf an einem Haken und bis zu 150 in der Minute.'), tipp: L('Stell dich vor die Tür, dann kommt die Kabine. Auf der Etage ziehst du Förderbänder von den Sammelstationen am Steg zum Wasserrad, auf der Bühne von dort weiter: Taste B.'), neu: L('Der Aufzug steht in der Mitte zwischen den vier Pfeilern. Die Hebebühne kommt dazu, sobald alle vier zwei Ebenen über der ersten Etage sind, also auf Ebene\u00a010') },

  // Händler für Upgrades: der Techbaum
  { id: 'ofen-2', bei: 'upgrades', spalte: 'ofen', name: L('Größerer Ofen'), preis: 20, wirkt: { ofen: 2, schmelzen: 6.5 }, hilft: ['schmelzen', 'giessen'],
    text: L('Der Ofen schmilzt zwei Blöcke auf einmal und braucht dafür nur wenig länger. Auch die Kelle wird größer und füllt zwei Formen.'), tipp: L('Lohnt sich, sobald du eine zweite Form hast.'), neu: L('Schmilzt und gießt 2 Blöcke auf einmal') },
  { id: 'ofen-3', bei: 'upgrades', spalte: 'ofen', name: L('Zweiter Schornstein'), preis: 28, braucht: ['ofen-2'], wirkt: { ofen: 3, schmelzen: 8 }, hilft: ['schmelzen', 'giessen'],
    text: L('Mehr Zug, mehr Hitze: drei Blöcke in einer Schmelze und in einer Kelle.'), tipp: L('Lohnt sich ab drei Formen.'), neu: L('Schmilzt und gießt 3 Blöcke auf einmal') },
  { id: 'ofen-4', bei: 'upgrades', spalte: 'ofen', name: L('Großer Blasebalg'), preis: 36, braucht: ['ofen-3'], wirkt: { ofen: 4, schmelzen: 9 }, hilft: ['schmelzen', 'giessen'],
    text: L('Bläst kräftig Luft ins Feuer. Der Ofen schafft vier Blöcke auf einmal, die Kelle auch.'), tipp: L('Lohnt sich ab vier Formen.'), neu: L('Schmilzt und gießt 4 Blöcke auf einmal') },
  { id: 'ofen-5', bei: 'upgrades', spalte: 'ofen', name: L('Riesenofen'), preis: 42, braucht: ['ofen-4'], wirkt: { ofen: 5, schmelzen: 10 }, hilft: ['schmelzen', 'giessen'],
    text: L('So groß, wie ein Ofen ohne Gießrinne werden kann: fünf Blöcke in einer Schmelze und in einer Kelle.'), tipp: L('Lohnt sich ab fünf Formen.'), neu: L('Schmilzt und gießt 5 Blöcke auf einmal') },
  { id: 'walze-2', bei: 'upgrades', spalte: 'walze', name: L('Breitere Walze'), preis: 22, wirkt: { walze: 2 }, hilft: ['walzen'],
    text: L('Zwei Blöcke gehen nebeneinander durch, in der gleichen Zeit. Auch zwei fertige Träger haben auf dem Tisch Platz.'), tipp: L('Wie viele Träger du auf einmal wegträgst, bestimmt deine Stärke.'), neu: L('Walzt 2 Blöcke auf einmal') },
  { id: 'walze-3', bei: 'upgrades', spalte: 'walze', name: L('Stärkeres Gestell'), preis: 30, braucht: ['walze-2'], wirkt: { walze: 3 }, hilft: ['walzen'],
    text: L('Hält mehr Druck aus: drei Blöcke gehen auf einmal durch.'), tipp: L('Wie viele Träger du auf einmal wegträgst, bestimmt deine Stärke.'), neu: L('Walzt 3 Blöcke auf einmal') },
  { id: 'walze-4', bei: 'upgrades', spalte: 'walze', name: L('Schwungrad'), preis: 40, braucht: ['walze-3'], wirkt: { walze: 4 }, hilft: ['walzen'],
    text: L('Einmal in Fahrt, zieht es vier Blöcke auf einmal durch, ohne dass du länger kurbelst.'), tipp: L('Wie viele Träger du auf einmal wegträgst, bestimmt deine Stärke.'), neu: L('Walzt 4 Blöcke auf einmal') },
  { id: 'walze-5', bei: 'upgrades', spalte: 'walze', name: L('Große Walzstraße'), preis: 65, braucht: ['walze-4'], wirkt: { walze: 5 }, hilft: ['walzen'],
    text: L('Fünf Blöcke auf einmal. Mehr geht von Hand nicht.'), tipp: L('Liegen zum ersten Mal 5 fertige Träger auf dem Tisch, darfst du automatisieren.'), neu: L('Walzt 5 Blöcke auf einmal') },
  { id: 'lager-1', bei: 'upgrades', spalte: 'hitze', name: L('Vorratskasten'), preis: 35, spaeter: true, wirkt: { lager: 30 }, hilft: ['holen', 'schmelzen'],
    text: L('Ein höherer Kasten auf dem Ofen. Greifarme und Bänder füllen ihn weiter auf, bis 30 kg Erz und 30 kg Kohle darin liegen.'), tipp: L('Läuft der Ofen trotzdem leer, kommt zu wenig an: Stell einen zweiten Greifarm an den Haufen.'), neu: L('Der Ofen fasst 30 kg Erz und 30 kg Kohle') },
  { id: 'lager-2', bei: 'upgrades', spalte: 'hitze', name: L('Vorratsbunker'), preis: 110, spaeter: true, braucht: ['lager-1'], wirkt: { lager: 100 }, hilft: ['holen', 'schmelzen'],
    text: L('Ein großer Bunker mit Eisenbändern. 100 kg von jeder Sorte reichen für 100 Träger.'), neu: L('Der Ofen fasst 100 kg Erz und 100 kg Kohle') },
  { id: 'rinne', bei: 'upgrades', spalte: 'giessen', name: L('Gießrinne'), preis: 70, spaeter: true, braucht: ['transport-1'], hilft: ['giessen'],
    text: L('Das flüssige Eisen läuft von allein in die Formen. Leg sie mit Taste B vom Ofen dicht an den Formen vorbei. Von jedem Stück kannst du abzweigen, so läuft sie in mehrere Richtungen. Jedes Stück kostet 2 Geld, beim Aufheben bekommst du es zurück.'), tipp: L('Zum Abzweigen klickst du beim Legen auf eine Stelle der Rinne und führst sie von dort weiter.'), neu: L('Taste B: Wähle Gießrinne und fang vorn am Ofen an') },
  { id: 'ofen-6', bei: 'upgrades', spalte: 'giessen', name: L('Hochofen'), preis: 220, spaeter: true, braucht: ['rinne', 'ofen-5'], wirkt: { ofen: 8, schmelzen: 13.3 }, hilft: ['schmelzen', 'giessen'],
    text: L('Acht Blöcke in einer Schmelze. Das schafft nur die Gießrinne weg, in die Kelle passt nicht mehr als bisher.'), tipp: L('Lohnt sich ab acht Formen an der Rinne.'), neu: L('Schmilzt 8 Blöcke auf einmal') },
  { id: 'plan-ruehren', bei: 'upgrades', spalte: 'maschinen', name: L('Bauplan Rührmaschine'), preis: 60, spaeter: true, hilft: ['schmelzen'],
    text: L('Der Bauplan für eine Maschine, die den Ofen von allein startet. Die Maschine selbst kaufst du danach beim Händler für Werkzeuge.'), neu: L('Die Maschine gibt es jetzt beim Händler für Werkzeuge') },
  { id: 'plan-walzen', bei: 'upgrades', spalte: 'maschinen', name: L('Bauplan Walzmotor'), preis: 80, spaeter: true, braucht: ['plan-ruehren'], hilft: ['walzen'],
    text: L('Der Bauplan für eine Maschine, die ohne dich walzt. Die Maschine selbst kaufst du danach beim Händler für Werkzeuge.'), neu: L('Die Maschine gibt es jetzt beim Händler für Werkzeuge') },
  { id: 'transport-1', bei: 'upgrades', spalte: 'transport', name: L('Förderband'), preis: 30, spaeter: true, hilft: ['holen', 'tragen'],
    text: L('Was auf dem Band liegt, fährt von allein zur nächsten Station. Du legst es mit Taste B, Stück für Stück oder in einem Zug. Zum Abzweigen drückst du B und klickst mitten auf ein Band, das schon liegt. Von dort legst du in eine andere Richtung weiter. Liegt ein Band im Weg, zieh einfach darüber hinweg, dann entsteht eine Brücke. Jedes Stück kostet 1 Geld, beim Aufheben bekommst du es zurück.'), tipp: L('Damit etwas auf das Band kommt, brauchst du am Anfang einen Greifarm.'), neu: L('Band ziehen mit Taste B. Greifarme und Sammelstationen gibt es jetzt beim Händler für Werkzeuge') },
  { id: 'band-1', bei: 'upgrades', spalte: 'transport', name: L('Flotte Bänder'), preis: 100, spaeter: true, braucht: ['transport-1'], wirkt: { band: 4 }, hilft: ['holen', 'tragen'],
    text: L('Alle deine Förderbänder fahren fast doppelt so schnell. So passt auch mehr darüber.'), neu: L('Alle Förderbänder fahren schneller') },
  { id: 'band-2', bei: 'upgrades', spalte: 'transport', name: L('Dampfantrieb'), preis: 400, ab: 1, spaeter: true, braucht: ['band-1'], wirkt: { band: 8 }, hilft: ['holen', 'tragen'],
    text: L('Eine Dampfmaschine zieht alle deine Förderbänder, noch einmal doppelt so schnell. Dann schafft ein einziges Band auch vier Öfen.'), tipp: L('Lohnt sich ab dem dritten Ofen. Damit das Band voll wird, brauchst du mehrere Greifarme an jedem Haufen.'), neu: L('Alle Förderbänder fahren doppelt so schnell') },
  { id: 'platz-1', bei: 'upgrades', spalte: 'sammeln', name: L('Höhere Rungen'), preis: 60, spaeter: true, braucht: ['transport-1'], wirkt: { platz: 25 }, hilft: ['tragen'],
    text: L('Die Holme an der Seite sind höher, also passt mehr dazwischen. Das gilt für alle deine Sammelstationen.'), neu: L('Jede Sammelstation fasst 25 Träger') },
  { id: 'platz-2', bei: 'upgrades', spalte: 'sammeln', name: L('Eisenrungen'), preis: 100, spaeter: true, braucht: ['platz-1'], wirkt: { platz: 50 }, hilft: ['tragen'],
    text: L('Holme aus Eisen halten auch einen großen Stapel. Während du oben baust, arbeitet unten die Fabrik weiter.'), neu: L('Jede Sammelstation fasst 50 Träger') },
  { id: 'platz-3', bei: 'upgrades', spalte: 'sammeln', name: L('Trägerlager'), preis: 150, spaeter: true, braucht: ['platz-2'], wirkt: { platz: 100 }, hilft: ['tragen'],
    text: L('Ein Stapel, der höher ist als du. 100 Träger reichen für einen ganzen Bauabschnitt.'), neu: L('Jede Sammelstation fasst 100 Träger') },
  { id: 'plan-kran', bei: 'upgrades', spalte: 'kran', name: L('Bauplan Kran'), preis: 60, spaeter: true, braucht: ['transport-1'], hilft: ['tragen'],
    text: L('Der Bauplan für einen Kran, der Träger bis zu zwei Ebenen hoch hebt. Er braucht unten eine Sammelstation und oben am Steg noch eine. Den Kran selbst kaufst du danach beim Händler für Werkzeuge.'), tipp: L('Lohnt sich, sobald die erste Treppe steht.'), neu: L('Den Kran gibt es jetzt beim Händler für Werkzeuge') },
  { id: 'kran-2', bei: 'upgrades', spalte: 'kran', name: L('Hoher Mast'), preis: 100, spaeter: true, braucht: ['plan-kran'], wirkt: { hebt: 3 }, hilft: ['tragen'],
    text: L('Der Mast wächst, sobald weiter oben eine Sammelstation hängt. Das gilt für alle deine Kräne.'), neu: L('Kräne heben 3 Ebenen hoch') },
  { id: 'kran-3', bei: 'upgrades', spalte: 'kran', name: L('Riesenmast'), preis: 140, spaeter: true, braucht: ['kran-2'], wirkt: { hebt: 4 }, hilft: ['tragen'],
    text: L('Noch höher trägt ein Mast sich nicht. Weiter oben hängst du den nächsten Kran an den Steg, der dort weiterhebt.'), neu: L('Kräne heben 4 Ebenen hoch') },
  { id: 'winde', bei: 'upgrades', spalte: 'kran', name: L('Dampfwinde'), preis: 120, spaeter: true, braucht: ['plan-kran'], wirkt: { last: 20 }, hilft: ['tragen'],
    text: L('Eine kräftige Winde mit eigenem Kessel. Sie hebt doppelt so viel auf einmal.'), neu: L('Kräne heben 20 Träger auf einmal') },
  { id: 'akkord', bei: 'upgrades', spalte: 'einsetzen', name: L('Im Akkord'), preis: 500, ab: 1, spaeter: true, wirkt: { akkord: 5 }, hilft: ['tragen'],
    text: L('Jeder Handgriff sitzt: Halte E gedrückt, und du setzt am Turm einen Träger nach dem anderen ein, bis deine Hände leer sind. Mit Maus und Stift geht es genauso.'), tipp: L('Du kannst dabei weiterlaufen und dich umsehen. Eingesetzt wird immer dort, wohin du schaust.'), neu: L('E halten setzt Träger ohne Pause ein') },
  { id: 'plan-aufzug', bei: 'upgrades', spalte: 'aufzug', name: L('Bauplan Aufzug'), preis: 500, etage: true, spaeter: true, hilft: ['tragen'],
    text: L('Der Bauplan für einen Aufzug mitten im Turm. Oben hält er an einer Hebebühne, die mit dem Turm wächst. Den Aufzug selbst kaufst du danach beim Händler für Werkzeuge.'), tipp: L('Sein Platz ist am Boden genau in der Mitte zwischen den vier Pfeilern. Steht dort etwas, stell es woandershin.'), neu: L('Den Aufzug gibt es jetzt beim Händler für Werkzeuge. Sein Platz am Boden ist markiert') },
  { id: 'rad-2', bei: 'upgrades', spalte: 'aufzug', name: L('Größeres Zahnrad'), preis: 500, etage: true, spaeter: true, braucht: ['plan-aufzug'], wirkt: { rad: 300 }, hilft: ['tragen'],
    text: L('Das Wasserrad im Aufzug dreht sich doppelt so schnell und hebt bis zu 300 Träger in der Minute.'), tipp: L('Lohnt sich vor allem weit oben: Bis zur Spitze sind die Träger dann knapp eineinhalb Minuten unterwegs statt fast drei.'), neu: L('Das Wasserrad hebt bis zu 300 Träger in der Minute') },
  { id: 'rad-3', bei: 'upgrades', spalte: 'aufzug', name: L('Stahlkette'), preis: 1000, etage: true, spaeter: true, braucht: ['rad-2'], wirkt: { rad: 600 }, hilft: ['tragen'],
    text: L('Eine Kette aus bestem Stahl. Damit läuft das Wasserrad noch einmal doppelt so schnell: bis zu 600 Träger in der Minute, und bis zur Spitze brauchen sie nur noch 40 Sekunden.'), tipp: L('Mit mehreren Bändern an derselben Sammelstation kommt oben auch alles weiter.'), neu: L('Das Wasserrad hebt bis zu 600 Träger in der Minute') },
  // Glück: So oft wird ein Träger beim Polieren zum Glanzstück
  { id: 'glueck-1', bei: 'upgrades', spalte: 'glueck', name: L('Kleeblatt'), preis: 1000, polieren: true, spaeter: true, wirkt: { glueck: 0.01 }, hilft: ['walzen'],
    text: L('Ein vierblättriges Kleeblatt, festgeklemmt an der Poliermaschine. Einer von hundert Trägern wird jetzt beim Polieren zum Glanzstück: Er ist golden und bringt beim Einsetzen 30 Geld.'), tipp: L('Kommt eins aus dem Walzwerk, funkelt und klingelt es. Auch am Turm bleibt es golden.'), neu: L('Einer von 100 Trägern wird golden und bringt 30 Geld') },
  { id: 'glueck-2', bei: 'upgrades', spalte: 'glueck', name: L('Hufeisen'), preis: 2000, polieren: true, spaeter: true, braucht: ['glueck-1'], wirkt: { glueck: 0.05 }, hilft: ['walzen'],
    text: L('Eisen, das schon Glück gebracht hat, färbt ab. Fünf von hundert Trägern werden zum Glanzstück.'), neu: L('5 von 100 Trägern werden zum Glanzstück') },
  { id: 'glueck-3', bei: 'upgrades', spalte: 'glueck', name: L('Glücksmünze'), preis: 3000, polieren: true, spaeter: true, braucht: ['glueck-2'], wirkt: { glueck: 0.15 }, hilft: ['walzen'],
    text: L('In die Seine geworfen, wieder herausgeholt, wirkt dreimal so gut. 15 von hundert Trägern werden zum Glanzstück.'), tipp: L('Ab hier sind es so viele, dass es nicht mehr jedes Mal funkelt und klingelt.'), neu: L('15 von 100 Trägern werden zum Glanzstück') },
  { id: 'glueck-4', bei: 'upgrades', spalte: 'mehrglueck', name: L('Marienkäfer'), preis: 5000, polieren: true, spaeter: true, braucht: ['glueck-3'], wirkt: { glueck: 0.35 }, hilft: ['walzen'],
    text: L('Er sitzt auf der Bürste und will nicht mehr weg. 35 von hundert Trägern werden zum Glanzstück.'), neu: L('35 von 100 Trägern werden zum Glanzstück') },
  { id: 'glueck-5', bei: 'upgrades', spalte: 'mehrglueck', name: L('Schornsteinfeger'), preis: 8000, polieren: true, spaeter: true, braucht: ['glueck-4'], wirkt: { glueck: 0.65 }, hilft: ['walzen'],
    text: L('Er kommt jeden Morgen vorbei, und alle dürfen einmal an seinen Knopf fassen. 65 von hundert Trägern werden zum Glanzstück.'), neu: L('65 von 100 Trägern werden zum Glanzstück') },
  { id: 'glueck-6', bei: 'upgrades', spalte: 'mehrglueck', name: L('Goldenes Händchen'), preis: 11000, polieren: true, spaeter: true, braucht: ['glueck-5'], wirkt: { glueck: 1 }, hilft: ['walzen'],
    text: L('Das ist kein Glück mehr, das ist Können. Jeder polierte Träger wird zum Glanzstück.'), neu: L('Jeder polierte Träger ist jetzt ein Glanzstück') },
  { id: 'lehre-2', bei: 'upgrades', spalte: 'lehre', name: L('Zweiter Lehrplatz'), preis: 250, arbeiter: true, wirkt: { lehre: 2 }, hilft: [],
    text: L('Ein zweiter Amboss in der Ausbildung. So lernen zwei Arbeiter gleichzeitig.'), neu: L('Zwei Arbeiter lernen gleichzeitig') },
  { id: 'lehre-3', bei: 'upgrades', spalte: 'lehre', name: L('Dritter Lehrplatz'), preis: 450, arbeiter: true, braucht: ['lehre-2'], wirkt: { lehre: 3 }, hilft: [],
    text: L('Noch ein Amboss. Mehr passen nicht auf den Platz.'), neu: L('Drei Arbeiter lernen gleichzeitig') },
  { id: 'kantine', bei: 'upgrades', spalte: 'lehre', name: L('Kantine'), preis: 320, arbeiter: true, wirkt: { ruhe: 10 }, hilft: [],
    text: L('Warmes Essen für alle, direkt auf der Baustelle. Beim echten Turm hat das 1888 auch geholfen. Bis zum nächsten Streik dauert es 10 bis 15 Minuten statt 5 bis 10.'), neu: L('Streiks kommen nur noch alle 10 bis 15 Minuten') },
  { id: 'anzeige-1', bei: 'upgrades', spalte: 'anzeige', name: L('Zeitungsanzeige'), preis: 1500, arbeiter: true, wirkt: { anzeige: 1 }, hilft: [],
    text: L('Ganz Paris liest, dass du gute Leute suchst. Unter allen, die sich melden, sind mehr als doppelt so viele Mythische, und auch Super und Premium kommen öfter.'), tipp: L('Bei den Arbeitern siehst du, wie oft sich wer meldet. Wer nicht warten will, holt sich dort sofort neue Leute.'), neu: L('Seltene Leute melden sich öfter') },
  { id: 'anzeige-2', bei: 'upgrades', spalte: 'anzeige', name: L('Ganze Titelseite'), preis: 4000, arbeiter: true, braucht: ['anzeige-1'], wirkt: { anzeige: 2 }, hilft: [],
    text: L('Dein Turm auf der ersten Seite, darunter in großen Buchstaben: „Die Besten gesucht!“ Im Schnitt steht dann alle acht Minuten jemand Mythisches vor deinem Stand.'), neu: L('Mythische melden sich fast fünfmal so oft wie am Anfang') },
];

export const WARE = Object.fromEntries(ANGEBOT.map((w) => [w.id, w]));

// Diese Verbesserungen gab es bis v0.21.0. Seitdem machen Arbeiter die Maschinen schneller, und wer sie hatte, bekommt das Geld zurück
export const WEGGEFALLEN = { 'wind-1': 90, 'wind-2': 170, 'kuehl-1': 55, 'kuehl-2': 95, 'tempo-1': 45, 'tempo-2': 80, 'transport-2': 80, 'transport-3': 140 };
