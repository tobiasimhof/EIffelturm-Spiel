// Beim Hinstellen springt etwas in eine Linie mit seinesgleichen und übernimmt den Abstand, den die anderen schon haben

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
  return [...stellen.values()].sort((p, q) => q.wert - p.wert || Math.hypot(p.x - x, p.z - z) - Math.hypot(q.x - x, q.z - z));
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
