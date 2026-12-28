// Die Spielregeln der Herstellung. Kennt weder 3D noch Oberfläche.
//
// Der Kreislauf: Erz und Kohle losschlagen, in den Ofen werfen, Schmelze starten, mit der Kelle in die Form gießen,
// abkühlen lassen, Block herausnehmen, auf den Walztisch legen, walzen, Träger am Turm einsetzen, Geld.
// Klicken löst genau einen Handgriff aus, am Haufen einen Schlag. Halten muss man nur beim Walzen.

import { L } from '../daten/sprache.js';
import { BAND, RINNE, ZEITEN, MENGEN } from '../daten/werte.js';
import { START, STATIONEN, ERSTE_FORM, pfeilerBei } from '../daten/baustelle.js';
import { GERUEST, haengeSeiten, stufeVon } from '../daten/geruest.js';
import { BERUFE } from '../daten/arbeiter.js';
import { HALTE } from '../daten/aufzug.js';
import { SPITZE } from '../daten/turm.js';
import { offeneAnlagen } from './anlagen.js';
import { fahre, haltHoehe, istOffen, kannFahren, laufeAufzug, neuerAufzug } from './aufzug.js';
import { arbeiterAn, arbeiterImBlick, arbeiterNr, berufAn, bildeAus, darfEinstellen, freiePlaetze, laufeArbeiter, lehrzeit, leistbar, passender, setzeAufBank, streikt, teileEin, tempoAn, warumNichtLernen } from './arbeiter.js';
import { darfBand, darfRinne, koennen, kaufbarBei } from './ausbau.js';
import { EIN_ARM, GIBT, alleVon, hatBaute, nichtsHinstellen, nimmtWas, quellenBei, stationenUeberall } from './bauen.js';
import { stationenInReichweite } from './bewegung.js';
import { imBlick } from './blick.js';
import { armZuviel, laufeTransport, laeuftAllein, platzIn, wegeVonArm, zumZiel } from './transport.js';
import { ausgelernt, hoechstens, merkeZuSchwer, tragkraft, uebe, zeigtPark } from './training.js';
import { ZUM, bestesLager, turmstelle, wegZu, wegZumTrog, zielAmTurm } from './einsetzen.js';
import { ebeneVon } from './klettern.js';
import { bringtHinauf, laufeKraene, verbindung } from './kran.js';
import { laufeMonteure } from './monteur.js';
import { eingangBei } from './netz.js';
import { bodenHier, fahreMit, lagerAufBuehne, quellenOben, zieleOben } from './oben.js';
import { laufeRad } from './rad.js';
import { bodenVon } from './raster.js';
import { amSchlauch, gegenStreik, hatSchlauch, holeSchlauch, lasseSchlauch, laufeStreik, neuerStreik, spritze } from './streik.js';
import { legeZu, nimmEinen, nimmVon } from './sorten.js';
import { amSchaft, brauchtAufzug, fertig, machtPlatz, setzeStueck, spitzeBis } from './turmbau.js';
import { stelleStaende } from './umzug.js';
import { inhaltVon, laeuftSelbst, neuerOfen, neuesWalzwerk, poliere, werke } from './werke.js';

export { fertig };
export const STAND_VERSION = 4; // ältere Spielstände passen nicht mehr zu den Zahlen
// Ältere Spielstände ziehen um (umzug.js): Mit v0.16.0 wurde aus dem Seilzug eine Sammelstation, mit v0.17.0 kamen Laufband und Sprungglocke,
// mit v0.22.0 die Arbeiter statt der Verbesserungen für das Tempo
export const FASSUNG = 32; // seit 23 gehört das Wasserrad zum Aufzug, seit 24 gibt es Poliermaschinen, seit 25 geht das Training weiter, seit 26 sieht man am Turm, was poliert ist, seit 27 gibt es Glück, seit 28 die zweite Etage, seit 29 den Schaft, seit 30 die Spitze, seit 31 werden Stürze gezählt und es gibt ein Ende, seit 32 Fernrohre

export function neuesSpiel() {
  return {
    version: STAND_VERSION,
    fassung: FASSUNG,
    geld: 0,
    platziert: 0, // so viele Träger sitzen am Turm
    jePfeiler: [0, 0, 0, 0], // davon an jedem Pfeiler
    gesetzt: [], // davon in den Bauabschnitten, an denen gerade gebaut wird, siehe turmbau.js
    guete: '', // was für ein Träger an welcher Stelle sitzt, siehe sorten.js
    spielzeit: 0,
    gekauft: [], // Kennungen aus angebot.js
    warBeimHaendler: false, // bis dahin zeigt der Hinweis den Weg dorthin
    automatik: false, // darf man schon Maschinen kaufen?
    staerke: { stufe: 1, xp: 0 }, // so viele Blöcke oder Träger trägt man (training.js)
    tempo: { stufe: 1, xp: 0 }, // wie schnell man läuft
    sprung: { stufe: 1, xp: 0 }, // wie hoch man springt
    parkBis: null, // bis zu diesem Träger zeigt der Hinweis den Weg zum Trainingspark. null: noch nie gebraucht
    los: { erz: 0, kohle: 0 }, // so viel vom nächsten Kilo ist schon losgeschlagen (0 bis 1)
    pause: 0, // Sekunden bis zum nächsten Schlag, beim Halten auch bis zum nächsten Träger
    hand: null, // { art: 'erz' | 'kohle' | 'kelle' | 'block' | 'traeger' | 'arbeiter' | 'schlauch', menge }
    arbeiter: [], // siehe arbeiter.js
    schonEingestellt: [], // Berufe, in denen man schon jemanden hatte. Der erste ist billiger
    markt: { rest: 0, leute: [] }, // wer sich gerade anwerben lässt, und wie viele Sekunden bis zu den Nächsten
    mitArbeitern: false, // stehen ihr Stand und die Ausbildung schon da?
    kenntArbeiter: false, // war man schon einmal beim Werber? Bis dahin zeigt der Hinweis den Weg
    streik: neuerStreik(), // siehe streik.js
    aufzug: neuerAufzug(), // wo Kabine und Hebebühne gerade sind (aufzug.js)
    ofen: neuerOfen(), // was im ersten Ofen und auf dem ersten Walzwerk liegt. Weitere sind Bauten, siehe werke.js
    walzwerk: neuesWalzwerk(),
    polierer: 0, // so viele Poliermaschinen hat man. Sie sitzen an den Walzwerken (werke.js)
    kenntGlanz: false, // gab es schon ein Glanzstück? Das erste bekommt eine Meldung
    anlagen: {}, // welche Anlagen nicht mehr an ihrem Anfangsplatz stehen (anlagen.js)
    bauten: [{ id: 1, ...ERSTE_FORM, zustand: 'leer', rest: 0 }], // Formen (leer, kuehlt, fertig) und Maschinen
    lager: [], // gekauft, aber noch nicht hingestellt
    freiBauen: false, // Formen rasten beim Hinstellen in einer Linie ein. true: ausgeschaltet
    bau: null, // was man gerade hinstellt: { baute, dreh, alt }
    baender: [], // Förderbänder: { id, zellen: [[x, z], …] (oben im Turm mit Boden, siehe raster.js), ware: [{ art, ort }], ab: [x, z] bei einem Abzweig, rinne: true bei einer Gießrinne }
    bandbau: null, // man verlegt gerade ein Band: { von: [x, z] oder null, band: das Band, das dort endet, rinne }
    umbau: 0, // zählt jedes Umbauen, damit die Verbindungen neu berechnet werden
    naechsteId: 2,
    figur: { ...START },
    stuerze: 0, // so oft ist man so tief gefallen, dass man liegen blieb
    stuerzeAb: 0, // so lange war schon gespielt, als das Zählen anfing. Nur in alten Spielständen mehr als 0
    entdeckt: [], // was man durch die Fernrohre schon gefunden hat (daten/fernrohr.js)
    ende: false, // hat man das Ende schon gesehen? (daten/geschichte.js)
    liegt: 0, // Sekunden, bis man sich nach einem tiefen Sturz aufgerappelt hat
    arbeit: null, // was man gerade hält: { id, schluessel, fortschritt (0 bis 1) }
    uebung: null, // solange man an einem Gerät im Trainingspark steht (training.js)
    ereignisse: [], // für Geräusche und Effekte, wird von außen geleert
  };
}

