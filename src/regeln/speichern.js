// Spielstand in Text umwandeln und zurück. Wo der Text liegt, entscheidet die Oberfläche.

import { neuesSpiel, formen, FASSUNG, STAND_VERSION } from './spiel.js';
import { alleHindernisse, alsStation, liegtImWeg, leereGreifer, rueckeMaschinen, stehtImWeg } from './bauen.js';
import { kannHaengen, stelleAmSteg } from './aufhaengen.js';
import { HOECHSTE, darfEinstellen, plaetzeFuer, schubVon, streikt, vollerPreis } from './arbeiter.js';
import { kraene, leereHaken } from './kran.js';
import { FUER_ARBEITER, insLager, liesAnlagen, neueGeraete, raeumePlatz, seilzugWeg, zieheUm } from './umzug.js';
import { KOENNEN, brauchtXp, hoechstens } from './training.js';
import { lesHoch } from './bruecke.js';
import { haengeAn, hebeBandAuf } from './transport.js';
import { verbinde } from './rinne.js';
import { inhaltVon } from './werke.js';
import { schiebeHeraus } from './bewegung.js';
import { haltHoehe, hatAufzug, neuerAufzug } from './aufzug.js';
import { aufBauflaeche, bodenZelle, lagerAufBuehne, rueckeMit } from './oben.js';
import { radWeg } from './rad.js';
import { aufZelle, weit } from './raster.js';
import { grund } from './klettern.js';
import { bauplatz, etageFertig, gesetzte, istGesetzt, jePfeiler, kannStehen, spitzeBis, zweiterOffen } from './turmbau.js';
import { legeLast, lesGuete, mitGuete } from './sorten.js';
import { BUEHNEN, ETAGE_Y, HALTE, KABINE, RAD, ZWEI_Y } from '../daten/aufzug.js';
import { EBENEN, GERUEST } from '../daten/geruest.js';
import { ALLE_PFEILER, GANZ, SCHAFT_TEILE, SCHRITTE, STUECK, TURMTEILE, imStueck } from '../daten/turm.js';
import { WARE, WEGGEFALLEN } from '../daten/angebot.js';
import { BERUFE, LEHRE, MARKT, MONTEUR, SELTEN } from '../daten/arbeiter.js';
import { STREIK } from '../daten/streik.js';
import { FUNDE } from '../daten/fernrohr.js';
import { BAND } from '../daten/werte.js';
import { BAUARTEN, HINTER_DEM_ZAUN } from '../daten/baustelle.js';

const HAND = ['erz', 'kohle', 'kelle', 'block', 'traeger'];
const FORM = ['leer', 'kuehlt', 'fertig'];
// Diese Anlagen gab es in älteren Spielständen noch nicht
const NEU_MIT_17 = ['laufband', 'glocke'];

export function packe(s) {
  const { arbeit, uebung, ereignisse, bau, bandbau, umbau, pause, liegt, ...stand } = s;
  // Was man gerade in der Hand hat, um es hinzustellen, kommt an den alten Platz oder ins Lager
  if (bau?.baute.anlage) return JSON.stringify(stand); // die steht dort noch
  if (bau?.alt) stand.bauten = [...s.bauten, { ...bau.baute, ...bau.alt }];
  else if (bau) stand.lager = [bau.baute, ...s.lager];
  return JSON.stringify(stand);
}

const zahl = (w, min, max, ersatz) => (Number.isFinite(w) ? Math.min(max, Math.max(min, w)) : ersatz);
const ganz = (w, max = 1e9) => Math.floor(zahl(w, 0, max, 0));
const liste = (w) => (Array.isArray(w) ? w : []);

