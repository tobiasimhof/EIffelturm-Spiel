// Beim Laden: Plätze der Anlagen prüfen und Spielstände bis v0.13.0 umziehen.
// Damals waren die Maschinen groß und standen neben ihrer Anlage, und ein Band ging überall hinein, wo es nah genug endete.

import { BAUARTEN, STATIONEN, VOR_DEM_TURM } from '../daten/baustelle.js';
import { BAND } from '../daten/werte.js';
import { anlage, anlagen, versetze } from './anlagen.js';
import { darfBand } from './ausbau.js';
import { GIBT, alleHindernisse, alleStationen, liegtImWeg, passt, plaetzeAn, quellenBei, rette, stehtImWeg, stellenFuerArm, zelleFrei } from './bauen.js';
import { abstandZu, schiebeHeraus } from './bewegung.js';
import { NIMMT, bandWeg, hebeBandAuf, wegeVonArm } from './transport.js';
import { bauplatz } from './turmbau.js';

const ALT_NAH = 0.7, ALT_WEIT = 1; // so weit reichten die Greifarme damals
const ALTES_WALZWERK = { x: 2.3, z: -1.3, b: 1.7, t: 1.2 };

// Nur Plätze übernehmen, die es geben kann. Sonst steht die Anlage wieder am Anfangsplatz.
// g: so weit reicht der Bauplatz. neu: Anlagen, die dieser Spielstand noch nicht kennt. Für sie sucht neueGeraete() einen Platz
export function liesAnlagen(roh, g, neu = []) {
  const aus = {};
  for (const id of Object.keys(STATIONEN)) {
    const o = roh?.[id];
    if (!Number.isFinite(o?.x) || !Number.isFinite(o?.z) || ![0, 1, 2, 3].includes(o.dreh)) continue;
    if (o.x > g.x1 && o.x < g.x2 && o.z > g.z1 && o.z < g.z2) aus[id] = { x: o.x, z: o.z, dreh: o.dreh };
  }
  const alle = Object.values(anlagen({ anlagen: aus })).filter((a) => !neu.includes(a.schluessel));
  const zuNah = (a, b) => Math.abs(a.x - b.x) < (a.r ?? a.b / 2) + (b.r ?? b.b / 2) - 0.3 && Math.abs(a.z - b.z) < (a.r ?? a.t / 2) + (b.r ?? b.t / 2) - 0.3;
  return alle.some((a, i) => alle.slice(i + 1).some((b) => zuNah(a, b))) ? {} : aus;
}

// Ist der Platz für ein neues Gerät schon belegt, kommt es an den nächsten freien. Umräumen muss deswegen niemand
export function neueGeraete(s, neu) {
  const { figur, bau } = s, g = bauplatz(s);
  s.figur = { ...figur, x: 99 }; // steht nicht im Weg
  for (const id of neu) {
    const { x, z } = STATIONEN[id], baute = { art: id, anlage: id }, orte = [];
    s.bau = { baute, dreh: 0 };
    for (let a = g.x1; a <= g.x2; a += 0.5) for (let b = g.z1; b <= g.z2; b += 0.5) orte.push({ x: a, z: b, d: Math.hypot(a - x, b - z) });
    const ort = passt(s, baute, x, z, 0) ? null : orte.sort((p, q) => p.d - q.d).find((p) => passt(s, baute, p.x, p.z, 0));
    s.bau = null;
    if (ort) versetze(s, id, { x: ort.x, z: ort.z, dreh: 0 });
  }
  s.figur = figur;
  s.bau = bau;
}

// Die ersten 500 Träger sitzen: Der Stand für Arbeiter und die Ausbildung kommen dazu. Ist dort schon gebaut, rücken sie ein Stück weiter
export const FUER_ARBEITER = ['arbeiter', 'schule'];
export function stelleStaende(s) {
  neueGeraete(s, FUER_ARBEITER.filter((id) => !s.anlagen[id]));
  raeumePlatz(s, FUER_ARBEITER);
  if (s.figur.y < 0.08) schiebeHeraus(s.figur, alleHindernisse(s), bauplatz(s)); // falls man gerade dort steht
  s.mitArbeitern = true;
  s.umbau++;
  s.ereignisse.push({ typ: 'arbeiter-da' });
}
// Steht etwas dort, wo jetzt eine Station ist: Bauten kommen ins Lager, Bänder gibt es als Geld zurück
export function raeumePlatz(s, nur) {
  for (const b of s.bauten.filter((x) => stehtImWeg(s, x, nur))) insLager(s, b);
  for (const b of s.baender.filter((x) => liegtImWeg(s, x, nur))) hebeBandAuf(s, b);
}

