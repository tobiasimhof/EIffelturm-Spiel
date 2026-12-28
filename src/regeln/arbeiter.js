// Arbeiter einstellen, an Maschinen setzen, tauschen und ausbilden. Ohne 3D.
//
// s.arbeiter: { id, beruf, selten, stufe, name, bart, platz, lernt, zurueck, gang }
// platz: Schlüssel der Station, an der er arbeitet. null: Er sitzt auf der Bank, lernt gerade oder man trägt ihn.
// lernt: Sekunden bis zur nächsten Stufe. zurueck: Dorthin geht er nach der Ausbildung, wenn der Platz noch frei ist.
// gang: nur bei Monteuren, solange sie unterwegs sind (monteur.js). streik, nass, eifer: siehe streik.js
// Trägt man Arbeiter, stehen sie in s.hand: { art: 'arbeiter', menge, wer: [id, …] }

import { L, PROZENT } from '../daten/sprache.js';
import { BERUFE, LEHRE, MARKT, MONTEUR, NAMEN, SCHULE, SELTEN } from '../daten/arbeiter.js';
import { ARBEITER_AB, gedreht } from '../daten/baustelle.js';
import { STREIK } from '../daten/streik.js';
import { koennen } from './ausbau.js';
import { stationenUeberall } from './bauen.js';
import { trifft } from './blick.js';
import { platzVor } from './einsetzen.js';
import { legeLast } from './sorten.js';
import { tragkraft } from './training.js';

export const HOECHSTE = LEHRE.dauer.length + 1;
export const berufAn = (st) => Object.keys(BERUFE).find((b) => BERUFE[b].art === st.art) ?? null;
export const arbeiterNr = (s, id) => s.arbeiter.find((a) => a.id === id) ?? null;
export const arbeiterAn = (s, platz) => s.arbeiter.find((a) => a.platz === platz) ?? null;
export const schubVon = (a, stufe = a.stufe) => SELTEN[a.selten].schub[stufe - 1];
export const vollerPreis = ({ beruf, selten }) => SELTEN[selten].preis / (BERUFE[beruf].drittel ? 3 : 1);
// Der erste in jedem Beruf ist billig, aber nur einmal: Wer ihn entlässt, zahlt beim nächsten den vollen Preis
export const preisFuer = (s, l) => (s.schonEingestellt.includes(l.beruf) ? vollerPreis(l) : Math.min(MARKT.erster, vollerPreis(l)));
export const prozent = (w) => `+${Math.round(w * 100)}${PROZENT}`;

export const streikt = (a) => a?.streik === 'an' && !!a.platz;

// So viel schneller läuft die Maschine: 1 heißt, dort arbeitet niemand oder er streikt gerade
export function tempoAn(s, platz) {
  const a = s.arbeiter.length ? arbeiterAn(s, platz) : null;
  return a && !streikt(a) ? 1 + schubVon(a) + (a.eifer ? STREIK.schub : 0) : 1;
}

// ---------- Plätze ----------

// Alle Stationen, an denen dieser Beruf arbeitet
export const plaetzeFuer = (s, beruf) => stationenUeberall(s).filter((st) => st.art === BERUFE[beruf].art);
// Frei ist ein Platz auch dann nicht, wenn gerade jemand dafür lernt
export function freiePlaetze(s, beruf) {
  const belegt = new Set(s.arbeiter.flatMap((a) => [a.platz, a.lernt === null ? null : a.zurueck]));
  return plaetzeFuer(s, beruf).filter((st) => !belegt.has(st.schluessel));
}
// Von manchen Berufen braucht man nur eine bestimmte Zahl: höchstens vier Monteure, einer je Pfeiler. So viele fehlen noch
const hoechstens = (beruf) => (beruf === 'monteur' ? MONTEUR.hoechstens : Infinity);
const nochErlaubt = (s, beruf) => Math.max(0, hoechstens(beruf) - s.arbeiter.filter((a) => a.beruf === beruf).length);
export const genugDavon = (s, beruf) => !nochErlaubt(s, beruf);
// Übersicht für „Meine Mannschaft“: je Beruf, wie viele Plätze es gibt und für wie viele davon noch jemand fehlt
export const besetzung = (s) => Object.keys(BERUFE).map((beruf) => {
  const da = s.arbeiter.filter((a) => a.beruf === beruf && (a.platz || a.lernt !== null)).length;
  return { beruf, alle: Math.min(hoechstens(beruf), plaetzeFuer(s, beruf).length), frei: Math.min(hoechstens(beruf) - da, freiePlaetze(s, beruf).length) };
});