// Ein einzelner Träger. In Fassung 24 bis 26 stand dort „poliert: true“
const lesEinen = (w) => (w?.guete === 2 ? 2 : w?.guete === 1 || w?.poliert === true ? 1 : 0);
const WAREN = ['erz', 'kohle', 'block', 'traeger'];
// Ein Band ist nur gültig, wenn jedes Stück im Raster liegt und an das vorige anschließt. g: so weit reicht der Bauplatz
function lesBand(b, id, g) {
  const boden = ['etage', 'buehne'].includes(b?.zellen?.[0]?.[2]) ? b.zellen[0][2] : null, passt = (c) => Array.isArray(c) && c.length === 3 && c[2] === boden && Number.isFinite(c[0]) && Number.isFinite(c[1]);
  const zellen = liste(b?.zellen).slice(0, 600).map((c) => (boden && passt(c) ? aufZelle(...c) : c)), neben = (c, d) => Math.abs(weit(c, d) - BAND.zelle) < 1e-6;
  // Oben im Turm: auf der Etage oder der Hebebühne, im Raster dort (raster.js)
  const gut = boden ? zellen.every((c, i) => passt(c) && bodenZelle(c) && (!i || neben(c, zellen[i - 1]))) : zellen.length > 0 && zellen.every((c, i) => Array.isArray(c) && c.length === 2 && c.every((w) => Number.isFinite(w) && Number.isInteger(w / BAND.zelle))
    && c[0] > g.x1 && c[0] < g.x2 && c[1] > g.z1 && c[1] < g.z2
    && (!i || Math.abs(c[0] - zellen[i - 1][0]) + Math.abs(c[1] - zellen[i - 1][1]) === BAND.zelle));
  if (!gut) return null;
  // Welche Stücke auf einer Brücke liegen. Passt das nicht zusammen, liegt alles am Boden
  const oben = b.rinne === true ? null : lesHoch(zellen, liste(b.hoch)), hoch = oben?.length ? { hoch: oben } : {};
  if (b.rinne === true) return { id, zellen, ware: [], rinne: true, fluessig: liste(b.ware).length };
  // Von welchem Stück es abzweigt. Das liegt immer direkt daneben
  const ab = boden ? (passt(b.ab) && neben(aufZelle(...b.ab), zellen[0]) ? { ab: aufZelle(...b.ab) } : {}) : Array.isArray(b.ab) && b.ab.length === 2 && Math.abs(b.ab[0] - zellen[0][0]) + Math.abs(b.ab[1] - zellen[0][1]) === BAND.zelle ? { ab: [b.ab[0], b.ab[1]] } : {};
  return { id, zellen, ...ab, ...hoch, ware: liste(b.ware).filter((w) => WAREN.includes(w?.art) && Number.isFinite(w.ort)).map((w) => ({ art: w.art, ort: zahl(w.ort, 0, zellen.length - 1, 0), ...(w.art === 'traeger' ? mitGuete(lesEinen(w)) : {}) })).sort((x, y) => y.ort - x.ort) };
}

// Was unter n Trägern poliert ist und was ein Glanzstück (sorten.js)
const lesDarunter = (o, n) => { const glanz = Math.min(n, ganz(o?.glanz)), poliert = Math.min(n - glanz, ganz(o?.poliert)); return { ...(poliert ? { poliert } : {}), ...(glanz ? { glanz } : {}) }; };
// Was in einem Ofen oder auf einem Walzwerk liegt
const lesOfen = (o) => ({ erz: ganz(o?.erz), kohle: ganz(o?.kohle), fluessig: ganz(o?.fluessig, 99), schmilzt: ganz(o?.schmilzt, 99), rest: zahl(o?.rest, 0, 60, 0), dauer: zahl(o?.dauer, 1, 60, 5) });
const lesWalzwerk = (w) => ({ bloecke: ganz(w?.bloecke), traeger: ganz(w?.traeger), lauf: 0, ...lesDarunter(w, ganz(w?.traeger)) });

