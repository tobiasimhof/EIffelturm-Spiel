// Die Geschichte des Spiels: Anfang, Ende und Abspann. Nur Texte und Zeiten. Was man dabei sieht, steht in welt3d/film.js.
//
// Roter Faden ist „Nummer 73“: Am Turm stehen 72 Namen, aber kein einziger Arbeiter.

import { L } from './sprache.js';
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
    { id: 'flug', dauer: 9.5, text: [[0.9, 4.7, L('Paris, 1887. In zwei Jahren ist hier Weltausstellung.')], [5.1, 9.2, L('Du bist extra vom Land angereist. Leider jetzt schon.')]] },
    { id: 'anstehen', dauer: 7, text: [[0.6, 3.8, L('Da ist eine Schlange, also stellst du dich an.')], [4.3, 6.8, L('Es ist die falsche.')]] },
    { id: 'nummer', dauer: 12, text: [[0.7, 4.1, L('Der Nächste! Du bist Nummer 73.'), L('Vorarbeiter')], [4.5, 7.3, L('Ich wollte eigentlich zur Weltausstellung.'), L('Du')], [7.7, 11.8, L('Die muss erst gebaut werden. Da drüben liegt das Erz.'), L('Vorarbeiter')]] },
    { id: 'erz', dauer: 4.5, text: [[0.4, 3.9, L('Nach deinem Namen hat er nicht gefragt.')]] },
  ],
  ende: [
    { id: 'fahne', dauer: 14, text: [[1.2, 6.2, L('Zwei Jahre Arbeit und 18.038 Träger später weht oben die Fahne.')], [7.2, 10.4, L('Dann kommt die Sonne heraus.')]] },
    { id: 'london', dauer: 7, ort: 'London', text: [[1.9, 4, L('Was blitzt denn da hinten?'), L('Die Dame')], [4.2, 6.8, L('Das Wetter kann es nicht sein.'), L('Der Herr')]] },
    { id: 'alpen', dauer: 7, ort: L('In den Alpen'), text: [[2.6, 6.6, L('Berta, du passt so lange auf die Berge auf.'), L('Die Hirtin')]] },
    { id: 'pisa', dauer: 7.5, ort: 'Pisa', text: [[0.8, 2.9, L('Und jetzt bitte stillhalten!'), L('Der Fotograf')], [3.3, 6, L('Geht nicht, da hinten blitzt was!'), L('Der Herr mit Hut')]] },
    { id: 'newyork', dauer: 7.8, ort: 'New York', text: [[1.7, 4.2, L('Extrablatt! In Paris blitzt es!'), L('Der Zeitungsjunge')], [4.5, 7.6, L('Ja, das sieht man bis New York. Bitte nicht nachrechnen.')]] },
    { id: 'schlange', dauer: 19, ort: L('Paris, ein paar Wochen später'), text: [[1.6, 4.4, L('Der Nächste! Du bist Nummer 74.'), L('Vorarbeiter')], [4.8, 7.8, L('Wir wollten eigentlich zur Weltausstellung.'), L('Die Dame aus London')], [8.2, 11.6, L('Das sagen alle. Der nächste Turm wird übrigens größer.'), L('Vorarbeiter')], [12, 14.6, L('Wie heißt denn der hier?'), L('Der Zeitungsjunge')], [15, 18.7, L('Keine Ahnung. Irgendein französischer Turm.'), L('Vorarbeiter')]] },
    { id: 'namen', dauer: 13.5, text: [[0.8, 4.8, L('Am Turm stehen 72 Namen von Wissenschaftlern und Ingenieuren.')], [5.2, 8, L('Arbeiter sind keine dabei.')], [10.4, 13.2, L('Na ja, fast keine.')]] },
    { id: 'abspann', dauer: Infinity, text: [] },
  ],
};
export const laenge = (film) => FILME[film].reduce((n, b) => n + b.dauer, 0);

// ---------- Der Abspann ----------

// Platzhalter. Hier kommt später das Pseudonym hin, aber erst, wenn das Repo privat ist (Entscheidung Nr. 410)
export const MACHER = L('Nummer 73');

// Je Abschnitt eine Überschrift und Zeilen: [was, wer, [Lizenz, Link]]
export const DANK = [
  { titel: L('Gemacht von'), zeilen: [[L('Idee, Entscheidungen und Testen'), MACHER], [L('Programm, Turm, Häuser und Figuren'), L('Claude von Anthropic, eine KI')], [L('Geräusche, Zaun und Holzstapel'), 'Kenney (CC0)'], [L('Schrift'), L('Zilla Slab von Mozilla (OFL)')], [L('3D im Browser'), 'three.js (MIT)']] },
  { titel: L('Musik'), zeilen: Object.values(STUECKE).map((m) => [m.titel, m.wer, m.lizenz]) },
  { titel: L('Geschichte nachgelesen bei'), zeilen: [['toureiffel.paris', ''], ['Wikipedia', '']] },
];
export const WIDMUNG = L('Für alle, die den echten Turm gebaut haben und deren Namen nicht dranstehen.');

// Danach geht es weiter. Das steht einmal als Meldung im Spiel
export const DANACH = [L('Der nächste wird größer'), [L('Später kommt ein größerer Turm als Update dazu. Wer ihn am schnellsten baut, steht in einer weltweiten Liste mit den besten 100.'), L('Mitnehmen darfst du dorthin nur, was am ersten Pfeiler steht. Bis dahin kannst du in Ruhe umbauen.')]];
