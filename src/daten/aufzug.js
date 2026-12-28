// Der Aufzug in der Mitte zwischen den vier Pfeilern: der Boden der beiden Etagen dort, der Schacht, die Kabine und die Hebebühne. Nur Maße, kein 3D.
//
// Alles liegt um die Mitte des Turms herum und ist nach allen vier Seiten gleich. Nur die Kabine nicht: Sie füllt die vordere Hälfte
// des Schachts, und man steigt vorn ein.

import { L } from './sprache.js';
import { TURM_MITTE } from './baustelle.js';
import { BUEHNEN_STUFEN, EBENEN, ETAGEN, ETAGENBODEN, ETAGENSTEG, GERUEST, STEGE_JE, UEBER, ebeneNr, rundgangAussen, rundgangInnen } from './geruest.js';
import { SCHAFT, SPITZE } from './turm.js';

const { x: X, z: Z } = TURM_MITTE;
export const SCHACHT = 1; // so weit reicht der Schacht von der Mitte nach allen Seiten
export const ETAGE_Y = ETAGEN[0].y, ZWEI_Y = ETAGEN[1].y;

export const KABINE = {
  halb: 0.9, vorn: 1, hinten: 0, // innen: nach links und rechts, bis zur Tür und bis zur Rückwand, von der Mitte aus
  hoch: 2.05,
  boden: 0.1, // so hoch liegt ihr Boden, wenn sie unten steht
  tempo: 6.5, anzug: 4.5, // Einheiten je Sekunde, und wie schnell sie anfährt und bremst
  ruf: 1.9, // so nah an der Tür kommt sie von selbst
};
export const BUEHNE_TEMPO = 0.9; // so schnell steigt die Hebebühne
// Die Haltestellen von unten nach oben, so zählen auch die Tasten. An der zweiten Etage hält er erst, wenn sie fertig ist (haltestellen in regeln/aufzug.js)
export const HALTE = [
  { id: 'boden', name: L('Boden'), nach: L('zum Boden') },
  { id: 'etage', name: L('Erste Etage'), nach: L('zur ersten Etage') },
  { id: 'zwei', name: L('Zweite Etage'), nach: L('zur zweiten Etage') },
  { id: 'buehne', name: L('Hebebühne'), nach: L('zur Hebebühne') },
  { id: 'drei', name: L('Dritte Etage'), nach: L('zur dritten Etage') }, // statt der Hebebühne, sobald die abgebaut ist (spitze.js)
];
// Das Wasserrad in der hinteren Hälfte des Schachts: eine endlose Kette über zwei Räder. Unten schöpft es Träger aus dem Trog auf der ersten Etage,
// links steigen sie hinauf, oben über das Rad, und rechts landen sie im Trog auf der Hebebühne. Wie viele je Minute, steht in werte.js (rad)
const R = 0.8;
export const RAD = {
  r: R, y: 1.55, // so groß sind die Räder, und so hoch über dem Boden liegt ihre Achse
  abstand: 0.9, // von Haken zu Haken
  buendel: 5, // so viele Träger hängen höchstens an einem Haken
  vor: 0.5 * Math.PI * R, // Weg auf der Kette vom Trog bis links ans untere Rad. Von dort geht es senkrecht hinauf
  nach: Math.PI * R + 0.75, // und vom oberen Rad links bis in den Trog dort
  // Der Trog, unten und oben gleich: von der Mitte aus
  trog: { x: 0, z: -0.5, b: 2, t: 1, h: 0.62 },
  // Rundherum liegen die Bandstücke, die dort ankommen oder anfangen: hinten vier, links und rechts je zwei. Stelle und Richtung nach außen
  zellen: [...[-0.75, -0.25, 0.25, 0.75].map((x) => [x, -1.25, 0, -1]), ...[-1, 1].flatMap((i) => [-0.75, -0.25].map((z) => [i * 1.25, z, i, 0]))],
};
export const WARTET = 30; // so viele Sekunden wartet die Bühne höchstens, bis alle Monteure zurück sind
// Hier steht man vor der Tür
export const TUER = { x: X, z: Z + KABINE.vorn + 0.55 };

