// Formen, Maschinen und ganze Anlagen hinstellen, umstellen und wieder ins Lager legen. Oben am Turm: aufhaengen.js

import { L } from '../daten/sprache.js';
import { BAUARTEN, GRENZE, SOCKEL, STATIONEN, aufgestellt, gedreht, mitSeiten } from '../daten/baustelle.js';
import { FREIHALTEN, GERUEST, STEGE_JE, haengeSeiten } from '../daten/geruest.js';
import { AUFZUG_PLATZ } from '../daten/aufzug.js';
import { LOESCHWAGEN } from '../daten/streik.js';
import { BAND, FIGUR, GREIFARM } from '../daten/werte.js';
import { darfRinne } from './ausbau.js';
import { anlage, gibtEs, offeneAnlagen, rasterPlaetze, unterTurm, versetze } from './anlagen.js';
import { kannHaengen, mastGeht, stegHier, stelleAmSteg, warumNichtOben } from './aufhaengen.js';
import { abstandZu } from './bewegung.js';
import { aufRaster, dasBeste, hilfslinien, stellenAmBand, stellenInLinie, strecken } from './einrasten.js';
import { aufzugAmBoden, aufzugStationen, hatAufzug, inKabine, kenntAufzug } from './aufzug.js';
import { bauplatz } from './turmbau.js';
import { bodenHier, obenPruefer, rueckeMit, stelleAufBuehne, warumNichtAufBuehne } from './oben.js';
import { radStationen } from './rad.js';
import { fernrohre } from './fernrohr.js';
import { aufZelle, bodenVon } from './raster.js';
import { legeEinen, nimmEinen } from './sorten.js';
import { NEUES_WERK } from './werke.js';
import { ebeneVon } from './klettern.js';

const LUECKE = 0.1;

// Von hier kann ein Greifarm etwas nehmen, und zwar das
export const GIBT = { erz: 'erz', kohle: 'kohle', form: 'block', walzwerk: 'traeger', sammel: 'traeger' };

// Eine Baute so, wie die anderen Regeln eine Station sehen. Auch eine Anlage, die man gerade umstellt
export function alsStation(b) {
  if (b.anlage) return aufgestellt(b.anlage, b);
  const m = BAUARTEN[b.art], quer = b.dreh % 2 === 1, hoch = b.boden ? { ebene: b.ebene, y: b.y, boden: b.boden } : b.ebene ? { ebene: b.ebene, y: GERUEST[b.ebene].y } : {};
  if (m.rein) { const st = mitSeiten(m, b), rein = b.boden ? st.rein.map((e) => ({ ...e, zelle: aufZelle(...e.zelle, b.boden) })) : st.rein; return { ...st, rein, schluessel: `baute-${b.id}`, art: b.art, baute: b, ...hoch }; }
  return { schluessel: `baute-${b.id}`, art: b.art, name: m.name, x: b.x, z: b.z, b: quer ? m.t : m.b, t: quer ? m.b : m.t, h: m.h, baute: b, ...hoch };
}
// Was man gerade umstellt, steht solange nirgends. Eine Maschine wandert mit ihrer Anlage mit
// (drin: gehört zur Anlage, auf der es steht, und ist keine eigene Station)
const steht = (s) => { const weg = s.bau?.baute.anlage; return s.bauten.filter((b) => !BAUARTEN[b.art].drin && !b.ebene && (!weg || BAUARTEN[b.art].an !== weg)); };
// Alles, was am Boden steht
export function alleStationen(s) {
  const weg = s.bau?.baute.anlage, da = offeneAnlagen(s);
  return [...(weg ? da.filter((st) => st.schluessel !== weg) : da), ...steht(s).map(alsStation)];
}
// Alle Öfen oder alle Walzwerke, das erste zuerst. Das zählt auch, solange man es umstellt
export const alleVon = (s, art) => [anlage(s, art), ...s.bauten.filter((b) => b.art === art).map(alsStation)];
export const alleHindernisse = (s) => [...alleStationen(s), ...SOCKEL, ...aufzugAmBoden(s)];
// Was oben an einem Steg hängt oder auf der Hebebühne steht (mit ebene und y), und alles zusammen. Beim Streik steht der Löschwagen vor dem Tor
export const stationenOben = (s) => s.bauten.filter((b) => b.ebene).map(alsStation);
export const stationenUeberall = (s) => [...alleStationen(s), ...stationenOben(s), ...(s.streik.an ? [LOESCHWAGEN] : []), ...(inKabine(s) ? [] : radStationen(s)), ...aufzugStationen(s), ...fernrohre(s)];
// Woran die Figur stößt. In den Aufzug geht sie hinein, seine Wände stehen in aufzug.js
export const hindernisseUeberall = (s) => [...alleStationen(s), ...SOCKEL, ...stationenOben(s), ...fernrohre(s)];

