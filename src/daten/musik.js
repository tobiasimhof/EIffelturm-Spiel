// Welches Musikstück wann läuft. Die Dateien liegen in assets/musik/, je Quelle ein Ordner mit License.txt.

const BY4 = ['CC BY 4.0', 'https://creativecommons.org/licenses/by/4.0/deed.de'];
export const STUECKE = {
  parisian: { datei: 'kevin-macleod/parisian', titel: '„Parisian“', wer: 'Kevin MacLeod (incompetech.com)', lizenz: BY4 },
  gymnopedie1: { datei: 'kevin-macleod/gymnopedie-1', titel: 'Satie: Gymnopédie Nr. 1', wer: 'Kevin MacLeod (incompetech.com)', lizenz: BY4 },
  gymnopedie2: { datei: 'kevin-macleod/gymnopedie-2', titel: 'Satie: Gymnopédie Nr. 2', wer: 'Kevin MacLeod (incompetech.com)', lizenz: BY4 },
  gymnopedie3: { datei: 'kevin-macleod/gymnopedie-3', titel: 'Satie: Gymnopédie Nr. 3', wer: 'Kevin MacLeod (incompetech.com)', lizenz: BY4 },
  cancan: { datei: 'musopen/can-can', titel: 'Offenbach: Can-Can aus „Orpheus in der Unterwelt“', wer: 'Musopen', lizenz: ['gemeinfrei', 'https://commons.wikimedia.org/wiki/File:Offenbach_-_Orpheus_in_the_Underworld_-_Overture,_Can_Can_section.ogg'] },
  aquarium: { datei: 'seattle-youth-symphony/aquarium', titel: 'Saint-Saëns: „Aquarium“', wer: 'Seattle Youth Symphony, Klavier: Neil und Nancy O’Doan', lizenz: ['CC BY-SA 2.0', 'https://creativecommons.org/licenses/by-sa/2.0/deed.de'] },
};

// stuecke: der Reihe nach, danach wieder von vorn. laut: verglichen mit dem Regler. erst: Sekunden Stille davor, pause: danach, irgendwo dazwischen.
// gleich: Unterbricht, was gerade läuft. Sonst spielt das Stück davor zu Ende
export const MOMENTE = {
  bauen: { stuecke: ['gymnopedie1', 'gymnopedie3', 'gymnopedie2'], laut: 0.5, erst: 25, pause: [80, 150] },
  oben: { stuecke: ['aquarium', 'gymnopedie2', 'gymnopedie3'], laut: 0.6, erst: 3, pause: [80, 140] }, // ab der zweiten Etage, mit Blick über Paris
  spitze: { stuecke: ['aquarium', 'gymnopedie1'], laut: 0.7, erst: 3, pause: [60, 100] },
  streik: { stuecke: ['cancan'], laut: 0.75, erst: 0.6, pause: [1, 1], gleich: true },
  // In den Filmen (geschichte.js)
  anfang: { stuecke: ['parisian'], laut: 1, erst: 0.4, pause: [2, 2], gleich: true },
  fahne: { stuecke: ['aquarium'], laut: 1, erst: 0, pause: [2, 2], gleich: true },
  reise: { stuecke: ['cancan'], laut: 0.8, erst: 0, pause: [1, 1], gleich: true },
  abspann: { stuecke: ['parisian', 'parisian', 'gymnopedie1', 'gymnopedie3'], laut: 1, erst: 0, pause: [1.5, 1.5], gleich: true },
};
// Welcher Moment zu welchem Bild gehört
export const IM_FILM = { flug: 'anfang', anstehen: 'anfang', nummer: 'anfang', erz: 'anfang', fahne: 'fahne', london: 'reise', alpen: 'reise', pisa: 'reise', newyork: 'reise', schlange: 'abspann', namen: 'abspann', abspann: 'abspann' };
