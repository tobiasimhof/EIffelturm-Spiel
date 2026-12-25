// Beim Hinstellen springt etwas in eine Linie mit seinesgleichen und übernimmt den Abstand, den die anderen schon haben.
// Am Förderband rastet es dicht am Rand ein, am liebsten genau gegenüber von einem anderen

import { BAND } from '../daten/werte.js';

const FANG = 0.35; // so nah muss man zielen, damit es einrastet
const WEIT = 7; // so weit weg darf das Nächste stehen
const LUFT = 0.3; // Abstand, solange es in der Reihe noch keinen gibt
const UEBER = 0.9; // so weit schaut die Hilfslinie auf beiden Seiten hervor
const RASTER = 0.1;
export const aufRaster = (w) => Math.round(w / RASTER) / (1 / RASTER);

const gleich = (a, b) => Math.abs(a - b) < 0.02;

// Plätze in einer Reihe, die zu den Abständen darin passen. reihe: [{ w: Mitte, h: halbe Länge }], h: halbe Länge des Neuen
function gleicherAbstand(reihe, h) {
  const r = [...reihe].sort((a, b) => a.w - b.w);
  if (!r.length) return [];
  if (r.length === 1) return [r[0].w - r[0].h - LUFT - h, r[0].w + r[0].h + LUFT + h];
  return r.slice(1).flatMap((b, i) => { const a = r[i], d = b.w - a.w; return [a.w - d, b.w + d, (a.w + b.w) / 2]; });
}

// Alle Stellen, an denen es einrasten könnte, die beste zuerst: Reihe und Spalte zugleich, dann ein Abstand, den es schon gibt, dann der übliche.
// andere: was schon steht, a: das Neue, beide { x, z, b, t }. x und z: wohin man zielt
export function stellenInLinie(andere, a, x, z) {
  const nahe = andere.filter((o) => Math.hypot(o.x - x, o.z - z) < WEIT);
  const fang = (werte, w) => [...new Set(werte.map((v) => Math.round(v * 1000) / 1000))].filter((v) => Math.abs(v - w) <= FANG);
  const spalten = fang(nahe.map((o) => o.x), x), reihen = fang(nahe.map((o) => o.z), z), stellen = new Map();
  const merke = (sx, sz, wert) => { const id = `${sx}|${sz}`; if ((stellen.get(id)?.wert ?? 0) < wert) stellen.set(id, { x: sx, z: sz, wert }); };
  for (const sz of reihen) {
    const dort = nahe.filter((o) => gleich(o.z, sz)).map((o) => ({ w: o.x, h: o.b / 2 }));
    for (const sx of spalten) merke(sx, sz, 4);
    for (const sx of fang(gleicherAbstand(dort, a.b / 2), x)) merke(sx, sz, dort.length > 1 ? 3 : 2);
    merke(aufRaster(x), sz, 1);
  }
  for (const sx of spalten) {
    const dort = nahe.filter((o) => gleich(o.x, sx)).map((o) => ({ w: o.z, h: o.t / 2 }));
    for (const sz of fang(gleicherAbstand(dort, a.t / 2), z)) merke(sx, sz, dort.length > 1 ? 3 : 2);
    merke(sx, aufRaster(z), 1);
  }
  return [...stellen.values()].sort(dasBeste(x, z));
}
export const dasBeste = (x, z) => (p, q) => q.wert - p.wert || Math.hypot(p.x - x, p.z - z) - Math.hypot(q.x - x, q.z - z);