function ueberlappt(a, o, luecke = LUECKE) {
  if (a.r && !o.r) return ueberlappt(o, a, luecke);
  const dx = Math.abs(a.x - o.x), dz = Math.abs(a.z - o.z);
  if (o.r) return Math.hypot(Math.max(0, dx - (a.r ? 0 : a.b / 2)), Math.max(0, dz - (a.r ? 0 : a.t / 2))) < o.r + (a.r ?? 0) + luecke;
  return dx < (a.b + o.b) / 2 + luecke - 1e-6 && dz < (a.t + o.t) / 2 + luecke - 1e-6;
}
const alsZelle = ([x, z]) => ({ x, z, b: BAND.zelle, t: BAND.zelle });
// Hat man den Bauplan für den Aufzug, bleibt sein Platz frei. Was dort schon steht, bleibt stehen, bis man es selbst umstellt
const imAufzug = (s, a) => kenntAufzug(s) && ueberlappt(a, AUFZUG_PLATZ, -0.02);
export const aufzugPlatzFrei = (s) => hatAufzug(s) || ![...alleStationen(s), ...unten(s).flatMap((b) => b.zellen).map(alsZelle)].some((o) => ueberlappt(AUFZUG_PLATZ, o, -0.02));

// Kommt mit einer neuen Version etwas dazu, steht in alten Spielständen vielleicht schon etwas an seinem Platz. nur: die Schlüssel der Anlagen, um die es geht
const imWegVon = (s, a, ausser, nur) => (nur ? alleHindernisse(s).filter((o) => nur.includes(o.schluessel)) : [...alleHindernisse(s), ...FREIHALTEN]).some((o) => (!ausser || o.baute !== ausser) && ueberlappt(a, o, -0.02));
export const stehtImWeg = (s, b, nur) => (b.boden ? false : b.ebene ? !nur && !!warumNichtOben(s, alsStation(b), stationenUeberall(s).filter((o) => o.baute !== b)) : !BAUARTEN[b.art].drin && imWegVon(s, alsStation(b), b, nur));
export const liegtImWeg = (s, band, nur) => !bodenVon(band) && band.zellen.some((c) => imWegVon(s, alsZelle(c), null, nur));

const unten = (s) => s.baender.filter((b) => !bodenVon(b)); // die Bänder am Boden
// Liegt hier schon ein Förderband?
const aufBand = (s, a, luecke) => unten(s).some((b) => b.zellen.some((c) => ueberlappt(a, alsZelle(c), luecke)));
const draussen = (a, g) => { const b = a.r ?? a.b / 2, t = a.r ?? a.t / 2; return a.x - b < g.x1 || a.x + b > g.x2 || a.z - t < g.z1 || a.z + t > g.z2; };
// Passt an diese Stelle ein Bandstück? Bänder dürfen dicht an allem vorbei, die Figur läuft darüber.
export const zelleFrei = (s, x, z, boden) => { if (boden) return obenPruefer(s)([x, z, boden]); const a = alsZelle([x, z]); return !draussen(a, bauplatz(s)) && !imWegVon(s, a) && !imAufzug(s, a) && !aufBand(s, a, -0.02); };
// Dasselbe für viele Bandstücke hintereinander: Was im Weg steht, wird nur einmal zusammengesucht
export function zellenPruefer(s) {
  const platz = bauplatz(s), imWeg = [...alleHindernisse(s), ...FREIHALTEN], belegt = unten(s).flatMap((b) => b.zellen).map(alsZelle), oben = obenPruefer(s);
  const nah = new Map(), feld = (x, z) => Math.floor(x / 2) * 1000 + Math.floor(z / 2); // Bänder nach Feldern sortiert, damit es schnell geht
  for (const o of belegt) { const f = feld(o.x, o.z); if (nah.has(f)) nah.get(f).push(o); else nah.set(f, [o]); }
  const bandHier = (a) => [-1, 0, 1].some((i) => [-1, 0, 1].some((j) => nah.get(feld(a.x + i * 2, a.z + j * 2))?.some((o) => ueberlappt(a, o, -0.02))));
  return (c) => { if (c[2]) return oben(c); const a = alsZelle(c); return !draussen(a, platz) && !imWeg.some((o) => ueberlappt(a, o, -0.02)) && !imAufzug(s, a) && !bandHier(a); };
}