// Wo er gerade ist: 'arbeit', 'lehre', 'hand' oder 'bank'
export const lageVon = (s, a) => (a.platz ? 'arbeit' : a.lernt !== null ? 'lehre' : s.hand?.art === 'arbeiter' && s.hand.wer.includes(a.id) ? 'hand' : 'bank');
export const aufDerBank = (s) => s.arbeiter.filter((a) => lageVon(s, a) === 'bank');
export const inLehre = (s) => s.arbeiter.filter((a) => a.lernt !== null);

// Wo steht er? { x, y, z, blick } oder null, wenn er nirgends arbeitet. st: seine Station, falls man sie schon kennt
export function ortVon(s, a, st = stationenUeberall(s).find((x) => x.schluessel === a.platz)) {
  if (a.gang) return a.gang.ort;
  if (!st) return null;
  if (st.boden) { const p = platzVor(st.baute); return { x: p.x, y: st.y, z: p.z, blick: Math.atan2(st.x - p.x, st.z - p.z) }; } // auf der Hebebühne daneben
  if (st.baute?.ebene) { const p = platzVor(st.baute), quer = st.baute.dreh % 2; return { x: p.x + (quer ? 0 : 0.45), y: st.y, z: p.z + (quer ? 0.45 : 0), blick: (st.baute.dreh * Math.PI) / 2 }; } // oben am Seil neben der Station
  const { ort } = BERUFE[a.beruf], dreh = st.baute?.dreh ?? st.dreh ?? 0, [dx, dz] = gedreht(ort.x, ort.z, dreh);
  return { x: st.x + dx, y: (st.y ?? 0) + ort.y, z: st.z + dz, blick: ort.blick + (dreh * Math.PI) / 2 };
}

// Alle, die man sieht: { a, ort, st, wo }. Lernende stehen am Amboss, die anderen sitzen auf der Bank
export function alleOrte(s) {
  if (!s.arbeiter.length) return [];
  const da = new Map(stationenUeberall(s).map((st) => [st.schluessel, st])), schule = da.get('schule'), aus = [];
  const drueben = ([x, z], y, blick) => { const [dx, dz] = gedreht(x, z, schule.dreh); return { x: schule.x + dx, y, z: schule.z + dz, blick: blick + (schule.dreh * Math.PI) / 2 }; };
  for (const a of s.arbeiter) if (a.platz) { const st = da.get(a.platz), ort = ortVon(s, a, st); if (ort) aus.push({ a, ort, st, wo: 'arbeit' }); }
  if (schule) {
    inLehre(s).slice(0, SCHULE.lehre.length).forEach((a, i) => aus.push({ a, ort: drueben(SCHULE.lehre[i], 0.09, 0), st: schule, wo: 'lehre' }));
    aufDerBank(s).slice(0, SCHULE.bank.length).forEach((a, i) => aus.push({ a, ort: drueben(SCHULE.bank[i], i < 3 ? 0.27 : 0.45, 0), st: schule, wo: 'bank' }));
  }
  return aus;
}
export const GROSS = 0.46; // so groß ist ein Arbeiter
const NAH = 1.6; // aus dieser Entfernung kann man ihn ansprechen
// Schaut man genau auf einen Arbeiter? Dann ist er gemeint und nicht die Maschine, in der Form einer Station. vorn: worauf der Blick sonst träfe { station, t }
export function arbeiterImBlick(s, strahl, vorn = null) {
  let gut = null;
  for (const { a, ort, st } of alleOrte(s)) {
    if (Math.hypot(ort.x - s.figur.x, ort.z - s.figur.z) > NAH || Math.abs(ort.y - (s.figur.y ?? 0)) > 1.8) continue;
    const o = { schluessel: `arbeiter-${a.id}`, art: 'arbeiter', wer: a.id, x: ort.x, y: ort.y, z: ort.z, b: 0.34, t: 0.34, h: GROSS }, t = trifft(strahl, o);
    if (t === Infinity || (vorn && t > vorn.t + (vorn.station.schluessel === st.schluessel ? 1.2 : 0))) continue;
    if (!gut || t < gut.t) gut = { o, t };
  }
  return gut?.o ?? null;
}

