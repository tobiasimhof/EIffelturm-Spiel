// Wo auf der Baustelle was steht. x = links/rechts, z = vorn/hinten.
// r = Radius (rund) oder b = Breite (x) und t = Tiefe (z). h = Höhe für die Kamera.

import { L } from './sprache.js';

export const MASSSTAB = 0.32; // 1 Meter = 0,32 Einheiten
export const PFEILER = { x: 2.6, z: -10.6, halb: 4 }; // Mitte und halbe Breite des ersten Pfeilers am Boden
export const TURM_MITTE = { x: PFEILER.x + 50 * MASSSTAB, z: PFEILER.z - 50 * MASSSTAB };
// Vier Pfeiler: 0 vorn links, 1 vorn rechts, 2 hinten links, 3 hinten rechts. Alle sind Spiegelbilder des ersten
export const PFEILERZAHL = 4;
export const spiegle = (x) => 2 * TURM_MITTE.x - x, spiegleZ = (z) => 2 * TURM_MITTE.z - z;
export const istRechts = (p) => p % 2 === 1, istHinten = (p) => p > 1;
// Eine Stelle am ersten Pfeiler, übertragen auf Pfeiler p. Beim ersten bleibt sie, wo sie ist
export const amPfeiler = (p, x, z) => [istRechts(p) ? spiegle(x) : x, istHinten(p) ? spiegleZ(z) : z];
export const pfeilerBei = (x, z) => (x < TURM_MITTE.x ? 0 : 1) + (z < TURM_MITTE.z ? 2 : 0); // zu welchem gehört diese Stelle?

// Die großen Anlagen mit ihrem Platz am Anfang. Man kann sie verschieben und drehen, dann steht der neue Platz im Spielstand.
// rein: Bandstücke, von denen aus ein Förderband hineinführt, raus: wo etwas herauskommt,
// rinne: Stücke, an denen eine Gießrinne anfangen kann. Alles von der Mitte aus
// gesehen, solange nichts gedreht ist: x, z und die Richtung nach außen. wen: für „Such einen Platz für …“
// bleibt: steht immer auf dem ersten Bauplatz, von dort kommt das Eisen für alle Pfeiler
// Weitere Öfen und Walzwerke kauft man, die stehen unten bei den BAUARTEN
export const ARBEITER_AB = 500;
const AM_ANFANG = {
  erz: { art: 'erz', name: L('Erzhaufen'), wen: L('den Erzhaufen'), bleibt: true, x: -7, z: 1.3, r: 1.05, h: 0.9 },
  kohle: { art: 'kohle', name: L('Kohlehaufen'), wen: L('den Kohlehaufen'), bleibt: true, x: -6.9, z: -3.4, r: 1.05, h: 0.9 },
  ofen: { art: 'ofen', name: L('Ofen'), wen: L('den Ofen'), bleibt: true, x: -3.25, z: -1.25, b: 1.9, t: 1.6, h: 1.8, rampe: true, rein: [[-1.25, -0.25, -1, 0], [0.25, -1.25, 0, -1]], raus: [[0, 0.8, 0, 1]], rinne: [[0.25, 1.25, 0, 1], [-0.25, 1.25, 0, 1]] },
  walzwerk: { art: 'walzwerk', name: L('Walzwerk'), wen: L('das Walzwerk'), x: 2.75, z: -1.5, b: 1.7, t: 1.2, h: 1.3, rampe: true, rein: [[-1.25, 0, -1, 0]], raus: [[0.85, 0, 1, 0]] },
  werkzeuge: { art: 'haendler', haendler: 'werkzeuge', name: L('Händler'), wen: L('den Stand'), x: 6.4, z: -0.6, b: 2, t: 1.1, h: 1.7 },
  upgrades: { art: 'haendler', haendler: 'upgrades', name: L('Ingenieurin'), wen: L('den Stand'), x: 9.2, z: -0.6, b: 2, t: 1.1, h: 1.7 },
  // Arbeiter und ihre Ausbildung. ab: Gibt es erst, wenn so viele Träger am Turm sitzen
  arbeiter: { art: 'haendler', haendler: 'arbeiter', name: L('Werber'), wen: L('den Stand'), ab: ARBEITER_AB, x: 12, z: -0.6, b: 2, t: 1.1, h: 1.7 },
  schule: { art: 'schule', name: L('Ausbildung'), wen: L('die Ausbildung'), ab: ARBEITER_AB, x: 12.4, z: -4.2, b: 3.4, t: 1.4, h: 1.2 },
  // Der Trainingspark. uebt: was man dort trainiert
  hantel: { art: 'geraet', uebt: 'staerke', name: L('Hantel'), wen: L('die Hantel'), x: 8.2, z: 5.2, b: 2.2, t: 1.2, h: 1.1 },
  laufband: { art: 'geraet', uebt: 'tempo', name: L('Laufband'), wen: L('das Laufband'), x: 10.7, z: 5.2, b: 1.1, t: 1.9, h: 1 },
  glocke: { art: 'geraet', uebt: 'sprung', name: L('Sprungglocke'), wen: L('die Sprungglocke'), x: 12.9, z: 5.2, b: 1.6, t: 1.2, h: 1 },
};

// Um so viele Vierteldrehungen gedreht (gegen den Uhrzeigersinn, von oben gesehen)
export const gedreht = (x, z, dreh) => [[x, z], [z, 0 - x], [0 - x, 0 - z], [0 - z, x]][dreh];