// Die geraden Stücke der Bänder: { achse: läuft in Richtung x oder z, w: wo quer dazu, von, bis }
export function strecken(baender) {
  const aus = [];
  for (const { zellen } of baender) {
    for (let i = 0; i < zellen.length - 1;) {
      const quer = zellen[i][0] === zellen[i + 1][0] ? 0 : 1; // diese Koordinate bleibt gleich
      let j = i + 1;
      while (j + 1 < zellen.length && zellen[j + 1][quer] === zellen[i][quer]) j++;
      const enden = [zellen[i][1 - quer], zellen[j][1 - quer]];
      aus.push({ achse: quer ? 'x' : 'z', w: zellen[i][quer], von: Math.min(...enden) - BAND.zelle / 2, bis: Math.max(...enden) + BAND.zelle / 2 });
      i = j;
    }
  }
  return aus;
}

// Stellen neben einem Band, dieselbe Rangfolge wie oben. Sie zählen weniger als eine Reihe, die es auf dieser Seite schon gibt.
// abstaende: so viel Platz bleibt bis zum Bandrand. mitten: Stationen, vor deren Mitte es auch gut steht. band: die Linie dazu
export function stellenAmBand(gerade, andere, a, x, z, { abstaende, mitten = [] }) {
  const stellen = [], ziel = { x, z }, halb = { x: a.b / 2, z: a.t / 2 }, laenge = { x: 'b', z: 't' };
  for (const { achse, w, von, bis } of gerade) {
    const quer = achse === 'x' ? 'z' : 'x', l = ziel[achse], q = ziel[quer], seite = Math.sign(q - w) || 1;
    if (l < von - FANG || l > bis + FANG) continue;
    const drueben = andere.filter((o) => Math.sign(o[quer] - w) === -seite && Math.abs(o[quer] - w) < 3 && o[achse] > von - 1 && o[achse] < bis + 1);
    const merke = (sl, sq, wert) => {
      if (Math.abs(sl - l) > FANG || Math.abs(sq - q) > FANG) return;
      const p = { [achse]: Math.round(sl * 1000) / 1000, [quer]: Math.round(sq * 1000) / 1000 };
      stellen.push({ ...p, wert, band: [[von, bis].map((e) => ({ [achse]: e, [quer]: p[quer] }))].map(([v, b]) => [[v.x, v.z], [b.x, b.z]])[0] });
    };
    const amRand = abstaende.map((d) => w + seite * (BAND.zelle / 2 + d + halb[quer]));
    for (const o of drueben) merke(o[achse], 2 * w - o[quer], 1.95);
    for (const spiegel of new Set(drueben.map((o) => 2 * w - o[quer]))) {
      const reihe = drueben.filter((o) => gleich(2 * w - o[quer], spiegel)).map((o) => ({ w: o[achse], h: o[laenge[achse]] / 2 }));
      if (reihe.length > 1) for (const sl of gleicherAbstand(reihe, halb[achse])) merke(sl, spiegel, 1.8);
      merke(aufRaster(l), spiegel, 0.95);
    }
    for (const sq of amRand) {
      for (const o of [...andere, ...mitten]) if (Math.abs(o[quer] - w) < 3) merke(o[achse], sq, 1.9);
      merke(aufRaster(l), sq, 0.9);
    }
  }
  return stellen.sort(dasBeste(x, z));
}

// Die Hilfslinien dazu: [[x, z], [x, z]], jeweils durch alles, was auf einer Linie steht
export function hilfslinien(andere, a, x, z) {
  const nahe = andere.filter((o) => Math.hypot(o.x - x, o.z - z) < WEIT), linien = [];
  const reihe = nahe.filter((o) => gleich(o.z, z)), spalte = nahe.filter((o) => gleich(o.x, x));
  const enden = (liste, achse, seite) => [Math.min(...liste.map((o) => o[achse] - o[seite] / 2)) - UEBER, Math.max(...liste.map((o) => o[achse] + o[seite] / 2)) + UEBER];
  if (reihe.length) { const [v, b] = enden([...reihe, { ...a, x, z }], 'x', 'b'); linien.push([[v, z], [b, z]]); }
  if (spalte.length) { const [v, b] = enden([...spalte, { ...a, x, z }], 'z', 't'); linien.push([[x, v], [x, b]]); }
  return linien;
}
