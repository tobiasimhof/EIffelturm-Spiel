// Oben im Turm bauen: Förderbänder auf der ersten Etage und auf der Hebebühne, dazu Sammelstationen auf der Bühne. Ohne 3D.
//
// Etage und Bühne sind jeweils ein eigener „Boden“, ihre Bandstücke heißen [x, z, 'etage'] und [x, z, 'buehne'] (raster.js).
// Greifarme gibt es dort nicht: Ein Band fängt direkt an einer Sammelstation an, die außen am Steg der Etage hängt, oder auf der Bühne am Wasserrad.
// Was auf der Bühne steht (boden: 'buehne'), fährt mit ihr hinauf: y ist ihre Höhe, ebene der Steg des Pfeilers daneben.

import { L } from '../daten/sprache.js';
import { BANDBODEN, BAUFELD, BUEHNEN, ETAGENTREPPEN, ETAGE_Y, SCHACHT, UM_HERUM, VOR_LEITERN } from '../daten/aufzug.js';
import { BAUARTEN, TURM_MITTE, istHinten, istRechts, pfeilerBei } from '../daten/baustelle.js';
import { EBENEN, GERUEST, ebeneNr } from '../daten/geruest.js';
import { BAND, FIGUR } from '../daten/werte.js';
import { rasterPlaetze } from './anlagen.js';
import { buehneRuht, buehneWill, hatAufzug, inKabine } from './aufzug.js';
import { umgehe } from './bewegung.js';
import { alsStation, passt, stationenOben } from './bauen.js';
import { radStationen } from './rad.js';
import { OBEN, aufZelle, bodenVon, gleich, nr } from './raster.js';

const { x: X, z: Z } = TURM_MITTE, HALB = BAND.zelle / 2;

// ---------- Welcher Boden? ----------

export const bodenHoehe = (s, boden) => (boden === 'etage' ? ETAGE_Y : boden === 'buehne' ? s.aufzug.buehne : 0);
// Auf welchem davon steht die Figur? undefined: auf keinem, also am Boden oder sonstwo am Turm. Wer hochspringt, ist noch darauf
export function bodenHier(s) {
  if (!hatAufzug(s) || !(s.figur.y > 1) || inKabine(s)) return undefined;
  const auf = (y) => y > 0 && s.figur.y > y - 0.1 && s.figur.y < y + 1;
  return auf(ETAGE_Y) ? 'etage' : !s.aufzug.abgebaut && auf(s.aufzug.buehne) ? 'buehne' : undefined; // auf der dritten Etage baut man nichts hin
}
// Kann man hier Bänder legen? Unten überall, oben nur auf diesen beiden Böden
export const kannBand = (s) => !inKabine(s) && (!(s.figur.y > 1) || !!bodenHier(s));

// ---------- Wo ist Platz? ----------

const trifft = (a, f, mehr = -1e-6) => a.x + a.b / 2 > f.x1 - mehr && a.x - a.b / 2 < f.x2 + mehr && a.z + a.t / 2 > f.z1 - mehr && a.z - a.t / 2 < f.z2 + mehr;
const TIEF = SCHACHT, IM_SCHACHT = { x1: X - TIEF, x2: X + TIEF, z1: Z - TIEF, z2: Z + TIEF };
const VOR_LEITER = VOR_LEITERN.flatMap(({ x1, x2, z1, z2 }) => [-1, 1].flatMap((i) => [-1, 1].map((j) => ({ x1: X + Math.min(i * x1, i * x2), x2: X + Math.max(i * x1, i * x2), z1: Z + Math.min(j * z1, j * z2), z2: Z + Math.max(j * z1, j * z2) }))));
const VOR_DER_TUER = { x1: X - 0.9, x2: X + 0.9, z1: Z + TIEF, z2: Z + TIEF + 1.1 };
// Liegt alles davon dort, wo die Bühne auf jeder Ebene breit genug ist? Sie ist ein Kreuz, deshalb reichen die vier Ecken
const imFeld = (x, z, mehr) => BAUFELD.some((f) => Math.abs(x - X) <= f.b + mehr && Math.abs(z - Z) <= f.t + mehr);
const ganzImFeld = (a, mehr) => [-1, 1].every((i) => [-1, 1].every((j) => imFeld(a.x + (i * a.b) / 2, a.z + (j * a.t) / 2, mehr)));
const PROBEN = [-0.96, -0.48, 0, 0.48, 0.96].map((w) => w * HALB);
const aufHolz = (x, z) => PROBEN.every((dx) => PROBEN.every((dz) => BANDBODEN.some((f) => x + dx > f.x1 - 0.011 && x + dx < f.x2 + 0.011 && z + dz > f.z1 - 0.011 && z + dz < f.z2 + 0.011)));
const gemerkt = new Map(); // der Boden selbst ändert sich nie
export function bodenZelle(c) {
  const id = nr(c);
  if (!gemerkt.has(id)) {
    const a = { x: c[0], z: c[1], b: BAND.zelle, t: BAND.zelle };
    // Auf der Bühne darf ein Band ganz am Rand ein wenig überstehen
    gemerkt.set(id, !trifft(a, IM_SCHACHT) && (c[2] === 'etage' ? aufHolz(c[0], c[1]) && !ETAGENTREPPEN.some((t) => trifft(a, t)) : ganzImFeld(a, 0.08)));
  }
  return gemerkt.get(id);
}
export const lagerAufBuehne = (s) => s.bauten.filter((b) => b.boden);
const ueberlappt = (a, o, luecke) => Math.abs(a.x - o.x) < (a.b + o.b) / 2 + luecke - 1e-6 && Math.abs(a.z - o.z) < (a.t + o.t) / 2 + luecke - 1e-6;
// Passt an diese Stelle ein Bandstück? Für viele hintereinander wird nur einmal zusammengesucht, was im Weg steht
export function obenPruefer(s) {
  const belegt = new Set(s.baender.filter(bodenVon).flatMap((b) => b.zellen.map(nr))), steht = lagerAufBuehne(s).map(alsStation), da = hatAufzug(s);
  return (c) => da && !!bodenHoehe(s, c[2]) && bodenZelle(c) && !belegt.has(nr(c)) && (c[2] === 'etage' || !steht.some((o) => ueberlappt({ x: c[0], z: c[1], b: BAND.zelle, t: BAND.zelle }, o, -0.02)));
}

