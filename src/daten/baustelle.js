// Wo auf der Baustelle was steht. x = links/rechts, z = vorn/hinten.
// kreis: r = Radius; kasten: b = Breite (x), t = Tiefe (z). h = Höhe für die Kamera.

export const STATIONEN = {
  erz: { art: 'erz', name: 'Erzhaufen', x: -7, z: 1.3, r: 1.05, h: 0.9 },
  kohle: { art: 'kohle', name: 'Kohlehaufen', x: -6.9, z: -3.4, r: 1.05, h: 0.9 },
  ofen: { art: 'ofen', name: 'Ofen', x: -3.4, z: -1.4, b: 1.9, t: 1.6, h: 1.8 },
  form1: { art: 'form', nr: 0, name: 'Form', x: -0.9, z: -1.2, b: 1.5, t: 0.7, h: 0.3 },
  walzwerk: { art: 'walzwerk', name: 'Walzwerk', x: 2.3, z: -1.3, b: 1.7, t: 1.2, h: 1.3 },
  turm: { art: 'turm', name: 'Turm', x: 0.6, z: -6.2, b: 3, t: 3, h: 0.5 },
};

export const START = { x: -0.8, z: 4.6, blick: Math.PI };

// Weiter kann man nicht laufen (Zaun)
export const GRENZE = { x1: -10, x2: 7.5, z1: -11, z2: 6.5 };

export const HINDERNISSE = Object.values(STATIONEN);