// Alles, wovon ein Greifarm an dieser Stelle nehmen könnte, das Nächste zuerst. Am Ausgang zählt die Stelle, wo die Ware liegt
const zurQuelle = (st, x, z) => (st.raus?.length ? Math.hypot(x - st.raus[0].ort[0], z - st.raus[0].ort[1]) : abstandZu(st, x, z).d);
export const quellenBei = (s, x, z) => alleStationen(s).filter((st) => GIBT[st.art])
  .map((st) => ({ st, d: zurQuelle(st, x, z) })).filter((e) => e.d <= GREIFARM.weit).sort((a, b) => a.d - b.d).map((e) => e.st);

// Aus jedem Walzwerk nimmt nur ein Greifarm. Steht dort schon ein anderer?
export const EIN_ARM = L('Je Walzwerk nur ein Greifarm');
export const armSchonDa = (s, st, baute = null) => st.art === 'walzwerk' && s.bauten.some((b) => b.art === 'greifarm' && b.id !== baute?.id && zurQuelle(st, b.x, b.z) <= GREIFARM.weit);

// Warum passt es hier nicht? null, wenn es passt. ebene: oben an diesem Steg. boden: auf der Hebebühne
export function warumNicht(s, baute, x, z, dreh, ebene = 0, boden = null) {
  if (boden) return warumNichtAufBuehne(s, alsStation({ ...baute, x, z, dreh }));
  if (ebene) return warumNichtOben(s, alsStation({ ...baute, x, z, dreh, ebene }), stationenUeberall(s));
  const a = alsStation({ ...baute, x, z, dreh }), { an, drin } = BAUARTEN[baute.art] ?? {}, nein = L('Hier passt es nicht');
  if (an && !plaetzeAn(s, baute.art).some((p) => Math.hypot(p.x - x, p.z - z) < 0.02)) return nein;
  if (drin) return null; // steht mit auf der Anlage
  // Zieht eine Anlage um, brauchen auch ihre Maschinen Platz
  const teile = baute.anlage ? [a, ...s.bauten.filter((b) => BAUARTEN[b.art].an === baute.anlage && !BAUARTEN[b.art].drin).map((b) => alsStation(angebaut(b, a)))] : [a];
  if (teile.some((o) => draussen(o, bauplatz(s)))) return nein;
  const gross = STATIONEN[baute.art]; // eine Anlage, oder ein weiterer Ofen oder ein weiteres Walzwerk
  if (gross?.bleibt && draussen(a, GRENZE)) return L`${gross.name}: nur auf dem ersten Bauplatz`;
  if (gross && teile.some(unterTurm)) return L('Unter dem Turm ist dafür kein Platz');
  if (teile.some((o) => aufBand(s, o, 0))) return L('Hier liegt ein Förderband');
  if (teile.some((o) => imAufzug(s, o))) return L('Hier ist der Platz für den Aufzug');
  if (baute.art === 'kran' && !mastGeht(x, z, stationenOben(s))) return L('Der Mast braucht nach oben freien Platz');
  const andere = alleHindernisse(s);
  if (teile.some((t) => andere.some((o) => ueberlappt(t, o)) || FREIHALTEN.some((o) => ueberlappt(t, o, 0)))) return nein;
  if (baute.art === 'greifarm') {
    const quellen = quellenBei(s, x, z);
    if (!quellen.length) return anOfen(s, x, z, 0.9) ? ohneRinne(s) : L('Hier gibt es nichts zu holen');
    if (quellen.every((st) => armSchonDa(s, st, baute))) return EIN_ARM;
  }
  if (teile.some((o) => ueberlappt(o, { x: s.figur.x, z: s.figur.z, r: FIGUR.radius - LUECKE }))) return L('Hier stehst du selbst');
  return null;
}
export const passt = (s, baute, x, z, dreh, ebene = 0, boden = null) => !warumNicht(s, baute, x, z, dreh, ebene, boden);