// ---------- Sammelstationen auf der Bühne ----------

// Warum geht es an dieser Stelle nicht? a: das Neue als Station
export const aufBauflaeche = (a) => !trifft(a, IM_SCHACHT) && ganzImFeld(a, 0.02);
export function warumNichtAufBuehne(s, a) {
  if (a.art !== 'sammel') return L('Das geht nur unten am Boden');
  if (!buehneRuht(s)) return L('Warte, bis die Hebebühne steht');
  if (!aufBauflaeche(a)) return L('Hier wird die Hebebühne weiter oben zu schmal');
  if (trifft(a, VOR_DER_TUER)) return L('Vor dem Aufzug muss es frei bleiben');
  if (VOR_LEITER.some((f) => trifft(a, f))) return L('Hier muss Platz für die Leiter bleiben');
  if (lagerAufBuehne(s).some((b) => ueberlappt(a, alsStation(b), 0.1))) return L('Hier passt es nicht');
  if (s.baender.some((b) => bodenVon(b) === 'buehne' && b.zellen.some(([x, z]) => ueberlappt(a, { x, z, b: BAND.zelle, t: BAND.zelle }, 0)))) return L('Hier liegt ein Förderband');
  const f = s.figur;
  if (Math.abs(f.y - s.aufzug.buehne) < 1 && Math.abs(f.x - a.x) < a.b / 2 + FIGUR.radius - 0.1 && Math.abs(f.z - a.z) < a.t / 2 + FIGUR.radius - 0.1) return L('Hier stehst du selbst');
  return null;
}
// Die nächste freie Stelle auf der Bühne zu (x, z), sonst die nächste im Raster. d: so weit weg
export function stelleAufBuehne(s, baute, x, z, dreh) {
  const orte = rasterPlaetze(alsStation({ ...baute, x: 0, z: 0, dreh }), x - OBEN.x, z - OBEN.z).map((p) => ({ x: p.x + OBEN.x, z: p.z + OBEN.z, dreh, boden: 'buehne' })).map((p) => ({ ...p, d: Math.hypot(p.x - x, p.z - z) }));
  const gut = orte.find((p) => p.d < 0.75 && passt(s, baute, p.x, p.z, dreh, 0, 'buehne'));
  return { ...(gut ?? orte[0]), y: s.aufzug.buehne, passt: !!gut };
}
// So hoch ist sie jetzt, und an diesem Steg wird weitergebaut. Unterwegs gilt noch der alte
export function rueckeMit(s, b) {
  const stufe = BUEHNEN.findLast((x) => x.y <= s.aufzug.buehne + 1e-6)?.stufe ?? BUEHNEN[0].stufe;
  const ebene = ebeneNr(pfeilerBei(b.x, b.z), stufe);
  if (b.ebene !== ebene) s.umbau++;
  Object.assign(b, { boden: 'buehne', y: s.aufzug.buehne, ebene });
}
export function fahreMit(s) { for (const b of lagerAufBuehne(s)) if (b.y !== s.aufzug.buehne) rueckeMit(s, b); }
// Bevor die Bühne steigt, wartet sie, bis alle zurück sind, die von hier aus unterwegs sind (aufzug.js). Neu geht dann keiner mehr los
export const bleibtHier = (s, lager) => !!lager.boden && (buehneWill(s) || !buehneRuht(s));

