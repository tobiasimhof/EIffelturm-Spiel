// Die Geschichte des Spiels: Anfang, Ende und Abspann. Nur Texte und Zeiten. Was man dabei sieht, steht in welt3d/film.js.
//
// Roter Faden ist „Nummer 73“: Am Turm stehen 72 Namen, aber kein einziger Arbeiter.

import { STUECKE } from './musik.js';

// Die 72 Namen am Turm, je Seite in der Reihenfolge des Originals und ohne Akzente, so wie sie dort stehen.
// vorn: Richtung Marsfeld, links: Grenelle, hinten: Trocadéro, rechts: La Bourdonnais
export const NAMEN = {
  vorn: ['Cauchy', 'Belgrand', 'Regnault', 'Fresnel', 'De Prony', 'Vicat', 'Ebelmen', 'Coulomb', 'Poinsot', 'Foucault', 'Delaunay', 'Morin', 'Hauy', 'Combes', 'Thenard', 'Arago', 'Poisson', 'Monge'],
  links: ['Jamin', 'Gay-Lussac', 'Fizeau', 'Schneider', 'Le Chatelier', 'Berthier', 'Barral', 'De Dion', 'Gouin', 'Jousselin', 'Broca', 'Becquerel', 'Coriolis', 'Cail', 'Triger', 'Giffard', 'Perrier', 'Sturm'],
  hinten: ['Seguin', 'Lalande', 'Tresca', 'Poncelet', 'Bresse', 'Lagrange', 'Belanger', 'Cuvier', 'Laplace', 'Dulong', 'Chasles', 'Lavoisier', 'Ampere', 'Chevreul', 'Flachat', 'Navier', 'Legendre', 'Chaptal'],
  rechts: ['Petiet', 'Daguerre', 'Wurtz', 'Le Verrier', 'Perdonnet', 'Delambre', 'Malus', 'Breguet', 'Polonceau', 'Dumas', 'Clapeyron', 'Borda', 'Fourier', 'Bichat', 'Sauvage', 'Pelouze', 'Carnot', 'Lame'],
};

// Ein Film besteht aus Bildern, jedes dauert so viele Sekunden. text: [von, bis, Satz, wer ihn sagt]. ort: steht kurz groß im Bild
export const FILME = {
  anfang: [
    { id: 'flug', dauer: 9.5, text: [[0.9, 4.7, 'Paris, 1887. In zwei Jahren ist hier Weltausstellung.'], [5.1, 9.2, 'Du bist extra vom Land angereist. Leider jetzt schon.']] },
    { id: 'anstehen', dauer: 7, text: [[0.6, 3.8, 'Da ist eine Schlange, also stellst du dich an.'], [4.3, 6.8, 'Es ist die falsche.']] },
    { id: 'nummer', dauer: 12, text: [[0.7, 4.1, 'Der Nächste! Du bist Nummer 73.', 'Vorarbeiter'], [4.5, 7.3, 'Ich wollte eigentlich zur Weltausstellung.', 'Du'], [7.7, 11.8, 'Die muss erst gebaut werden. Da drüben liegt das Erz.', 'Vorarbeiter']] },
    { id: 'erz', dauer: 4.5, text: [[0.4, 3.9, 'Nach deinem Namen hat er nicht gefragt.']] },
  ],
  ende: [
    { id: 'fahne', dauer: 14, text: [[1.2, 6.2, 'Zwei Jahre Arbeit und 18.038 Träger später weht oben die Fahne.'], [7.2, 10.4, 'Dann kommt die Sonne heraus.']] },
    { id: 'london', dauer: 7, ort: 'London', text: [[1.9, 4, 'Was blitzt denn da hinten?', 'Die Dame'], [4.2, 6.8, 'Das Wetter kann es nicht sein.', 'Der Herr']] },
    { id: 'alpen', dauer: 7, ort: 'In den Alpen', text: [[2.6, 6.6, 'Berta, du passt so lange auf die Berge auf.', 'Die Hirtin']] },
    { id: 'pisa', dauer: 7.5, ort: 'Pisa', text: [[0.8, 2.9, 'Und jetzt bitte stillhalten!', 'Der Fotograf'], [3.3, 6, 'Geht nicht, da hinten blitzt was!', 'Der Herr mit Hut']] },
    { id: 'newyork', dauer: 7.8, ort: 'New York', text: [[1.7, 4.2, 'Extrablatt! In Paris blitzt es!', 'Der Zeitungsjunge'], [4.5, 7.6, 'Ja, das sieht man bis New York. Bitte nicht nachrechnen.']] },
    { id: 'schlange', dauer: 19, ort: 'Paris, ein paar Wochen später', text: [[1.6, 4.4, 'Der Nächste! Du bist Nummer 74.', 'Vorarbeiter'], [4.8, 7.8, 'Wir wollten eigentlich zur Weltausstellung.', 'Die Dame aus London'], [8.2, 11.6, 'Das sagen alle. Der nächste Turm wird übrigens größer.', 'Vorarbeiter'], [12, 14.6, 'Wie heißt denn der hier?', 'Der Zeitungsjunge'], [15, 18.7, 'Keine Ahnung. Irgendein französischer Turm.', 'Vorarbeiter']] },
    { id: 'namen', dauer: 13.5, text: [[0.8, 4.8, 'Am Turm stehen 72 Namen von Wissenschaftlern und Ingenieuren.'], [5.2, 8, 'Arbeiter sind keine dabei.'], [10.4, 13.2, 'Na ja, fast keine.']] },
    { id: 'abspann', dauer: Infinity, text: [] },
  ],
};
export const laenge = (film) => FILME[film].reduce((n, b) => n + b.dauer, 0);

// ---------- Der Abspann ----------

// Platzhalter. Hier kommt später das Pseudonym hin, aber erst, wenn das Repo privat ist (Entscheidung Nr. 410)
export const MACHER = 'Nummer 73';

// Je Abschnitt eine Überschrift und Zeilen: [was, wer, [Lizenz, Link]]
export const DANK = [
  { titel: 'Gemacht von', zeilen: [['Idee, Entscheidungen und Testen', MACHER], ['Programm, Turm, Häuser und Figuren', 'Claude von Anthropic, eine KI'], ['Geräusche, Zaun und Holzstapel', 'Kenney (CC0)'], ['Schrift', 'Zilla Slab von Mozilla (OFL)'], ['3D im Browser', 'three.js (MIT)']] },
  { titel: 'Musik', zeilen: Object.values(STUECKE).map((m) => [m.titel, m.wer, m.lizenz]) },
  { titel: 'Geschichte nachgelesen bei', zeilen: [['toureiffel.paris', ''], ['Wikipedia', '']] },
];
export const WIDMUNG = 'Für alle, die den echten Turm gebaut haben und deren Namen nicht dranstehen.';

// Danach geht es weiter. Das steht einmal als Meldung im Spiel
export const DANACH = ['Der nächste wird größer', ['Später kommt ein größerer Turm als Update dazu. Wer ihn am schnellsten baut, steht in einer weltweiten Liste mit den besten 100.', 'Mitnehmen darfst du dorthin nur, was am ersten Pfeiler steht. Bis dahin kannst du in Ruhe umbauen.']];