// Maschinen haben feste Plätze an ihrer Anlage und drehen sich mit ihr
function platzAn(st, art, nr) {
  const [dx, dz] = gedreht(...BAUARTEN[art].plaetze[nr], st.dreh);
  return { x: st.x + dx, z: st.z + dz, dreh: st.dreh, nr };
}
export const plaetzeAn = (s, art) => BAUARTEN[art].plaetze.map((_, nr) => platzAn(anlage(s, BAUARTEN[art].an), art, nr));
const angebaut = (b, st) => ({ ...b, ...platzAn(st, b.art, b.nr ?? 0) });
// Rückt alle Maschinen an ihren Platz. Alte Spielstände kennen nur die Stelle, dann gilt der nächste
export function rueckeMaschinen(s) {
  for (const b of s.bauten) {
    if (!BAUARTEN[b.art].an) continue;
    const orte = plaetzeAn(s, b.art), nah = orte.map((p) => Math.hypot(p.x - b.x, p.z - b.z));
    Object.assign(b, orte[b.nr ?? nah.indexOf(Math.min(...nah))]);
  }
}

// Greifarme rasten rund um alles ein, wovon sie nehmen können
export function stellenFuerArm(s, x, z) {
  const weg = BAUARTEN.greifarm.b / 2 + LUECKE + 0.01, klemme = (w, m, weit) => Math.min(m + weit, Math.max(m - weit, w));
  return alleStationen(s).filter((st) => GIBT[st.art]).flatMap((st) => {
    if (st.raus?.length) { // am Ausgang: davor oder links und rechts daneben
      const [{ ort: [ox, oz], n: [nx, nz] }] = st.raus, halb = (nx ? st.t : st.b) / 2, bei = (vor, seite) => ({ x: ox + nx * vor - nz * seite, z: oz + nz * vor + nx * seite });
      return [...[0, 0.3, -0.3].map((q) => bei(0.25 + weg, q)), bei(-0.1, halb + weg), bei(-0.1, -halb - weg)];
    }
    if (st.r) {
      const w = Math.atan2(x - st.x, z - st.z), r = st.r + weg + 0.1;
      return [0, 0.4, -0.4, 0.8, -0.8].map((d) => ({ x: st.x + Math.sin(w + d) * r, z: st.z + Math.cos(w + d) * r }));
    }
    const hb = st.b / 2, ht = st.t / 2;
    return [...[-1, 1].map((i) => ({ x: st.x + i * (hb + weg), z: klemme(z, st.z, ht) })), ...[-1, 1].map((i) => ({ x: klemme(x, st.x, hb), z: st.z + i * (ht + weg) }))];
  });
}