// ---------- In die Hand, an die Maschine, auf die Bank ----------

const traeger = (s) => (s.hand?.art === 'arbeiter' ? s.hand.wer : []);
function lass(s, id) {
  const wer = traeger(s).filter((x) => x !== id);
  s.hand = wer.length ? { art: 'arbeiter', menge: wer.length, wer } : null;
}
// Was ein Monteur gerade trägt, liegt wieder in seiner Sammelstation, auch wenn man sie gerade umstellt
export function stehBleiben(s, a) {
  if (a.gang?.traegt) { const lager = [...s.bauten, s.bau?.baute].find((b) => b && `baute-${b.id}` === a.platz); legeLast(lager ?? s.walzwerk, a.gang); }
  delete a.gang;
}
export const kannMitnehmen = (s, a) => a.lernt === null && !streikt(a) && lageVon(s, a) !== 'hand' && !s.bau && !s.bandbau && (!s.hand || (s.hand.art === 'arbeiter' && s.hand.menge < tragkraft(s)));
export function nimmMit(s, id) {
  const a = arbeiterNr(s, id);
  if (!a || !kannMitnehmen(s, a)) return false;
  stehBleiben(s, a);
  a.platz = null; delete a.pfeiler;
  s.hand = { art: 'arbeiter', menge: traeger(s).length + 1, wer: [...traeger(s), id] };
  return true;
}
export function setzeAufBank(s, ids = traeger(s)) {
  for (const id of [...ids]) lass(s, id);
  return true;
}
// Wen von denen, die man trägt, setzt man an diese Station? Den Schnellsten zuerst
export function passender(s, st) {
  const beruf = berufAn(st);
  return traeger(s).map((id) => arbeiterNr(s, id)).filter((a) => a?.beruf === beruf).sort((a, b) => schubVon(b) - schubVon(a))[0] ?? null;
}
// Setzt ihn ein. Arbeitet dort schon jemand, tauschen die beiden: Den anderen hat man danach in der Hand
export function teileEin(s, st) {
  const a = passender(s, st), da = arbeiterAn(s, st.schluessel);
  if (!a || streikt(da)) return false;
  if (da) { stehBleiben(s, da); da.platz = null; delete da.pfeiler; }
  lass(s, a.id);
  a.platz = st.schluessel;
  if (da) s.hand = { art: 'arbeiter', menge: traeger(s).length + 1, wer: [...traeger(s), da.id] };
  s.ereignisse.push({ typ: 'eingeteilt', wer: a.id, station: st, ort: ortVon(s, a, st), statt: da?.id ?? null });
  return true;
}
// Die Maschine ist weg (verkauft oder im Lager): Er setzt sich auf die Bank
export function verliertPlatz(s, baute) {
  for (const a of s.arbeiter) {
    if (a.platz === `baute-${baute.id}`) { stehBleiben(s, a); a.platz = null; delete a.pfeiler; }
    if (a.zurueck === `baute-${baute.id}`) a.zurueck = null;
  }
}
export function entlasse(s, id) {
  const a = arbeiterNr(s, id);
  if (!a) return false;
  stehBleiben(s, a);
  lass(s, id);
  s.arbeiter = s.arbeiter.filter((x) => x !== a);
  return true;
}

// ---------- Ausbildung ----------

export const lehrplaetze = (s) => koennen(s).lehre;
// Warum geht es nicht? null, wenn es geht
export function warumNichtLernen(s, a) {
  if (a.stufe >= HOECHSTE) return L('Mehr gibt es nicht zu lernen');
  if (a.lernt !== null) return L('Lernt gerade');
  if (streikt(a)) return L('Streikt gerade');
  const n = lehrplaetze(s);
  return inLehre(s).length >= n ? (n > 1 ? L`Alle ${n} Lehrplätze sind besetzt` : L('Der Lehrplatz ist besetzt')) : null;
}
export const lehrzeit = (a) => LEHRE.dauer[a.stufe - 1];
export function bildeAus(s, id) {
  const a = arbeiterNr(s, id);
  if (!a || warumNichtLernen(s, a)) return false;
  stehBleiben(s, a);
  if (lageVon(s, a) === 'hand') lass(s, id);
  Object.assign(a, { zurueck: a.platz, platz: null, lernt: lehrzeit(a) }); delete a.pfeiler;
  s.ereignisse.push({ typ: 'lernt', wer: id });
  return true;
}
function lerneAus(s, a) {
  const frei = a.zurueck && !arbeiterAn(s, a.zurueck) && plaetzeFuer(s, a.beruf).some((st) => st.schluessel === a.zurueck);
  Object.assign(a, { stufe: a.stufe + 1, lernt: null, platz: frei ? a.zurueck : null, zurueck: null });
  s.ereignisse.push({ typ: 'ausgelernt', wer: a.id });
}