export function insLager(s, b) {
  s.bauten.splice(s.bauten.indexOf(b), 1);
  for (const was of ['x', 'z', 'nr', 'ebene', 'boden', 'y']) delete b[was];
  s.lager.push(b);
  s.umbau++;
}

// Bis v0.15.0 stand vor dem Turm ein Seilzug für die Förderbänder. Wer Bänder hat, bekommt genau dort kostenlos eine
// Sammelstation mit denselben vier Eingängen, damit jedes Band weiter ankommt
export function seilzugWeg(s, ort) {
  if (!darfBand(s)) return;
  const da = Number.isFinite(ort?.x) && Number.isFinite(ort?.z) && [0, 1, 2, 3].includes(ort.dreh) ? ort : VOR_DEM_TURM;
  s.bauten.push({ id: s.naechsteId++, art: 'sammel', x: da.x, z: da.z, dreh: da.dreh, traeger: 0 });
  s.umbau++;
}

export function zieheUm(s) {
  const figur = s.figur;
  let geld = s.geld;
  Object.assign(s, { figur: { ...figur, x: 99 }, geld: Infinity }); // Die Figur steht nicht im Weg, und bezahlt ist schon alles
  const alt = new Map(s.bauten.filter((b) => b.art === 'greifarm').map((b) => [b, [b.x, b.z]]));
  // Erst alles aus dem Weg, was selbst einen neuen Platz braucht
  const baender = s.baender.map((band) => ({ band, ziel: zielVon(s, band) }));
  s.baender = [];
  for (const b of s.bauten.filter((x) => x.art === 'form' && stehtImWeg(s, x))) insLager(s, b);
  for (const b of s.bauten.filter((x) => BAUARTEN[x.art].an && !BAUARTEN[x.art].drin && stehtImWeg(s, x))) {
    const ort = plaetzeAn(s, b.art).find((p) => !stehtImWeg(s, { ...b, ...p }));
    if (ort) Object.assign(b, ort); else insLager(s, b);
  }
  // Greifarme am Walzwerk nehmen jetzt am Ausgang
  for (const b of alt.keys()) {
    const [x, z] = [b.x, b.z], quellen = quellenBei(s, x, z);
    const zumTurm = abstandZu(ALTES_WALZWERK, x, z).d <= ALT_NAH && baender.some(({ band, ziel }) => ziel?.art === 'sammel' && reicht(b, band));
    if ((zumTurm ? quellen.some((q) => q.art === 'walzwerk') : quellen.length) && !stehtImWeg(s, b)) continue;
    s.bauten.splice(s.bauten.indexOf(b), 1);
    const ort = stellenFuerArm(s, x, z).map((p) => ({ ...p, d: Math.hypot(p.x - x, p.z - z) })).filter((p) => p.d < 4 && passt(s, b, p.x, p.z, 0) && (!zumTurm || quellenBei(s, p.x, p.z).some((q) => q.art === 'walzwerk'))).sort((p, q) => p.d - q.d)[0];
    s.bauten.push(b);
    if (ort) Object.assign(b, { x: ort.x, z: ort.z, dreh: 0 }); else insLager(s, b);
  }
  // Bänder: Was noch passt, bleibt liegen und wird bis zum Eingang länger. Sonst kommt ein neuer Weg vom Greifarm zum Ziel
  for (const { band, ziel } of baender) {
    const arm = [...alt].find(([b, [x, z]]) => reicht({ x, z }, band) && s.bauten.includes(b) && (!ziel || quellenBei(s, b.x, b.z).some((q) => NIMMT[ziel.art].includes(GIBT[q.art]))))?.[0];
    const erreicht = !arm || reicht(arm, band);
    const heil = !liegtImWeg(s, band) && band.zellen.every((c) => zelleFrei(s, ...c));
    const arme = (z) => s.bauten.filter((b) => b.art === 'greifarm' && reicht(b, { zellen: z })).length;
    let weg = null; // { zellen, hoch }: hoch sind Brücken, die dabei entstehen (bruecke.js)
    if (!ziel) weg = heil && erreicht ? { zellen: band.zellen } : null;
    else {
      if (heil && erreicht) { s.baender.push(band); weg = verlaengert(s, band, ziel); s.baender.pop(); }
      const neu = neuerWeg(s, arm ? naheZellen(s, arm) : [band.zellen[0]].filter((c) => zelleFrei(s, ...c)), ziel);
      if (!weg || (neu && weg.zellen.length > neu.zellen.length + 2 && arme(neu.zellen) >= arme(weg.zellen))) weg = neu; // kein Umweg, nur um altes Band zu behalten
    }
    if (!weg) { geld += band.zellen.length * BAND.preis; for (const w of band.ware) rette(s, w.art, null, w.poliert); continue; }
    s.baender.push({ ...band, ...liegen(weg), ware: band.ware.filter((w) => w.ort <= weg.zellen.length - 1) });
    s.umbau++;
  }
  // Wer Blöcke ohne Band direkt aufs Walzwerk legte, bekommt eins bis zum Eingang
  for (const [b, ort] of alt) {
    if (!s.bauten.includes(b) || abstandZu(ALTES_WALZWERK, ...ort).d > ALT_WEIT || wegeVonArm(s, b).length || !quellenBei(s, b.x, b.z).some((q) => q.art === 'form')) continue;
    const weg = neuerWeg(s, naheZellen(s, b), anlage(s, 'walzwerk'));
    if (weg?.zellen.length < 10) { s.baender.push({ id: s.naechsteId++, ...liegen(weg), ware: [] }); s.umbau++; }
  }
  Object.assign(s, { figur, geld });
  s.umbau++;
}