// Wo landet die Baute, wenn man auf (x, z) zielt? Formen und Greifarme in einer Linie mit ihresgleichen und dicht am Förderband
// (außer man baut frei), Maschinen an ihrer Anlage, Anlagen im Raster der Bänder. linien: woran sie sich gerade ausrichtet
export function zielOrt(s, x, z) {
  const { baute, dreh } = s.bau, an = BAUARTEN[baute.art]?.an;
  const fertig = (p, linien = []) => { const d = p.dreh ?? dreh, warum = warumNicht(s, baute, p.x, p.z, d); return { x: p.x, z: p.z, dreh: d, nr: p.nr, passt: !warum, warum, linien }; };
  // Was Eingänge hat, steht im Raster der Bänder. Der Kran auch, er sucht sich so den nächsten Platz, an dem er passt
  if (baute.anlage || BAUARTEN[baute.art].rein || baute.art === 'kran') {
    const orte = rasterPlaetze({ rein: [], ...alsStation({ ...baute, x: 0, z: 0, dreh }) }, x, z);
    return fertig(orte.find((p) => Math.hypot(p.x - x, p.z - z) < 0.75 && passt(s, baute, p.x, p.z, dreh)) ?? orte[0]);
  }
  const frei = s.freiBauen && kannEinrasten(s) ? { x: aufRaster(x), z: aufRaster(z) } : null;
  // Neben ein Förderband oder genau gegenüber von einem anderen, auf der anderen Seite des Bandes
  const andere = s.bauten.filter((b) => b.art === baute.art && !b.ebene).map(alsStation), a = an ? null : alsStation({ ...baute, x, z, dreh });
  const eingerastet = (stellen) => { const gut = stellen.find((p) => passt(s, baute, p.x, p.z, dreh)); return gut ? fertig(gut, [...hilfslinien(andere, a, gut.x, gut.z), ...(gut.band ? [gut.band] : [])]) : null; };
  if (baute.art === 'greifarm') {
    if (frei && passt(s, baute, frei.x, frei.z, dreh)) return fertig(frei);
    const mitten = alleStationen(s).filter((st) => GIBT[st.art] && !st.r && abstandZu(st, x, z).d < GREIFARM.weit);
    const amBand = eingerastet(stellenAmBand(strecken(unten(s).filter((b) => !b.rinne)), andere, a, x, z, { abstaende: [0], mitten }));
    if (amBand) return amBand;
  }
  if (an || baute.art === 'greifarm') {
    const nah = (an ? plaetzeAn(s, baute.art) : stellenFuerArm(s, x, z)).map((p) => ({ ...p, d: Math.hypot(p.x - x, p.z - z) })).sort((a, b) => a.d - b.d);
    const gut = nah.find((p) => passt(s, baute, p.x, p.z, p.dreh ?? dreh)) ?? nah[0];
    // Ein Greifarm rastet neben etwas ein. Zeigt man weiter weg, steht er frei, solange er dort etwas erreicht
    const ganzNah = gut.d < (an ? 3 : 0.7);
    if (ganzNah || (gut.d < 1.3 && !passt(s, baute, aufRaster(x), aufRaster(z), dreh))) return fertig(gut);
  } else if (!frei) {
    // Zwischen Form und Band ist auf Wunsch genau Platz für einen Greifarm
    const gut = eingerastet([...stellenInLinie(andere, a, x, z), ...stellenAmBand(strecken(unten(s)), andere, a, x, z, { abstaende: [0, BAUARTEN.greifarm.t + LUECKE + 0.01] })].sort(dasBeste(x, z)));
    if (gut) return gut;
  }
  return fertig({ x: aufRaster(x), z: aufRaster(z) });
}