// Hier steht ein Monteur neben seiner Station auf der Bühne: auf der Seite zu seinem Pfeiler. frei: Von dort geht er geradeaus, wohin er muss
const NEBEN = 0.2, RAND = BUEHNEN.at(-1).halb;
export function platzNeben({ x, z, dreh, ebene }) {
  const { pfeiler: p } = GERUEST[ebene], sx = istRechts(p) ? 1 : -1, sz = istHinten(p) ? -1 : 1;
  const u = (x - X) * sx, v = (z - Z) * sz, { b, t } = BAUARTEN.sammel, [hb, ht] = dreh % 2 ? [t / 2, b / 2] : [b / 2, t / 2], fertig = (c, d) => ({ ebene, x: X + c * sx, z: Z + d * sz, frei: true });
  // Wo auf irgendeiner Ebene der Platz für eine Treppe offen ist, steht er auf der anderen Seite. laengs, quer: von der Mitte aus auf diesem Arm
  // Über der zweiten Etage liegt neben der Bühne kein Steg mehr: Ganz am Rand steht er auch dort innen
  const draussen = (quer) => !!GERUEST[ebene].schwebt && quer > RAND - 0.12;
  const offen = (arm, laengs, breit, quer) => draussen(quer) || BUEHNEN.some(({ auf: e }) => e?.arm === arm && laengs + breit > e.von - 0.4 && laengs - breit < e.bis + 0.4 && quer > e.innen - 0.1);
  if (v >= u) return fertig(offen('z', v, 0, u + hb + NEBEN) ? u - hb - NEBEN : u + hb + NEBEN, v);
  return fertig(u, offen('x', u, hb, v + ht + NEBEN) ? v - ht - NEBEN : v + ht + NEBEN);
}
// Geradeaus über die Bühne von a nach b, nur um das herum, was dort im Weg ist. Gibt die Punkte nach a zurück
export const quer = (stufe, a, b) => umgehe(a, b, UM_HERUM[stufe]);
export function querLang(stufe, a, b) {
  let l = 0, von = a;
  for (const p of quer(stufe, a, b)) { l += Math.hypot(p[0] - von[0], p[1] - von[1]); von = p; }
  return l;
}

// ---------- Wo Bänder anfangen und enden ----------

// Alles, wohin ein Band führen kann: unten jede Station, oben das Wasserrad und was auf der Bühne steht
export const zieleOben = (s) => [...radStationen(s), ...lagerAufBuehne(s).map(alsStation)];

const HINEIN = [[0, -1], [-1, 0], [0, 1], [1, 0]]; // von einer Station außen am Steg nach innen, je nachdem, wie sie hängt (dreh)
// Hier fängt ein Band an dieser Station an: [{ zelle, n: Richtung von der Station weg }]
function anfaengeAn(st) {
  if (st.art === 'radoben') return st.raus;
  const n = HINEIN[st.dreh], tief = (n[0] ? st.b : st.t) / 2, breit = (n[0] ? st.t : st.b) / 2, aus = new Map();
  for (let vor = 0.3; vor < 0.9 && !aus.size; vor += 0.1) for (const quer of [-0.5, 0, 0.5]) {
    const zelle = aufZelle(st.x + n[0] * (tief + vor) + n[1] * quer, st.z + n[1] * (tief + vor) + n[0] * quer, 'etage'), seitlich = n[0] ? zelle[1] - st.z : zelle[0] - st.x;
    if (Math.abs(seitlich) <= breit && bodenZelle(zelle)) aus.set(nr(zelle), { zelle, n });
  }
  return [...aus.values()];
}
// Alle Stationen, an denen oben ein Band anfangen kann: [{ st, anfaenge }]
export const quellenOben = (s) => (!hatAufzug(s) ? [] : [...stationenOben(s).filter((st) => st.art === 'sammel' && !st.boden && GERUEST[st.ebene].stufe === EBENEN), ...radStationen(s).filter((st) => st.art === 'radoben')]).map((st) => ({ st, anfaenge: anfaengeAn(st) }));
// Gibt es an dieser Stelle etwas, das ein Band hier belädt? { st, zelle, n } oder null
export function quelleAn(s, c, quellen = c?.[2] ? quellenOben(s) : []) {
  for (const { st, anfaenge } of quellen) { const a = anfaenge.find((e) => gleich(e.zelle, c)); if (a) return { st, ...a }; }
  return null;
}