export const formen = (s) => s.bauten.filter((b) => b.art === 'form');
const freieFormen = (s) => formen(s).filter((f) => f.zustand === 'leer').length;
// Leere Formen, in die man selbst gießt: Um die an einer Gießrinne muss man sich nicht kümmern
const vonHand = (s) => { const { giessen } = laeuftAllein(s); return formen(s).filter((f) => f.zustand === 'leer' && !giessen.has(f)); };

// So viele Portionen könnte dieser Ofen jetzt schmelzen. Mit einer Gießrinne geht die nächste Schmelze schon los, während die letzte noch abfließt
function schmelzbar(s, k, st) {
  const o = inhaltVon(s, st);
  if (o.schmilzt) return 0;
  const platz = laeuftAllein(s).rinneAm.has(st.schluessel) && o.fluessig < k.ofen ? k.ofen : k.ofen - o.fluessig;
  return Math.max(0, Math.min(platz, Math.floor(o.erz / MENGEN.erzJeTraeger), Math.floor(o.kohle / MENGEN.kohleJeTraeger)));
}
function starteSchmelze(s, menge, k, st) {
  const o = inhaltVon(s, st);
  o.erz -= menge * MENGEN.erzJeTraeger;
  o.kohle -= menge * MENGEN.kohleJeTraeger;
  Object.assign(o, { schmilzt: menge, rest: k.schmelzen, dauer: k.schmelzen });
}

function nimm(s, art, menge, darunter) { s.hand = { ...s.hand, art }; legeZu(s.hand, menge, darunter, 'menge'); }
// Gibt zurück, was darunter war (sorten.js)
function gib(s, menge = 1) { const h = { ...s.hand }, p = nimmVon(h, menge, 'menge'); s.hand = h.menge > 0 ? h : null; return p; }
const traegt = (s, art) => s.hand?.art === art;
const platzFuer = (s, art, max) => !s.hand || (s.hand.art === art && s.hand.menge < max);
// So viele Träger passen noch auf den Tisch an diesem Walzwerk
const tischFrei = (s, k, st) => Math.max(0, k.walze - inhaltVon(s, st).traeger);
const mehrere = (n, einer, viele) => (n > 1 ? `${n} ${viele}` : einer);

