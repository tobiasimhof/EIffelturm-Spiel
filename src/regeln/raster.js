// Das Raster, in dem Förderbänder und Gießrinnen liegen

import { BAND } from '../daten/werte.js';

export const weit = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
export const gleich = (a, b) => weit(a, b) < 1e-6;
export const nr = (c) => `${Math.round(c[0] / BAND.zelle)},${Math.round(c[1] / BAND.zelle)}`;
export const RICHTUNGEN = [[1, 0], [0, 1], [-1, 0], [0, -1]];
