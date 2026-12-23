// Formen und Maschinen hinstellen, umstellen und wieder ins Lager legen

import { BAUARTEN, FEST, GRENZE, STATIONEN } from '../daten/baustelle.js';
import { FIGUR } from '../daten/werte.js';

const LUECKE = 0.1;

// Eine Baute so, wie die anderen Regeln eine Station sehen
export function alsStation(b) {
  const m = BAUARTEN[b.art];
  return { schluessel: `baute-${b.id}`, art: b.art, name: m.name, x: b.x, z: b.z, b: b.dreh ? m.t : m.b, t: b.dreh ? m.b : m.t, h: m.h, baute: b };
}
export const alleStationen = (s) => [...Object.values(STATIONEN), ...s.bauten.map(alsStation)];
export const alleHindernisse = (s) => [...FEST, ...s.bauten.map(alsStation)];

function ueberlappt(a, o) {
  const dx = Math.abs(a.x - o.x), dz = Math.abs(a.z - o.z);
  if (o.r) return Math.hypot(Math.max(0, dx - a.b / 2), Math.max(0, dz - a.t / 2)) < o.r + LUECKE;
  return dx < (a.b + o.b) / 2 + LUECKE - 1e-6 && dz < (a.t + o.t) / 2 + LUECKE - 1e-6;
}

export function passt(s, baute, x, z, dreh) {
  const a = alsStation({ ...baute, x, z, dreh });
  if (x - a.b / 2 < GRENZE.x1 || x + a.b / 2 > GRENZE.x2 || z - a.t / 2 < GRENZE.z1 || z + a.t / 2 > GRENZE.z2) return false;
  if (alleHindernisse(s).some((o) => ueberlappt(a, o))) return false;
  if (ueberlappt(a, { x: s.figur.x, z: s.figur.z, r: FIGUR.radius - LUECKE })) return false;
  const neben = BAUARTEN[baute.art].neben;
  return !neben || stellenNeben(baute, x, z, dreh).some((p) => Math.hypot(p.x - x, p.z - z) < 0.02);
}

// Maschinen rasten links, rechts oder hinten an ihrer Station ein. Vorn arbeitet man.
function stellenNeben(baute, x, z, dreh) {
  const st = STATIONEN[BAUARTEN[baute.art].neben], a = alsStation({ ...baute, x, z, dreh });
  const dx = (st.b + a.b) / 2 + LUECKE, dz = (st.t + a.t) / 2 + LUECKE;
  const klemme = (w, m, weit) => Math.min(m + weit, Math.max(m - weit, w));
  return [
    { x: st.x - dx, z: klemme(z, st.z, st.t / 2) }, { x: st.x + dx, z: klemme(z, st.z, st.t / 2) }, { x: klemme(x, st.x, st.b / 2), z: st.z - dz },
  ];
}

// Wo landet die Baute, wenn man auf (x, z) zielt? Formen im Raster, Maschinen neben ihrer Station.
export function zielOrt(s, x, z) {
  const { baute, dreh } = s.bau;
  let ort = { x: Math.round(x * 5) / 5, z: Math.round(z * 5) / 5 };
  if (BAUARTEN[baute.art].neben) {
    const nah = stellenNeben(baute, x, z, dreh).map((p) => ({ ...p, d: Math.hypot(p.x - x, p.z - z) })).sort((a, b) => a.d - b.d);
    const gut = nah.find((p) => passt(s, baute, p.x, p.z, dreh)) ?? nah[0];
    if (gut.d < 2.2) ort = { x: gut.x, z: gut.z };
  }
  return { ...ort, dreh, passt: passt(s, baute, ort.x, ort.z, dreh) };
}

export function beginneBau(s) {
  if (s.bau || !s.lager.length) return false;
  s.bau = { baute: s.lager.shift(), dreh: 0, alt: null };
  s.arbeit = null;
  return true;
}

export function hebeAuf(s, baute) {
  const i = s.bauten.indexOf(baute);
  if (s.bau || i < 0) return false;
  s.bauten.splice(i, 1);
  s.bau = { baute, dreh: baute.dreh, alt: { x: baute.x, z: baute.z, dreh: baute.dreh } };
  s.arbeit = null;
  return true;
}

export function stelleHin(s, ort) {
  if (!s.bau || !passt(s, s.bau.baute, ort.x, ort.z, s.bau.dreh)) return false;
  s.bauten.push(Object.assign(s.bau.baute, { x: ort.x, z: ort.z, dreh: s.bau.dreh }));
  s.bau = null;
  s.ereignisse.push({ typ: 'hingestellt' });
  return true;
}

// Abbrechen: zurück an den alten Platz oder ins Lager
export function brichBauAb(s) {
  if (!s.bau) return;
  if (s.bau.alt) s.bauten.push(Object.assign(s.bau.baute, s.bau.alt));
  else s.lager.unshift(s.bau.baute);
  s.bau = null;
}

export const hatBaute = (s, art) => s.bauten.some((b) => b.art === art);