// Jede Aktion: wann sie geht und was sie bewirkt. Mit „dauer“ muss man halten, sonst reicht ein Klick.
// Mit „strahl“ wirkt sie, solange man hält. Mit „reihe“ geht es beim Halten von selbst weiter, sobald man das gekauft hat. Mit „schlag“ zählt jeder Klick nur ein Stück weiter, mit „uebung“ kommt es auf den richtigen Moment an. An jeder Station gilt die erste Aktion, die gerade möglich ist.
const AKTIONEN = [
  ...Object.values(BERUFE).map(({ art }) => ({
    id: 'einteilen', art,
    text: (s, k, st) => { const a = passender(s, st), da = arbeiterAn(s, st.schluessel); return da ? L`Tauschen: ${wer(a)} statt ${wer(da)}` : L`${a.name} hier einsetzen`; },
    geht: (s, st) => traegt(s, 'arbeiter') && !!passender(s, st) && !streikt(arbeiterAn(s, st.schluessel)),
    tu: (s, st) => teileEin(s, st),
  })),
  { id: 'ansehen', art: 'arbeiter', text: (s, k, st) => L`${arbeiterNr(s, st.wer).name} ansehen`, geht: () => true, tu: (s, st) => s.ereignisse.push({ typ: 'mannschaft', wer: st.wer }) },
  {
    id: 'ausbilden', art: 'schule', text: (s) => { const a = lernt(s); return L`${a.name} ausbilden: ${lehrzeit(a) / 60} min bis Stufe ${a.stufe + 1}`; },
    geht: (s) => traegt(s, 'arbeiter') && !!lernt(s),
    tu: (s) => bildeAus(s, lernt(s).id),
  },
  { id: 'hinsetzen', art: 'schule', text: L('Auf die Bank setzen'), geht: (s) => traegt(s, 'arbeiter'), tu: (s) => setzeAufBank(s) },
  { id: 'mannschaft', art: 'schule', text: L('Meine Mannschaft ansehen'), geht: (s) => !s.hand, tu: (s) => s.ereignisse.push({ typ: 'mannschaft', wer: null }) },
  ...['erz', 'kohle'].map((art) => ({
    id: `${art}-schlagen`, art, schlag: true, text: art === 'erz' ? L('Erz losschlagen') : L('Kohle losschlagen'),
    geht: (s, st, k) => platzFuer(s, art, k.hol),
    tu: (s, st, k) => {
      s.pause = ZEITEN.schlag;
      s.ereignisse.push({ typ: 'geschlagen', art, anteil: 1 / k.schlaege, station: st, x: s.figur.x, z: s.figur.z });
      s.los[art] += 1 / k.schlaege;
      if (s.los[art] < 1 - 1e-6) return;
      s.los[art] = Math.max(0, s.los[art] - 1);
      if (s.los[art] < 1e-6) s.los[art] = 0;
      nimm(s, art, 1);
      s.ereignisse.push({ typ: 'losgebrochen', art, station: st });
    },
  })),
  {
    id: 'einwerfen', art: 'ofen', text: L('In den Ofen werfen'),
    geht: (s) => traegt(s, 'erz') || traegt(s, 'kohle'),
    tu: (s, st) => { inhaltVon(s, st)[s.hand.art] += s.hand.menge; s.hand = null; },
  },
  {
    id: 'zurueckgiessen', art: 'ofen', text: L('Zurück in den Ofen gießen'),
    geht: (s) => traegt(s, 'kelle') && !freieFormen(s), // sonst stünde man mit voller Kelle da
    tu: (s, st) => { inhaltVon(s, st).fluessig += s.hand.menge; s.hand = null; },
  },
  {
    id: 'herauslassen', art: 'ofen', text: L('Eisen herauslassen'),
    geht: (s, st) => !s.hand && inhaltVon(s, st).fluessig > 0 && vonHand(s).length > 0,
    tu: (s, st, k) => {
      const o = inhaltVon(s, st), menge = Math.min(k.ofen, MENGEN.kelle, o.fluessig, vonHand(s).length);
      o.fluessig -= menge;
      nimm(s, 'kelle', menge);
    },
  },
  {
    id: 'schmelzen', art: 'ofen', text: (s, k, st) => L`Rühren und schmelzen${k.ofen > 1 ? ` (${mehrere(schmelzbar(s, k, st), L('1 Block'), L('Blöcke'))})` : ''}`,
    geht: (s, st, k) => !s.hand && schmelzbar(s, k, st) > 0,
    tu: (s, st, k) => starteSchmelze(s, schmelzbar(s, k, st), k, st),
  },
  {
    id: 'giessen', art: 'form', text: L('In die Form gießen'),
    geht: (s, st) => traegt(s, 'kelle') && st.baute.zustand === 'leer',
    tu: (s, st, k) => { Object.assign(st.baute, { zustand: 'kuehlt', rest: k.abkuehlen, dauer: k.abkuehlen }); gib(s); },
  },
  {
    id: 'block-nehmen', art: 'form', text: (s) => (s.hand ? L('Noch einen Block dazunehmen') : L('Block herausnehmen')),
    geht: (s, st, k) => st.baute.zustand === 'fertig' && platzFuer(s, 'block', tragkraft(s)),
    tu: (s, st) => {
      Object.assign(st.baute, { zustand: 'leer', rest: 0 });
      nimm(s, 'block', 1);
      if (s.hand.menge >= tragkraft(s) && formen(s).some((f) => f.zustand === 'fertig')) merkeZuSchwer(s);
    },
  },
  {
    id: 'auflegen', art: 'walzwerk', text: (s) => L`${mehrere(s.hand.menge, L('Block'), L('Blöcke'))} auf den Tisch legen`,
    geht: (s) => traegt(s, 'block'),
    tu: (s, st) => { inhaltVon(s, st).bloecke += s.hand.menge; s.hand = null; },
  },
  {
    id: 'walzen', art: 'walzwerk', dauer: (k, s, st) => k.walzen / tempoAn(s, st.schluessel),
    text: (s, k, st) => L`${mehrere(walzbar(s, k, st), L('Block'), L('Blöcke'))} durch die Walze ziehen`,
    geht: (s, st, k) => !laeuftSelbst(s, st) && !s.hand && walzbar(s, k, st) > 0,
    tu: (s, st, k) => {
      const w = inhaltVon(s, st), menge = walzbar(s, k, st);
      w.bloecke -= menge;
      w.traeger += menge;
      poliere(s, st, k.glueck);
      if (w.traeger >= MENGEN.meilenstein && !s.automatik) { s.automatik = true; s.ereignisse.push({ typ: 'automatik' }); }
    },
  },
  {
    id: 'traeger-nehmen', art: 'walzwerk', text: (s, k, st) => nimmText(s, k, st),
    geht: (s, st) => inhaltVon(s, st).traeger > 0 && platzFuer(s, 'traeger', tragkraft(s)),
    tu: (s, st) => { const w = inhaltVon(s, st), m = nehmbar(s, st); nimm(s, 'traeger', m, nimmVon(w, m)); if (w.traeger) merkeZuSchwer(s); },
  },
  ...['sammel', 'radoben'].map((art) => ({
    id: 'lager-nehmen', art, text: (s, k, st) => { const m = ausLager(s, inhaltVon(s, st)), alle = inhaltVon(s, st).traeger; return m < alle ? L`${m} von ${alle} Trägern nehmen` : L`${mehrere(m, L('Träger'), L('Träger'))} nehmen`; },
    geht: (s, st) => inhaltVon(s, st).traeger > 0 && platzFuer(s, 'traeger', tragkraft(s)),
    tu: (s, st) => { const lager = inhaltVon(s, st), m = ausLager(s, lager); nimm(s, 'traeger', m, nimmVon(lager, m)); if (lager.traeger) merkeZuSchwer(s); },
  })),
  ...['sammel', 'radunten'].map((art) => ({
    id: 'ablegen', art, text: (s, k, st) => { const m = Math.min(s.hand.menge, platzIn(s, inhaltVon(s, st))); return L`${m < s.hand.menge ? L`${m} von ${s.hand.menge} Trägern` : mehrere(m, L('Träger'), L('Träger'))} ablegen`; },
    geht: (s, st) => traegt(s, 'traeger') && platzIn(s, inhaltVon(s, st)) > 0,
    tu: (s, st) => { const lager = inhaltVon(s, st), m = Math.min(s.hand.menge, platzIn(s, lager)); legeZu(lager, m, gib(s, m)); },
  })),
  {
    id: 'einsetzen', art: 'turm', reihe: (k) => k.akkord, text: (s) => (s.hand.menge > 1 ? L`Träger einsetzen (noch ${s.hand.menge})` : L('Träger einsetzen')),
    geht: (s, st) => traegt(s, 'traeger') && st.teil !== null,
    // Das Beste zuerst
    tu: (s, st) => { const h = { ...s.hand }, guete = nimmEinen(h, 'menge'); if (setzeStueck(s, st.teil, null, guete)) s.hand = h.menge > 0 ? h : null; },
  },
  { id: 'fahren', art: 'knopf', text: (s, k, st) => L`Fahr ${haltNr(st.halt).nach}`, geht: (s, st) => kannFahren(s, st.halt), tu: (s, st) => fahre(s, st.halt) },
  { id: 'durchschauen', art: 'fernrohr', text: L('Durch das Fernrohr schauen'), geht: () => true, tu: (s, st) => s.ereignisse.push({ typ: 'fernrohr', nr: st.nr }) },
  { id: 'schlauch-holen', art: 'loeschwagen', text: L('Schlauch holen'), geht: (s) => !s.hand, tu: (s) => holeSchlauch(s) },
  { id: 'schlauch-weg', art: 'loeschwagen', text: L('Schlauch zurückhängen'), geht: (s) => hatSchlauch(s), tu: (s) => lasseSchlauch(s) },
  { id: 'spritzen', art: 'schlauch', strahl: true, text: (s, k, st) => (st.wer.length ? L`${arbeiterNr(s, st.wer[0]).name} nass spritzen` : L('Wasser marsch!')), geht: () => true },
  { id: 'ueben', art: 'geraet', uebung: true, text: (s, k, st) => UEBT[st.uebt][0], geht: (s, st) => !s.hand && !ausgelernt(s, st.uebt) },
  {
    id: 'sprechen', art: 'haendler', text: L('Ansehen, was es gibt'),
    geht: () => true,
    tu: (s, st) => { s.warBeimHaendler = true; if (st.haendler === 'arbeiter') s.kenntArbeiter = true; s.ereignisse.push({ typ: 'haendler', haendler: st.haendler }); },
  },
];

