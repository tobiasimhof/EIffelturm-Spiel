// Das Raster, in dem Förderbänder und Gießrinnen liegen
//
// Eine Zelle ist [x, z]. Oben im Turm steht dahinter noch, auf welchem Boden sie liegt: [x, z, 'etage'] oder [x, z, 'buehne'] (oben.js).
// Dort oben liegt das Raster genau um die Mitte des Turms, damit die Bänder auf allen vier Seiten gleich um den Aufzug passen.

import { TURM_MITTE } from '../daten/baustelle.js';
import { BAND } from '../daten/werte.js';

const Z = BAND.zelle;
export const OBEN = { x: TURM_MITTE.x + Z / 2, z: TURM_MITTE.z + Z / 2 }; // eine Zelle dort oben, die anderen liegen im Raster darum herum
const rund = (w) => Math.round(w / Z) * Z + 0; // + 0: aus -0 wird 0
// Die Zelle, in der diese Stelle liegt
export const aufZelle = (x, z, boden) => (boden ? [rund(x - OBEN.x) + OBEN.x, rund(z - OBEN.z) + OBEN.z, boden] : [rund(x), rund(z)]);
// Die Zelle n Schritte weiter in diese Richtung
export const neben = (c, dx, dz, n = 1) => aufZelle(c[0] + dx * Z * n, c[1] + dz * Z * n, c[2]);

export const weit = (a, b) => (a[2] === b[2] ? Math.hypot(a[0] - b[0], a[1] - b[1]) : Infinity);
export const gleich = (a, b) => weit(a, b) < 1e-6;
export const nr = (c) => `${Math.round(c[0] / Z)},${Math.round(c[1] / Z)}${c[2] ? `,${c[2]}` : ''}`;
export const RICHTUNGEN = [[1, 0], [0, 1], [-1, 0], [0, -1]];
export const bodenVon = (band) => band.zellen[0][2]; // auf welchem Boden ein Band liegt. undefined: unten