// Eine Anlage an diesem Platz, so wie die Regeln eine Station sehen.
// rein: zelle = Bandstück davor, ort = wohin ein Greifarm ablegt. raus: ort = woher er nimmt. n = Richtung nach außen
export const aufgestellt = (id, ort) => ({ ...mitSeiten(AM_ANFANG[id], ort), schluessel: id });
export function mitSeiten({ rein = [], raus = [], rinne = [], ...st }, { x, z, dreh = 0 }) {
  const quer = dreh % 2 === 1;
  const aufPlatz = (dx, dz) => { const [a, b] = gedreht(dx, dz, dreh); return [x + a, z + b]; };
  const drin = (dx, dz, nx, nz) => { const weg = nx ? Math.abs(dx) - st.b / 2 + 0.25 : Math.abs(dz) - st.t / 2 + 0.25; return aufPlatz(dx - nx * weg, dz - nz * weg); };
  const seite = ([dx, dz, nx, nz]) => ({ zelle: aufPlatz(dx, dz), ort: drin(dx, dz, nx, nz), n: gedreht(nx, nz, dreh) });
  return {
    ...st, x, z, dreh, ...(st.r ? {} : { b: quer ? st.t : st.b, t: quer ? st.b : st.t }),
    rein: rein.map(seite), raus: raus.map(seite), rinne: rinne.map(seite),
  };
}

export const STATIONEN = Object.fromEntries(Object.entries(AM_ANFANG).map(([id, st]) => [id, aufgestellt(id, st)]));

// Die vier Steinsockel jedes Pfeilers sind nur im Weg, dazwischen kann man durchlaufen
export const SOCKEL = Array.from({ length: PFEILERZAHL }, (_, p) => amPfeiler(p, PFEILER.x, PFEILER.z)).flatMap(([x, z]) => [[-1, 1], [1, 1], [1, -1], [-1, -1]].map(([a, b]) => [x + a * (PFEILER.halb - 0.45), z + b * (PFEILER.halb - 0.45)]))
  .map(([x, z], i) => ({ schluessel: `sockel-${i}`, art: 'stein', x, z, b: 1.7, t: 1.7, h: 0.6 }));

// Was man kauft und selbst hinstellt. an: gehört fest zu dieser Anlage und wandert mit ihr.
// plaetze: wo es dort stehen kann (von der Mitte aus, die Anlage nicht gedreht). drin: braucht keinen eigenen Platz am Boden
export const BAUARTEN = {
  form: { name: L('Form'), b: 1.5, t: 0.7, h: 0.3 },
  ruehrmaschine: { name: L('Rührmaschine'), b: 0.42, t: 0.42, h: 1, an: 'ofen', plaetze: [[-1.26, 0.5], [1.26, 0.5]] },
  walzmotor: { name: L('Walzmotor'), b: 0.36, t: 0.36, h: 1, an: 'walzwerk', plaetze: [[0.66, -0.4]], drin: true },
  greifarm: { name: L('Greifarm'), b: 0.5, t: 0.5, h: 0.9 }, // rastet neben allem ein, von dem er etwas nehmen kann
  sammel: { name: L('Sammelstation'), b: 1.3, t: 0.9, h: 0.9, rein: [[-1, -0.25, -1, 0], [1, -0.25, 1, 0], [0, 0.75, 0, 1], [0, -0.75, 0, -1]] }, // von allen vier Seiten. Steht im Raster der Bänder
  kran: { name: L('Kran'), b: 0.9, t: 0.9, h: 1.3 }, // hebt von einer Sammelstation zu einer höheren (kran.js)
  // Weitere Öfen und Walzwerke, genauso groß und mit denselben Ein- und Ausgängen wie die ersten (werke.js)
  ...Object.fromEntries(['ofen', 'walzwerk'].map((art) => { const { x, z, wen, bleibt, ...m } = AM_ANFANG[art]; return [art, m]; })),
};
export const AM_STEG = ['sammel', 'kran']; // das kann man auch oben außen an einen Steg hängen (aufhaengen.js)

export const ERSTE_FORM = { art: 'form', x: -0.9, z: -1.2, dreh: 0 };

// Hier standen die Arbeiter bis v0.26.0, hinter dem ersten Zaun. Wer damals schon so weit war, behält sie dort
export const HINTER_DEM_ZAUN = { arbeiter: { x: 17.3, z: -1, dreh: 0 }, schule: { x: 20.9, z: -1.1, dreh: 0 } };

// Hier stand bis v0.15.0 der Seilzug. In alten Spielständen steht dort jetzt eine Sammelstation, und vom Walzwerk führt ein Weg dorthin
export const VOR_DEM_TURM = { x: 0.5, z: -4.75, dreh: 0 };

export const START = { x: -0.8, y: 0, z: 4.6, blick: Math.PI }; // y: so hoch steht man über dem Boden

// Weiter kann man nicht laufen (Zaun). Hinten rechts ist Platz, weil sich der Pfeiler dorthin neigt
export const GRENZE = { x1: -10, x2: 15, z1: -23, z2: 6.5 };
// So weit reicht der Bauplatz, sobald der erste Pfeiler steht: der ganze Streifen bis hinter den zweiten (turmbau.js, bauplatz)
export const GRENZE_ZWEI = { ...GRENZE, x2: spiegle(GRENZE.x1) };
// Und das ist alles, sobald auch der zweite steht. Hinten ist kurz vor den Bäumen am Ufer Schluss, dahinter fließt die Seine
export const GRENZE_ALLE = { ...GRENZE_ZWEI, z1: -51.5 };
export const UFER = -62; // Mitte der Seine
