// Arbeiter: kleine Leute, die man einstellt und an eine Maschine setzt. Jeder kann genau einen Beruf.

// art: an welcher Station man ihn einsetzt. platz: „ein Greifarm“, viele: „Greifarme“. drittel: kostet nur ein Drittel, davon braucht man viele.
// hemd: Farbe, an der man den Beruf erkennt. kiste: Er steht auf einer. ort: wo er dort steht, von der Mitte der Station aus (x, Höhe, z) und wohin er schaut (0 = nach vorn)
import { L } from './sprache.js';

export const BERUFE = {
  ofen: { art: 'ofen', hemd: '#a8472c', name: L('Schmelzer'), platz: L('ein Ofen'), an: L('an einen Ofen'), viele: L('Öfen'), bringt: L('Schmelzen'), ort: { x: -0.24, y: 1.33, z: 0.56, blick: 0.25 } },
  kuehlen: { art: 'form', hemd: '#4f97b8', name: L('Kühler'), platz: L('eine Form'), an: L('an eine Form'), viele: L('Formen'), bringt: L('Abkühlen'), drittel: true, ort: { x: 0.6, y: 0.3, z: 0.2, blick: -1.95 } },
  walzwerk: { art: 'walzwerk', hemd: '#4f7a5f', name: L('Walzer'), platz: L('ein Walzwerk'), an: L('an ein Walzwerk'), viele: L('Walzwerke'), bringt: L('Walzen'), ort: { x: 0.52, y: 0.26, z: 0.68, blick: -1.75 }, kiste: true },
  greifarm: { art: 'greifarm', hemd: '#8d5a3a', name: L('Greifarmführer'), platz: L('ein Greifarm'), an: L('an einen Greifarm'), viele: L('Greifarme'), bringt: L('Umladen'), drittel: true, ort: { x: 0.17, y: 0.1, z: 0.3, blick: Math.PI } },
  kran: { art: 'kran', hemd: '#b98a2e', name: L('Kranführer'), platz: L('ein Kran'), an: L('an einen Kran'), viele: L('Kräne'), bringt: L('Heben'), ort: { x: 0.42, y: 0.18, z: 0.34, blick: -Math.PI / 2 } },
  monteur: { art: 'sammel', hemd: '#37568c', name: L('Monteur'), platz: L('eine Sammelstation'), an: L('an eine Sammelstation'), viele: L('Sammelstationen'), bringt: L('Einsetzen'), ort: { x: 0.85, y: 0, z: 0.3, blick: 0 } },
};

// schub: um so viel schneller arbeitet die Maschine auf Stufe 1 bis 5. chance: so oft kommen sie im Angebot vor (von 100),
// ohne Zeitungsanzeige, mit der ersten und mit der zweiten
export const SELTEN = {
  standard: { name: L('Standard'), farbe: '#f3c433', preis: 150, chance: [60, 45, 25], schub: [0.2, 0.4, 0.6, 0.8, 1] },
  premium: { name: L('Premium'), farbe: '#3f8ed6', preis: 300, chance: [25, 30, 33], schub: [0.3, 0.55, 0.8, 1.05, 1.3] },
  super: { name: L('Super'), farbe: '#9a55cf', preis: 600, chance: [12, 18, 28], schub: [0.4, 0.7, 1, 1.3, 1.6] },
  mythisch: { name: L('Mythisch'), farbe: '#e0392b', preis: 1200, chance: [3, 7, 14], schub: [0.5, 0.9, 1.25, 1.6, 2] },
};

// In der Ausbildung, von ihrer Mitte aus: an den Ambossen und auf der Bank daneben
export const SCHULE = {
  lehre: [[-1.25, -0.24], [-0.55, -0.24], [0.15, -0.24]],
  bank: [[0.72, 0.1], [1.02, 0.1], [1.32, 0.1], [0.72, -0.42], [1.02, -0.42], [1.32, -0.42]],
};

export const MARKT = {
  erster: 50, // so viel kostet der erste in jedem Beruf, egal wie selten er ist
  leute: 3, // so viele stehen auf einmal zur Wahl
  neu: 180, // Sekunden, bis andere kommen
  sofort: 50, // so viel kostet es, wenn man nicht warten will
};
export const LEHRE = {
  dauer: [60, 120, 180, 240], // Sekunden bis Stufe 2, 3, 4 und 5
};

// Der Monteur holt Träger einzeln aus seiner Sammelstation, läuft damit zur nächsten freien Stelle und setzt sie ein
export const MONTEUR = {
  hoechstens: 4, // einer je Pfeiler
  zurueck: 40, // So viele Träger darf ein Pfeiler ohne eigenen Monteur zurückliegen, bevor einer von der Hebebühne aus dort weitermacht
  griff: 1, // Sekunden zum Aufnehmen und noch einmal so viel zum Einsetzen
  tempo: 2.4, // Einheiten je Sekunde. Sein Schub macht alles zusammen schneller
};

// [Name, trägt Bart]
export const NAMEN = [
  ['Luc', 1], ['Pierre', 1], ['Gaston', 1], ['Marcel', 1], ['Henri', 1], ['Émile', 1], ['Jules', 1], ['Louis', 1], ['Antoine', 1], ['Bernard', 1], ['René', 1], ['Étienne', 1], ['Maurice', 1], ['Achille', 1], ['Basile', 1],
  ['Félix', 1], ['Gustave', 1], ['Hugo', 1], ['Léon', 1], ['Noël', 1], ['Oscar', 1], ['Paul', 1], ['Rémy', 1], ['Théo', 1], ['Victor', 1],
  ['Marie', 0], ['Colette', 0], ['Jeanne', 0], ['Louise', 0], ['Odette', 0], ['Simone', 0], ['Yvette', 0], ['Margot', 0], ['Amélie', 0], ['Claire', 0], ['Élise', 0], ['Fleur', 0], ['Inès', 0], ['Juliette', 0], ['Suzanne', 0],
];