const haltNr = (id) => HALTE.find((h) => h.id === id);
// Wer von denen, die man trägt, könnte jetzt etwas lernen?
const lernt = (s) => s.hand.wer.map((id) => arbeiterNr(s, id)).find((a) => a && !warumNichtLernen(s, a)) ?? null;
const wer = (a) => L`${a.name} (Stufe ${a.stufe})`;
// So viele Blöcke gehen beim nächsten Zug durch, und so viele Träger kann man jetzt mitnehmen
const walzbar = (s, k, st) => Math.min(tischFrei(s, k, st), inhaltVon(s, st).bloecke);
// Es liegen Blöcke bereit, aber die fertigen Träger sind im Weg
const tischVoll = (s, k, st) => !laeuftSelbst(s, st) && inhaltVon(s, st).bloecke > 0 && !tischFrei(s, k, st);
const nehmbar = (s, st) => Math.min(inhaltVon(s, st).traeger, tragkraft(s) - (s.hand?.menge ?? 0));
const ausLager = (s, baute) => Math.min(baute.traeger, tragkraft(s) - (s.hand?.menge ?? 0));
function nimmText(s, k, st) {
  const m = nehmbar(s, st), alle = inhaltVon(s, st).traeger, voll = tischVoll(s, k, st);
  if (m < alle) return L`${m} von ${alle} Trägern nehmen${voll ? L(' (Tisch voll)') : ''}`;
  return L`${mehrere(m, L('Träger'), L('Träger'))} nehmen${voll ? L` (Tisch voll: ${alle} von ${k.walze})` : ''}`;
}

// Was kann man an dieser Station gerade tun? (null = nichts)
export function aktionAn(s, st) {
  if (s.bau || s.bandbau) return null;
  const k = koennen(s);
  const a = AKTIONEN.find((x) => x.art === st.art && x.geht(s, st, k));
  return a ? (typeof a.text === 'function' ? { ...a, text: a.text(s, k, st) } : a) : null;
}

// Die Station, die man gerade bedient: die, auf die man schaut (strahl, siehe blick.js).
// Schaut man nur ungefähr hin, zählt zuerst, wo man etwas tun kann. Ohne Blick gilt die nächste.
export function stationHier(s, strahl = null) {
  const da = stationenUeberall(s), gesehen = strahl && imBlick(s.figur, da, strahl);
  // Mit dem Schlauch spritzt man dorthin, wohin man schaut. Nur am Löschwagen hängt man ihn zurück
  if (strahl && hatSchlauch(s)) return gesehen[0]?.w === 0 && gesehen[0].station.art === 'loeschwagen' ? gesehen[0].station : amSchlauch(s, strahl);
  // Schaut man mit freien Händen genau auf einen Arbeiter, ist er gemeint
  // Gibt es an der Form etwas zu holen, geht das vor: Sonst träfe man beim schnellen Arbeiten ständig den Kühler
  const holt = gesehen?.[0]?.w === 0 && gesehen[0].station.art === 'form' && aktionAn(s, gesehen[0].station);
  const mann = strahl && !s.hand && !holt ? arbeiterImBlick(s, strahl, gesehen[0]?.w === 0 ? gesehen[0] : null) : null;
  if (mann) return mann;
  // Mit einem Träger in der Hand geht der Turm vor, außer man schaut genau auf eine Station, an der noch mehr liegen
  const turm = turmstelle(s, strahl), genau = gesehen?.[0]?.w === 0 ? aktionAn(s, gesehen[0].station) : null;
  if (turm?.teil != null && (!genau || genau.id === 'ablegen')) return turm;
  if (gesehen?.[0]?.w === 0) return gesehen[0].station;
  const nah = gesehen ? gesehen.map((e) => e.station) : stationenInReichweite(s.figur, da);
  return nah.find((st) => aktionAn(s, st)) ?? nah[0] ?? turm;
}

const SCHON = { erz: L('Du trägst schon Erz'), kohle: L('Du trägst schon Kohle'), kelle: L('Erst die Kelle ausgießen'), block: L('Der Block muss zum Walzwerk'), traeger: L('Der Träger gehört an den Turm'), schlauch: L('Erst den Schlauch loslassen: Taste X') };
const ZU_WEIT = { weit: L('Geh näher heran'), hoch: L('Zu hoch: Steig hinauf oder spring'), tief: L('Zu tief: Geh eine Ebene hinunter') };

// Im Trainingspark: was man dort tut, und was dort steht, wenn es nichts mehr zu lernen gibt
const UEBT = {
  staerke: [L('Drück im grünen Bereich'), L`Stärker geht es nicht: Du trägst ${hoechstens('staerke')} auf einmal`],
  tempo: [L('Drück bei jedem Schritt'), L('Schneller geht es nicht')],
  sprung: [L('Halten und im Grünen loslassen'), L('Höher geht es nicht')],
};

// Man kann nicht noch mehr davon nehmen
const zuSchwer = (s, einer, viele) => L`Mehr als ${tragkraft(s) > 1 ? `${tragkraft(s)} ${viele}` : `1 ${einer}`} kannst du nicht tragen${ausgelernt(s) ? '' : L('. Training macht dich stärker')}`;

