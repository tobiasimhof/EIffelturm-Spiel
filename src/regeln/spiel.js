// Die Spielregeln der Herstellung. Kennt weder 3D noch Oberfläche.
//
// Der Kreislauf: Erz und Kohle losschlagen, in den Ofen werfen, Schmelze starten, mit der Kelle in die Form gießen,
// abkühlen lassen, Block herausnehmen, auf den Walztisch legen, walzen, Träger am Turm einsetzen, Geld.
// Klicken löst genau einen Handgriff aus, am Haufen einen Schlag. Halten muss man nur beim Walzen.

import { BAND, RINNE, ZEITEN, MENGEN } from '../daten/werte.js';
import { START, STATIONEN, ERSTE_FORM, pfeilerBei } from '../daten/baustelle.js';
import { haengeSeiten, stufeVon } from '../daten/geruest.js';
import { BERUFE } from '../daten/arbeiter.js';
import { anlage, offeneAnlagen } from './anlagen.js';
import { arbeiterAn, arbeiterImBlick, arbeiterNr, berufAn, bildeAus, freiePlaetze, laufeArbeiter, lehrzeit, leistbar, passender, setzeAufBank, streikt, teileEin, tempoAn, warumNichtLernen } from './arbeiter.js';
import { darfBand, darfRinne, koennen, kaufbarBei } from './ausbau.js';
import { EIN_ARM, GIBT, hatBaute, nimmtWas, quellenBei, stationenUeberall } from './bauen.js';
import { stationenInReichweite } from './bewegung.js';
import { imBlick } from './blick.js';
import { armZuviel, laufeTransport, laeuftAllein, platzIn, wegeVonArm, zumZiel } from './transport.js';
import { ausgelernt, hoechstens, merkeZuSchwer, tragkraft, uebe, zeigtPark } from './training.js';
import { bestesLager, turmstelle, wegZu, zielAmTurm } from './einsetzen.js';
import { ebeneVon } from './klettern.js';
import { bringtHinauf, laufeKraene, verbindung } from './kran.js';
import { laufeMonteure } from './monteur.js';
import { amSchlauch, gegenStreik, hatSchlauch, holeSchlauch, lasseSchlauch, laufeStreik, neuerStreik, spritze } from './streik.js';
import { fertig, setzeEin } from './turmbau.js';

export { fertig };
export const STAND_VERSION = 4; // ältere Spielstände passen nicht mehr zu den Zahlen
// Ältere Spielstände ziehen um (umzug.js): Mit v0.16.0 wurde aus dem Seilzug eine Sammelstation, mit v0.17.0 kamen Laufband und Sprungglocke,
// mit v0.22.0 die Arbeiter statt der Verbesserungen für das Tempo
export const FASSUNG = 18;

