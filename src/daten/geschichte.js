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

// Ein Film besteht aus Bildern, jedes dauert so viele Sekunden. text: [von, bis, Satz, wer ihn sagt]
export const FILME = {
  anfang: [
    { id: 'flug', dauer: 9.5, text: [[0.9, 4.7, L('Paris, 1887. In zwei Jahren ist hier Weltausstellung.')], [5.1, 9.2, L('Du bist extra vom Land angereist. Leider jetzt schon.')]] },
    { id: 'anstehen', dauer: 7, text: [[0.6, 3.8, L('Da ist eine Schlange, also stellst du dich an.')], [4.3, 6.8, L('Es ist die falsche.')]] },
    { id: 'nummer', dauer: 12, text: [[0.7, 4.1, L('Der Nächste! Du bist Nummer 73.'), L('Vorarbeiter')], [4.5, 7.3, L('Ich wollte eigentlich zur Weltausstellung.'), L('Du')], [7.7, 11.8, L('Die muss erst gebaut werden. Da drüben liegt das Erz.'), L('Vorarbeiter')]] },
    { id: 'erz', dauer: 4.5, text: [[0.4, 3.9, L('Nach deinem Namen hat er nicht gefragt.')]] },
  ],
  // Das Ende kommt ganz ohne Worte aus: Die Fahne steigt, die Sonne kommt heraus, und man sieht den Turm bis New York funkeln
  ende: [
    { id: 'fahne', dauer: 8, text: [] },
    { id: 'london', dauer: 2.7, text: [] },
    { id: 'pisa', dauer: 3.2, text: [] },
    { id: 'newyork', dauer: 3.1, text: [] },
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