const reicht = (arm, band) => band.zellen.some((c) => Math.hypot(c[0] - arm.x, c[1] - arm.z) <= ALT_WEIT);
// Wohin führte dieses Band? Die Station, neben der es aufhörte
const zielVon = (s, band) => alleStationen(s).filter((st) => NIMMT[st.art]).map((st) => ({ st, d: abstandZu(st, ...band.zellen.at(-1)).d })).filter((e) => e.d < 1.4).sort((a, b) => a.d - b.d)[0]?.st ?? null;
const kuerzester = (wege) => wege.filter((w) => w.geht).sort((a, b) => a.zellen.length - b.zellen.length)[0] ?? null;
const liegen = ({ zellen, hoch }) => ({ zellen, ...(hoch?.length ? { hoch } : {}) });
const eingaenge = (s, ziel) => ziel.rein.map((e) => e.zelle).filter((c) => zelleFrei(s, ...c));
function verlaengert(s, band, ziel) {
  const ende = band.zellen.at(-1);
  if (ziel.rein.some((e) => Math.hypot(e.zelle[0] - ende[0], e.zelle[1] - ende[1]) < 1e-6)) return band;
  const mehr = kuerzester(eingaenge(s, ziel).map((c) => bandWeg(s, ende, c, band)));
  return mehr && mehr.zellen.length < 10 ? { zellen: [...band.zellen, ...mehr.zellen.slice(1)], hoch: [...(band.hoch ?? []), ...mehr.hoch.map((i) => i + band.zellen.length - 1)] } : null;
}
const neuerWeg = (s, von, ziel) => kuerzester(von.flatMap((a) => eingaenge(s, ziel).map((c) => bandWeg(s, a, c))));
function naheZellen(s, arm) {
  const aus = [], m = [Math.round(arm.x * 2) / 2, Math.round(arm.z * 2) / 2];
  for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) { const c = [m[0] + i / 2, m[1] + j / 2]; if (Math.hypot(c[0] - arm.x, c[1] - arm.z) <= ALT_WEIT && zelleFrei(s, ...c)) aus.push(c); }
  return aus;
}