// Was an dieser Stelle passiert, wenn man es hier hinstellt. Oder warum es nicht geht
const NIMMT_ARM = { erz: L('Erz'), kohle: L('Kohle'), form: L('Blöcke'), walzwerk: L('Träger'), sammel: L('Träger') };
// „Erz und Blöcke aus 3 Formen“
export function nimmtWas(arten) {
  const formen = arten.filter((art) => art === 'form').length;
  return [...new Set(arten.map((art) => (art === 'form' && formen > 1 ? L`Blöcke aus ${formen} Formen` : NIMMT_ARM[art])))].join(L(' und '));
}
// Flüssiges Eisen kommt weder auf ein Band noch an einen Greifarm. Dann sagen, was stattdessen geht
export const ohneRinne = (s) => (darfRinne(s) ? L('Für flüssiges Eisen nimm die Gießrinne: Taste B') : L('Für flüssiges Eisen brauchst du die Gießrinne (Upgrades)'));
export const anOfen = (s, x, z, weit) => alleVon(s, 'ofen').some((st) => abstandZu(st, x, z).d < weit);
export function bauText(s, ort) {
  if (!ort.passt) return ort.warum;
  return s.bau.baute.art === 'greifarm' ? L`Hier hinstellen (nimmt ${nimmtWas(quellenBei(s, ort.x, ort.z).filter((st) => !armSchonDa(s, st, s.bau.baute)).map((st) => st.art))})` : L('Hier hinstellen');
}
// Auf dem Rundgang und an der Spitze kann man gar nichts hinstellen
export const nichtsHinstellen = (s) => GERUEST[ebeneVon(s).nr].schwebt && bodenHier(s) !== 'buehne';
// Oben am Turm: die nächste freie Stelle außen an dem Steg, auf dem man steht. Eine Sammelstation passt auch auf die Hebebühne
export function zielOrtOben(s, x, z) {
  const { baute } = s.bau, ebene = stegHier(s), nein = (warum) => ({ x, z, dreh: 0, y: s.figur.y, linien: [], passt: false, warum });
  if (!kannHaengen(baute.art)) return nein(L('Das geht nur unten am Boden'));
  if (GERUEST[ebene ?? 0].schwebt && bodenHier(s) !== 'buehne') return nein(s.aufzug.abgebaut ? L('Hier oben stellt man nichts mehr hin') : L('Hier ist kein Platz: Stell es auf die Hebebühne'));
  if (!ebene) return nein(bodenHier(s) === 'buehne' ? L('Warte, bis die Hebebühne steht') : L('Stell dich dafür auf einen Steg'));
  const frei = stelleAmSteg(ebene, baute.art, x, z, (p) => passt(s, baute, p.x, p.z, p.dreh, ebene));
  const auf = baute.art === 'sammel' && bodenHier(s) === 'buehne' ? stelleAufBuehne(s, baute, x, z, s.bau.dreh) : null;
  if (auf && auf.d < Math.min(2.5, frei?.d ?? Infinity)) return { ...auf, linien: [], warum: auf.passt ? null : warumNicht(s, baute, auf.x, auf.z, auf.dreh, 0, 'buehne') };
  if (frei?.d < 2.5) return { ...frei, y: GERUEST[ebene].y, linien: [], passt: true, warum: null };
  return nein(baute.art === 'kran' && GERUEST[ebene].stufe >= STEGE_JE ? L('Höher geht es nicht mehr') : L`Aufhängen kannst du ${haengeSeiten(GERUEST[ebene].pfeiler)}, außen am Steg`);
}

// Formen kann man quer stellen, Anlagen und Sammelstationen in alle vier Richtungen drehen. Der Rest hat feste Plätze
const inVier = ({ baute }) => !!baute.anlage || !!BAUARTEN[baute.art].rein;
export const kannDrehen = (s) => !!s.bau && (s.figur.y > 1 ? s.bau.baute.art === 'sammel' && bodenHier(s) === 'buehne' : inVier(s.bau) || s.bau.baute.art === 'form');
export function dreheBau(s) { if (kannDrehen(s)) s.bau.dreh = (s.bau.dreh + 1) % (inVier(s.bau) ? 4 : 2); }

// Was man aus dem Lager als Nächstes hinstellen kann. Oben am Turm nur, was an einen Steg passt
export const ausLager = (s, welches) => s.lager.find((b) => welches(b) && (!(s.figur.y > 1) || (kannHaengen(b.art) && stegHier(s)))) ?? null;
// Frisch Gekauftes zuerst, danach, was man selbst weggelegt hat
export const naechstesAusLager = (s) => ausLager(s, (b) => !b.weg) ?? ausLager(s, () => true);
export function beginneBau(s) {
  const baute = naechstesAusLager(s);
  if (s.bau || s.bandbau || !baute) return false;
  s.lager.splice(s.lager.indexOf(baute), 1);
  s.bau = { baute, dreh: 0, alt: null };
  s.arbeit = null;
  return true;
}

// Was ein Greifarm gerade hält oder auf einem Band liegt, geht beim Umbauen nicht verloren. Es liegt danach im ersten Ofen oder Walzwerk,
// oben im Turm am Wasserrad
export function rette(s, art, boden = null, guete = 0) {
  if (boden) { legeEinen(s.aufzug[boden === 'buehne' ? 'oben' : 'unten'], guete); return; }
  if (art === 'block') s.walzwerk.bloecke++;
  else if (art === 'traeger') legeEinen(s.walzwerk, guete);
  else if (art === 'eisen') s.ofen.fluessig++;
  else if (art) s.ofen[art]++;
}

