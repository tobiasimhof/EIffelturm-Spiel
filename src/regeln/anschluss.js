// Wo geht etwas hinein, wo kommt etwas heraus? Für die Pfeile am Boden, sobald man ein Band zieht oder etwas hinstellt.
// Hinein geht es nur an den Eingängen. Haufen und Formen kann man von jeder Seite leeren, dort ist der Pfeil ein Vorschlag.

import { L } from '../daten/sprache.js';
import { STATIONEN } from '../daten/baustelle.js';
import { darfBand, darfRinne } from './ausbau.js';
import { GIBT, alleStationen, alleVon, alsStation, armSchonDa, quellenBei, zelleFrei } from './bauen.js';
import { bodenHier, quellenOben, zieleOben } from './oben.js';
import { amOfen } from './rinne.js';
import { NIMMT, armBei, armZuviel, artenBeimZiehen, bandZelle, wegeVonArm } from './transport.js';

export const NAME = { erz: L('Erz'), kohle: L('Kohle'), block: L('Blöcke'), traeger: L('Träger') };
const ABSTAND = 0.42; // so weit neben der Station liegt der Pfeil

// Mögliche Seiten einer Station: Stelle davor und Richtung nach außen
function seiten(st) {
  if (st.r) return Array.from({ length: 8 }, (_, i) => { const dx = Math.sin(i * Math.PI / 4), dz = Math.cos(i * Math.PI / 4); return { x: st.x + dx * (st.r + ABSTAND), z: st.z + dz * (st.r + ABSTAND), dx, dz }; });
  return [[-1, 0], [1, 0], [0, 1], [0, -1]].map(([dx, dz]) => ({ x: st.x + dx * (st.b / 2 + ABSTAND), z: st.z + dz * (st.t / 2 + ABSTAND), dx, dz }));
}
const eingaengeVon = (st) => st.rein.map(({ zelle: [x, z], n: [dx, dz] }) => ({ x, z, dx, dz }));
const ausgangVon = ({ raus: [{ ort: [x, z], n: [dx, dz] }] }) => ({ x: x + dx * (0.25 + ABSTAND), z: z + dz * (0.25 + ABSTAND), dx, dz });
// Die Seite, die dem Gegenüber am nächsten liegt
function beste(orte, gegenueber) {
  const weit = (p) => Math.min(...gegenueber.map((g) => Math.hypot(g.x - p.x, g.z - p.z)));
  return [...orte].sort((a, b) => weit(a) - weit(b))[0] ?? null;
}
const waren = (arten) => arten.map((art) => NAME[art]).join(L(' und '));
const hinein = (p, arten) => ({ x: p.x, z: p.z, dx: 0 - p.dx, dz: 0 - p.dz, rein: true, text: L`${waren(arten)} hinein` });
const heraus = (p, text) => ({ x: p.x, z: p.z, dx: p.dx, dz: p.dz, rein: false, text });

// Die Tafeln am Boden, die immer da sind, sobald man Bänder ziehen darf: { x, z, dx, dz (wohin der Pfeil zeigt), rein }
export function tafeln(s) {
  if (!darfBand(s)) return [];
  const schon = new Set(s.baender.map((b) => b.rinne && amOfen(s, b)?.schluessel)), rinne = (st) => st.art === 'ofen' && darfRinne(s) && !schon.has(st.schluessel);
  return alleStationen(s).filter((st) => st.rein && st.art !== 'sammel').flatMap((st) => [
    ...eingaengeVon(st).filter((p) => zelleFrei(s, p.x, p.z)).map((p) => hinein(p, NIMMT[st.art])),
    ...((GIBT[st.art] || rinne(st)) && st.raus.length ? [ausgangVon(st)].filter((p) => zelleFrei(s, p.x, p.z)).map((p) => heraus(p, '')) : []),
  ]);
}

// Auf der Etage und der Hebebühne: Wo fängt ein Band an, und wohin kann es führen?
function oben(s, boden) {
  const { von } = s.bandbau, frei = (p) => zelleFrei(s, p.x, p.z, boden), da = (p, was) => (p ? [{ ...was(p), boden }] : []);
  if (von) return zieleOben(s).filter((st) => st.boden === boden).flatMap((st) => da(beste(eingaengeVon(st).filter(frei), [{ x: von[0], z: von[1] }]), (p) => hinein(p, ['traeger'])));
  return quellenOben(s).flatMap(({ st, anfaenge }) => {
    const orte = anfaenge.filter((e) => e.zelle[2] === boden).map(({ zelle: [x, z], n: [dx, dz] }) => ({ x, z, dx, dz })).filter(frei);
    // An jeder Seite einer reicht als Vorschlag
    return [[1, 0], [-1, 0], [0, 1], [0, -1]].flatMap(([dx, dz]) => da(beste(orte.filter((p) => p.dx === dx && p.dz === dz), [st]), (p) => heraus(p, L('Band hier anfangen'))));
  });
}

