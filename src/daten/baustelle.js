// Wo auf der Baustelle was steht. x = links/rechts, z = vorn/hinten.
// r = Radius (rund) oder b = Breite (x) und t = Tiefe (z). h = Höhe für die Kamera.

export const PFEILER = { x: 2.6, z: -10.6, halb: 4 }; // Mitte und halbe Breite des ersten Pfeilers am Boden

// Feste Stationen. Formen und Maschinen stehen im Spielstand, weil man sie verschieben kann.
export const STATIONEN = {
  erz: { art: 'erz', name: 'Erzhaufen', x: -7, z: 1.3, r: 1.05, h: 0.9 },
  kohle: { art: 'kohle', name: 'Kohlehaufen', x: -6.9, z: -3.4, r: 1.05, h: 0.9 },
  ofen: { art: 'ofen', name: 'Ofen', x: -3.4, z: -1.4, b: 1.9, t: 1.6, h: 1.8 },
  walzwerk: { art: 'walzwerk', name: 'Walzwerk', x: 2.3, z: -1.3, b: 1.7, t: 1.2, h: 1.3 },
  seilzug: { art: 'seilzug', name: 'Seilzug', x: 0.7, z: -4.9, b: 1.3, t: 0.9, h: 0.8 },
  werkzeuge: { art: 'haendler', haendler: 'werkzeuge', name: 'Händler', x: 6.4, z: -0.6, b: 2, t: 1.1, h: 1.7 },
  upgrades: { art: 'haendler', haendler: 'upgrades', name: 'Ingenieurin', x: 9.2, z: -0.6, b: 2, t: 1.1, h: 1.7 },
  hantel: { art: 'hantel', name: 'Trainingspark', x: 8.2, z: 5.2, b: 2.2, t: 1.2, h: 1.1 },
};
for (const [id, st] of Object.entries(STATIONEN)) st.schluessel = id; // so heißt sie in den Regeln

// Die vier Steinsockel des Pfeilers sind nur im Weg, dazwischen kann man durchlaufen
export const SOCKEL = [[-1, 1], [1, 1], [1, -1], [-1, -1]].map(([a, b], i) => ({
  schluessel: `sockel-${i}`, art: 'stein', x: PFEILER.x + a * (PFEILER.halb - 0.45), z: PFEILER.z + b * (PFEILER.halb - 0.45), b: 1.7, t: 1.7, h: 0.6,
}));

export const FEST = [...Object.values(STATIONEN), ...SOCKEL];

// Was man selbst hinstellt. neben: muss direkt an dieser Station stehen, aber nicht davor.
export const BAUARTEN = {
  form: { name: 'Form', b: 1.5, t: 0.7, h: 0.3 },
  ruehrmaschine: { name: 'Rührmaschine', b: 0.9, t: 0.9, h: 1.3, neben: 'ofen' },
  walzmotor: { name: 'Walzmotor', b: 1.3, t: 0.9, h: 1.3, neben: 'walzwerk' },
  greifarm: { name: 'Greifarm', b: 0.5, t: 0.5, h: 0.9 }, // rastet neben allem ein, von dem er etwas nehmen kann
};

export const ERSTE_FORM = { art: 'form', x: -0.9, z: -1.2, dreh: 0 };

export const START = { x: -0.8, y: 0, z: 4.6, blick: Math.PI }; // y: so hoch steht man über dem Boden

// Weiter kann man nicht laufen (Zaun). Hinten rechts ist Platz, weil sich der Pfeiler dorthin neigt
export const GRENZE = { x1: -10, x2: 15, z1: -23, z2: 6.5 };