// Was in einem gekauften Ofen oder Walzwerk liegt, kommt ins erste. Um fertige Träger kümmert sich abgeben.js
export function leereWerk(s, baute) {
  if (!NEUES_WERK[baute.art]) return;
  const { traeger, lauf, rest, dauer, schmilzt = 0, ...rein } = Object.fromEntries(Object.keys(NEUES_WERK[baute.art]()).map((was) => [was, baute[was]]));
  if (baute.art === 'ofen') rein.fluessig += schmilzt;
  for (const [was, menge] of Object.entries(rein)) s[baute.art][was] += menge;
  Object.assign(baute, NEUES_WERK[baute.art](), traeger ? { traeger } : {});
}

export function leereGreifer(s, baute) {
  if (!baute.hand) return;
  for (let i = baute.menge ??= 1; i > 0; i--) rette(s, baute.hand, null, nimmEinen(baute, 'menge'));
  Object.assign(baute, { hand: null, menge: 0, rest: 0 });
}

export function hebeAuf(s, baute) {
  const i = s.bauten.indexOf(baute);
  if (s.bau || s.bandbau || i < 0) return false;
  s.bauten.splice(i, 1);
  leereGreifer(s, baute);
  delete baute.hub; // ein Kran fängt am neuen Platz von vorn an
  s.umbau++;
  s.bau = { baute, dreh: baute.dreh, alt: { x: baute.x, z: baute.z, dreh: baute.dreh, ...(baute.boden ? { boden: baute.boden } : baute.ebene ? { ebene: baute.ebene } : {}) } };
  for (const was of ['ebene', 'boden', 'y']) delete baute[was];
  s.arbeit = null;
  return true;
}

// Eine ganze Anlage aufnehmen, um sie woanders hinzustellen. Ihr Inhalt und ihre Maschinen kommen mit
export function hebeAnlageAuf(s, id) {
  if (s.bau || s.bandbau || s.hand || !gibtEs(s, anlage(s, id))) return false;
  const { x, z, dreh } = anlage(s, id);
  s.bau = { baute: { art: id, anlage: id }, dreh, alt: { x, z, dreh } };
  s.arbeit = null;
  s.umbau++;
  return true;
}

export function stelleHin(s, ort) {
  const dreh = ort.dreh ?? s.bau?.dreh, ebene = ort.ebene ?? 0;
  if (!s.bau || !passt(s, s.bau.baute, ort.x, ort.z, dreh, ebene, ort.boden)) return false;
  const { baute } = s.bau;
  if (baute.anlage) { versetze(s, baute.anlage, { x: ort.x, z: ort.z, dreh }); s.bau = null; rueckeMaschinen(s); }
  else {
    s.bauten.push(Object.assign(baute, { x: ort.x, z: ort.z, dreh }, ebene ? { ebene } : {}, BAUARTEN[baute.art].an ? { nr: ort.nr ?? 0 } : {}));
    if (ort.boden) rueckeMit(s, baute);
    s.bau = null;
  }
  delete baute.weg;
  s.umbau++;
  s.ereignisse.push({ typ: 'hingestellt' });
  return true;
}

// Abbrechen: zurück an den alten Platz oder ins Lager
export function brichBauAb(s) {
  if (!s.bau) return;
  const { baute, alt } = s.bau;
  if (!baute.anlage) { if (alt) s.bauten.push(Object.assign(baute, alt)); else s.lager.unshift(baute); }
  if (alt?.boden) rueckeMit(s, baute); // vielleicht ist die Bühne inzwischen gestiegen
  s.bau = null;
  s.umbau++;
}

// Formen und Greifarme rasten ein, alles andere hat ohnehin feste Plätze oder sein Raster
export const kannEinrasten = (s) => ['form', 'greifarm'].includes(s.bau?.baute.art) && !(s.figur.y > 1);
export const hatBaute = (s, art) => s.bauten.some((b) => b.art === art);