// Eine Fläche oder ein Seil, von der Mitte aus gemessen
const flaeche = (x1, x2, z1, z2, y = 0) => ({ x1: X + x1, x2: X + x2, z1: Z + z1, z2: Z + z2, y });
const seil = (x1, z1, x2, z2, y = 0) => ({ ...flaeche(Math.min(x1, x2), Math.max(x1, x2), Math.min(z1, z2), Math.max(z1, z2), y), von: [X + x1, Z + z1], bis: [X + x2, Z + z2], schraeg: 0 });
// Ein Quadrat mit dem Schacht in der Mitte, r: halbe Kantenlänge
const rundherum = (r, y) => [flaeche(-r, r, SCHACHT, r, y), flaeche(-r, r, -r, -SCHACHT, y), flaeche(-r, -SCHACHT, -SCHACHT, SCHACHT, y), flaeche(SCHACHT, r, -SCHACHT, SCHACHT, y)];

// Der Boden in der Mitte der beiden Etagen. Er liegt da, sobald alle vier Pfeiler mit ihrem Teil fertig sind. loch: so weit reicht er von der Mitte aus
export const MITTEN = ETAGEN.map(({ stufe, y, ab }) => { const loch = X - GERUEST[ebeneNr(0, stufe)].aussen.x2; return { pfeiler: 0, ab, alle: true, y, loch, flaechen: rundherum(loch, y), seile: [], bretter: [], treppe: null }; });
export const MITTENBODEN = MITTEN[0], LOCH = MITTENBODEN.loch;
// Auf diesem Holz liegen auf der ersten Etage Förderbänder. Der Boden in den Pfeilern ist ein Brett höher und gehört nicht dazu
const PFEILER = [0, 1, 2, 3];
export const BANDBODEN = [...PFEILER.flatMap((p) => GERUEST[ETAGENSTEG(p)].flaechen).filter((f) => Math.abs(f.y - ETAGE_Y) < 1e-6), ...ETAGENBODEN.filter((e) => !e.etage && e.feld !== undefined).flatMap((e) => e.flaechen), ...MITTENBODEN.flaechen];
export const ETAGENTREPPEN = PFEILER.flatMap((p) => [EBENEN, EBENEN + 1].map((stufe) => GERUEST[ebeneNr(p, stufe)].treppe));
// Seile um den leeren Schacht, bis der Aufzug da ist
const S = SCHACHT;
export const UM_DEN_SCHACHT = [seil(-S, S, S, S), seil(S, S, S, -S), seil(S, -S, -S, -S), seil(-S, -S, -S, S)];

// Dieser Platz am Boden muss frei sein, mit etwas Abstand vor der Tür
export const AUFZUG_PLATZ = { schluessel: 'aufzug', art: 'aufzug', x: X, z: Z + 0.4, b: 2.5, t: 3.3, h: 3 };