// Liste von { x, z, dx, dz (wohin der Pfeil zeigt), rein, text }, oben im Turm mit boden. ort: wo die Anlage gerade landen würde, die man umstellt
export function anschluesse(s, ort = null) {
  if (s.bau && STATIONEN[s.bau.baute.art]) { // eine Anlage, oder ein weiterer Ofen oder ein weiteres Walzwerk
    if (!ort) return [];
    const st = alsStation({ ...s.bau.baute, x: ort.x, z: ort.z, dreh: s.bau.dreh });
    return [...eingaengeVon(st).map((p) => hinein(p, NIMMT[st.art])), ...(st.raus.length ? [heraus(ausgangVon(st), GIBT[st.art] ? L`${waren([GIBT[st.art]])} heraus` : L('Hier arbeitest du'))] : [])];
  }
  if (s.bau?.baute.art === 'kran') return [];
  // An einem Steg hängend füllt sie nur der Kran, auf der Hebebühne ein Band
  if (s.bau?.baute.art === 'sammel') return ort && (!ort.y || ort.boden) ? eingaengeVon(alsStation({ ...s.bau.baute, x: ort.x, z: ort.z, dreh: s.bau.dreh })).map((p) => ({ ...hinein(p, ['traeger']), text: '', ...(ort.boden ? { boden: ort.boden } : {}) })) : [];
  if (!darfBand(s) || (!s.bau && !s.bandbau)) return [];
  if (s.bandbau && bodenHier(s)) return oben(s, bodenHier(s));
  const alle = alleStationen(s), aus = [], frei = (p) => zelleFrei(s, p.x, p.z);
  const eingaenge = (arten) => {
    for (const st of alle) {
      const nimmt = (NIMMT[st.art] ?? []).filter((art) => arten.includes(art));
      if (!nimmt.length) continue;
      const orte = eingaengeVon(st).filter(frei);
      // Viele Eingänge: Einer reicht als Vorschlag
      for (const p of orte.length > 2 ? [beste(orte, alle.filter((o) => nimmt.includes(GIBT[o.art])))] : orte) aus.push(hinein(p, nimmt));
    }
  };
  const ausgaenge = () => {
    for (const st of alle) {
      const art = GIBT[st.art];
      if (!art || (s.bau && armSchonDa(s, st, s.bau.baute))) continue;
      const p = beste((st.raus?.length ? [ausgangVon(st)] : seiten(st)).filter(frei), alle.filter((o) => NIMMT[o.art]?.includes(art)));
      if (p) aus.push(heraus(p, L`${NAME[art]} heraus`));
    }
  };
  if (s.bau) { if (s.bau.baute.art === 'greifarm') ausgaenge(); eingaenge(Object.keys(NAME)); return aus; }
  if (s.bandbau.rinne) {
    // Vorn am Ofen beginnt die Gießrinne
    const an = s.bandbau.von ? [] : alleVon(s, 'ofen').map((st) => st.rinne.find(({ zelle: [x, z] }) => frei({ x, z }))).filter(Boolean);
    return an.map((a) => heraus({ x: a.zelle[0], z: a.zelle[1], dx: a.n[0], dz: a.n[1] }, L('Rinne hier anfangen')));
  }
  if (!s.bandbau.von) {
    // Ein Greifarm ohne Band: Genau dort geht es los
    for (const arm of s.bauten.filter((b) => b.art === 'greifarm' && !wegeVonArm(s, b).length && !armZuviel(s, b))) {
      const art = GIBT[quellenBei(s, arm.x, arm.z)[0]?.art], ziel = art && alle.find((o) => NIMMT[o.art]?.includes(art));
      if (!ziel) continue;
      const w = Math.atan2(ziel.x - arm.x, ziel.z - arm.z), dx = Math.sin(w), dz = Math.cos(w), c = bandZelle(s, arm.x + dx * 0.6, arm.z + dz * 0.6);
      if (c && armBei(s, c)) aus.push(heraus({ x: c[0], z: c[1], dx, dz }, L('Band hier anfangen')));
    }
    if (!aus.length) ausgaenge();
    return aus;
  }
  // Beim Ziehen zählt nur noch, wo das ankommen kann, was der Greifarm am Anfang nimmt
  eingaenge(artenBeimZiehen(s) ?? Object.keys(NAME));
  return aus;
}