// Warum geht an dieser Station gerade nichts?
export function hinweisAn(s, st) {
  if (s.bau || s.bandbau) return null;
  if (st.art === 'turm') return ZU_WEIT[st.grund] ?? null;
  if (st.art === 'aufzug') return istOffen(s, st.halt) ? L('Geh hinein. Drinnen wählst du, wohin es geht') : L('Die Kabine kommt');
  if (st.art === 'knopf') return haltHoehe(s, st.halt) === null ? L('Die Hebebühne gibt es, sobald alle vier Pfeiler Ebene 10 erreicht haben') : istOffen(s, st.halt) ? L('Hier bist du gerade') : L`Du fährst ${haltNr(st.halt).nach}`;
  if (st.art === 'loeschwagen') return L('Für den Schlauch brauchst du freie Hände');
  if (s.hand?.art === 'arbeiter') return falschHier(s, st);
  if (st.art === 'schule') return L('Hier lernen Arbeiter. Dafür brauchst du freie Hände');
  if (st.art === 'form' && st.baute.zustand === 'kuehlt') return L`Kühlt ab: noch ${Math.ceil(st.baute.rest / tempoAn(s, st.schluessel))} s`;
  if (st.art === s.hand?.art && (st.art === 'erz' || st.art === 'kohle')) return L`Mehr als ${s.hand.menge} kg kannst du nicht tragen`;
  if (st.art === 'form' && s.hand?.art === 'block' && st.baute.zustand === 'fertig') return zuSchwer(s, L('Block'), L('Blöcke'));
  if (st.art === 'walzwerk' && s.hand?.art === 'traeger' && inhaltVon(s, st).traeger) return zuSchwer(s, L('Träger'), L('Träger'));
  if (st.art === 'geraet') return s.hand ? L('Zum Trainieren brauchst du freie Hände') : ausgelernt(s, st.uebt) ? UEBT[st.uebt][1] : null;
  if (st.art === 'sammel') {
    const voll = L`${st.baute.traeger ?? 0} von ${koennen(s).platz} Trägern`;
    return s.hand && s.hand.art !== 'traeger' ? L`Hier liegen nur Träger (${voll})` : platzIn(s, st.baute) ? L`Sammelstation: ${voll}` : L`Voll: ${voll}`;
  }
  if (st.art === 'radunten' || st.art === 'radoben') {
    const { traeger } = inhaltVon(s, st), voll = L`${traeger} von ${koennen(s).platz} Trägern`;
    if (s.hand && s.hand.art !== 'traeger') return L`Hier liegen nur Träger (${voll})`;
    if (st.art === 'radoben') return s.hand && traeger ? zuSchwer(s, L('Träger'), L('Träger')) : L`Hier kommen die Träger oben an: ${voll}`;
    return !s.aufzug.buehne ? L`Das Wasserrad dreht sich, sobald es die Hebebühne gibt (${voll})` : s.hand ? L`Voll: ${voll}` : L`Das Wasserrad hebt bis zu ${koennen(s).rad} Träger in der Minute. Es warten ${traeger}`;
  }
  if (st.art === 'kran') return kranHinweis(s, st.baute);
  if (s.hand) return st.art === s.hand.art || BRAUCHT_FREIE_HAND.includes(st.art) ? SCHON[s.hand.art] : null;
  if (st.art === 'ofen') {
    const o = inhaltVon(s, st);
    if (o.schmilzt) return L`Schmilzt: noch ${Math.ceil(o.rest / tempoAn(s, st.schluessel))} s${vorrat(s, o)}`;
    if (o.fluessig) return laeuftAllein(s).rinneAm.has(st.schluessel) && freieFormen(s) ? L('Das Eisen läuft durch die Rinne') : L('Gerade ist keine Form frei');
    if (!o.erz && !o.kohle) return L('Der Ofen braucht Erz und Kohle');
    return o.erz ? L('Es fehlt noch Kohle') : L('Es fehlt noch Erz');
  }
  if (st.art === 'form') return L('Hier kommt flüssiges Eisen hinein');
  if (st.art === 'walzwerk') return inhaltVon(s, st).bloecke ? L('Der Walzmotor arbeitet') : L('Hier wird ein Block zum Träger');
  if (st.art === 'ruehrmaschine') return L('Startet den Ofen von allein');
  if (st.art === 'greifarm') {
    const wege = wegeVonArm(s, st.baute);
    if (armZuviel(s, st.baute)) return L`${EIN_ARM}. Zweig sein Band ab: Taste B`;
    if (!wege.length && ohneSammel(s, st.baute)) return L('Für Träger braucht er eine Sammelstation (Händler für Werkzeuge)');
    return wege.length ? L`Greifarm: lädt ${nimmtWas(wege.map((w) => w.von.art))} um` : L`Zieh von hier ein Band ${zumZiel(GIBT[quellenBei(s, st.x, st.z)[0]?.art]) ?? L('zum Ziel')}: Taste B`;
  }
  return null;
}
// Mit einem Arbeiter in der Hand an der falschen Station
function falschHier(s, st) {
  if (!berufAn(st)) return null;
  const a = arbeiterNr(s, s.hand.wer[0]), da = arbeiterAn(s, st.schluessel);
  if (streikt(da)) return L`${da.name} streikt gerade und geht hier nicht weg`;
  return s.hand.menge > 1 ? L`Keiner von ihnen arbeitet hier. Du brauchst: ${BERUFE[berufAn(st)].name}` : L`${a.name} (${BERUFE[a.beruf].name}) gehört ${BERUFE[a.beruf].an}`;
}
function kranHinweis(s, kran) {
  const { von, nach, fehlt } = verbindung(s, kran), ziel = kran.hub && nach.find((b) => b.id === kran.hub.nach);
  if (fehlt) return L`Kran: ${fehlt}`;
  if (ziel && kran.hand) return L`Kran: hebt ${mehrere(kran.menge, L('1 Träger'), L('Träger'))} auf Ebene ${stufeVon(ziel)}`;
  return nach.every((b) => !platzIn(s, b)) ? L('Kran: oben ist alles voll') : von.traeger ? L('Kran: wartet, bis genug Träger da sind') : L('Kran: unten liegen keine Träger');
}
// Ein Greifarm nimmt Träger, aber es gibt noch keine Sammelstation, zu der er sie bringen könnte
const ohneSammel = (s, arm) => GIBT[quellenBei(s, arm.x, arm.z)[0]?.art] === 'traeger' && !hatBaute(s, 'sammel');
// Sobald Maschinen den Ofen füllen, will man wissen, wie viel darin liegt
const vorrat = (s, o) => (s.automatik ? L`. Vorrat: ${o.erz} Erz, ${o.kohle} Kohle (Platz für je ${koennen(s).lager})` : '');
const BRAUCHT_FREIE_HAND = ['erz', 'kohle', 'ofen', 'form', 'walzwerk'];

// Was ohne einen Handgriff weiterläuft: Öfen, Formen, Walzmotoren
export function laufenLassen(s, dt) {
  s.spielzeit += dt;
  if (!s.mitArbeitern && darfEinstellen(s)) stelleStaende(s);
  const k = koennen(s);
  for (const st of werke(s, 'ofen')) {
    const o = inhaltVon(s, st);
    if (o.schmilzt) {
      o.rest -= dt * tempoAn(s, st.schluessel);
      if (o.rest <= 0) {
        o.fluessig += o.schmilzt;
        Object.assign(o, { schmilzt: 0, rest: 0 });
        s.ereignisse.push({ typ: 'geschmolzen', werk: st });
      }
    } else if (laeuftSelbst(s, st)) {
      const menge = schmelzbar(s, k, st);
      if (menge) { starteSchmelze(s, menge, k, st); s.ereignisse.push({ typ: 'ruehrt', werk: st }); }
    }
  }
  for (const f of formen(s)) {
    if (f.zustand !== 'kuehlt') continue;
    f.rest -= dt * tempoAn(s, `baute-${f.id}`);
    if (f.rest <= 0) {
      Object.assign(f, { zustand: 'fertig', rest: 0 });
      s.ereignisse.push({ typ: 'abgekuehlt', baute: f });
    }
  }
  laufeTransport(s, dt);
  laufeRad(s, dt);
  laufeKraene(s, dt);
  laufeArbeiter(s, dt);
  laufeStreik(s, dt);
  laufeAufzug(s, dt);
  fahreMit(s);
  laufeMonteure(s, dt);
  for (const st of werke(s, 'walzwerk')) {
    const w = inhaltVon(s, st);
    if (w.bloecke > 0 && w.traeger < MENGEN.tisch && laeuftSelbst(s, st)) {
      w.lauf += dt * tempoAn(s, st.schluessel);
      if (w.lauf >= k.walzen) {
        w.lauf = 0;
        const menge = Math.min(k.walze, w.bloecke);
        w.bloecke -= menge;
        w.traeger += menge;
        s.ereignisse.push({ typ: 'gewalzt', werk: st });
      }
    } else w.lauf = 0;
    poliere(s, st, k.glueck);
  }
}

