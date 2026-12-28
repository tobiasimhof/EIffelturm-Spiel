// Der Streik: Ab und zu legen die Arbeiter die Arbeit nieder, bis man sie mit dem Schlauch nass spritzt (regeln/streik.js)

import { L } from './sprache.js';

export const STREIK = {
  laenger: [0, 3, 5], // Minuten, die zur kürzesten Ruhe dazukommen. Ausgelost: mal 5, mal 8, mal 10 (werte.js, ANFANG.ruhe)
  weiter: 20, // Sekunden, bis der Nächste mitmacht
  nass: 0.8, // so viele Sekunden muss der Strahl jemanden treffen
  eifer: 30, // Sekunden, in denen er danach besonders schnell arbeitet
  schub: 0.5, // und so viel kommt solange zu seinem Schub dazu
};

export const SCHLAUCH = {
  weit: 5.5, // so weit reicht das Wasser
  breit: 0.5, // so weit daneben wird man noch nass
};

// Steht nur beim Streik da, quer in der Zufahrt. Dort ist der Bauplatz schon zu Ende, also ist er nie im Weg
export const LOESCHWAGEN = { schluessel: 'loeschwagen', art: 'loeschwagen', name: L('Löschwagen'), x: 0, z: 7.45, b: 3.5, t: 1.4, h: 1.5 };