// Die Hebebühne auf jeder Ebene, auf der sie hält: ein Kreuz, das genau zwischen die Stege passt. Weil der Turm schmaler wird, wird sie es auch.
// { stufe, y, ab, halb, lang, auf, flaechen, seile (sie steht), rand (sie steigt) }, Flächen und Seile auf Höhe 0
// auf: Kommt zwischen zwei Pfeilern eine Treppe herauf, bleibt dort offen, sonst null. arm: auf welchen Armen, 'x' links und rechts, 'z' vorn und hinten.
// Die Öffnung liegt quer dazu zwischen „innen“ und halb und längs zwischen „von“ und „bis“. holz: Daneben liegt am Rand wieder Holz, der Rest ist das Podest am Steg
function oeffnung({ aussen: a, treppe: t }, lang) {
  if (!t) return null;
  const g = X - a.x2, KOPF = 0.8; // so weit unten auf der Treppe reicht der Platz für den Kopf auch unter der Bühne
  if (t.seite === 2) { const von = X - t.x2 + KOPF; return { arm: 'x', innen: t.z1 - Z, von, bis: X - t.x1, holz: [g, von] }; }
  if (t.seite === 1) { const bis = t.z2 - Z - KOPF; return { arm: 'z', innen: X - t.x2, von: t.z1 - Z, bis, holz: [bis, lang] }; }
  return null;
}
function buehne(stufe) {
  const e = GERUEST[ebeneNr(0, stufe)], { aussen: a, y, ab } = e, g = X - a.x2, lang = X - a.x1, auf = oeffnung(e, lang), aus = { stufe, y, ab, halb: g, lang, auf, flaechen: rundherum(g, 0), seile: [], rand: [] };
  for (const arm of ['x', 'z']) for (const s of [-1, 1]) {
    // u läuft den Arm entlang nach außen, v quer dazu
    const hier = auf?.arm === arm ? auf : null, quer = hier ? hier.innen : g, ort = (u, v) => (arm === 'x' ? [s * u, v] : [v, s * u]), [aussen, innen] = [(...w) => aus.seile.push(seil(...w)), (...w) => aus.rand.push(seil(...w))];
    const holz = (u1, u2, v1, v2) => { const [x1, z1] = ort(u1, v1), [x2, z2] = ort(u2, v2); aus.flaechen.push(flaeche(Math.min(x1, x2), Math.max(x1, x2), Math.min(z1, z2), Math.max(z1, z2))); };
    holz(g, lang, -quer, quer);
    aussen(...ort(lang, -g), ...ort(lang, g));
    if (!hier) { innen(...ort(lang, -g), ...ort(lang, g)); for (const q of [-1, 1]) innen(...ort(g, q * g), ...ort(lang, q * g)); continue; }
    const [h1, h2] = hier.holz, kante = h1 > g + 1e-6 ? h1 : h2; // dort hört das Holz am Rand auf
    innen(...ort(lang, -(h2 === lang ? g : quer)), ...ort(lang, h2 === lang ? g : quer));
    for (const q of [-1, 1]) {
      holz(h1, h2, Math.min(q * quer, q * g), Math.max(q * quer, q * g));
      innen(...ort(h1, q * g), ...ort(h2, q * g));
      // Um die Öffnung herum. Zum Steg hin ist sie offen, solange die Bühne steht
      for (const lege of [aussen, innen]) lege(...ort(kante, q * quer), ...ort(kante, q * g));
      aussen(...ort(hier.von, q * quer), ...ort(hier.bis, q * quer));
      innen(...ort(h1 > g + 1e-6 ? g : kante, q * quer), ...ort(h1 > g + 1e-6 ? kante : lang, q * quer));
      if (h1 > g + 1e-6) innen(...ort(g, q * quer), ...ort(g, q * g));
    }
  }
  // Über der zweiten Etage liegt kein Steg daneben: Das Seil bleibt hängen, nur an den Leitern ist es offen
  // Im Schaft ist es überall dort offen, wo gleich darunter der Rundgang liegt: Dort stehen die Leitern, und man kann hinunter- und hinaufspringen
  if (e.imSchaft) {
    const von = Math.max(g, rundgangInnen(e.imSchaft) + 0.2), bis = rundgangAussen(e.imSchaft) - 0.2;
    aus.seile = aus.rand.flatMap((r) => {
      const hochkant = r.x1 === r.x2, quer = (hochkant ? r.x1 - X : r.z1 - Z), s = Math.sign(hochkant ? r.z1 + r.z2 - 2 * Z : r.x1 + r.x2 - 2 * X);
      if (Math.abs(quer) > g + 1e-6) return [r]; // ganz außen am Arm
      return [[g, von], [bis, lang]].filter(([a, b]) => b - a > 0.1).map(([a, b]) => (hochkant ? seil(quer, s * a, quer, s * b) : seil(s * a, quer, s * b, quer)));
    });
  } else if (e.schwebt) { const { z2 } = e.leiter; aus.seile = aus.rand.flatMap((r) => { const s = Math.sign(r.z2 - Z); return r.x1 !== r.x2 || Math.abs(r.x1 - X) > g + 1e-6 ? [r] : [seil(r.x1 - X, s * (z2 - Z + 0.05), r.x1 - X, s * lang)]; }); }
  return aus;
}
export const BUEHNEN = BUEHNEN_STUFEN.map(buehne);

// Der Rundgang um den Schaft: Bohlen rund um den Turm, innen und außen ein Seil. Er hängt an der Hebebühne, eine Ebene tiefer.
// Einer je Ebene, denn der Turm wird schmaler. Den ersten braucht es erst, wenn die Bühne über die Ebene UEBER hinausfährt: Davor steht man auf der zweiten Etage
const quadrat = (r) => [[-r, r, r, r], [r, r, r, -r], [r, -r, -r, -r], [-r, -r, -r, r]].map((w) => seil(...w));
// Die dritte Etage. Sie liegt genau dort, wo die Hebebühne zuletzt hielt, und hat dieselbe Form wie die: ein Boden rund um den Schacht, außen ein Seil
export const DRITTE = { ...BUEHNEN.at(-1), halb: SPITZE.halb, lang: SPITZE.halb, flaechen: rundherum(SPITZE.halb, 0), seile: quadrat(SPITZE.halb), rand: quadrat(SPITZE.halb) };
export const RUNDGANG = Array.from({ length: SCHAFT.ebenen }, (_, k) => {
  if (!k) return null;
  const i = rundgangInnen(k), a = rundgangAussen(k);
  return { k, y: SCHAFT.y(k), innen: i, aussen: a, flaechen: [flaeche(-a, a, i, a), flaeche(-a, a, -a, -i), flaeche(-a, -i, -i, i), flaeche(i, a, -i, i)], seile: [...quadrat(a), ...quadrat(i)] };
});