function lesBaute(b, id, g, fassung) {
  if (!Object.hasOwn(BAUARTEN, b?.art ?? '')) return null;
  const aus = { id, art: b.art, x: zahl(b.x, g.x1, g.x2, NaN), z: zahl(b.z, g.z1, g.z2, NaN), dreh: b.dreh % 4 || 0 };
  if (BAUARTEN[b.art].an) { if (BAUARTEN[b.art].plaetze[b.nr]) aus.nr = b.nr; } else if (!BAUARTEN[b.art].rein) aus.dreh %= 2;
  if (b.art === 'sammel') Object.assign(aus, { traeger: ganz(b.traeger, 1000) }, lesDarunter(b, ganz(b.traeger, 1000)));
  if (b.art === 'ofen') Object.assign(aus, lesOfen(b));
  if (b.art === 'walzwerk') Object.assign(aus, lesWalzwerk(b));
  if (b.art === 'kran') Object.assign(aus, { hand: b.hand === 'traeger' ? 'traeger' : null, menge: ganz(b.menge, 40) }, b.hand === 'traeger' ? lesDarunter(b, ganz(b.menge, 40)) : {});
  if (b.art === 'sammel' && b.boden === 'buehne') aus.boden = 'buehne'; // ob es dort passt, prüft entpacke
  // Oben am Steg gibt es nur bestimmte Plätze. Passt es dort nicht, kommt es ins Lager
  else if (kannHaengen(b.art) && Number.isInteger(b.ebene) && b.ebene > 0 && b.ebene < GERUEST.length) {
    const p = stelleAmSteg(b.ebene, b.art, aus.x, aus.z);
    // Bis v0.31.0 war der oberste Steg vorn und links schmaler. Was dort hing, rückt mit nach außen
    Object.assign(aus, p?.d < (fassung >= 20 || b.ebene % EBENEN ? 0.05 : 0.6) ? { ebene: b.ebene, x: p.x, z: p.z, dreh: p.dreh } : { x: NaN });
  }
  if (b.art === 'form') Object.assign(aus, FORM.includes(b.zustand) ? { zustand: b.zustand, rest: zahl(b.rest, 0, 60, 0), dauer: zahl(b.dauer, 1, 60, 12) } : { zustand: 'leer', rest: 0 });
  if (b.weg === true && !(Number.isFinite(b.x) && Number.isFinite(b.z))) aus.weg = true; // selbst ins Lager gelegt
  if (b.art === 'greifarm') Object.assign(aus, { hand: WAREN.includes(b.hand) ? b.hand : null, menge: Math.max(1, ganz(b.menge, 9)), rest: 0 }, b.hand === 'traeger' ? lesDarunter(b, Math.max(1, ganz(b.menge, 9))) : {});
  return aus;
}