// Ein Zeitschritt. haelt = Taste unten, klick = gerade gedrückt, vor = so viele Sekunden ist der Klick schon her.
// Gibt zurück, ob der Klick etwas ausgelöst hat.
export function schritt(s, dt, st, { haelt = false, klick = false, vor = 0 } = {}) {
  laufenLassen(s, dt);
  s.pause = Math.max(0, s.pause - dt);
  const aktion = st && aktionAn(s, st);
  if (!aktion?.dauer) s.arbeit = null;
  if (!aktion?.uebung) s.uebung = null; // Wer weggeht, fängt beim nächsten Mal wieder mit dem breiten Bereich an
  if (!aktion || s.liegt) return false;
  if (aktion.uebung) return uebe(s, dt, st.uebt, { klick, haelt, vor });
  if (aktion.strahl) { if (haelt) spritze(s, dt, st); return klick; }
  const k = koennen(s);
  if (!aktion.dauer) {
    const weiter = !klick && haelt && s.pause <= 0 ? aktion.reihe?.(k) : 0; // so viele Male je Sekunde
    if ((!klick && !weiter) || (aktion.schlag && s.pause > 0)) return false;
    aktion.tu(s, st, k);
    // Wer Träger nimmt und die Taste noch hält, setzt nicht aus Versehen gleich einen ein
    if (k.akkord && !aktion.schlag) s.pause = weiter ? 1 / weiter : ZEITEN.anlauf;
    if (!aktion.schlag) s.ereignisse.push({ typ: 'erledigt', id: aktion.id, station: st });
    return true;
  }
  if (s.arbeit?.id !== aktion.id || s.arbeit.schluessel !== st.schluessel) s.arbeit = { id: aktion.id, schluessel: st.schluessel, fortschritt: 0 };
  if (haelt) {
    s.arbeit.fortschritt += dt / aktion.dauer(k, s, st);
    if (s.arbeit.fortschritt >= 1) {
      s.arbeit = null;
      aktion.tu(s, st, k);
      s.ereignisse.push({ typ: 'erledigt', id: aktion.id, station: st });
    }
  } else {
    // Losgelassen: Der Balken läuft langsam zurück, man verliert nicht alles
    s.arbeit.fortschritt = Math.max(0, s.arbeit.fortschritt - dt * 0.5);
  }
  return klick;
}

const PLATZ = {
  form: L('Such einen Platz für die Form'), ruehrmaschine: L('Stell sie vorn an den Ofen'), walzmotor: L('Stell ihn hinten auf das Walzwerk'),
  greifarm: L('Stell ihn neben einen Haufen, eine Form oder den Ausgang der Walze'), sammel: L('Such einen Platz nah am Turm. R\u00a0dreht'), kran: L('Stell ihn vor den Turm, neben eine Sammelstation'),
  ofen: L('Such einen Platz für den Ofen. R\u00a0dreht'), walzwerk: L('Such einen Platz für das Walzwerk. R\u00a0dreht'),
};
const BAND_REICHT = 6; // so viele Stücke braucht ein kurzes Band höchstens. Vorher rät der Hinweis nicht dazu
const naechste = (s, liste) => liste.map((f) => [f, Math.hypot(f.x - s.figur.x, f.z - s.figur.z)]).sort((a, b) => a[1] - b[1])[0]?.[0];
const zuForm = (f) => `baute-${f.id}`;
const amHaufen = (s, art) => stationenInReichweite(s.figur, alleVon(s, art)).length > 0;
const FUER = { erz: L('Erz'), kohle: L('Kohle'), block: L('Blöcke') };

// Man trägt Arbeiter: zum nächsten freien Platz, an den einer von ihnen passt
function wohinMit(s) {
  const leute = s.hand.wer.map((id) => arbeiterNr(s, id)), frei = [...new Set(leute.map((a) => a.beruf))].flatMap((b) => freiePlaetze(s, b)), st = naechste(s, frei);
  if (!st) return { ziel: 'schule', text: L`Kein Platz frei: ${leute.length > 1 ? L('Bring sie') : L`Bring ${leute[0].name}`} zur Ausbildung oder tausch jemanden aus` };
  const a = leute.find((x) => x.beruf === berufAn(st));
  return { ziel: st.schluessel, text: L`Setz ${a.name} ${BERUFE[a.beruf].an}`, ...(st.ebene ? { am: wegZu(s, st.baute) } : {}) };
}

// Auf der Etage und auf der Hebebühne: Was fehlt noch, damit die Träger von selbst hinaufkommen?
function amRad(s, boden) {
  if (!darfBand(s)) return null;
  const ziele = zieleOben(s), an = s.baender.filter((b) => bodenVon(b) === boden).map((b) => eingangBei(ziele, b.zellen.at(-1))?.st.schluessel).filter(Boolean);
  if (boden === 'etage') return an.length || !quellenOben(s).some((q) => q.st.art === 'sammel') ? null : { ziel: 'rad-unten', text: L('Zieh ein Band von einer Sammelstation am Steg zum Wasserrad: Taste B') };
  const steht = lagerAufBuehne(s), ohne = naechste(s, steht.filter((b) => !an.includes(zuForm(b))));
  if (!steht.length) return s.lager.some((b) => b.art === 'sammel') ? { ziel: null, text: L('Stell eine Sammelstation auf die Hebebühne: Taste Q') } : null;
  return ohne ? { ziel: zuForm(ohne), text: L('Zieh ein Band vom Wasserrad zu dieser Sammelstation: Taste B') } : null;
}

// An der Spitze gibt es nur noch den Trog vom Wasserrad. Dorthin führt der Weg wie zu einer Station auf der dritten Etage
function zumTrog(s) {
  if (!s.aufzug.oben.traeger) return s.figur.y > SPITZE.y - 1 ? { ziel: 'rad-oben', text: L('Warte, bis das Wasserrad Träger bringt') } : null;
  const am = wegZumTrog(s);
  return { ziel: 'rad-oben', text: am.kabine || am.nachOben ? am.text : L('Du baust selbst: Nimm Träger am Wasserrad'), ...(am.hinauf || am.kabine || am.nachOben ? { am } : {}) };
}