// ---------- Einstellen ----------

function waehle(liste, gewicht) {
  let w = Math.random() * liste.reduce((summe, x) => summe + gewicht(x), 0);
  return liste.find((x) => (w -= gewicht(x)) < 0) ?? liste.at(-1);
}
// So oft meldet sich jemand von dieser Seltenheit, von 100. Mit einer Zeitungsanzeige sind es mehr seltene
export const chanceFuer = (s, selten) => SELTEN[selten].chance[koennen(s).anzeige];
// Drei Leute zur Wahl. Der erste passt sicher auf einen freien Platz. Berufe, in denen viele fehlen, kommen öfter, aber keiner mehr als zweimal
export function neueLeute(s) {
  const frei = Object.fromEntries(Object.keys(BERUFE).map((b) => [b, Math.min(nochErlaubt(s, b), freiePlaetze(s, b).length)])), namen = new Set(s.arbeiter.map((a) => a.name)), leute = [];
  const schon = (b) => leute.filter((l) => l.beruf === b).length, fehlt = (b) => Math.max(0, frei[b] - schon(b));
  while (leute.length < MARKT.leute) {
    const alle = Object.keys(BERUFE).filter((b) => schon(b) < 2 && !genugDavon(s, b)), gebraucht = alle.filter(fehlt);
    const beruf = waehle(!leute.length && gebraucht.length ? gebraucht : alle, (b) => Math.sqrt(fehlt(b)) + 0.15);
    const selten = waehle(Object.keys(SELTEN), (id) => chanceFuer(s, id)), uebrig = NAMEN.filter(([n]) => !namen.has(n));
    const [name, bart] = waehle(uebrig.length ? uebrig : NAMEN, () => 1);
    namen.add(name);
    leute.push({ beruf, selten, name, bart: !!bart });
  }
  return leute;
}
export const darfEinstellen = (s) => s.platziert >= ARBEITER_AB; // Dann kommt der dritte Händler
// nr: der wievielte im Angebot. Gibt die Nummer des neuen Arbeiters zurück, sonst null
export function stelleEin(s, nr) {
  const l = s.markt.leute[nr];
  if (!l || s.geld < preisFuer(s, l) || genugDavon(s, l.beruf)) return null;
  s.geld -= preisFuer(s, l);
  if (!s.schonEingestellt.includes(l.beruf)) s.schonEingestellt = [...s.schonEingestellt, l.beruf];
  s.markt.leute = s.markt.leute.map((x, i) => (i === nr ? null : x));
  const a = { id: s.naechsteId++, ...l, stufe: 1, platz: null, lernt: null, zurueck: null };
  s.arbeiter = [...s.arbeiter, a];
  if (kannMitnehmen(s, a)) nimmMit(s, a.id); // sonst wartet er auf der Bank
  s.ereignisse.push({ typ: 'eingestellt', wer: a.id });
  return a.id;
}
const wechsle = (s) => { s.markt = { rest: MARKT.neu, leute: neueLeute(s) }; s.ereignisse.push({ typ: 'neue-leute' }); };
// Nicht warten, sondern gleich andere kommen lassen
export function holeNeueLeute(s) {
  if (!darfEinstellen(s) || s.geld < MARKT.sofort) return false;
  s.geld -= MARKT.sofort;
  wechsle(s);
  return true;
}
export const leistbar = (s) => darfEinstellen(s) && s.markt.leute.some((l) => l && preisFuer(s, l) <= s.geld && !genugDavon(s, l.beruf) && freiePlaetze(s, l.beruf).length > 0);

export function laufeArbeiter(s, dt) {
  if (!darfEinstellen(s)) return;
  s.markt.rest -= dt;
  if (s.markt.rest <= 0) wechsle(s);
  for (const a of s.arbeiter) if (a.lernt !== null && (a.lernt -= dt) <= 0) lerneAus(s, a);
}