// Was auf der Bühne steht, fährt mit nach oben und bleibt an seinem Platz. Gebaut wird deshalb nur dort, wo sie auf jeder Ebene breit genug ist:
// drei Rechtecke um die Mitte herum, { b, t } jeweils bis zur halben Breite und Tiefe
const [HALB, LANG] = ['halb', 'lang'].map((was) => Math.min(...BUEHNEN.map((b) => b[was]))), OFFEN = BUEHNEN.map((b) => b.auf).filter((o) => o?.arm === 'x'); // vorn und hinten reicht keine Öffnung bis in die Baufläche
export const BAUFELD = [{ b: HALB, t: LANG }, { b: LANG, t: Math.min(...OFFEN.map((o) => o.innen)) }, { b: Math.min(...OFFEN.map((o) => o.von)), t: HALB }];

// Darum geht man auf der Bühne herum, je Ebene: die vier Pfeiler, der Schacht, die Öffnungen an den Treppen und die Leitern. { x, z, b, t }
const kasten = ({ x1, x2, z1, z2 }) => ({ x: (x1 + x2) / 2, z: (z1 + z2) / 2, b: x2 - x1, t: z2 - z1 });
const stiegenNach = (p, stufe) => { const e = stufe <= STEGE_JE ? GERUEST[ebeneNr(p, stufe)] : null; return e ? [e.treppe, e.leiter].filter((t) => t && Math.min(Math.abs((t.x1 + t.x2) / 2 - X), Math.abs((t.z1 + t.z2) / 2 - Z)) < 4) : []; }; // nur, was auf der Seite zur Mitte steht
export const UM_HERUM = Object.fromEntries(BUEHNEN.map(({ stufe, auf, halb }) => [stufe, [
  { x: X, z: Z, b: 2 * SCHACHT, t: 2 * SCHACHT },
  // Über der zweiten Etage ist neben der Bühne nichts, sonst liegen dort die Stege
  ...PFEILER.flatMap((p) => [GERUEST[ebeneNr(p, stufe)][stufe >= UEBER ? 'aussen' : 'innen'], ...stiegenNach(p, stufe + 1)]).map(kasten),
  ...(auf ? [-1, 1].flatMap((s) => [-1, 1].map((q) => { const laengs = (s * (auf.von + auf.bis)) / 2, quer = (q * (auf.innen + halb)) / 2, l = auf.bis - auf.von, w = halb - auf.innen; return auf.arm === 'x' ? { x: X + laengs, z: Z + quer, b: l, t: w } : { x: X + quer, z: Z + laengs, b: w, t: l }; })) : []),
]]));
// Darum geht man auf dem Rundgang herum: um den Turm und um die Leitern. Auf der zweiten Etage steht man innen, da ist statt des Turms nur der Schacht im Weg
export const UM_DEN_TURM = RUNDGANG.map((r, k) => { const d = 2 * (r?.innen ?? SCHACHT); return [{ x: X, z: Z, b: d, t: d }, ...PFEILER.flatMap((p) => { const e = GERUEST[ebeneNr(p, UEBER + k)]; return (e.leitern ?? [e.leiter]).map(kasten); })]; });
// Vor den Leitern muss auf der Baufläche Platz bleiben: Rechtecke um die Mitte herum, eins für jede der vier Ecken. Von innen nach außen
export const VOR_LEITERN = BUEHNEN.map((b) => b.stufe < STEGE_JE && GERUEST[ebeneNr(0, b.stufe + 1)].leiter).filter((t) => t && X - t.fuss[0] < HALB).map((t) => ({ x1: X - t.fuss[0] - 0.3, x2: HALB, z1: t.z1 - Z, z2: t.z2 - Z }));