// Der nächste sinnvolle Schritt, für den Hinweis und den Pfeil in der Welt.
// ziel ist der Schlüssel einer Station.
export function naechsterSchritt(s) {
  const k = koennen(s), menge = s.hand?.menge ?? 0;
  const oben = bodenHier(s);
  if (s.bau?.baute.art === 'sammel' && oben === 'buehne') return { ziel: null, text: L('Such einen Platz auf der Hebebühne. R\u00a0dreht') };
  if (s.bau && nichtsHinstellen(s)) return { ziel: null, text: s.aufzug.abgebaut ? L('Hier oben stellt man nichts mehr hin') : L('Auf dem Rundgang ist kein Platz: Stell sie auf die Hebebühne') };
  if (s.bau && s.figur.y > 1) return { ziel: null, text: L`Schau ${haengeSeiten(pfeilerBei(s.figur.x, s.figur.z)).replace(L(' und '), L(' oder '))} über das Seil am Steg` };
  if (s.bau) return { ziel: null, text: s.bau.baute.anlage ? L`Such einen neuen Platz für ${STATIONEN[s.bau.baute.anlage].wen}. R\u00a0dreht` : PLATZ[s.bau.baute.art] };
  if (s.bandbau && oben && !s.bandbau.von) return { ziel: null, text: oben === 'etage' ? L('Fang an einer Sammelstation am Steg an') : L('Fang am Wasserrad an') };
  if (s.bandbau) return { ziel: null, text: s.bandbau.rinne ? (s.bandbau.von ? L('Führ die Rinne dicht an den Formen vorbei') : L('Fang vorn am Ofen an. Zum Abzweigen klickst du auf eine Rinne, die schon liegt')) : s.bandbau.von ? L`Klick Stück für Stück oder zieh bis zum Ziel${s.baender.some((b) => b !== s.bandbau.band) ? L('. Über andere Bänder führt eine Brücke') : ''}` : s.baender.some((b) => !b.rinne) ? L('Zum Abzweigen klickst du auf ein Band, das schon liegt. Oder du fängst neu an') : L('Fang dort an, wo das Band beginnen soll') };
  const streik = gegenStreik(s);
  if (streik) return streik;
  if (fertig(s)) return { ziel: null, text: L('Der Turm steht! Genieß die Aussicht.') };
  const allein = laeuftAllein(s); // das machen schon Greifarme und Bänder
  const alleFormen = formen(s), leer = alleFormen.filter((f) => f.zustand === 'leer'), fertige = alleFormen.filter((f) => f.zustand === 'fertig');
  const voll = fertige.filter((f) => !allein.formen.has(f)), giessbar = vonHand(s);
  const oefen = alleVon(s, 'ofen'), walzen = alleVon(s, 'walzwerk'), inhalt = (st) => inhaltVon(s, st);
  const kommtAn = (st, art) => allein.versorgt.has(`${art}|${st.schluessel}`), schluesselVon = (liste) => naechste(s, liste).schluessel;
  switch (s.hand?.art) {
    case 'arbeiter': return wohinMit(s);
    case 'erz': case 'kohle':
      // Solange man noch am Haufen steht, kann man weiter aufladen
      if (menge < k.hol && amHaufen(s, s.hand.art)) return { ziel: s.hand.art, text: L`Schlag weiter: ${menge} von ${k.hol} kg` };
      // Zuerst dorthin, wo sonst nichts ankommt
      return { ziel: schluesselVon([oefen.filter((st) => !kommtAn(st, s.hand.art) && inhalt(st)[s.hand.art] < k.ofen), oefen].find((l) => l.length)), text: s.hand.art === 'erz' ? L('Wirf das Erz in den Ofen') : L('Wirf die Kohle in den Ofen') };
    // Zuerst dorthin, wo ein Greifarm den Block danach herausholt
    case 'kelle': return leer.length ? { ziel: zuForm(naechste(s, giessbar.filter((f) => allein.formen.has(f))) ?? naechste(s, giessbar) ?? naechste(s, leer)), text: L('Gieß das flüssige Eisen in die Form') } : { ziel: schluesselVon(oefen), text: L('Keine Form frei: Gieß das Eisen zurück') };
    case 'block':
      if (menge < tragkraft(s) && voll.length) return { ziel: zuForm(naechste(s, voll)), text: L('Nimm noch einen Block mit') };
      return { ziel: schluesselVon(walzen), text: L`Leg ${menge > 1 ? L('die Blöcke') : L('den Block')} auf den Walztisch` };
    case 'traeger': {
      const schaft = amSchaft(s);
      if (brauchtAufzug(s)) return s.gekauft.includes('plan-aufzug') ? { ziel: 'werkzeuge', text: L('Für den Schaft brauchst du den Aufzug mit der Hebebühne: Kauf ihn beim Händler für Werkzeuge') } : { ziel: 'upgrades', text: L('Für den Schaft brauchst du den Aufzug mit der Hebebühne: Den Bauplan gibt es bei den Upgrades') };
      const z = zielAmTurm(s), die = menge > 1 ? L('die') : L('den');
      if (!z) return { ziel: null, text: !machtPlatz(s) ? L`Bring ${die} Träger zum Turm` : L`Gleich geht es weiter: Die Hebebühne ${schaft ? L('steigt eine Ebene höher') : L('macht Platz für die zweite Etage')}` };
      if (z.text) return { ziel: 'turm', am: z, text: z.text }; // durch die Mitte: mit dem Aufzug oder über die Hebebühne
      if (s.aufzug.abgebaut) return { ziel: 'turm', am: z, text: z.hinauf > 0 ? (z.leiter ? L('Kletter die letzte Leiter hinauf') : L('Geh die Treppe hinauf. Vorsicht, sie hat kein Geländer')) : z.hinauf < 0 ? L('Geh wieder ein Stück hinunter') : spitzeBis(s) === 4 ? L('Setz den Fahnenmast ein: Schau auf die weiße Stelle') : pfeilerBei(s.figur.x, s.figur.z) !== z.pfeiler ? L('Hier ist alles dran: Geh herum zur nächsten Ecke') : L('Setz ein Stück ein: Schau auf die weiße Stelle') };
      if (schaft) return { ziel: 'turm', am: z, text: z.hinauf < 0 ? L`Steig eine Leiter hinunter ${GERUEST[z.ebene].schwebt ? L('auf den Rundgang') : L('auf die zweite Etage')}` : z.hinauf > 0 ? L('Bring die Träger hinauf') : pfeilerBei(s.figur.x, s.figur.z) !== z.pfeiler ? L('Hier ist alles dran: Geh herum zur nächsten Ecke') : L('Setz ein Stück ein: Schau auf die weiße Stelle') };
      if (z.drueben) return { ziel: 'turm', am: z, text: L`Hier ist alles dran: Geh ${!z.etage ? L('hinunter und') : z.hinauf > 0 ? L('hinauf und oben') : z.hinauf < 0 ? L('hinunter zur Etage und') : L('oben')} hinüber zum ${ZUM[z.pfeiler]} Pfeiler` };
      if (pfeilerBei(s.figur.x, s.figur.z) !== z.pfeiler) return { ziel: 'turm', am: z, text: L`Bring ${die} Träger zum ${ZUM[z.pfeiler]} Pfeiler` };
      return { ziel: 'turm', am: z, text: z.hinauf > 0 ? L`Bring ${die} Träger die ${z.leiter ? L('Leiter') : L('Treppe')} hinauf` : z.hinauf < 0 ? (GERUEST[ebeneVon(s).nr].schwebt ? L`Steig die Leiter hinunter zum ${ZUM[z.pfeiler]} Pfeiler` : L('Hier oben ist alles dran: Weiter unten fehlt noch etwas')) : L`Setz ${die} Träger am Turm ein: Schau auf die weiße Stelle` };
    }
  }
  // An der Spitze baut nur noch man selbst
  if (s.aufzug.abgebaut && !s.hand) { const trog = zumTrog(s); if (trog) return trog; }
  if (!s.warBeimHaendler && lohntBesuch(s).length) return { ziel: lohntBesuch(s)[0], text: L('Schau mal bei den Händlern vorbei') };
  if (!s.kenntArbeiter && leistbar(s)) return { ziel: 'arbeiter', text: L('Neu: Stell am dritten Stand deinen ersten Arbeiter ein') };
  if (zeigtPark(s)) return { ziel: 'hantel', text: L('Mehr auf einmal tragen? Trainier im Trainingspark') };
  if (darfBand(s) && !s.baender.length && s.geld >= BAND_REICHT * BAND.preis && s.bauten.some((b) => b.art === 'greifarm' && !wegeVonArm(s, b).length && !ohneSammel(s, b))) return { ziel: null, text: L('Zieh ein Band vom Greifarm zum Ziel: Taste B') };
  if (darfRinne(s) && !s.baender.some((b) => b.rinne) && s.geld >= BAND_REICHT * RINNE.preis) return { ziel: 'ofen', text: L('Leg eine Gießrinne vom Ofen zu den Formen: Taste B') };
  const fehlt = oben && amRad(s, oben);
  if (fehlt) return fehlt;
  const holbar = walzen.filter((st) => inhalt(st).traeger && !allein.geholt.has(st.schluessel));
  const nimmMit = (liste) => { const st = naechste(s, liste); return { ziel: st.schluessel, text: inhalt(st).traeger > 1 ? L('Nimm die fertigen Träger mit') : L('Nimm den fertigen Träger mit') }; };
  // In einer Sammelstation liegt genug für einen Gang
  const lager = s.bauten.filter((b) => b.art === 'sammel' && b.traeger > 0), volle = lager.filter((b) => b.traeger >= tragkraft(s));
  const ausDemLager = (liste) => { const b = bestesLager(s, liste), am = b.ebene || s.figur.y > 1 ? wegZu(s, b) : null; return { ziel: zuForm(b), text: am?.kabine ? am.text : b.boden ? L('Hol Träger auf der Hebebühne') : b.ebene ? L`Hol Träger auf Ebene\u00a0${stufeVon(b)}` : L('Hol Träger aus der Sammelstation'), ...(am ? { am } : {}) }; };
  // Oben lohnt es sich, auf den Kran zu warten
  const kommt = ebeneVon(s).nr > 0 && !volle.some((b) => b.ebene) && bringtHinauf(s)[0];
  if (kommt) return { ziel: zuForm(kommt), text: L('Warte auf den Kran'), am: wegZu(s, kommt) };
  if (oben === 'buehne' && s.aufzug.oben.traeger >= tragkraft(s) && !volle.some((b) => b.boden)) return { ziel: 'rad-oben', text: L('Nimm Träger am Wasserrad') };
  if (volle.length) return ausDemLager(volle);
  // Liegen noch Träger im Weg, passt nur ein Teil der Blöcke durch die Walze: erst Platz machen
  const imWeg = (st) => !laeuftSelbst(s, st) && walzbar(s, k, st) < Math.min(k.walze, inhalt(st).bloecke);
  const genug = holbar.filter((st) => imWeg(st) || inhalt(st).traeger >= Math.min(tragkraft(s), laeuftSelbst(s, st) ? 5 : k.walze, alleFormen.length || 1));
  if (genug.length) return nimmMit(genug);
  // Was gerade geht, das Nächste zuerst: So läuft man keine unnötigen Wege
  const jetzt = [];
  if (voll.length) { const f = naechste(s, voll); jetzt.push([f, { ziel: zuForm(f), text: L('Nimm den Block aus der Form') }]); }
  // Kommen gleich noch Blöcke dazu, lohnt es sich, sie zusammen zu walzen
  const gleichMehr = voll.length || alleFormen.some((f) => f.zustand === 'kuehlt' && f.rest < 2.5);
  for (const st of walzen) if (walzbar(s, k, st) && !laeuftSelbst(s, st) && (inhalt(st).bloecke >= k.walze || !gleichMehr)) jetzt.push([st, { ziel: st.schluessel, text: L`Zieh ${walzbar(s, k, st) > 1 ? L('die Blöcke') : L('den Block')} durch die Walze: E halten` }]);
  for (const st of oefen) {
    if (inhalt(st).fluessig && giessbar.length) jetzt.push([st, { ziel: st.schluessel, text: L('Lass das Eisen aus dem Ofen') }]);
    // Der Ofen braucht für einen Block so lange wie für alle zusammen: lieber gleich voll machen
    else if (schmelzbar(s, k, st) >= Math.min(k.ofen, alleFormen.length || 1) && !laeuftSelbst(s, st)) jetzt.push([st, { ziel: st.schluessel, text: L('Starte die Schmelze') }]);
  }
  if (jetzt.length) { const nah = naechste(s, jetzt.map((e) => e[0])); return jetzt.find((e) => e[0] === nah)[1]; }
  // Genug für die nächste Schmelze vorholen, während Ofen und Formen arbeiten
  if (s.ofen.erz < k.ofen && !kommtAn(oefen[0], 'erz')) return { ziel: 'erz', text: amHaufen(s, 'erz') ? L('Schlag Erz los: immer wieder klicken') : L('Hol Erz') };
  if (s.ofen.kohle < k.ofen && !kommtAn(oefen[0], 'kohle')) return { ziel: 'kohle', text: amHaufen(s, 'kohle') ? L('Schlag Kohle los: immer wieder klicken') : L('Hol Kohle') };
  if (holbar.length) return nimmMit(holbar);
  // Weitere Öfen und Walzwerke schließt man an Bänder an
  if (darfBand(s)) for (const st of [...oefen, ...walzen]) {
    const fehlt = st.baute && (st.art === 'ofen' ? ['erz', 'kohle'] : ['block']).find((art) => !kommtAn(st, art));
    if (fehlt) return { ziel: st.schluessel, text: L`${st.art === 'ofen' ? L('Dieser Ofen') : L('Dieses Walzwerk')} braucht ${FUER[fehlt]}: Führ ein Band hierher` };
  }
  if (lager.length) return ausDemLager(lager);
  const schmilzt = oefen.filter((st) => inhalt(st).schmilzt), walzt = walzen.filter((st) => inhalt(st).bloecke && !allein.geholt.has(st.schluessel));
  if (schmilzt.length && leer.length) return { ziel: schluesselVon(schmilzt), text: L('Warte, bis das Eisen geschmolzen ist') };
  if (walzt.length) return { ziel: schluesselVon(walzt), text: L('Warte auf den Walzmotor') };
  const kuehlt = alleFormen.filter((f) => f.zustand === 'kuehlt').sort((a, b) => a.rest - b.rest)[0];
  if (!leer.length && fertige.length) return { ziel: zuForm(naechste(s, fertige)), text: L('Warte auf den Greifarm') };
  if (!leer.length && kuehlt) return { ziel: zuForm(kuehlt), text: L('Warte, bis das Eisen abgekühlt ist') };
  if (!alleFormen.length) return s.lager.length ? { ziel: null, text: L('Stell deine Form auf: Taste Q') } : { ziel: 'ofen', text: L('Warte, bis das Eisen geschmolzen ist') };
  return { ziel: 'ofen', text: schmilzt.length ? L('Warte, bis das Eisen geschmolzen ist') : L('Warte auf Nachschub vom Förderband') };
}

// Zeigt über dem Händler an, dass man sich etwas leisten kann
export const lohntBesuch = (s) => offeneAnlagen(s).filter((st) => st.art === 'haendler' && (st.haendler === 'arbeiter' ? leistbar(s) : kaufbarBei(s, st.haendler).length)).map((st) => st.schluessel);