export function neuesSpiel() {
  return {
    version: STAND_VERSION,
    fassung: FASSUNG,
    geld: 0,
    platziert: 0, // so viele Träger sitzen am Turm
    jePfeiler: [0, 0, 0, 0], // davon an jedem Pfeiler
    gesetzt: [], // davon in den Bauabschnitten, an denen gerade gebaut wird, siehe turmbau.js
    spielzeit: 0,
    gekauft: [], // Kennungen aus angebot.js
    warBeimHaendler: false, // bis dahin zeigt der Hinweis den Weg dorthin
    automatik: false, // darf man schon Maschinen kaufen?
    staerke: { stufe: 1, xp: 0 }, // so viele Blöcke oder Träger trägt man (training.js)
    tempo: { stufe: 1, xp: 0 }, // wie schnell man läuft
    sprung: { stufe: 1, xp: 0 }, // wie hoch man springt
    parkBis: null, // bis zu diesem Träger zeigt der Hinweis den Weg zum Trainingspark. null: noch nie gebraucht
    los: { erz: 0, kohle: 0 }, // so viel vom nächsten Kilo ist schon losgeschlagen (0 bis 1)
    pause: 0, // Sekunden bis zum nächsten Schlag
    hand: null, // { art: 'erz' | 'kohle' | 'kelle' | 'block' | 'traeger' | 'arbeiter' | 'schlauch', menge }
    arbeiter: [], // siehe arbeiter.js
    markt: { rest: 0, leute: [] }, // wer sich gerade anwerben lässt, und wie viele Sekunden bis zu den Nächsten
    kenntArbeiter: false, // war man schon einmal beim Werber? Bis dahin zeigt der Hinweis den Weg
    streik: neuerStreik(), // siehe streik.js
    ofen: { erz: 0, kohle: 0, fluessig: 0, schmilzt: 0, rest: 0, dauer: 5 },
    walzwerk: { bloecke: 0, traeger: 0, lauf: 0 }, // lauf: Fortschritt des Walzmotors in Sekunden
    anlagen: {}, // welche Anlagen nicht mehr an ihrem Anfangsplatz stehen (anlagen.js)
    bauten: [{ id: 1, ...ERSTE_FORM, zustand: 'leer', rest: 0 }], // Formen (leer, kuehlt, fertig) und Maschinen
    lager: [], // gekauft, aber noch nicht hingestellt
    freiBauen: false, // Formen rasten beim Hinstellen in einer Linie ein. true: ausgeschaltet
    bau: null, // was man gerade hinstellt: { baute, dreh, alt }
    baender: [], // Förderbänder: { id, zellen: [[x, z], …], ware: [{ art, ort }], ab: [x, z] bei einem Abzweig, rinne: true bei einer Gießrinne }
    bandbau: null, // man verlegt gerade ein Band: { von: [x, z] oder null, band: das Band, das dort endet, rinne }
    umbau: 0, // zählt jedes Umbauen, damit die Verbindungen neu berechnet werden
    naechsteId: 2,
    figur: { ...START },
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
const motor = (s) => hatBaute(s, 'walzmotor');

// So viele Portionen könnte der Ofen jetzt schmelzen. Mit einer Gießrinne geht die nächste Schmelze schon los, während die letzte noch abfließt
function schmelzbar(s, k) {
  if (s.ofen.schmilzt) return 0;
  const platz = laeuftAllein(s).giessen.size && s.ofen.fluessig < k.ofen ? k.ofen : k.ofen - s.ofen.fluessig;
  return Math.max(0, Math.min(platz, Math.floor(s.ofen.erz / MENGEN.erzJeTraeger), Math.floor(s.ofen.kohle / MENGEN.kohleJeTraeger)));
}
function starteSchmelze(s, menge, k) {
  s.ofen.erz -= menge * MENGEN.erzJeTraeger;
  s.ofen.kohle -= menge * MENGEN.kohleJeTraeger;
  Object.assign(s.ofen, { schmilzt: menge, rest: k.schmelzen, dauer: k.schmelzen });
}

function nimm(s, art, menge) { s.hand = { art, menge: (s.hand?.menge ?? 0) + menge }; }
function gib(s, menge = 1) { s.hand = s.hand.menge > menge ? { ...s.hand, menge: s.hand.menge - menge } : null; }
const traegt = (s, art) => s.hand?.art === art;
const platzFuer = (s, art, max) => !s.hand || (s.hand.art === art && s.hand.menge < max);
// So viele Träger passen noch auf den Tisch am Walzwerk
const tischFrei = (s, k) => Math.max(0, k.walze - s.walzwerk.traeger);
const mehrere = (n, einer, viele) => (n > 1 ? `${n} ${viele}` : einer);

// Jede Aktion: wann sie geht und was sie bewirkt. Mit „dauer“ muss man halten, sonst reicht ein Klick.
// Mit „strahl“ wirkt sie, solange man hält. Mit „schlag“ zählt jeder Klick nur ein Stück weiter, mit „uebung“ kommt es auf den richtigen Moment an. An jeder Station gilt die erste Aktion, die gerade möglich ist.
const AKTIONEN = [
  ...Object.values(BERUFE).map(({ art }) => ({
    id: 'einteilen', art,
    text: (s, k, st) => { const a = passender(s, st), da = arbeiterAn(s, st.schluessel); return da ? `Tauschen: ${wer(a)} statt ${wer(da)}` : `${a.name} hier einsetzen`; },
    geht: (s, st) => traegt(s, 'arbeiter') && !!passender(s, st) && !streikt(arbeiterAn(s, st.schluessel)),
    tu: (s, st) => teileEin(s, st),
  })),
  { id: 'ansehen', art: 'arbeiter', text: (s, k, st) => `${arbeiterNr(s, st.wer).name} ansehen`, geht: () => true, tu: (s, st) => s.ereignisse.push({ typ: 'mannschaft', wer: st.wer }) },
  {
    id: 'ausbilden', art: 'schule', text: (s) => { const a = lernt(s); return `${a.name} ausbilden: ${lehrzeit(a) / 60} min bis Stufe ${a.stufe + 1}`; },
    geht: (s) => traegt(s, 'arbeiter') && !!lernt(s),
    tu: (s) => bildeAus(s, lernt(s).id),
  },
  { id: 'hinsetzen', art: 'schule', text: 'Auf die Bank setzen', geht: (s) => traegt(s, 'arbeiter'), tu: (s) => setzeAufBank(s) },
  { id: 'mannschaft', art: 'schule', text: 'Meine Mannschaft ansehen', geht: (s) => !s.hand, tu: (s) => s.ereignisse.push({ typ: 'mannschaft', wer: null }) },
  ...['erz', 'kohle'].map((art) => ({
    id: `${art}-schlagen`, art, schlag: true, text: art === 'erz' ? 'Erz losschlagen' : 'Kohle losschlagen',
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
    id: 'einwerfen', art: 'ofen', text: 'In den Ofen werfen',
    geht: (s) => traegt(s, 'erz') || traegt(s, 'kohle'),
    tu: (s) => { s.ofen[s.hand.art] += s.hand.menge; s.hand = null; },
  },
  {
    id: 'zurueckgiessen', art: 'ofen', text: 'Zurück in den Ofen gießen',
    geht: (s) => traegt(s, 'kelle') && !freieFormen(s), // sonst stünde man mit voller Kelle da
    tu: (s) => { s.ofen.fluessig += s.hand.menge; s.hand = null; },
  },
  {
    id: 'herauslassen', art: 'ofen', text: 'Eisen herauslassen',
    geht: (s) => !s.hand && s.ofen.fluessig > 0 && vonHand(s).length > 0,
    tu: (s, st, k) => {
      const menge = Math.min(k.ofen, MENGEN.kelle, s.ofen.fluessig, vonHand(s).length);
      s.ofen.fluessig -= menge;
      nimm(s, 'kelle', menge);
    },
  },
  {
    id: 'schmelzen', art: 'ofen', text: (s, k) => `Rühren und schmelzen${k.ofen > 1 ? ` (${mehrere(schmelzbar(s, k), '1 Block', 'Blöcke')})` : ''}`,
    geht: (s, st, k) => !s.hand && schmelzbar(s, k) > 0,
    tu: (s, st, k) => starteSchmelze(s, schmelzbar(s, k), k),
  },
  {
    id: 'giessen', art: 'form', text: 'In die Form gießen',
    geht: (s, st) => traegt(s, 'kelle') && st.baute.zustand === 'leer',
    tu: (s, st, k) => { Object.assign(st.baute, { zustand: 'kuehlt', rest: k.abkuehlen, dauer: k.abkuehlen }); gib(s); },
  },
  {
    id: 'block-nehmen', art: 'form', text: (s) => (s.hand ? 'Noch einen Block dazunehmen' : 'Block herausnehmen'),
    geht: (s, st, k) => st.baute.zustand === 'fertig' && platzFuer(s, 'block', tragkraft(s)),
    tu: (s, st) => {
      Object.assign(st.baute, { zustand: 'leer', rest: 0 });
      nimm(s, 'block', 1);
      if (s.hand.menge >= tragkraft(s) && formen(s).some((f) => f.zustand === 'fertig')) merkeZuSchwer(s);
    },
  },
  {
    id: 'auflegen', art: 'walzwerk', text: (s) => `${mehrere(s.hand.menge, 'Block', 'Blöcke')} auf den Tisch legen`,
    geht: (s) => traegt(s, 'block'),
    tu: (s) => { s.walzwerk.bloecke += s.hand.menge; s.hand = null; },
  },
  {
    id: 'walzen', art: 'walzwerk', dauer: (k, s) => k.walzen / tempoAn(s, 'walzwerk'),
    text: (s, k) => `${mehrere(walzbar(s, k), 'Block', 'Blöcke')} durch die Walze ziehen`,
    geht: (s, st, k) => !motor(s) && !s.hand && walzbar(s, k) > 0,
    tu: (s, st, k) => {
      const menge = walzbar(s, k);
      s.walzwerk.bloecke -= menge;
      s.walzwerk.traeger += menge;
      if (s.walzwerk.traeger >= MENGEN.meilenstein && !s.automatik) { s.automatik = true; s.ereignisse.push({ typ: 'automatik' }); }
    },
  },
  {
    id: 'traeger-nehmen', art: 'walzwerk', text: (s, k) => nimmText(s, k),
    geht: (s) => s.walzwerk.traeger > 0 && platzFuer(s, 'traeger', tragkraft(s)),
    tu: (s) => { const m = nehmbar(s); s.walzwerk.traeger -= m; nimm(s, 'traeger', m); if (s.walzwerk.traeger) merkeZuSchwer(s); },
  },
  {
    id: 'lager-nehmen', art: 'sammel', text: (s, k, st) => { const m = ausLager(s, st.baute), alle = st.baute.traeger; return m < alle ? `${m} von ${alle} Trägern nehmen` : `${mehrere(m, 'Träger', 'Träger')} nehmen`; },
    geht: (s, st) => st.baute.traeger > 0 && platzFuer(s, 'traeger', tragkraft(s)),
    tu: (s, st) => { const m = ausLager(s, st.baute); st.baute.traeger -= m; nimm(s, 'traeger', m); if (st.baute.traeger) merkeZuSchwer(s); },
  },
  {
    id: 'ablegen', art: 'sammel', text: (s, k, st) => { const m = Math.min(s.hand.menge, platzIn(s, st.baute)); return `${m < s.hand.menge ? `${m} von ${s.hand.menge} Trägern` : mehrere(m, 'Träger', 'Träger')} ablegen`; },
    geht: (s, st) => traegt(s, 'traeger') && platzIn(s, st.baute) > 0,
    tu: (s, st) => { const m = Math.min(s.hand.menge, platzIn(s, st.baute)); st.baute.traeger = (st.baute.traeger ?? 0) + m; gib(s, m); },
  },
  {
    id: 'einsetzen', art: 'turm', text: (s) => (s.hand.menge > 1 ? `Träger einsetzen (noch ${s.hand.menge})` : 'Träger einsetzen'),
    geht: (s, st) => traegt(s, 'traeger') && st.teil !== null,
    tu: (s, st) => { if (setzeEin(s, st.teil)) gib(s); },
  },
  { id: 'schlauch-holen', art: 'loeschwagen', text: 'Schlauch holen', geht: (s) => !s.hand, tu: (s) => holeSchlauch(s) },
  { id: 'schlauch-weg', art: 'loeschwagen', text: 'Schlauch zurückhängen', geht: (s) => hatSchlauch(s), tu: (s) => lasseSchlauch(s) },
  { id: 'spritzen', art: 'schlauch', strahl: true, text: (s, k, st) => (st.wer.length ? `${arbeiterNr(s, st.wer[0]).name} nass spritzen` : 'Wasser marsch!'), geht: () => true },
  { id: 'ueben', art: 'geraet', uebung: true, text: (s, k, st) => UEBT[st.uebt][0], geht: (s, st) => !s.hand && !ausgelernt(s, st.uebt) },
  {
    id: 'sprechen', art: 'haendler', text: 'Ansehen, was es gibt',
    geht: () => true,
    tu: (s, st) => { s.warBeimHaendler = true; if (st.haendler === 'arbeiter') s.kenntArbeiter = true; s.ereignisse.push({ typ: 'haendler', haendler: st.haendler }); },
  },
];

// Wer von denen, die man trägt, könnte jetzt etwas lernen?
const lernt = (s) => s.hand.wer.map((id) => arbeiterNr(s, id)).find((a) => a && !warumNichtLernen(s, a)) ?? null;
const wer = (a) => `${a.name} (Stufe ${a.stufe})`;
// So viele Blöcke gehen beim nächsten Zug durch, und so viele Träger kann man jetzt mitnehmen
const walzbar = (s, k) => Math.min(tischFrei(s, k), s.walzwerk.bloecke);
// Es liegen Blöcke bereit, aber die fertigen Träger sind im Weg
const tischVoll = (s, k) => !motor(s) && s.walzwerk.bloecke > 0 && !tischFrei(s, k);
const nehmbar = (s) => Math.min(s.walzwerk.traeger, tragkraft(s) - (s.hand?.menge ?? 0));
const ausLager = (s, baute) => Math.min(baute.traeger, tragkraft(s) - (s.hand?.menge ?? 0));
function nimmText(s, k) {
  const m = nehmbar(s), alle = s.walzwerk.traeger, voll = tischVoll(s, k);
  if (m < alle) return `${m} von ${alle} Trägern nehmen${voll ? ' (Tisch voll)' : ''}`;
  return `${mehrere(m, 'Träger', 'Träger')} nehmen${voll ? ` (Tisch voll: ${alle} von ${k.walze})` : ''}`;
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

const SCHON = { erz: 'Du trägst schon Erz', kohle: 'Du trägst schon Kohle', kelle: 'Erst die Kelle ausgießen', block: 'Der Block muss zum Walzwerk', traeger: 'Der Träger gehört an den Turm', schlauch: 'Erst den Schlauch loslassen: Taste X' };
const ZU_WEIT = { weit: 'Geh näher heran', hoch: 'Zu hoch: Steig hinauf oder spring', tief: 'Zu tief: Geh eine Ebene hinunter' };

// Im Trainingspark: was man dort tut, und was dort steht, wenn es nichts mehr zu lernen gibt
const UEBT = {
  staerke: ['Drück im grünen Bereich', `Stärker geht es nicht: Du trägst ${hoechstens('staerke')} auf einmal`],
  tempo: ['Drück bei jedem Schritt', 'Schneller geht es nicht'],
  sprung: ['Halten und im Grünen loslassen', 'Höher geht es nicht'],
};

// Man kann nicht noch mehr davon nehmen
const zuSchwer = (s, einer, viele) => `Mehr als ${tragkraft(s) > 1 ? `${tragkraft(s)} ${viele}` : `1 ${einer}`} kannst du nicht tragen${ausgelernt(s) ? '' : '. Training macht dich stärker'}`;

// Warum geht an dieser Station gerade nichts?
export function hinweisAn(s, st) {
  if (s.bau || s.bandbau) return null;
  if (st.art === 'turm') return ZU_WEIT[st.grund] ?? null;
  if (st.art === 'loeschwagen') return 'Für den Schlauch brauchst du freie Hände';
  if (s.hand?.art === 'arbeiter') return falschHier(s, st);
  if (st.art === 'schule') return 'Hier lernen Arbeiter. Dafür brauchst du freie Hände';
  if (st.art === 'form' && st.baute.zustand === 'kuehlt') return `Kühlt ab: noch ${Math.ceil(st.baute.rest / tempoAn(s, st.schluessel))} s`;
  if (st.art === s.hand?.art && (st.art === 'erz' || st.art === 'kohle')) return `Mehr als ${s.hand.menge} kg kannst du nicht tragen`;
  if (st.art === 'form' && s.hand?.art === 'block' && st.baute.zustand === 'fertig') return zuSchwer(s, 'Block', 'Blöcke');
  if (st.art === 'walzwerk' && s.hand?.art === 'traeger' && s.walzwerk.traeger) return zuSchwer(s, 'Träger', 'Träger');
  if (st.art === 'geraet') return s.hand ? 'Zum Trainieren brauchst du freie Hände' : ausgelernt(s, st.uebt) ? UEBT[st.uebt][1] : null;
  if (st.art === 'sammel') {
    const voll = `${st.baute.traeger ?? 0} von ${koennen(s).platz} Trägern`;
    return s.hand && s.hand.art !== 'traeger' ? `Hier liegen nur Träger (${voll})` : platzIn(s, st.baute) ? `Sammelstation: ${voll}` : `Voll: ${voll}`;
  }
  if (st.art === 'kran') return kranHinweis(s, st.baute);
  if (s.hand) return st.art === s.hand.art || BRAUCHT_FREIE_HAND.includes(st.art) ? SCHON[s.hand.art] : null;
  if (st.art === 'ofen') {
    if (s.ofen.schmilzt) return `Schmilzt: noch ${Math.ceil(s.ofen.rest / tempoAn(s, 'ofen'))} s${vorrat(s)}`;
    if (s.ofen.fluessig) return laeuftAllein(s).giessen.size && freieFormen(s) ? 'Das Eisen läuft durch die Rinne' : 'Gerade ist keine Form frei';
    if (!s.ofen.erz && !s.ofen.kohle) return 'Der Ofen braucht Erz und Kohle';
    return s.ofen.erz ? 'Es fehlt noch Kohle' : 'Es fehlt noch Erz';
  }
  if (st.art === 'form') return 'Hier kommt flüssiges Eisen hinein';
  if (st.art === 'walzwerk') return s.walzwerk.bloecke ? 'Der Walzmotor arbeitet' : 'Hier wird ein Block zum Träger';
  if (st.art === 'ruehrmaschine') return 'Startet den Ofen von allein';
  if (st.art === 'greifarm') {
    const wege = wegeVonArm(s, st.baute);
    if (armZuviel(s, st.baute)) return `${EIN_ARM}. Zweig sein Band ab: Taste B`;
    if (!wege.length && ohneSammel(s, st.baute)) return 'Für Träger braucht er eine Sammelstation (Händler für Werkzeuge)';
    return wege.length ? `Greifarm: lädt ${nimmtWas(wege.map((w) => w.von.art))} um` : `Zieh von hier ein Band ${zumZiel(GIBT[quellenBei(s, st.x, st.z)[0]?.art]) ?? 'zum Ziel'}: Taste B`;
  }
  return null;
}
// Mit einem Arbeiter in der Hand an der falschen Station
function falschHier(s, st) {
  if (!berufAn(st)) return null;
  const a = arbeiterNr(s, s.hand.wer[0]), da = arbeiterAn(s, st.schluessel);
  if (streikt(da)) return `${da.name} streikt gerade und geht hier nicht weg`;
  return s.hand.menge > 1 ? `Keiner von ihnen arbeitet hier. Du brauchst: ${BERUFE[berufAn(st)].name}` : `${a.name} (${BERUFE[a.beruf].name}) gehört ${BERUFE[a.beruf].an}`;
}
function kranHinweis(s, kran) {
  const { von, nach, fehlt } = verbindung(s, kran), ziel = kran.hub && nach.find((b) => b.id === kran.hub.nach);
  if (fehlt) return `Kran: ${fehlt}`;
  if (ziel && kran.hand) return `Kran: hebt ${mehrere(kran.menge, '1 Träger', 'Träger')} auf Ebene ${stufeVon(ziel)}`;
  return nach.every((b) => !platzIn(s, b)) ? 'Kran: oben ist alles voll' : von.traeger ? 'Kran: wartet, bis genug Träger da sind' : 'Kran: unten liegen keine Träger';
}
// Ein Greifarm nimmt Träger, aber es gibt noch keine Sammelstation, zu der er sie bringen könnte
const ohneSammel = (s, arm) => GIBT[quellenBei(s, arm.x, arm.z)[0]?.art] === 'traeger' && !hatBaute(s, 'sammel');
// Sobald Maschinen den Ofen füllen, will man wissen, wie viel darin liegt
const vorrat = (s) => (s.automatik ? `. Vorrat: ${s.ofen.erz} Erz, ${s.ofen.kohle} Kohle (Platz für je ${koennen(s).lager})` : '');
const BRAUCHT_FREIE_HAND = ['erz', 'kohle', 'ofen', 'form', 'walzwerk'];

// Was ohne einen Handgriff weiterläuft: Ofen, Formen, Walzmotor
export function laufenLassen(s, dt) {
  s.spielzeit += dt;
  const k = koennen(s);
  if (s.ofen.schmilzt) {
    s.ofen.rest -= dt * tempoAn(s, 'ofen');
    if (s.ofen.rest <= 0) {
      s.ofen.fluessig += s.ofen.schmilzt;
      Object.assign(s.ofen, { schmilzt: 0, rest: 0 });
      s.ereignisse.push({ typ: 'geschmolzen' });
    }
  } else if (hatBaute(s, 'ruehrmaschine')) {
    const menge = schmelzbar(s, k);
    if (menge) { starteSchmelze(s, menge, k); s.ereignisse.push({ typ: 'ruehrt' }); }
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
  laufeKraene(s, dt);
  laufeArbeiter(s, dt);
  laufeStreik(s, dt);
  laufeMonteure(s, dt);
  if (motor(s) && s.walzwerk.bloecke > 0 && s.walzwerk.traeger < MENGEN.tisch) {
    s.walzwerk.lauf += dt * tempoAn(s, 'walzwerk');
    if (s.walzwerk.lauf >= k.walzen) {
      s.walzwerk.lauf = 0;
      const menge = Math.min(k.walze, s.walzwerk.bloecke);
      s.walzwerk.bloecke -= menge;
      s.walzwerk.traeger += menge;
      s.ereignisse.push({ typ: 'gewalzt' });
    }
  } else s.walzwerk.lauf = 0;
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
    if (!klick || (aktion.schlag && s.pause > 0)) return false;
    aktion.tu(s, st, k);
    if (!aktion.schlag) s.ereignisse.push({ typ: 'erledigt', id: aktion.id, station: st });
    return true;
  }
  if (s.arbeit?.id !== aktion.id || s.arbeit.schluessel !== st.schluessel) s.arbeit = { id: aktion.id, schluessel: st.schluessel, fortschritt: 0 };
  if (haelt) {
    s.arbeit.fortschritt += dt / aktion.dauer(k, s);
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
  form: 'Such einen Platz für die Form', ruehrmaschine: 'Stell sie vorn an den Ofen', walzmotor: 'Stell ihn hinten auf das Walzwerk',
  greifarm: 'Stell ihn neben einen Haufen, eine Form oder den Ausgang der Walze', sammel: 'Such einen Platz nah am Turm. R\u00a0dreht', kran: 'Stell ihn vor den Turm, neben eine Sammelstation',
};
const ZUM = ['ersten', 'zweiten', 'dritten', 'vierten'];
const BAND_REICHT = 6; // so viele Stücke braucht ein kurzes Band höchstens. Vorher rät der Hinweis nicht dazu
const naechste = (s, liste) => liste.map((f) => [f, Math.hypot(f.x - s.figur.x, f.z - s.figur.z)]).sort((a, b) => a[1] - b[1])[0]?.[0];
const zuForm = (f) => `baute-${f.id}`;
const amHaufen = (s, art) => stationenInReichweite(s.figur, [anlage(s, art)]).length > 0;

// Man trägt Arbeiter: zum nächsten freien Platz, an den einer von ihnen passt
function wohinMit(s) {
  const leute = s.hand.wer.map((id) => arbeiterNr(s, id)), frei = [...new Set(leute.map((a) => a.beruf))].flatMap((b) => freiePlaetze(s, b)), st = naechste(s, frei);
  if (!st) return { ziel: 'schule', text: `Kein Platz frei: ${leute.length > 1 ? 'Bring sie' : `Bring ${leute[0].name}`} zur Ausbildung oder tausch jemanden aus` };
  const a = leute.find((x) => x.beruf === berufAn(st));
  return { ziel: st.schluessel, text: `Setz ${a.name} ${BERUFE[a.beruf].an}`, ...(st.ebene ? { am: wegZu(s, st.baute) } : {}) };
}

// Der nächste sinnvolle Schritt, für den Hinweis und den Pfeil in der Welt.
// ziel ist der Schlüssel einer Station.
export function naechsterSchritt(s) {
  const k = koennen(s), menge = s.hand?.menge ?? 0;
  if (s.bau && s.figur.y > 1) return { ziel: null, text: `Schau ${haengeSeiten(pfeilerBei(s.figur.x, s.figur.z)).replace(' und ', ' oder ')} über das Seil am Steg` };
  if (s.bau) return { ziel: null, text: s.bau.baute.anlage ? `Such einen neuen Platz für ${STATIONEN[s.bau.baute.anlage].wen}. R\u00a0dreht` : PLATZ[s.bau.baute.art] };
  if (s.bandbau) return { ziel: null, text: s.bandbau.rinne ? (s.bandbau.von ? 'Führ die Rinne dicht an den Formen vorbei' : 'Fang vorn am Ofen an. Zum Abzweigen klickst du auf eine Rinne, die schon liegt') : s.bandbau.von ? 'Klick Stück für Stück oder zieh bis zum Ziel' : s.baender.some((b) => !b.rinne) ? 'Zum Abzweigen klickst du auf ein Band, das schon liegt. Oder du fängst neu an' : 'Fang dort an, wo das Band beginnen soll' };
  const streik = gegenStreik(s);
  if (streik) return streik;
  if (fertig(s)) return { ziel: null, text: 'Alle vier Pfeiler stehen! Bald geht es weiter.' };
  const allein = laeuftAllein(s); // das machen schon Greifarme und Bänder
  const alleFormen = formen(s), leer = alleFormen.filter((f) => f.zustand === 'leer'), fertige = alleFormen.filter((f) => f.zustand === 'fertig');
  const voll = fertige.filter((f) => !allein.formen.has(f)), giessbar = vonHand(s);
  switch (s.hand?.art) {
    case 'arbeiter': return wohinMit(s);
    case 'erz': case 'kohle':
      // Solange man noch am Haufen steht, kann man weiter aufladen
      if (menge < k.hol && amHaufen(s, s.hand.art)) return { ziel: s.hand.art, text: `Schlag weiter: ${menge} von ${k.hol} kg` };
      return { ziel: 'ofen', text: s.hand.art === 'erz' ? 'Wirf das Erz in den Ofen' : 'Wirf die Kohle in den Ofen' };
    // Zuerst dorthin, wo ein Greifarm den Block danach herausholt
    case 'kelle': return leer.length ? { ziel: zuForm(naechste(s, giessbar.filter((f) => allein.formen.has(f))) ?? naechste(s, giessbar) ?? naechste(s, leer)), text: 'Gieß das flüssige Eisen in die Form' } : { ziel: 'ofen', text: 'Keine Form frei: Gieß das Eisen zurück' };
    case 'block':
      if (menge < tragkraft(s) && voll.length) return { ziel: zuForm(naechste(s, voll)), text: 'Nimm noch einen Block mit' };
      return { ziel: 'walzwerk', text: `Leg ${menge > 1 ? 'die Blöcke' : 'den Block'} auf den Walztisch` };
    case 'traeger': {
      const z = zielAmTurm(s), die = menge > 1 ? 'die' : 'den';
      if (!z) return { ziel: null, text: `Bring ${die} Träger zum Turm` };
      if (z.drueben) return { ziel: 'turm', am: z, text: `Dieser Pfeiler steht: Geh hinunter und hinüber zum ${ZUM[z.pfeiler]} Pfeiler` };
      if (pfeilerBei(s.figur.x, s.figur.z) !== z.pfeiler) return { ziel: 'turm', am: z, text: `Bring ${die} Träger zum ${ZUM[z.pfeiler]} Pfeiler` };
      return { ziel: 'turm', am: z, text: z.hinauf > 0 ? `Bring ${die} Träger die Treppe hinauf` : z.hinauf < 0 ? 'Hier oben ist alles dran: Weiter unten fehlt noch etwas' : `Setz ${die} Träger am Turm ein: Schau auf die weiße Stelle` };
    }
  }
  if (!s.warBeimHaendler && lohntBesuch(s).length) return { ziel: lohntBesuch(s)[0], text: 'Schau mal bei den Händlern vorbei' };
  if (!s.kenntArbeiter && leistbar(s)) return { ziel: 'arbeiter', text: 'Neu: Stell am dritten Stand deinen ersten Arbeiter ein' };
  if (zeigtPark(s)) return { ziel: 'hantel', text: 'Mehr auf einmal tragen? Trainier im Trainingspark' };
  if (darfBand(s) && !s.baender.length && s.geld >= BAND_REICHT * BAND.preis && s.bauten.some((b) => b.art === 'greifarm' && !wegeVonArm(s, b).length && !ohneSammel(s, b))) return { ziel: null, text: 'Zieh ein Band vom Greifarm zum Ziel: Taste B' };
  if (darfRinne(s) && !s.baender.some((b) => b.rinne) && s.geld >= BAND_REICHT * RINNE.preis) return { ziel: 'ofen', text: 'Leg eine Gießrinne vom Ofen zu den Formen: Taste B' };
  const nimmMit = { ziel: 'walzwerk', text: s.walzwerk.traeger > 1 ? 'Nimm die fertigen Träger mit' : 'Nimm den fertigen Träger mit' };
  // In einer Sammelstation liegt genug für einen Gang
  const lager = s.bauten.filter((b) => b.art === 'sammel' && b.traeger > 0), volle = lager.filter((b) => b.traeger >= tragkraft(s));
  const ausDemLager = (liste) => { const b = bestesLager(s, liste); return { ziel: zuForm(b), text: b.ebene ? `Hol Träger auf Ebene\u00a0${stufeVon(b)}` : 'Hol Träger aus der Sammelstation', ...(b.ebene ? { am: wegZu(s, b) } : {}) }; };
  // Oben lohnt es sich, auf den Kran zu warten
  const kommt = ebeneVon(s).nr > 0 && !volle.some((b) => b.ebene) && bringtHinauf(s)[0];
  if (kommt) return { ziel: zuForm(kommt), text: 'Warte auf den Kran', am: wegZu(s, kommt) };
  if (volle.length) return ausDemLager(volle);
  // Liegen noch Träger im Weg, passt nur ein Teil der Blöcke durch die Walze: erst Platz machen
  const imWeg = !motor(s) && s.walzwerk.traeger && walzbar(s, k) < Math.min(k.walze, s.walzwerk.bloecke);
  if ((imWeg || s.walzwerk.traeger >= Math.min(tragkraft(s), motor(s) ? 5 : k.walze, alleFormen.length || 1)) && !allein.traeger) return nimmMit;
  // Was gerade geht, das Nächste zuerst: So läuft man keine unnötigen Wege
  const jetzt = [];
  if (voll.length) { const f = naechste(s, voll); jetzt.push([f, { ziel: zuForm(f), text: 'Nimm den Block aus der Form' }]); }
  // Kommen gleich noch Blöcke dazu, lohnt es sich, sie zusammen zu walzen
  const gleichMehr = voll.length || alleFormen.some((f) => f.zustand === 'kuehlt' && f.rest < 2.5);
  if (walzbar(s, k) && !motor(s) && (s.walzwerk.bloecke >= k.walze || !gleichMehr)) jetzt.push([anlage(s, 'walzwerk'), { ziel: 'walzwerk', text: `Zieh ${walzbar(s, k) > 1 ? 'die Blöcke' : 'den Block'} durch die Walze: E halten` }]);
  if (s.ofen.fluessig && giessbar.length) jetzt.push([anlage(s, 'ofen'), { ziel: 'ofen', text: 'Lass das Eisen aus dem Ofen' }]);
  // Der Ofen braucht für einen Block so lange wie für fünf: lieber gleich voll machen
  else if (schmelzbar(s, k) >= Math.min(k.ofen, alleFormen.length || 1) && !hatBaute(s, 'ruehrmaschine')) jetzt.push([anlage(s, 'ofen'), { ziel: 'ofen', text: 'Starte die Schmelze' }]);
  if (jetzt.length) { const nah = naechste(s, jetzt.map((e) => e[0])); return jetzt.find((e) => e[0] === nah)[1]; }
  // Genug für die nächste Schmelze vorholen, während Ofen und Formen arbeiten
  if (s.ofen.erz < k.ofen && !allein.erz) return { ziel: 'erz', text: amHaufen(s, 'erz') ? 'Schlag Erz los: immer wieder klicken' : 'Hol Erz' };
  if (s.ofen.kohle < k.ofen && !allein.kohle) return { ziel: 'kohle', text: amHaufen(s, 'kohle') ? 'Schlag Kohle los: immer wieder klicken' : 'Hol Kohle' };
  if (s.walzwerk.traeger && !allein.traeger) return nimmMit;
  if (lager.length) return ausDemLager(lager);
  if (s.ofen.schmilzt && leer.length) return { ziel: 'ofen', text: 'Warte, bis das Eisen geschmolzen ist' };
  if (s.walzwerk.bloecke && !allein.traeger) return { ziel: 'walzwerk', text: 'Warte auf den Walzmotor' };
  const kuehlt = alleFormen.filter((f) => f.zustand === 'kuehlt').sort((a, b) => a.rest - b.rest)[0];
  if (!leer.length && fertige.length) return { ziel: zuForm(naechste(s, fertige)), text: 'Warte auf den Greifarm' };
  if (!leer.length && kuehlt) return { ziel: zuForm(kuehlt), text: 'Warte, bis das Eisen abgekühlt ist' };
  if (!alleFormen.length) return s.lager.length ? { ziel: null, text: 'Stell deine Form auf: Taste Q' } : { ziel: 'ofen', text: 'Warte, bis das Eisen geschmolzen ist' };
  return { ziel: 'ofen', text: s.ofen.schmilzt ? 'Warte, bis das Eisen geschmolzen ist' : 'Warte auf Nachschub vom Förderband' };
}

// Zeigt über dem Händler an, dass man sich etwas leisten kann
export const lohntBesuch = (s) => offeneAnlagen(s).filter((st) => st.art === 'haendler' && (st.haendler === 'arbeiter' ? leistbar(s) : kaufbarBei(s, st.haendler).length)).map((st) => st.schluessel);