// Arbeiter. neueNr: Baute von damals → ihre Nummer jetzt. Was ein Monteur gerade trug, liegt wieder in seiner Station
function lesArbeiter(roh, s, neueNr) {
  const nr = (platz) => { const alt = /^baute-(\d+)$/.exec(platz ?? ''); return alt ? (neueNr.has(+alt[1]) ? `baute-${neueNr.get(+alt[1])}` : null) : typeof platz === 'string' ? platz : null; };
  const mensch = (a) => Object.hasOwn(BERUFE, a?.beruf ?? '') && Object.hasOwn(SELTEN, a.selten ?? '') && { beruf: a.beruf, selten: a.selten, name: String(a.name ?? 'Luc').replace(/[<>&"]/g, '').slice(0, 20), bart: a.bart !== false };
  s.arbeiter = liste(roh.arbeiter).slice(0, 300).map((a) => {
    const m = mensch(a);
    if (!m) return null;
    const stufe = Math.max(1, ganz(a.stufe, HOECHSTE)), lernt = stufe < HOECHSTE && Number.isFinite(a.lernt) ? zahl(a.lernt, 0.1, LEHRE.dauer[stufe - 1], 0.1) : null, platz = lernt === null ? nr(a.platz) : null;
    if (a.gang?.traegt === true) { const lager = s.bauten.find((b) => b.art === 'sammel' && `baute-${b.id}` === platz); legeLast(lager ?? s.walzwerk, { guete: lesEinen(a.gang), ...(Array.isArray(a.gang.stueck) ? { stueck: a.gang.stueck.slice(0, STUECK).map((guete) => lesEinen({ guete })) } : {}) }); }
    return {
      id: s.naechsteId++, ...m, stufe, platz, lernt, zurueck: nr(a.zurueck), ...(m.beruf === 'monteur' && platz && ALLE_PFEILER.includes(a.pfeiler) ? { pfeiler: a.pfeiler } : {}),
      ...(roh.streik?.an === true && platz && ['an', 'nass'].includes(a.streik) ? { streik: a.streik } : {}), ...(a.eifer > 0 ? { eifer: zahl(a.eifer, 0, STREIK.eifer, 0) } : {}),
    };
  }).filter(Boolean);
  // Bis v0.41.0 durfte man beliebig viele Monteure haben. Die besten bleiben, für die anderen gibt es den vollen Preis zurück
  const zuViel = s.arbeiter.filter((a) => a.beruf === 'monteur').sort((a, b) => schubVon(b) - schubVon(a)).slice(MONTEUR.hoechstens);
  s.arbeiter = s.arbeiter.filter((a) => !zuViel.includes(a));
  s.schonEingestellt = Object.keys(BERUFE).filter((b) => liste(roh.schonEingestellt).includes(b) || s.arbeiter.some((a) => a.beruf === b));
  s.markt = { rest: zahl(roh.markt?.rest, 0, MARKT.neu, 0), leute: liste(roh.markt?.leute).slice(0, MARKT.leute).map((l) => mensch(l) || null) };
  s.kenntArbeiter = roh.kenntArbeiter === true;
  const zurueck = zuViel.reduce((summe, a) => summe + vollerPreis(a), 0);
  s.geld += zurueck;
  if (roh.streik) s.streik = { an: roh.streik.an === true, anteil: zahl(roh.streik.anteil, 0, 1, 0), wahl: ganz(roh.streik.wahl, STREIK.laenger.length - 1), naechster: zahl(roh.streik.naechster, 0, STREIK.weiter, STREIK.weiter) };
  return { zahl: zuViel.length, geld: zurueck };
}
// Gibt es den Platz noch, und ist er nicht doppelt vergeben? Sonst wartet er auf der Bank
function pruefeArbeiter(s) {
  const da = new Map(Object.keys(BERUFE).map((b) => [b, new Set(plaetzeFuer(s, b).map((st) => st.schluessel))]));
  for (const a of s.arbeiter) if (a.platz && !da.get(a.beruf).delete(a.platz)) a.platz = null;
  if (!s.arbeiter.some(streikt)) s.streik.an = false;
}

// Kabine und Hebebühne machen dort weiter, wo sie waren
function lesAufzug(a, s) {
  const neu = { ...neuerAufzug(), ...(spitzeBis(s) && s.gekauft.includes('aufzug') ? { abgebaut: true } : {}) }, je = jePfeiler(s), hoechstens = BUEHNEN.findLast((b) => je.every((n) => n >= b.ab))?.y ?? 0;
  if (hoechstens && a?.buehne > 0) neu.buehne = zahl(a.buehne, ETAGE_Y, hoechstens, 0);
  if (HALTE.some((h) => h.id === a?.nach) && haltHoehe({ ...s, aufzug: neu }, a.nach) !== null) Object.assign(neu, { nach: a.nach, y: zahl(a.y, KABINE.boden, Math.max(neu.buehne, etageFertig(s, 1) ? ZWEI_Y : ETAGE_Y), KABINE.boden) });
  // Das Wasserrad und seine beiden Tröge. Vorn auf der Kette ist, wer schon am weitesten ist
  for (const was of ['unten', 'oben']) Object.assign(neu[was], { traeger: ganz(a?.[was]?.traeger, 1000) }, lesDarunter(a?.[was], ganz(a?.[was]?.traeger, 1000)));
  const kette = liste(a?.kette).map((l, i) => ({ l, blank: Number([true, 1, 2].includes(a.blank?.[i]) && a.blank[i]) })).filter(({ l }) => l >= 0 && l <= radWeg({ aufzug: neu })).slice(0, 600).sort((x, y) => y.l - x.l);
  if (neu.buehne) Object.assign(neu, { kette: kette.map((k) => k.l), blank: kette.map((k) => k.blank), lauf: zahl(a?.lauf, 0, RAD.abstand, 0) });
  return neu;
}

// ---------- Auf ein anderes Gerät mitnehmen ----------

// Der Text für die Datei. am: wann sie entstanden ist
export const alsDatei = (s, am = new Date()) => JSON.stringify({ ...JSON.parse(packe(s)), am: am.toISOString() });
// Was steckt in einer Datei? { stand, am } oder { fehler }: 'fremd' (kein Spielstand), 'alt' (passt nicht mehr) oder 'neu' (dieses Gerät hat noch eine ältere Fassung vom Spiel)
export function liesDatei(text) {
  let roh;
  try { roh = JSON.parse(text); } catch { return { fehler: 'fremd' }; }
  if (!Number.isInteger(roh?.version) || !Array.isArray(roh.bauten) || !roh.figur) return { fehler: 'fremd' };
  if (roh.version > STAND_VERSION || roh.fassung > FASSUNG) return { fehler: 'neu' };
  const stand = entpacke(text), am = new Date(roh.am ?? NaN);
  return stand ? { stand, am: Number.isNaN(am.getTime()) ? null : am } : { fehler: 'alt' };
}

// Gibt null zurück, wenn der Text kein brauchbarer Spielstand ist. Das gilt auch für alles vor v0.5.0:
// Damals waren fast alle Zahlen anders.
export function entpacke(text) {
  let roh;
  try { roh = JSON.parse(text); } catch { return null; }
  if (!roh || typeof roh !== 'object') return null;
  if (roh.version !== STAND_VERSION) return null;
  const s = neuesSpiel();
  s.geld = ganz(roh.geld);
  s.platziert = ganz(roh.platziert, TURMTEILE.length);
  // Die hinteren Pfeiler gibt es erst, wenn die vorderen stehen. Sonst (und bis v0.24.1) sitzt alles der Reihe nach
  // Und einen neuen Schritt erst, wenn alle vier mit dem alten fertig sind. Im Schaft sitzen immer ganze Stücke
  s.platziert -= Math.max(0, s.platziert - SCHAFT_TEILE) % STUECK;
  const je = ALLE_PFEILER.map((p) => ganz(liste(roh.jePfeiler)[p], GANZ[p]));
  if (kannStehen(je)) s.jePfeiler = je;
  jePfeiler(s);
  const wahl = new Set(liste(roh.gesetzt).filter(Number.isInteger));
  s.gesetzt = [...wahl].filter((nr) => imStueck(nr).every((n) => wahl.has(n)));
  gesetzte(s); // bis v0.12.0 saß immer alles der Reihe nach
  s.guete = lesGuete(roh.guete, TURMTEILE.length, (teil) => istGesetzt(s, teil)); // gibt es seit v0.44.0, davor weiß man es nicht
  s.spielzeit = zahl(roh.spielzeit, 0, 1e9, 0);
  s.gekauft = [...new Set(liste(roh.gekauft).filter((id) => Object.hasOwn(WARE, id) && !WARE[id].hoechstens))];
  s.aufzug = lesAufzug(roh.aufzug, s);
  s.warBeimHaendler = roh.warBeimHaendler === true;
  s.automatik = roh.automatik === true;
  s.freiBauen = roh.freiBauen === true;
  // Bis v0.9.1 trug man ohne Training bis zu 5 Stück. Wer schon automatisieren darf, behält das
  if (roh.staerke) s.staerke = { stufe: Math.max(1, ganz(roh.staerke.stufe, hoechstens('staerke'))), xp: 0 };
  else if (s.automatik) s.staerke.stufe = 5;
  for (const was of ['tempo', 'sprung']) if (roh[was]) s[was].stufe = Math.max(1, ganz(roh[was].stufe, hoechstens(was))); // gibt es seit v0.17.0
  for (const was of Object.keys(KOENNEN)) s[was].xp = Math.min(ganz(roh[was]?.xp), Math.max(0, brauchtXp(s, was) - 1));
  s.parkBis = Number.isFinite(roh.parkBis) ? ganz(roh.parkBis) : null;
  s.los = { erz: zahl(roh.los?.erz, 0, 0.999, 0), kohle: zahl(roh.los?.kohle, 0, 0.999, 0) };
  if (HAND.includes(roh.hand?.art)) s.hand = { art: roh.hand.art, menge: Math.max(1, ganz(roh.hand.menge, 99)), ...(roh.hand.art === 'traeger' ? lesDarunter(roh.hand, Math.max(1, ganz(roh.hand.menge, 99))) : {}) };
  s.polierer = ganz(roh.polierer, WARE.poliermaschine.hoechstens);
  s.kenntGlanz = roh.kenntGlanz === true;
  // Stürze zählt das Spiel seit Fassung 31. Wer sein Spiel früher angefangen hat, sieht das im Abspann
  s.stuerze = ganz(roh.stuerze);
  s.stuerzeAb = roh.fassung >= 31 ? zahl(roh.stuerzeAb, 0, 1e9, 0) : s.spielzeit;
  s.ende = roh.ende === true;
  s.entdeckt = FUNDE.map((f) => f.id).filter((id) => liste(roh.entdeckt).includes(id));
  s.ofen = lesOfen(roh.ofen);
  s.walzwerk = lesWalzwerk(roh.walzwerk);
  let id = 1;
  const platz = bauplatz(s), neueNr = new Map(), alle = [...liste(roh.bauten), ...liste(roh.lager)].slice(0, 300).map((b) => { neueNr.set(b?.id, id); return lesBaute(b, id++, platz, roh.fassung); }).filter(Boolean);
  const steht = (b) => Number.isFinite(b.x) && Number.isFinite(b.z);
  if (alle.some((b) => b.art === 'form')) {
    s.bauten = alle.filter(steht);
    s.lager = alle.filter((b) => !steht(b));
    for (const b of s.lager) for (const was of ['ebene', 'boden']) delete b[was];
    s.naechsteId = id;
  }
  for (const b of lagerAufBuehne(s)) if (hatAufzug(s) && s.aufzug.buehne && !s.aufzug.abgebaut && aufBauflaeche(alsStation(b))) rueckeMit(s, b); else insLager(s, b);
  s.baender = liste(roh.baender).slice(0, 800).map((b) => lesBand(b, id++, platz)).filter((b) => b && (!b.zellen[0][2] || (hatAufzug(s) && !(b.zellen[0][2] === 'buehne' && s.aufzug.abgebaut))));
  // Bis v0.8.0 kaufte man Bandstücke auf Vorrat. Was davon übrig ist, gibt es als Geld zurück.
  s.geld += ganz(roh.bandstuecke, 1000) * BAND.preis;
  s.naechsteId = Math.max(s.naechsteId, id);
  const gegangen = lesArbeiter(roh, s, neueNr);
  // Bis v0.26.0 gab es Arbeiter erst mit dem ersten Pfeiler. Wer sie schon hatte, behält ihre Stände, wo sie sind
  const drueben = roh.fassung === 18 && zweiterOffen(s);
  s.mitArbeitern = drueben || roh.mitArbeitern === true;
  const neu = [...(roh.fassung >= 17 ? [] : NEU_MIT_17), ...(s.mitArbeitern || !darfEinstellen(s) ? [] : FUER_ARBEITER)];
  // Bis v0.21.0 gab es Verbesserungen für das Tempo. Das Geld kommt zurück
  const zurueck = roh.fassung >= 18 ? 0 : [...new Set(liste(roh.gekauft))].reduce((summe, w) => summe + (Object.hasOwn(WEGGEFALLEN, w) ? WEGGEFALLEN[w] : 0), 0);
  s.geld += zurueck;
  s.anlagen = liesAnlagen(drueben ? { ...HINTER_DEM_ZAUN, ...roh.anlagen } : roh.anlagen, platz, [...neu, ...(darfEinstellen(s) ? [] : FUER_ARBEITER)]);
  // Was gerade durch eine Gießrinne floss, ist wieder in ihrem Ofen
  for (const { band: b, ofen } of verbinde(s)) { (ofen ? inhaltVon(s, ofen) : s.ofen).fluessig += b.fluessig; delete b.fluessig; }
  rueckeMaschinen(s);
  if (!(roh.fassung >= 16)) seilzugWeg(s, roh.anlagen?.seilzug);
  // Bis v0.13.0 ging jedes Band überall hinein, wo es endete, und große Maschinen standen neben ihrer Anlage
  if (!roh.anlagen) zieheUm(s);
  neueGeraete(s, neu);
  raeumePlatz(s);
  haengeAn(s); // Bis v0.23.0 ließ sich kein Band abzweigen. Was dicht neben einem anderen anfängt, hängt jetzt dran
  // Was gerade am Kran hing, liegt wieder unten
  for (const b of kraene(s)) leereHaken(s, b);
  pruefeArbeiter(s);
  s.ereignisse.length = 0;
  if (zurueck) s.ereignisse.push({ typ: 'erstattet', geld: zurueck });
  if (gegangen.zahl) s.ereignisse.push({ typ: 'monteure-weg', ...gegangen });
  // Bis v0.31.0 war hier Schluss
  const SEIT = [0, 20, 21, 28, 29, 30, 30]; // je Schritt: die Etage, dann ging es darüber weiter, dann die zweite Etage, dann der Schaft, dann die Spitze samt Fahnenmast
  const dazu = SCHRITTE.findIndex((x, i) => i && !(roh.fassung >= SEIT[i]) && jePfeiler(s).every((n) => n === x.davor));
  if (dazu > 0) s.ereignisse.push({ typ: 'neu-oben', nr: dazu });
  if (!(roh.fassung >= 22) && etageFertig(s)) s.ereignisse.push({ typ: 'aufzug-neu' }); // seit Fassung 22 gibt es den Aufzug
  else if (!(roh.fassung >= 23) && hatAufzug(s)) s.ereignisse.push({ typ: 'rad-neu' }); // und seit 23 das Wasserrad darin
  else if (roh.fassung === 23 && s.automatik) s.ereignisse.push({ typ: 'polier-neu' }); // seit 24 die Poliermaschine
  // Bis Fassung 24 war bei Stärke 8, Tempo 5 und Sprungkraft 5 Schluss
  if (roh.fassung < 25 && (s.staerke.stufe >= 8 || s.tempo.stufe >= 5 || s.sprung.stufe >= 5)) s.ereignisse.push({ typ: 'training-neu' });
  if (roh.fassung < 26 && s.polierer) s.ereignisse.push({ typ: 'blank-neu' }); // bis dahin war am Turm alles braun
  if (roh.fassung < 27 && s.polierer) s.ereignisse.push({ typ: 'glueck-neu' });
  if (roh.fassung < 32 && etageFertig(s, 1)) s.ereignisse.push({ typ: 'fernrohr-neu' });
  for (const b of s.lager) leereGreifer(s, b);
  s.figur = {
    x: zahl(roh.figur?.x, platz.x1, platz.x2, s.figur.x),
    z: zahl(roh.figur?.z, platz.z1, platz.z2, s.figur.z),
    y: zahl(roh.figur?.y, 0, 110, 0),
    blick: zahl(roh.figur?.blick, -10, 10, s.figur.blick),
  };
  // Oben am Turm steht man wieder dort. Wer gerade sprang oder fiel, steht auf dem, was darunter ist
  s.figur.y = grund(s, s.figur.x, s.figur.z, s.figur.y + 0.1).y;
  if (s.figur.y < 0.08) schiebeHeraus(s.figur, alleHindernisse(s), platz);
  // Eine Form, die abkühlt, aber keine Zeit mehr hat, ist fertig
  for (const f of formen(s)) if (f.zustand === 'kuehlt' && f.rest <= 0) f.zustand = 'fertig';
  return s;
}
