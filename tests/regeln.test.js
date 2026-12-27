import test from 'node:test';
import assert from 'node:assert/strict';
import { neuesSpiel, schritt, aktionAn, naechsterSchritt, hinweisAn, formen, stationHier, lohntBesuch } from '../src/regeln/spiel.js';
import { packe, entpacke } from '../src/regeln/speichern.js';
import { stationenInReichweite } from '../src/regeln/bewegung.js';
import { ebeneVon, grund, laufe, stehtEbene } from '../src/regeln/klettern.js';
import { erreicht, turmstelle, zielAmTurm } from '../src/regeln/einsetzen.js';
import { koennen, kaufe, lageVon, preisVon, anzahl } from '../src/regeln/ausbau.js';
import { lagereEin, tauscheImLager, verkaufe } from '../src/regeln/abgeben.js';
import { alsStation, alleHindernisse, alleStationen, bauText, beginneBau, brichBauAb, dreheBau, hebeAnlageAuf, hebeAuf, kannDrehen, kannEinrasten, passt, quellenBei, stelleHin, zelleFrei, zielOrt } from '../src/regeln/bauen.js';
import { anlage } from '../src/regeln/anlagen.js';
import { anschluesse, tafeln } from '../src/regeln/anschluss.js';
import { anschlussVon, armBei, bandAnfang, bandHier, bandHinweise, bandText, bandWeg, bandZelle, beginneBand, hebeBandAuf, laeuftAllein, legeBand, neuerAnfang, nimmZurueck, rinneVon, setzeAnfang, unterwegs, wechsleBand, wegeVonArm } from '../src/regeln/transport.js';
import { BAUARTEN, STATIONEN as S, GRENZE, START, SOCKEL, VOR_DEM_TURM } from '../src/daten/baustelle.js';
import { abschnittVon, istGesetzt, naechsteTeile, offeneTeile, setzeEin } from '../src/regeln/turmbau.js';
import { ABSCHNITTE, ETAGE, GANZ, JE_PFEILER, SCHAFT, SCHAFT_TEILE, SCHRITTE as BAUSCHRITTE, TURMTEILE, SOCKEL_HOEHE, pfeilerVon } from '../src/daten/turm.js';
import { GERUEST, HEUHAUFEN, ebeneNr } from '../src/daten/geruest.js';
import { ANGEBOT, WARE, WERTE, SCHRITTE, HAENDLER, SEITEN } from '../src/daten/angebot.js';
import { FIGUR, SPRUNG, ANFANG, BAND, GELD, MENGEN, REICHT, STURZ, ZEITEN } from '../src/daten/werte.js';
import { spieleBis, stelleAllesAuf } from './bot.js';

const form = (s, i = 0) => alsStation(formen(s)[i]);
const HALTEN = ['walzen'];
// Führt einen Handgriff aus: ein Klick, halten, bis er fertig ist, oder schlagen, bis 1 kg losbricht
function mach(s, station, id) {
  assert.equal(aktionAn(s, station)?.id, id);
  s.ereignisse.length = 0;
  if (HALTEN.includes(id)) for (let i = 0; i < 200 && !s.ereignisse.some((e) => e.id === id); i++) schritt(s, 0.05, station, { haelt: true });
  else if (id.endsWith('-schlagen')) for (let i = 0; i < 400 && !s.ereignisse.some((e) => e.typ === 'losgebrochen'); i++) schritt(s, 0.05, station, { klick: true });
  else schritt(s, 0.02, station, { klick: true });
  assert.ok(s.ereignisse.some((e) => e.id === id || (e.typ === 'losgebrochen' && id === `${e.art}-schlagen`)), `${id} ist nicht passiert`);
}
// Setzt den nächsten Träger dort ein, wo der Pfeil hinzeigt. Den Weg dorthin spart sich der Test
function setzEin(s) {
  const { ebene, x, z } = zielAmTurm(s), wo = { ...s.figur };
  Object.assign(s.figur, { x, z, y: GERUEST[ebene].y });
  mach(s, turmstelle(s), 'einsetzen');
  Object.assign(s.figur, wo);
}
// Setzt n Träger der Reihe nach ein, ohne sie erst herzustellen
const baueHoch = (s, n) => { for (let i = 0; i < n && setzeEin(s, offeneTeile(s)[0] ?? -1); i++); };
const warte = (s, sek) => { for (let i = 0; i < sek * 20; i++) schritt(s, 0.05, null); };
const stark = (s, stufe) => { s.staerke.stufe = stufe; return s; };
const mitAllem = (...ids) => { const s = neuesSpiel(); s.gekauft = ids; return s; };

test('ein Träger von Hand: vom Erz bis zum Geld', () => {
  const s = neuesSpiel();
  mach(s, S.erz, 'erz-schlagen');
  assert.deepEqual(s.hand, { art: 'erz', menge: 1 });
  assert.equal(aktionAn(s, S.kohle), null, 'man trägt immer nur eine Sorte');
  mach(s, S.ofen, 'einwerfen');
  assert.equal(hinweisAn(s, S.ofen), 'Es fehlt noch Kohle');
  mach(s, S.kohle, 'kohle-schlagen');
  mach(s, S.ofen, 'einwerfen');
  mach(s, S.ofen, 'schmelzen');
  assert.equal(aktionAn(s, S.ofen), null, 'der Ofen arbeitet allein');
  mach(s, S.erz, 'erz-schlagen'); // in der Zeit kann man schon neues Erz holen
  warte(s, 5.1);
  assert.equal(s.ofen.fluessig, 1);
  assert.equal(aktionAn(s, S.erz), null);
  assert.equal(hinweisAn(s, S.erz), 'Mehr als 1 kg kannst du nicht tragen');
  mach(s, S.ofen, 'einwerfen');
  mach(s, S.ofen, 'herauslassen');
  mach(s, form(s), 'giessen');
  assert.equal(aktionAn(s, form(s)), null, 'heißes Eisen kann man nicht herausnehmen');
  warte(s, 4.8);
  assert.equal(formen(s)[0].zustand, 'kuehlt');
  warte(s, 0.4);
  mach(s, form(s), 'block-nehmen');
  mach(s, S.walzwerk, 'auflegen');
  mach(s, S.walzwerk, 'walzen');
  assert.equal(s.geld, 0);
  mach(s, S.walzwerk, 'traeger-nehmen');
  setzEin(s);
  assert.equal(s.platziert, 1);
  assert.equal(s.geld, 1, 'Geld gibt es erst beim Einsetzen');
  assert.equal(s.hand, null);
});

test('Losschlagen: jeder Klick ist ein Schlag, Halten schlägt nicht weiter', () => {
  const s = neuesSpiel();
  schritt(s, 5, S.erz, { haelt: true });
  assert.deepEqual([s.hand, s.los.erz], [null, 0], 'Halten allein bricht nichts los');
  const schlag = (warte = ZEITEN.schlag) => { schritt(s, warte, null); return schritt(s, 0.001, S.erz, { klick: true }); };
  for (let i = 1; i < 10; i++) { assert.ok(schlag()); assert.ok(Math.abs(s.los.erz - i / 10) < 1e-9); }
  assert.equal(s.hand, null, 'neun Schläge reichen noch nicht');
  assert.ok(schlag());
  assert.deepEqual([s.hand, s.los.erz], [{ art: 'erz', menge: 1 }, 0]);
  s.hand = null;
  assert.ok(schlag());
  assert.equal(schlag(0.05), false, 'wildes Klicken bringt nicht mehr als vier Schläge je Sekunde');
  assert.ok(Math.abs(s.los.erz - 0.1) < 1e-9);
  // Besseres Werkzeug: Was schon los ist, bleibt los
  const schlaege = [];
  for (const id of [null, 'schlag-2', 'schlag-3', 'schlag-4', 'schlag-5']) {
    if (id) { s.geld = 99; assert.ok(kaufe(s, id), id); }
    Object.assign(s, { hand: null, los: { erz: 0, kohle: 0 } });
    let n = 0;
    while (!s.hand && n < 20) { schlag(); n++; }
    schlaege.push(n);
  }
  assert.deepEqual(schlaege, [10, 5, 3, 2, 1]);
  // Mit dem Korb geht es weiter, bis er voll ist. Mit halb vollem Korb darf man auch schon gehen.
  s.geld = 99; kaufe(s, 'trag-2'); kaufe(s, 'trag-3'); s.hand = null;
  schlag(); schlag();
  Object.assign(s.figur, { x: S.erz.x + 1.5, z: S.erz.z });
  assert.deepEqual(naechsterSchritt(s), { ziel: 'erz', text: 'Schlag weiter: 2 von 3 kg' });
  s.figur.x += 2;
  assert.equal(naechsterSchritt(s).ziel, 'ofen');
  mach(s, S.ofen, 'einwerfen');
  assert.equal(s.ofen.erz, 2);
});

test('Walzen: erst ablegen, dann halten. Auf den Tisch passen so viele Träger, wie die Walze schafft', () => {
  const s = neuesSpiel();
  s.hand = { art: 'block', menge: 3 };
  assert.equal(aktionAn(s, S.walzwerk).text, '3 Blöcke auf den Tisch legen');
  mach(s, S.walzwerk, 'auflegen');
  assert.deepEqual([s.hand, s.walzwerk.bloecke], [null, 3]);
  schritt(s, 2, S.walzwerk, { haelt: true });
  assert.ok(Math.abs(s.arbeit.fortschritt - 0.5) < 1e-9);
  schritt(s, 0.4, S.walzwerk);
  assert.ok(s.arbeit.fortschritt < 0.5 && s.arbeit.fortschritt > 0, 'losgelassen: läuft langsam zurück');
  schritt(s, 0.01, S.walzwerk, { klick: true });
  assert.equal(s.walzwerk.traeger, 0, 'ein kurzer Klick walzt nichts');
  mach(s, S.walzwerk, 'walzen');
  assert.deepEqual([s.walzwerk.bloecke, s.walzwerk.traeger], [2, 1]);
  mach(s, S.walzwerk, 'traeger-nehmen'); // erst muss der Träger weg
  s.hand = null;
  s.gekauft = ['walze-2', 'walze-3'];
  assert.equal(aktionAn(s, S.walzwerk).text, '2 Blöcke durch die Walze ziehen');
  mach(s, S.walzwerk, 'walzen');
  assert.deepEqual([s.walzwerk.bloecke, s.walzwerk.traeger], [0, 2]);
  s.walzwerk.bloecke = 4;
  mach(s, S.walzwerk, 'walzen');
  assert.deepEqual([s.walzwerk.bloecke, s.walzwerk.traeger], [3, 3], 'einer hatte noch Platz');
  mach(stark(s, 3), S.walzwerk, 'traeger-nehmen');
  assert.equal(s.hand.menge, 3);
});

test('volle Kelle gibt es nur mit freier Form, zur Not gießt man zurück', () => {
  const s = neuesSpiel();
  s.ofen.fluessig = 1;
  Object.assign(formen(s)[0], { zustand: 'kuehlt', rest: 5 });
  assert.equal(aktionAn(s, S.ofen), null);
  assert.equal(hinweisAn(s, S.ofen), 'Gerade ist keine Form frei');
  s.hand = { art: 'kelle', menge: 1 };
  mach(s, S.ofen, 'zurueckgiessen');
  assert.deepEqual([s.hand, s.ofen.fluessig], [null, 2]);
});

test('Käufe: Preis, Voraussetzung und Wirkung', () => {
  const s = neuesSpiel();
  s.geld = 2;
  assert.equal(lageVon(s, WARE['schlag-2']), 'teuer');
  assert.equal(kaufe(s, 'schlag-2'), false);
  assert.equal(naechsterSchritt(s).ziel, 'erz');
  s.geld = 3;
  assert.deepEqual(lohntBesuch(s), ['werkzeuge'], 'das erste Werkzeug gibt es nach drei Trägern');
  assert.match(naechsterSchritt(s).text, /bei den Händlern vorbei/, 'zeigt den Weg, aber nicht, was man kaufen soll');
  mach(s, S.werkzeuge, 'sprechen');
  assert.equal(naechsterSchritt(s).ziel, 'erz', 'danach geht es normal weiter');
  assert.ok(kaufe(s, 'schlag-2'));
  assert.deepEqual([s.geld, koennen(s).schlaege, lageVon(s, WARE['schlag-2'])], [0, 5, 'gekauft']);
  s.geld = 1000;
  assert.equal(lageVon(s, WARE['schlag-4']), 'gesperrt');
  assert.equal(kaufe(s, 'schlag-4'), false);
  assert.equal(kaufe(s, 'gibt-es-nicht'), false);
  // Formen: am Anfang bis zu fünf, jede wird teurer. Später noch sieben mehr, und mit den Pfeilern bis zu 24
  const preise = [], kaufeFormen = () => { while (lageVon(s, WARE.form) === 'kaufbar') { preise.push(preisVon(s, WARE.form)); kaufe(s, 'form'); } };
  kaufeFormen();
  assert.deepEqual([preise, lageVon(s, WARE.form), anzahl(s, 'form')], [[15, 22, 28, 36], 'voll', 5]);
  s.automatik = true;
  kaufeFormen();
  assert.deepEqual([preise.slice(4), lageVon(s, WARE.form), anzahl(s, 'form')], [[42, 50, 58, 66, 74, 82, 90], 'voll', 12]);
  s.geld = 5000;
  const mehr = [1, 2].map((n) => { s.platziert = n * JE_PFEILER; kaufeFormen(); return [anzahl(s, 'form'), preise.at(-1)]; });
  assert.deepEqual(mehr, [[18, 138], [24, 186]]);
});

test('Automatisieren gibt es erst, wenn zum ersten Mal 5 fertige Träger auf dem Walztisch liegen', () => {
  const s = neuesSpiel(), spaeter = ANGEBOT.filter((w) => w.spaeter);
  s.geld = 1e5;
  assert.ok(spaeter.length >= 10);
  for (let r = 0; r < 9; r++) for (const w of ANGEBOT) kaufe(s, w.id);
  assert.ok(spaeter.every((w) => lageVon(s, w) === 'gesperrt'));
  assert.equal(koennen(s).walze, 5);
  s.walzwerk.bloecke = 4;
  mach(s, S.walzwerk, 'walzen');
  assert.deepEqual([s.walzwerk.traeger, s.automatik], [4, false]);
  s.walzwerk.bloecke = 1; // der fünfte darf auch später dazukommen: So geht es auch ohne Training
  mach(s, S.walzwerk, 'walzen');
  assert.ok(s.walzwerk.traeger === 5 && s.automatik && s.ereignisse.some((e) => e.typ === 'automatik'));
  assert.ok(kaufe(s, 'transport-1') && kaufe(s, 'greifarm'));
  Object.assign(s.walzwerk, { bloecke: 5, traeger: 0 });
  mach(s, S.walzwerk, 'walzen');
  assert.ok(!s.ereignisse.some((e) => e.typ === 'automatik'), 'die Meldung kommt nur einmal');
});

test('alles im Angebot ist erreichbar, erklärt und bezahlbar', () => {
  const s = neuesSpiel();
  s.geld = 1e6;
  s.automatik = true;
  for (const id of ['lehre-2', 'kantine']) assert.equal(lageVon(s, WARE[id]), 'gesperrt', 'Lehrplätze und Kantine gibt es erst mit den Arbeitern');
  // Sammelstationen gibt es fast beliebig viele, eine genügt hier
  const alles = () => { for (let r = 0; r < 60; r++) for (const w of ANGEBOT) if (w.id !== 'sammel' || !anzahl(s, 'sammel')) kaufe(s, w.id); };
  alles();
  stelleAllesAuf(s);
  assert.equal(s.bauten.filter((b) => b.art !== 'greifarm').length, 16, '12 Formen, 2 Maschinen, eine Sammelstation und ein Kran haben Platz');
  assert.equal(s.baender.length, 7, 'und alle Bänder und Rinnen des Bots auch');
  for (const b of s.baender.filter((x) => !x.rinne)) assert.ok(anschlussVon(s, b).rein || anschlussVon(s, b).nach, 'jedes kommt irgendwo an');
  // Die Lehrplätze gehören noch zum ersten Pfeiler. Die Kantine und alles, was es dann mehr gibt, bezahlt man vom Geld des zweiten
  // Poliermaschine und Glück zählen nicht mit: Sie holen ihren Preis mit rund 1.000 Trägern selbst wieder herein
  const glueck = ANGEBOT.filter((w) => w.wirkt?.glueck).reduce((n, w) => n + w.preis, 0);
  const summe = 1e6 - s.geld - WARE.poliermaschine.preis * s.polierer - glueck + WARE['lehre-2'].preis + WARE['lehre-3'].preis, bringt = JE_PFEILER * GELD.jeTraeger + ABSCHNITTE.filter((a) => a.voll <= JE_PFEILER && !a.pfeiler).reduce((n, a) => n + a.praemie, 0);
  s.platziert = JE_PFEILER;
  for (const id of ['noch-ein-ofen', 'noch-ein-walzwerk']) assert.equal(lageVon(s, WARE[id]), 'kaufbar', `${id}: eins davon nach dem ersten Pfeiler`);
  alles();
  for (const w of ANGEBOT) {
    assert.ok(['gekauft', 'voll'].includes(lageVon(s, w)) || w.id === 'sammel' || w.etage, w.id); // der Aufzug kommt erst mit der Etage (aufzug.test.js)
    assert.ok(HAENDLER[w.bei] && (w.bei !== 'upgrades' || Object.values(SEITEN).filter((x) => x.spalten[w.spalte]).length === 1), w.id);
    for (const k of Object.keys(w.wirkt ?? {})) assert.ok(k in ANFANG && WERTE[k], k);
    assert.ok(w.text.length > 30 && (w.hilft.length || w.arbeiter) && w.hilft.every((h) => SCHRITTE[h]), `${w.id} braucht eine Erklärung`);
  }
  for (const w of ANGEBOT) assert.ok(w.neu?.length > 10 || w.bringt, `${w.id} braucht eine Meldung nach dem Kauf`);
  assert.deepEqual([anzahl(s, 'ofen'), anzahl(s, 'walzwerk'), anzahl(s, 'form'), anzahl(s, 'greifarm'), anzahl(s, 'kran')], [1, 1, 18, 20, 4]);
  console.log(`   alles zusammen kostet ${summe} Geld, jeder Pfeiler bringt mit allen Prämien ${bringt}`);
  // Es soll bis zum Schluss etwas zu kaufen geben, aber für alles reichen
  assert.ok(summe > bringt * 0.85 && summe < bringt * 0.98, 'mit einem Pfeiler kann man sich gerade alles leisten');
});

test('größerer Ofen: schmilzt mehr, und die Kelle füllt gleich viele Formen', () => {
  const s = stark(mitAllem('ofen-2', 'walze-2'), 2);
  s.ofen.erz = 3; s.ofen.kohle = 2;
  s.lager.push({ id: 9, art: 'form', zustand: 'leer', rest: 0 });
  stelleAllesAuf(s);
  assert.equal(aktionAn(s, S.ofen).text, 'Rühren und schmelzen (2 Blöcke)');
  mach(s, S.ofen, 'schmelzen');
  assert.deepEqual([s.ofen.erz, s.ofen.kohle, s.ofen.schmilzt], [1, 0, 2]);
  warte(s, 6.6);
  mach(s, S.ofen, 'herauslassen');
  assert.deepEqual(s.hand, { art: 'kelle', menge: 2 });
  mach(s, form(s, 0), 'giessen');
  mach(s, form(s, 1), 'giessen');
  assert.equal(s.hand, null);
  warte(s, 5.1);
  mach(s, form(s, 0), 'block-nehmen');
  mach(s, form(s, 1), 'block-nehmen');
  mach(s, S.walzwerk, 'auflegen');
  mach(s, S.walzwerk, 'walzen');
  assert.deepEqual([s.walzwerk.bloecke, s.walzwerk.traeger], [0, 2], 'beide Blöcke gehen in einem Zug durch');
  assert.equal(aktionAn(s, S.walzwerk).text, '2 Träger nehmen');
  mach(s, S.walzwerk, 'traeger-nehmen');
  setzEin(s);
  assert.deepEqual([s.geld, s.platziert, s.hand.menge], [1, 1, 1], 'ein Klick, ein Träger');
  setzEin(s);
  assert.deepEqual([s.geld, s.platziert, s.hand], [2, 2, null]);
});

// ---------- Förderbänder und Greifarme ----------

// Eine Sammelstation, sonst vor dem Turm
const AM_TURM = [VOR_DEM_TURM.x, VOR_DEM_TURM.z];
function stelleSammel(s, [x, z] = AM_TURM, traeger = 0) {
  s.lager.unshift({ id: s.naechsteId++, art: 'sammel', traeger });
  beginneBau(s);
  assert.ok(stelleHin(s, zielOrt(s, x, z)), 'die Sammelstation hat Platz');
  return s.bauten.at(-1);
}
const mitArm = (x, z) => { const s = mitAllem('transport-1'); s.geld = 30; s.warBeimHaendler = true; s.lager.push({ id: s.naechsteId++, art: 'greifarm' }); beginneBau(s); assert.ok(stelleHin(s, zielOrt(s, x, z)), 'der Arm hat Platz'); return s; };
// Vom Anfang bis zum Ziel in einem Zug, danach mit B aufhören
const zieh = (s, von, bis) => { assert.ok(beginneBand(s)); setzeAnfang(s, bandAnfang(s, ...von)); const liegt = legeBand(s, s.bandbau.von, bandZelle(s, ...bis, true)); s.bandbau = null; return liegt; };
const gleich = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]) < 1e-6;
const mitBand = (geld = 30) => { const s = mitAllem('transport-1'); s.geld = geld; s.warBeimHaendler = true; return s; };

test('Sammelstation: nehmen, ablegen, umstellen, und der Turm geht vor', () => {
  const s = stark(mitBand(100), 5);
  assert.ok(!kaufe(s, 'sammel'), 'gibt es erst zum Automatisieren');
  s.automatik = true;
  assert.ok(kaufe(s, 'sammel'));
  assert.equal(s.lager.length, 1);
  s.lager = [];
  const b = stelleSammel(s, AM_TURM, 3), st = () => alsStation(b);
  assert.equal(hinweisAn({ ...s, hand: { art: 'erz', menge: 1 } }, st()), 'Hier liegen nur Träger (3 von 10 Trägern)');
  assert.equal(aktionAn(s, st()).text, '3 Träger nehmen');
  mach(s, st(), 'lager-nehmen');
  assert.deepEqual([s.hand, b.traeger], [{ art: 'traeger', menge: 3 }, 0]);
  assert.equal(aktionAn(s, st()).text, '3 Träger ablegen');
  b.traeger = 8;
  assert.equal(aktionAn(s, st()).text, '2 von 8 Trägern nehmen', 'solange die Hand Platz hat, nimmt man');
  mach(s, st(), 'lager-nehmen');
  assert.deepEqual([s.hand.menge, b.traeger], [5, 6]);
  assert.equal(aktionAn(s, st()).text, '4 von 5 Trägern ablegen');
  mach(s, st(), 'ablegen');
  assert.deepEqual([s.hand.menge, b.traeger], [1, 10]);
  s.hand.menge = 5;
  assert.deepEqual([aktionAn(s, st()), hinweisAn(s, st())], [null, 'Voll: 10 von 10 Trägern']);
  s.gekauft.push('platz-1', 'platz-2', 'platz-3');
  assert.equal(koennen(s).platz, 100);
  assert.equal(aktionAn(s, st()).id, 'ablegen', 'mit mehr Platz geht es weiter');
  // Umstellen: Der Inhalt bleibt darin, und sie lässt sich in alle vier Richtungen drehen
  s.hand = null;
  assert.ok(hebeAuf(s, b));
  beginneBau(s);
  for (let i = 0; i < 3; i++) dreheBau(s);
  const ort = zielOrt(s, -5, 4);
  assert.equal(anschluesse(s, ort).length, 4, 'vier Eingänge');
  assert.ok(stelleHin(s, ort));
  const neu = s.bauten.at(-1);
  assert.deepEqual([neu.traeger, neu.dreh], [10, 3]);
  for (const e of alsStation(neu).rein) assert.ok(e.zelle.every((v) => Math.abs(v * 2 - Math.round(v * 2)) < 1e-9), 'die Eingänge liegen im Raster der Bänder');
});

test('Sammelstation: Greifarme leeren sie weiter, aber nie im Kreis', () => {
  const s = mitArm(4, -1.5), eins = stelleSammel(s, [4, 2], 9);
  const arm = (x, z) => { s.lager.unshift({ id: s.naechsteId++, art: 'greifarm' }); beginneBau(s); const ort = zielOrt(s, x, z); assert.ok(stelleHin(s, ort)); return s.bauten.at(-1); };
  s.geld = 200;
  const a = arm(eins.x, eins.z + 0.8), rein = alsStation(eins).rein.find((e) => e.n[0] === 1).zelle;
  assert.deepEqual(quellenBei(s, a.x, a.z).map((q) => q.art), ['sammel']);
  // Ein Band, das nur zurück zur selben Station führt, bleibt leer
  assert.ok(zieh(s, [a.x + 0.6, a.z], rein));
  warte(s, 10);
  assert.deepEqual([eins.traeger, unterwegs(s).traeger, wegeVonArm(s, a).length], [9, 0, 0]);
  assert.ok(hebeBandAuf(s, s.baender[0]));
  // Zwei Stationen nebeneinander, dazwischen ein Arm: Er räumt nur in eine Richtung um
  const zwei = stelleSammel(s, [eins.x, eins.z + 1.5], 0);
  assert.equal(wegeVonArm(s, a).length, 1, 'nur ein Weg');
  warte(s, 60);
  assert.deepEqual([eins.traeger + zwei.traeger + unterwegs(s).traeger, Math.max(eins.traeger, zwei.traeger)], [9, 9], 'alle liegen am selben Ort');
});

test('Walzmotor: Ist der Tisch voll, wartet er, statt endlos weiterzuwalzen', () => {
  const s = mitAllem('plan-walzen', 'walze-2');
  s.lager.push({ id: 9, art: 'walzmotor' });
  stelleAllesAuf(s);
  s.walzwerk.bloecke = 40;
  warte(s, 200);
  assert.ok(s.walzwerk.traeger >= MENGEN.tisch && s.walzwerk.traeger < MENGEN.tisch + koennen(s).walze, `${s.walzwerk.traeger}`);
  const { traeger } = s.walzwerk;
  s.walzwerk.traeger = 0;
  warte(s, 20);
  assert.ok(s.walzwerk.traeger > 0 && s.walzwerk.traeger <= traeger, 'sobald Platz ist, geht es weiter');
});

test('Spielstände bis v0.15.0: Aus dem Seilzug wird kostenlos eine Sammelstation am selben Platz', () => {
  const alt = (mehr) => JSON.stringify({ version: 4, geld: 40, platziert: 627, automatik: true, gekauft: ['ofen-2', 'walze-2', 'transport-1'], lager: [], bauten: [{ art: 'form', x: -0.9, z: -1.2 }], baender: [], ...mehr });
  const sammel = (s) => s.bauten.filter((b) => b.art === 'sammel').map((b) => [b.x, b.z, b.dreh]);
  assert.deepEqual(sammel(entpacke(alt())), [[...AM_TURM, 0]]);
  const s = entpacke(alt({ anlagen: { seilzug: { x: 5.5, z: 3.25, dreh: 2 } } }));
  assert.deepEqual([sammel(s), s.geld, s.anlagen], [[[5.5, 3.25, 2]], 40, {}], 'auch wenn er umgestellt war');
  assert.deepEqual(sammel(entpacke(packe(s))), [[5.5, 3.25, 2]], 'nur einmal');
  assert.deepEqual(sammel(entpacke(alt({ gekauft: ['walze-2'] }))), [], 'wer noch keine Bänder hat, kauft sie später');
  assert.equal(preisVon(s, WARE.sammel), 30, 'die nächste kostet so viel wie eine zweite');
});

test('Förderband ziehen: läuft um Hindernisse herum, kostet 1 Geld je Stück und bringt es ganz zurück', () => {
  const s = neuesSpiel();
  s.geld = 30;
  assert.equal(beginneBand(s), false, 'erst freischalten');
  s.gekauft.push('transport-1');
  assert.equal(zelleFrei(s, S.ofen.x, S.ofen.z), false);
  const quer = bandWeg(s, [-6, -1.5], [-0.5, 0]); // mitten durch den Ofen geht es nicht
  assert.ok(quer.geht && quer.zellen.length > 12);
  for (const [i, c] of quer.zellen.entries()) {
    assert.ok(zelleFrei(s, ...c));
    if (i) assert.equal(Math.abs(c[0] - quer.zellen[i - 1][0]) + Math.abs(c[1] - quer.zellen[i - 1][1]), BAND.zelle, 'keine Lücke, keine Schräge');
  }
  assert.deepEqual(bandWeg(s, [4, 3], [6, 3]).zellen, [[4, 3], [4.5, 3], [5, 3], [5.5, 3], [6, 3]], 'freie Bahn: gerade');
  assert.ok(zieh(s, [4, 3], [6, 3]));
  assert.deepEqual([s.geld, s.baender.length, s.ereignisse.at(-1).geld], [25, 1, -5]);
  const drueber = bandWeg(s, [5, 2], [5, 4]);
  assert.deepEqual([drueber.zellen, drueber.hoch, drueber.preis], [[[5, 2], [5, 2.5], [5, 3], [5, 3.5], [5, 4]], [2], 5], 'über ein anderes Band geht es mit einer Brücke');
  s.geld = 3;
  assert.ok(beginneBand(s));
  s.bandbau.von = [4, 4];
  const teuer = bandWeg(s, [4, 4], [8, 4]);
  assert.deepEqual([teuer.grund, teuer.preis, bandText(s, [8, 4], teuer)], ['geld', 9, 'Kostet 9. Dir fehlen noch 6']);
  assert.ok(!legeBand(s, [4, 4], [8, 4]) && s.geld === 3 && s.bandbau, 'zu teuer: nichts verlegt, nichts bezahlt');
  s.bandbau = null;
  assert.equal(passt(s, formen(s)[0], 5, 3, 0), false, 'auf ein Band kann man nichts stellen');
  Object.assign(s.figur, { x: 5, z: 3.4 });
  s.baender[0].ware = [{ art: 'traeger', ort: 2 }, { art: 'block', ort: 1 }];
  assert.ok(hebeBandAuf(s, bandHier(s).band));
  assert.deepEqual([s.geld, s.baender.length, s.walzwerk.traeger, s.walzwerk.bloecke], [8, 0, 1, 1], 'was darauf lag, liegt jetzt am Walzwerk');
});

test('Band Stück für Stück: Nach jedem Klick geht es am Ende weiter, am Ziel ist es von selbst fertig', () => {
  const s = mitBand();
  beginneBand(s);
  setzeAnfang(s, bandAnfang(s, 1, 2));
  assert.deepEqual(s.bandbau, { von: [1, 2], band: null, rinne: false });
  assert.ok(legeBand(s, [1, 2], [1, 2]), 'ein einzelnes Stück geht auch');
  const [band] = s.baender;
  assert.deepEqual([band.zellen, s.geld, s.bandbau.von, s.bandbau.band === band], [[[1, 2]], 29, [1, 2], true]);
  assert.equal(bandWeg(s, [1, 2], [1, 2], band).grund, 'kurz', 'aufs eigene Ende klicken macht nichts');
  assert.ok(legeBand(s, s.bandbau.von, [1, 1.5]) && legeBand(s, s.bandbau.von, [1, 0]));
  assert.deepEqual([band.zellen.length, s.baender.length, s.geld], [5, 1, 25], 'es bleibt ein Band, und jedes Stück kostet genau einmal');
  nimmZurueck(s);
  assert.deepEqual([band.zellen.at(-1), s.geld, s.bandbau.von], [[1, 0.5], 26, [1, 0.5]], 'Q nimmt das letzte Stück zurück');
  assert.equal(bandText(s, [1, 0], bandWeg(s, s.bandbau.von, [1, 0], band)), 'Bis hier: kostet 1');
  assert.ok(legeBand(s, s.bandbau.von, bandZelle(s, 2.4, -1.3, true)));
  assert.equal(s.bandbau, null, 'am Walzwerk ist es fertig');
  assert.equal(anschlussVon(s, band).rein.st.schluessel, 'walzwerk');
  // Alles zurücknehmen, bis nichts mehr liegt
  const t = mitBand();
  beginneBand(t); setzeAnfang(t, bandAnfang(t, 1, 2)); legeBand(t, [1, 2], [1, 1.5]);
  nimmZurueck(t); nimmZurueck(t);
  assert.deepEqual([t.baender.length, t.geld, t.bandbau], [0, 30, { von: null, band: null, rinne: false }]);
  nimmZurueck(t);
  assert.equal(t.bandbau, null, 'noch einmal Q bricht ab');
});

test('Andocken: Wohin am Walzwerk man auch zeigt, das Band führt gerade vor den Tisch', () => {
  for (const [x, z] of [[2.75, -1.5], [2, -1], [3.3, -1.9], [3.5, -1.2], [2.2, -2]]) {
    const s = mitBand();
    assert.ok(zieh(s, [0.5, 1], [x, z]), `Zeiger bei ${x}, ${z}`);
    const { zellen } = s.baender[0], [e] = S.walzwerk.rein;
    assert.ok(gleich(zellen.at(-1), e.zelle));
    assert.ok(gleich(zellen.at(-2), [e.zelle[0] + e.n[0] * BAND.zelle, e.zelle[1] + e.n[1] * BAND.zelle]), 'das letzte Stück läuft gerade hinein');
    assert.equal(anschlussVon(s, s.baender[0]).rein.st, S.walzwerk);
  }
  // Am Ofen gibt es zwei Öffnungen. Ist eine belegt, nimmt es die andere
  const s = mitBand(60);
  assert.ok(zieh(s, [-5.5, 0], [S.ofen.x, S.ofen.z]) && zieh(s, [-5.5, -2.5], [S.ofen.x, S.ofen.z]));
  assert.equal(new Set(s.baender.map((b) => String(b.zellen.at(-1)))).size, 2);
  for (const b of s.baender) assert.equal(anschlussVon(s, b).rein.st, S.ofen);
});

test('Teilweise abbauen: Das Band verschwindet ab der Stelle, die man anschaut, der Rest bleibt', () => {
  const s = mitBand();
  assert.ok(zieh(s, [4, 3], [6, 3]));
  const [band] = s.baender;
  band.ware = [{ art: 'traeger', ort: 3.5 }, { art: 'block', ort: 0.5 }];
  const hier = bandHier(s, [5, 3], 0.2);
  assert.deepEqual([hier.band === band, hier.nr], [true, 2]);
  assert.ok(hebeBandAuf(s, band, hier.nr));
  assert.deepEqual([band.zellen, s.geld, s.ereignisse.at(-1).geld], [[[4, 3], [4.5, 3]], 28, 3]);
  assert.deepEqual([band.ware.map((w) => w.art), s.walzwerk.traeger], [['block'], 1], 'nur was hinten lag, kommt zurück');
  assert.deepEqual(bandAnfang(s, 4.6, 3.1), { zelle: [4.5, 3], band, rinne: false }, 'am Rest kann man weiterbauen');
  assert.ok(hebeBandAuf(s, band));
  assert.deepEqual([s.baender.length, s.geld], [0, 30]);
});

test('Greifarm und Band bringen Träger zur Sammelstation, Erz und Kohle zum Ofen, Blöcke zum Walzwerk', () => {
  let s = mitArm(4, -1.5);
  s.walzwerk.traeger = 5;
  warte(s, 3);
  assert.equal(s.walzwerk.traeger, 5, 'ohne Band nimmt der Arm nichts');
  const arm = alsStation(s.bauten.at(-1));
  assert.match(hinweisAn(s, arm), /braucht er eine Sammelstation/);
  assert.doesNotMatch(naechsterSchritt(s).text, /Greifarm/, 'solange es keine gibt, läuft alles weiter wie bisher');
  const lager = stelleSammel(s);
  assert.match(hinweisAn(s, arm), /Zieh von hier ein Band zur Sammelstation/);
  assert.match(naechsterSchritt(s).text, /Zieh ein Band vom Greifarm/);
  assert.ok(zieh(s, [4, -2], [AM_TURM[0] + 0.6, AM_TURM[1]]));
  assert.ok(laeuftAllein(s).traeger);
  warte(s, 40);
  assert.deepEqual([lager.traeger, s.platziert, s.geld, s.walzwerk.traeger], [5, 0, 30 - s.baender[0].zellen.length, 0], 'einsetzen muss man sie selbst');
  assert.equal(naechsterSchritt(s).text, 'Hol Träger aus der Sammelstation');
  s = mitArm(-5.6, 0.6);
  assert.ok(zieh(s, [-5, 0.3], [-4.3, -1.3]));
  warte(s, 60);
  assert.equal(s.ofen.erz + unterwegs(s).erz, koennen(s).lager, 'nur so viel, wie gebraucht wird');
  assert.equal(laeuftAllein(s).kohle, undefined);
  assert.equal(naechsterSchritt(s).ziel, 'kohle', 'Erz muss man nicht mehr holen');
  s = mitArm(0.3, -1.6);
  assert.ok(zieh(s, [1, -3.5], [1.7, -1.5]));
  Object.assign(formen(s)[0], { zustand: 'fertig' });
  warte(s, 10);
  assert.deepEqual([formen(s)[0].zustand, s.walzwerk.bloecke], ['leer', 1]);
  // Den Arm mit etwas in der Hand wegnehmen: nichts geht verloren
  Object.assign(formen(s)[0], { zustand: 'fertig' });
  warte(s, 0.2);
  assert.equal(s.bauten.at(-1).hand, 'block');
  hebeAuf(s, s.bauten.at(-1));
  assert.equal(s.walzwerk.bloecke, 2);
});

test('Bänder führen auf andere Bänder, ein volles Band wartet', () => {
  const s = mitArm(4, -1.5), lager = stelleSammel(s);
  s.gekauft.push('platz-1');
  assert.ok(zieh(s, [4, -2], [4, -3.5])); // endet im Freien
  s.walzwerk.traeger = 30;
  warte(s, 5);
  assert.equal(s.baender[0].ware.length, 0, 'ins Leere fährt nichts');
  assert.deepEqual(bandHinweise(s).map((h) => [h.x, h.z, h.text]), [[4, -3.5, 'Das Band muss bis zur Sammelstation führen']]);
  s.geld = 30;
  beginneBand(s);
  assert.equal(bandText(s, bandAnfang(s, 4.2, -3.7).zelle), 'Hier das Band verlängern');
  s.bandbau = null;
  // Ein zweites, das schon zur Sammelstation führt. Zeigt man beim Verlängern darauf, ist es dort fertig
  assert.ok(zieh(s, [3, -5], [AM_TURM[0] + 0.6, AM_TURM[1]]));
  const [erstes, zweites] = s.baender;
  beginneBand(s); setzeAnfang(s, bandAnfang(s, 4, -3.5));
  assert.ok(legeBand(s, s.bandbau.von, bandZelle(s, 3.05, -5, true), true));
  assert.deepEqual([s.bandbau, s.baender.length], [null, 2]);
  assert.deepEqual([anschlussVon(s, erstes).nach, anschlussVon(s, zweites).vor], [zweites.zellen[0], erstes.zellen.at(-1)], 'die beiden sind verbunden');
  assert.deepEqual(bandHinweise(s), []);
  warte(s, 25);
  assert.ok(lager.traeger > 1, 'über zwei Bänder zur Sammelstation');
  s.walzwerk.traeger += 30;
  const gesamt = () => lager.traeger + s.walzwerk.traeger + unterwegs(s).traeger, vorher = gesamt();
  warte(s, 90);
  assert.equal(lager.traeger, 25, 'voll');
  const liegt = s.walzwerk.traeger, faehrt = unterwegs(s).traeger;
  assert.ok(liegt > 0 && faehrt > 5, 'das Band steht voll');
  warte(s, 10);
  assert.deepEqual([s.walzwerk.traeger, unterwegs(s).traeger, gesamt()], [liegt, faehrt, vorher], 'dann hält es an, und nichts geht verloren');
  for (const b of s.baender) for (let i = 1; i < b.ware.length; i++) assert.ok(b.ware[i - 1].ort - b.ware[i].ort >= BAND.abstand - 1e-6, 'nichts liegt übereinander');
});

// Zieht eine Gießrinne vom Ofen über diese Stellen
const rinne = (s, ...punkte) => rinneAb(s, anlage(s, 'ofen').raus[0].ort, ...punkte);
// Oder ab einer Stelle, an der schon eine liegt
function rinneAb(s, ort, ...punkte) {
  assert.ok(beginneBand(s, true));
  const anfang = bandAnfang(s, ...ort);
  assert.ok(anfang?.rinne, 'hier kann eine Rinne anfangen');
  setzeAnfang(s, anfang);
  for (const p of punkte) assert.ok(legeBand(s, s.bandbau.von, bandZelle(s, ...p, true)), `${p}`);
  s.bandbau = null;
  return s.baender.at(-1);
}
const mitRinne = () => Object.assign(mitAllem('transport-1', 'rinne', 'ofen-2', 'ofen-3'), { geld: 100, warBeimHaendler: true, automatik: true });
const eisen = (s) => s.ofen.fluessig + s.ofen.schmilzt + unterwegs(s).eisen + formen(s).filter((f) => f.zustand !== 'leer').length;

test('Gießrinne: Das Eisen läuft vom Ofen von allein in die Formen daneben, nichts geht verloren', () => {
  const ohne = Object.assign(neuesSpiel(), { geld: 50, gekauft: ['transport-1'] });
  beginneBand(ohne);
  assert.match(bandText(ohne, bandAnfang(ohne, -3, -0.2).zelle), /brauchst du die Gießrinne/);
  assert.ok(!bandAnfang(ohne, -3, -0.2).rinne);
  assert.ok(!wechsleBand(ohne) && !ohne.bandbau.rinne, 'auswählen kann man sie auch nicht');

  const s = mitRinne();
  s.bauten.push({ id: 50, art: 'form', x: -0.9, z: -2.5, dreh: 0, zustand: 'leer', rest: 0 }, { id: 51, art: 'form', x: 3, z: 3, dreh: 0, zustand: 'leer', rest: 0 });
  s.umbau++;
  assert.match(naechsterSchritt(s).text, /Gießrinne/);
  const r = rinne(s, [-2, 0], [-2, -3]);
  assert.equal(s.geld, 100 - 2 * r.zellen.length, 'jedes Stück kostet 2');
  assert.deepEqual(rinneVon(s, r).formen.map((f) => f.baute.id).sort(), [1, 50], 'die dritte Form steht zu weit weg');
  assert.ok(!r.zellen.some((c, i) => r.zellen.findIndex((d) => `${d}` === `${c}`) !== i));
  Object.assign(s.ofen, { erz: 9, kohle: 9, fluessig: 3 });
  for (let i = 0; i < 80; i++) { schritt(s, 0.05, null); assert.equal(eisen(s), 3, 'jede Portion ist irgendwo'); }
  assert.deepEqual(formen(s).map((f) => f.zustand), ['kuehlt', 'kuehlt', 'leer']);
  assert.equal(s.ofen.fluessig, 1, 'nur so viel, wie Formen an der Rinne frei sind');
  assert.equal(aktionAn(s, S.ofen).id, 'herauslassen', 'die dritte Form füllt man selbst');
  mach(s, S.ofen, 'herauslassen');
  mach(s, form(s, 2), 'giessen');
  assert.equal(aktionAn(s, S.ofen)?.id, 'schmelzen');
  assert.ok(!/Lass das Eisen/.test(naechsterSchritt(s).text));
});

test('Gießrinne: Ist die Form inzwischen voll oder weg, fließt das Eisen weiter oder zurück', () => {
  const s = mitRinne(), r = rinne(s, [-2, 0], [-2, -3]);
  s.ofen.fluessig = 2;
  warte(s, 0.3);
  assert.equal(unterwegs(s).eisen, 1);
  Object.assign(formen(s)[0], { zustand: 'fertig' });
  warte(s, 0.1);
  assert.deepEqual([unterwegs(s).eisen, s.ofen.fluessig], [0, 2], 'zurück in den Ofen');
  Object.assign(formen(s)[0], { zustand: 'leer' });
  warte(s, 0.3);
  const t = entpacke(packe(s));
  assert.deepEqual([t.ofen.fluessig, t.baender[0].rinne, t.baender[0].ware], [2, true, []], 'auch beim Speichern geht nichts verloren');
  assert.ok(hebeBandAuf(s, r));
  assert.deepEqual([s.ofen.fluessig, s.geld], [2, 100], 'beim Aufheben auch nicht');
  // Am umgestellten Ofen liegt die Rinne an der falschen Stelle
  rinne(s, [-2, 0], [-2, -1]);
  assert.ok(hebeAnlageAuf(s, 'ofen') && stelleHin(s, zielOrt(s, -5, 4)));
  assert.match(bandHinweise(s)[0].text, /nicht mit dem Ofen verbunden/);
  warte(s, 3);
  assert.equal(formen(s)[0].zustand, 'leer');
});

test('Gießrinne: läuft auch an einem gedrehten Ofen, und auf Bänder kommt nie flüssiges Eisen', () => {
  for (const dreh of [0, 1, 2, 3]) {
    const s = mitRinne();
    s.bauten = [];
    s.anlagen = { ofen: { x: -1.25, z: 2.25, dreh } };
    s.figur.x = 5;
    s.umbau++;
    const { n, ort } = anlage(s, 'ofen').raus[0], weit = [ort[0] + n[0] * 2, ort[1] + n[1] * 2];
    beginneBand(s, true); setzeAnfang(s, bandAnfang(s, ...ort));
    assert.ok(legeBand(s, s.bandbau.von, bandZelle(s, ...weit, true)), `gedreht ${dreh}`);
    s.bandbau = null;
    assert.ok(rinneVon(s, s.baender[0]).am, `gedreht ${dreh}`);
    // Ein Band, das daneben aufhört, ist nicht mit der Rinne verbunden
    const [x, z] = s.baender[0].zellen.at(-1);
    s.baender.push({ id: 70, zellen: [[x + 1, z], [x + 0.5, z]], ware: [] });
    s.umbau++;
    assert.equal(anschlussVon(s, s.baender[1]).nach, null);
  }
});

test('Gießrinne: verzweigt sich in alle Richtungen, und jede Form bekommt ihr Eisen', () => {
  const s = mitRinne(), form = (id, x, z, dreh = 0) => ({ id, art: 'form', x, z, dreh, zustand: 'leer', rest: 0 });
  s.geld = 200;
  s.bauten = [form(50, -0.9, 1.15), form(51, -5.5, 3.65), form(52, -2.1, 4.5, 1), form(53, 1, 1.15)];
  s.figur.x = 8;
  s.umbau++;
  // Gerade nach vorn, dann auf halber Strecke nach rechts und nach links
  const stamm = rinne(s, [-3, 4.5]), rechts = rinneAb(s, [-3, 2], [1.5, 2]), links = rinneAb(s, [-3, 3], [-6, 3]);
  assert.equal(s.baender.length, 3);
  assert.deepEqual([rechts.zellen[0], links.zellen[0]], [[-2.5, 2], [-3.5, 3]], 'ein Ast fängt neben dem Stamm an');
  assert.equal(s.geld, 200 - 2 * (stamm.zellen.length + rechts.zellen.length + links.zellen.length), 'das gemeinsame Stück kostet nichts extra');
  assert.deepEqual([rinneVon(s, rechts).vor.rinne.band, rinneVon(s, links).vor.rinne.band], [stamm, stamm]);
  assert.deepEqual(rinneVon(s, stamm).wege.map((w) => w.baute.id).sort(), [50, 51, 52, 53], 'vom Ofen aus kommt man zu allen');
  assert.deepEqual(bandHinweise(s), []);
  assert.equal(laeuftAllein(s).giessen.size, 4);
  // Es fließt, und keine Portion geht verloren
  s.ofen.fluessig = 6;
  const da = eisen(s);
  for (let i = 0; i < 160; i++) { schritt(s, 0.05, null); assert.equal(eisen(s), da); }
  assert.deepEqual([formen(s).map((f) => f.zustand !== 'leer'), s.ofen.fluessig], [[true, true, true, true], 2]);
  // Auch vom Ast geht es weiter, und am Ende eines Astes verlängert man ihn
  const enkel = rinneAb(s, [0, 2], [0, 4]);
  assert.equal(rinneVon(s, enkel).vor.rinne.band, rechts);
  assert.deepEqual(bandHinweise(s).map((h) => h.text), ['Neben der Rinne steht noch keine Form']);
  beginneBand(s, true);
  assert.equal(bandAnfang(s, -6, 3).band, links);
  assert.equal(bandText(s, [-6, 3]), 'Hier die Gießrinne verlängern');
  assert.equal(bandText(s, [-5, 3]), 'Hier abzweigen');
  assert.deepEqual(bandAnfang(s, -5.52, 3), { zelle: [-5.5, 3], band: null, rinne: true }, 'gleich vor dem Ende zweigt man ab, statt es zu verlängern');
  assert.deepEqual(bandAnfang(s, -5.6, 3).band, null);
  assert.equal(bandAnfang(s, 5, 4), null, 'mitten auf dem Platz fängt keine an');
  assert.match(bandText(s, null), /am Ofen/);
  s.bandbau = null;
  // Speichern, während es fließt
  formen(s).forEach((f) => { f.zustand = 'leer'; });
  s.ofen.fluessig = 4;
  for (let i = 0; i < 100 && !(rechts.ware.length + links.ware.length); i++) schritt(s, 0.05, null);
  assert.ok(rechts.ware.length + links.ware.length, 'auf den Ästen ist etwas unterwegs');
  const summe = eisen(s), t = entpacke(packe(s));
  assert.equal(eisen(t), summe);
  assert.equal(rinneVon(t, t.baender[0]).wege.length, 4, 'die Äste hängen nach dem Laden noch daran');
  // Fehlt dem Stamm ein Stück, ist der Ast lose. Kommt es zurück, fließt es wieder
  const geld = s.geld;
  assert.ok(hebeBandAuf(s, stamm, 3));
  assert.equal(bandHinweise(s).filter((h) => /nicht mit dem Ofen/.test(h.text)).length, 3);
  assert.equal(eisen(s) - formen(s).filter((f) => f.zustand !== 'leer').length >= 0, true);
  rinneAb(s, stamm.zellen.at(-1), [-3, 4.5]);
  assert.equal(s.geld, geld);
  assert.equal(rinneVon(s, stamm).wege.length, 4);
});

test('Bauen: zwischen Band und Rinne wechseln und beim Rinnenlegen neu ansetzen', () => {
  const s = mitRinne();
  s.bauten = []; s.figur.x = 8; s.umbau++;
  beginneBand(s);
  assert.equal(s.bandbau.rinne, false);
  assert.match(bandText(s, bandAnfang(s, -3, -0.2).zelle), /Gießrinne: Taste B/, 'am Ofen verrät das Band, was man braucht');
  assert.ok(wechsleBand(s) && s.bandbau.rinne);
  assert.ok(!wechsleBand(s, true), 'ist schon gewählt');
  setzeAnfang(s, bandAnfang(s, -3, -0.2));
  assert.ok(legeBand(s, s.bandbau.von, [-3, 3]));
  // Es geht am Ende weiter. Zeigt man auf den Stamm, zweigt man dort ab, zeigt man auf den Ofen, beginnt eine zweite
  assert.equal(neuerAnfang(s, -1, 3), null);
  assert.equal(neuerAnfang(s, ...s.bandbau.von), null);
  assert.deepEqual(neuerAnfang(s, -3, 1.5), { zelle: [-3, 1.5], band: null, rinne: true });
  assert.deepEqual(neuerAnfang(s, -3.4, -0.5)?.zelle, [-3.5, 0]);
  setzeAnfang(s, neuerAnfang(s, -3, 1.5));
  assert.equal(bandWeg(s, s.bandbau.von, [-2.5, 1.5], null, true).preis, 2, 'nur das neue Stück kostet');
  assert.ok(legeBand(s, s.bandbau.von, [-1, 1.5]));
  nimmZurueck(s);
  assert.deepEqual([s.bandbau.rinne, s.bandbau.von], [true, [-1.5, 1.5]]);
  // Vom Band aus geht es genauso zurück
  assert.ok(wechsleBand(s, false));
  assert.deepEqual(s.bandbau, { von: null, band: null, rinne: false });
  assert.equal(bandAnfang(s, -3, 3)?.rinne ?? false, false, 'ein Band verlängert keine Rinne');
});

test('Greifarm: reicht von Anfang an rundum, bedient mehrere Formen reihum, und ein Arbeiter macht ihn schneller', () => {
  const lauf = (selten, stufe) => {
    const s = mitAllem('transport-1');
    Object.assign(s, { geld: 60, warBeimHaendler: true });
    s.bauten = [2, 3, 4].map((z, i) => ({ id: 50 + i, art: 'form', x: -0.9, z, dreh: 0, zustand: 'fertig', rest: 0 }));
    s.figur.x = 8; s.umbau++;
    s.lager.push({ id: s.naechsteId++, art: 'greifarm' }); beginneBau(s);
    const ort = zielOrt(s, 0.3, 3);
    assert.equal(bauText(s, ort), 'Hier hinstellen (nimmt Blöcke aus 3 Formen)');
    assert.ok(stelleHin(s, ort));
    const arm = s.bauten.at(-1);
    if (selten) s.arbeiter = [{ id: 90, beruf: 'greifarm', selten, stufe, name: 'Luc', platz: `baute-${arm.id}`, lernt: null, zurueck: null }];
    assert.ok(zieh(s, [1, 3], [1.1, -1.3]));
    assert.equal(hinweisAn({ ...s }, alsStation(arm)), 'Greifarm: lädt Blöcke aus 3 Formen um');
    const folge = [];
    let sek = 0;
    for (; sek < 30 && s.bauten.some((f) => f.zustand === 'fertig'); sek += 0.05) { schritt(s, 0.05, null); s.bauten.forEach((f) => { if (f.art === 'form' && f.zustand === 'leer' && !folge.includes(f.id)) folge.push(f.id); }); assert.ok((arm.menge ?? 0) <= 1, 'immer nur ein Block'); }
    return { sek, folge: folge.length, s, arm };
  };
  const erst = lauf(), flink = lauf('standard', 5), dampf = lauf('mythisch', 5);
  assert.deepEqual([erst.folge, flink.folge, dampf.folge], [3, 3, 3]);
  assert.ok(flink.sek < erst.sek * 0.6 && dampf.sek < flink.sek * 0.75, `${erst.sek} → ${flink.sek} → ${dampf.sek}`);
  // Auch wenn die erste Form immer gleich wieder voll ist, kommen die anderen dran
  const { s, arm } = erst;
  s.bauten.forEach((f) => { if (f.art === 'form') f.zustand = 'fertig'; });
  let geholt = new Set();
  for (let i = 0; i < 400; i++) { schritt(s, 0.05, null); s.walzwerk.bloecke = 0; s.bauten.forEach((f) => { if (f.art === 'form' && f.zustand === 'leer') { geholt.add(f.id); f.zustand = 'fertig'; } }); }
  assert.equal(geholt.size, 3);
  // Weit weg von allem geht es nicht
  assert.ok(hebeAuf(s, arm));
  assert.equal(bauText(s, zielOrt(s, 5, 3)), 'Hier gibt es nichts zu holen');
});

test('Mehr Nachschub: größeres Lager am Ofen, ein Arbeiter am Greifarm und flotte Bänder', () => {
  const lauf = (...ids) => {
    const s = mitArm(-5.6, 0.6);
    s.gekauft = [...s.gekauft, ...ids];
    if (ids.length) s.arbeiter = [{ id: 90, beruf: 'greifarm', selten: 'mythisch', stufe: 5, name: 'Luc', platz: `baute-${s.bauten.find((b) => b.art === 'greifarm').id}`, lernt: null, zurueck: null }];
    assert.ok(zieh(s, [-5, 0.3], [-4.3, -1.3]));
    warte(s, 40);
    const da = s.ofen.erz + unterwegs(s).erz;
    s.umbau++;
    warte(s, 160);
    return { da, voll: s.ofen.erz + unterwegs(s).erz, s };
  };
  const vorher = lauf(), nachher = lauf('lager-1', 'band-1');
  assert.deepEqual([vorher.voll, nachher.voll], [12, 30]);
  assert.ok(nachher.da >= 30 && vorher.da <= 12);
  assert.match(hinweisAn({ ...nachher.s, automatik: true, ofen: { ...nachher.s.ofen, schmilzt: 1, rest: 3 } }, S.ofen), /Vorrat: \d+ Erz, 0 Kohle \(Platz für je 30\)/);
  // Hält er gerade etwas und man stellt ihn um, ist es noch da. In älteren Spielständen können es zwei Stücke sein
  const { s } = lauf('lager-1'), arm = s.bauten.at(-1);
  s.ofen.erz = 0;
  for (let i = 0; i < 100 && !arm.hand; i++) schritt(s, 0.05, null);
  assert.equal(arm.menge, 1);
  arm.menge = 2;
  const summe = s.ofen.erz + unterwegs(s).erz;
  hebeAuf(s, arm);
  assert.equal(s.ofen.erz + unterwegs(s).erz, summe);
});

test('Hochofen: 8 Blöcke je Schmelze, die Kelle fasst weiter 5, ein Schmelzer macht ihn schneller', () => {
  const s = mitAllem(...['ofen-2', 'ofen-3', 'ofen-4', 'ofen-5', 'ofen-6']);
  s.arbeiter = [{ id: 90, beruf: 'ofen', selten: 'super', stufe: 2, name: 'Luc', platz: 'ofen', lernt: null, zurueck: null }]; // +70 %
  s.bauten.push(...Array.from({ length: 8 }, (_, i) => ({ id: 60 + i, art: 'form', x: 5 + (i % 2) * 2, z: 2 + (i >> 1), dreh: 0, zustand: 'leer', rest: 0 })));
  Object.assign(s.ofen, { erz: 9, kohle: 9 });
  mach(s, S.ofen, 'schmelzen');
  assert.equal(s.ofen.schmilzt, 8);
  warte(s, 7.7);
  assert.equal(s.ofen.fluessig, 0, 'ohne ihn dauert es 13,3 Sekunden');
  warte(s, 0.2);
  assert.equal(s.ofen.fluessig, 8);
  mach(s, S.ofen, 'herauslassen');
  assert.deepEqual([s.hand.menge, s.ofen.fluessig], [5, 3]);
});

test('Umbauen: Jede Anlage lässt sich versetzen und drehen, ihr Inhalt und ihre Maschinen kommen mit', () => {
  const s = neuesSpiel();
  s.bauten = []; // Platz schaffen
  assert.equal(hebeAnlageAuf(s, 'schule'), false, 'was es noch nicht gibt, kann man nicht umstellen');
  s.platziert = JE_PFEILER;
  s.lager.push({ id: 8, art: 'ruehrmaschine' }, { id: 9, art: 'walzmotor' });
  for (const id of ['ofen', 'walzwerk']) { beginneBau(s); assert.ok(stelleHin(s, zielOrt(s, S[id].x, S[id].z))); }
  Object.assign(s.ofen, { erz: 3 }); Object.assign(s.walzwerk, { traeger: 1 });
  Object.assign(s.figur, { x: -9.5, z: 6 });
  for (const id of Object.keys(S)) {
    for (const [i, [x, z]] of [[2.5, 2.5], [-4.5, 3.5]].entries()) {
      assert.ok(hebeAnlageAuf(s, id), id);
      assert.ok(!alleStationen(s).some((st) => st.schluessel === id), 'solange man sie trägt, steht sie nirgends');
      assert.ok(kannDrehen(s));
      for (let n = 0; n <= i; n++) dreheBau(s);
      const ort = zielOrt(s, x, z);
      assert.ok(ort.passt && stelleHin(s, ort), `${id} hat bei ${x}, ${z} Platz`);
      const st = anlage(s, id);
      assert.ok(Math.hypot(st.x - x, st.z - z) < 0.76);
      assert.equal(st.dreh, (i ? 1 : 0) + 1 + i);
      for (const e of st.rein) assert.ok(e.zelle.every((w) => Math.abs(w * 2 - Math.round(w * 2)) < 1e-9), 'Eingänge liegen im Raster der Bänder');
    }
    // Beiseite damit, damit die nächste Platz hat
    s.anlagen = { ...s.anlagen, [id]: { x: S[id].x, z: S[id].z, dreh: 0 } };
  }
  assert.deepEqual([s.ofen.erz, s.walzwerk.traeger, s.bauten.length], [3, 1, 2]);
  // Die Maschine wandert mit und dreht sich mit
  hebeAnlageAuf(s, 'ofen'); dreheBau(s);
  assert.ok(stelleHin(s, zielOrt(s, -3, 3)));
  const o = anlage(s, 'ofen'), m = s.bauten.find((b) => b.art === 'ruehrmaschine'), [px, pz] = BAUARTEN.ruehrmaschine.plaetze[m.nr];
  assert.ok(gleich([m.x - o.x, m.z - o.z], [pz, -px]) && m.dreh === 1);
  assert.deepEqual([o.b, o.t], [S.ofen.t, S.ofen.b]);
});

test('Umbauen: nicht mit vollen Händen, nicht unter den Turm, nicht auf ein Band, und „Doch nicht“ lässt alles, wie es war', () => {
  const s = mitBand();
  s.hand = { art: 'erz', menge: 1 };
  assert.equal(hebeAnlageAuf(s, 'ofen'), false);
  s.hand = null;
  assert.ok(zieh(s, [3, 3], [5, 3]));
  assert.ok(hebeAnlageAuf(s, 'walzwerk'));
  assert.equal(beginneBand(s), false);
  const turm = zielOrt(s, 2.6, -9);
  assert.deepEqual([turm.passt, bauText(s, turm)], [false, 'Unter dem Turm ist dafür kein Platz']);
  assert.equal(passt(s, s.bau.baute, 4, 3, 0), false, 'auf ein Band passt nichts');
  assert.equal(passt(s, s.bau.baute, S.ofen.x, S.ofen.z, 0), false, 'nicht in den Ofen');
  assert.equal(passt(s, s.bau.baute, s.figur.x, s.figur.z, 0), false, 'nicht auf die eigenen Füße');
  assert.equal(stelleHin(s, { x: 4, z: 3, dreh: 0 }), false);
  const t = entpacke(packe(s));
  assert.deepEqual([anlage(t, 'walzwerk').x, t.bau], [S.walzwerk.x, null], 'beim Speichern steht sie noch am alten Platz');
  brichBauAb(s);
  assert.deepEqual([s.anlagen, s.bau, anlage(s, 'walzwerk')], [{}, null, S.walzwerk]);
});

test('Umbauen: Eine ganz andere Aufstellung läuft genauso, von Hand und mit Bändern', () => {
  const s = mitBand(200);
  s.bauten = [];
  Object.assign(s.figur, { x: -9.5, z: 6 });
  const stelle = (id, x, z, dreh) => { assert.ok(hebeAnlageAuf(s, id)); for (let i = 0; i < dreh; i++) dreheBau(s); assert.ok(stelleHin(s, zielOrt(s, x, z)), id); };
  stelle('walzwerk', 2, 2.5, 2); // Eingang rechts, Ausgang links
  stelle('ofen', -3, 2.5, 3);
  const w = anlage(s, 'walzwerk');
  assert.ok(w.rein[0].n[0] === 1 && w.raus[0].n[0] === -1);
  s.lager.push({ id: s.naechsteId++, art: 'greifarm' }); beginneBau(s);
  assert.ok(stelleHin(s, zielOrt(s, w.raus[0].zelle[0] - 0.4, w.raus[0].zelle[1])));
  const arm = s.bauten.at(-1);
  assert.deepEqual(quellenBei(s, arm.x, arm.z).map((q) => q.art), ['walzwerk']);
  const lager = stelleSammel(s);
  assert.ok(zieh(s, [arm.x, arm.z - 0.6], [AM_TURM[0], AM_TURM[1] + 0.4]));
  s.walzwerk.traeger = 3;
  warte(s, 45);
  assert.equal(lager.traeger, 3);
  const t = entpacke(packe(s));
  assert.deepEqual([t.anlagen, t.baender.map((b) => b.zellen), t.geld], [s.anlagen, s.baender.map((b) => b.zellen), s.geld], 'so kommt es auch wieder');
  // Der Bot findet sich auch mit umgestelltem Ofen und Walzwerk zurecht
  const u = neuesSpiel();
  u.anlagen = { ofen: s.anlagen.ofen, walzwerk: { ...s.anlagen.walzwerk } };
  spieleBis((x) => x.platziert >= 2, { s: u });
});

test('Maschinen: Ofen startet und Walze läuft von allein', () => {
  const s = neuesSpiel();
  s.lager.push({ id: 8, art: 'ruehrmaschine' }, { id: 9, art: 'walzmotor' });
  s.ofen.erz = 2; s.ofen.kohle = 2;
  warte(s, 1);
  assert.equal(s.ofen.schmilzt, 0, 'im Lager arbeitet nichts');
  stelleAllesAuf(s);
  warte(s, 0.1);
  assert.equal(s.ofen.schmilzt, 1);
  s.hand = { art: 'block', menge: 2 };
  mach(s, S.walzwerk, 'auflegen');
  assert.equal(s.hand, null);
  warte(s, 8.2);
  assert.deepEqual([s.walzwerk.bloecke, s.walzwerk.traeger], [0, 2]);
  // Motor weg, solange noch Blöcke auf dem Tisch liegen: dann eben von Hand
  s.walzwerk = { bloecke: 1, traeger: 0, lauf: 0 };
  hebeAuf(s, s.bauten.find((b) => b.art === 'walzmotor'));
  assert.equal(aktionAn(s, S.walzwerk), null, 'beim Hinstellen arbeitet man nicht');
  s.lager.push(s.bau.baute); s.bau = null;
  mach(s, S.walzwerk, 'walzen');
  assert.deepEqual([s.walzwerk.bloecke, s.walzwerk.traeger], [0, 1]);
});

test('Einrasten: Formen stehen genau in einer Linie und im gleichen Abstand, F schaltet es aus', () => {
  const s = neuesSpiel(), stelle = (x, z, dreh = 0) => { s.lager.push({ id: s.naechsteId++, art: 'form', zustand: 'leer', rest: 0 }); beginneBau(s); s.bau.dreh = dreh; const ort = zielOrt(s, x, z); assert.ok(stelleHin(s, ort), `${x} ${z}`); return ort; };
  const f = formen(s)[0];
  // Darunter: dieselbe Spalte wie die erste Form, die von Anfang an dasteht
  const a = stelle(f.x + 0.2, f.z + 1.24);
  assert.deepEqual([a.x, a.linien.length], [f.x, 1]);
  const d = a.z - f.z;
  // Die dritte übernimmt den Abstand der ersten beiden, auch wenn man etwas ungenau zielt
  const b = stelle(f.x - 0.17, a.z + d + 0.24);
  assert.ok(Math.abs(b.x - f.x) < 1e-9 && Math.abs(b.z - a.z - d) < 1e-6, JSON.stringify(b));
  // Daneben: dieselbe Reihe, und die nächste in dieser Spalte passt in Reihe und Spalte
  const c = stelle(f.x + 1.95, a.z - 0.2);
  assert.ok(Math.abs(c.z - a.z) < 1e-6 && c.x > f.x + 1.5);
  // Das geht vor, auch wenn der übliche Abstand näher läge
  const e = stelle(c.x + 0.3, b.z - 0.17);
  assert.ok(Math.abs(e.x - c.x) < 1e-6 && Math.abs(e.z - b.z) < 1e-6);
  assert.equal(e.linien.length, 2, 'eine Linie längs, eine quer');
  // Weit daneben gezielt: steht frei
  s.lager.push({ id: s.naechsteId++, art: 'form', zustand: 'leer', rest: 0 }); beginneBau(s);
  assert.deepEqual(zielOrt(s, 4.52, 2.5).linien, []);
  // Zielt man auf eine andere Form, steht sie nie darin
  assert.equal(zielOrt(s, f.x + 0.05, f.z + 0.05).passt, false);
  assert.equal(kannEinrasten(s), true);
  s.freiBauen = true;
  const frei = zielOrt(s, f.x + 0.21, f.z - 1.22);
  assert.deepEqual([frei.x, frei.z, frei.linien], [-0.7, -2.4, []]);
  assert.equal(entpacke(packe(s)).freiBauen, true, 'die Wahl bleibt gespeichert');
  assert.equal(entpacke(packe(neuesSpiel())).freiBauen, false);
});

test('Hinstellen: nur auf freien Platz, Umstellen behält den Inhalt', () => {
  const s = neuesSpiel(), f = formen(s)[0];
  Object.assign(f, { zustand: 'kuehlt', rest: 6 });
  assert.equal(beginneBau(s), false, 'das Lager ist leer');
  assert.ok(hebeAuf(s, f));
  assert.equal(passt(s, f, S.ofen.x, S.ofen.z, 0), false, 'nicht in den Ofen');
  assert.equal(passt(s, f, SOCKEL[0].x, SOCKEL[0].z, 0), false, 'nicht auf den Sockel');
  assert.equal(passt(s, f, GRENZE.x2, 3, 0), false, 'nicht in den Zaun');
  assert.equal(passt(s, f, s.figur.x, s.figur.z, 0), false, 'nicht auf die eigenen Füße');
  assert.equal(stelleHin(s, { x: S.ofen.x, z: S.ofen.z }), false);
  s.bau.dreh = 1;
  assert.ok(stelleHin(s, zielOrt(s, 4.02, 3.03)));
  assert.deepEqual([f.x, f.z, f.dreh, f.zustand, f.rest], [4, 3, 1, 'kuehlt', 6]);
  assert.deepEqual([alsStation(f).b, alsStation(f).t], [0.7, 1.5]);
  hebeAuf(s, f); brichBauAb(s);
  assert.deepEqual([f.x, f.z, s.bauten.length], [4, 3, 1], 'Abbrechen stellt zurück');
  // Maschinen rasten an ihrer Station ein, aber nicht davor
  s.lager.push({ id: 5, art: 'ruehrmaschine' });
  beginneBau(s);
  assert.equal(zielOrt(s, 5, 4).passt, false, 'fern vom Ofen geht es nicht');
  const ort = zielOrt(s, S.ofen.x - 1.9, S.ofen.z - 0.4);
  assert.ok(ort.passt && ort.x < S.ofen.x);
  assert.equal(passt(s, s.bau.baute, S.ofen.x, S.ofen.z + 1.4, 0), false, 'nicht vor den Ofen');
  brichBauAb(s);
  assert.equal(s.lager.length, 1);
});

test('keine Sackgassen: nach beliebigem Herumprobieren geht es immer weiter', () => {
  let zufall = 7;
  const wuerfel = (n) => { zufall = (zufall * 1103515245 + 12345) % 2147483648; return Math.floor(zufall / 7) % n; };
  for (let runde = 0; runde < 30; runde++) {
    const s = neuesSpiel();
    Object.assign(s, { geld: wuerfel(300), automatik: runde % 2 === 0 });
    for (let i = 0; i < 400; i++) {
      const alle = alleStationen(s);
      schritt(s, 0.1 + wuerfel(20) / 10, alle[wuerfel(alle.length)], { haelt: wuerfel(4) > 0, klick: wuerfel(2) > 0 });
      if (wuerfel(6) === 0) kaufe(s, ANGEBOT[wuerfel(ANGEBOT.length)].id);
      if (wuerfel(9) === 0) {
        if (beginneBand(s, wuerfel(2) > 0)) {
          setzeAnfang(s, s.bandbau.rinne && wuerfel(2) ? bandAnfang(s, ...anlage(s, 'ofen').raus[0].ort) : bandAnfang(s, wuerfel(20) - 9, wuerfel(20) - 14));
          for (let n = wuerfel(4); n >= 0 && s.bandbau?.von; n--) legeBand(s, s.bandbau.von, bandZelle(s, wuerfel(20) - 9, wuerfel(20) - 14, true), wuerfel(2) > 0);
          if (wuerfel(3) === 0) nimmZurueck(s);
          s.bandbau = null;
        }
        if (s.baender.length > 2) { const b = s.baender[wuerfel(s.baender.length)]; hebeBandAuf(s, b, wuerfel(2) * wuerfel(b.zellen.length)); }
      }
      if (wuerfel(8) === 0) { if (s.bau) stelleHin(s, zielOrt(s, wuerfel(20) - 9, wuerfel(20) - 14)) || brichBauAb(s); else if (wuerfel(2)) { beginneBau(s); if (wuerfel(3) === 0) tauscheImLager(s); } else if (wuerfel(3) === 0) { hebeAnlageAuf(s, Object.keys(S)[wuerfel(8)]); if (s.bau) s.bau.dreh = wuerfel(4); } else hebeAuf(s, s.bauten[wuerfel(s.bauten.length || 1)]); }
      if (s.bau && wuerfel(8) === 0) { if (wuerfel(2)) lagereEin(s); else verkaufe(s); }
      s.ereignisse.length = 0;
    }
    brichBauAb(s);
    if (!formen(s).length) stelleAllesAuf(s);
    if (!s.baender.length) s.bauten = s.bauten.filter((b) => b.art !== 'greifarm'); // „Zieh ein Band“ kann der Bot hier nicht befolgen
    if (!s.baender.some((b) => b.rinne)) s.gekauft = s.gekauft.filter((id) => id !== 'rinne'); // und „Leg eine Gießrinne“ auch nicht
    const vorher = s.platziert;
    spieleBis((x) => x.platziert > vorher, { s, maxSekunden: s.spielzeit + 300 });
  }
});

test('Laufen: nie in Hindernisse hinein und nie über den Zaun', () => {
  const s = neuesSpiel(), { figur } = s, alle = alleHindernisse(s);
  for (let i = 0; i < 40000; i++) {
    const w = Math.floor(i / 90) * 2.4;
    laufe(s, Math.sin(w), Math.cos(w), 1 / 30, alle);
    assert.ok(figur.x >= GRENZE.x1 && figur.x <= GRENZE.x2 && figur.z >= GRENZE.z1 && figur.z <= GRENZE.z2);
    for (const o of alle) {
      const innen = o.r ? Math.hypot(figur.x - o.x, figur.z - o.z) < o.r
        : Math.abs(figur.x - o.x) < o.b / 2 && Math.abs(figur.z - o.z) < o.t / 2;
      assert.ok(!innen, `steckt in ${o.name ?? o.schluessel}`);
    }
  }
  Object.assign(figur, START);
  assert.equal(stationHier(s), null, 'am Start ist nichts in Reichweite');
  assert.equal(stationenInReichweite({ x: S.ofen.x, z: S.ofen.z + S.ofen.t / 2 + FIGUR.radius }, alleStationen(s))[0], S.ofen);
});

test('Speichern und Laden: alles bleibt erhalten', () => {
  const s = spieleBis((x) => x.platziert >= 3 && formen(x)[0].zustand === 'kuehlt');
  Object.assign(s, { geld: 500, automatik: true, los: { erz: 0.4, kohle: 0 } });
  for (const id of ['schlag-2', 'form', 'form', 'ofen-2', 'transport-1', 'greifarm']) assert.ok(kaufe(s, id), id);
  stelleSammel(s, AM_TURM, 7);
  beginneBau(s); assert.ok(stelleHin(s, zielOrt(s, 4, 3)));
  s.lager.reverse(); beginneBau(s); assert.ok(stelleHin(s, zielOrt(s, 4, -1.5)));
  assert.ok(zieh(s, [4, -2], [1.1, -4.8])); s.walzwerk.traeger = 9; warte(s, 3.4);
  assert.ok(hebeAnlageAuf(s, 'kohle') && stelleHin(s, zielOrt(s, -7, -6))); s.ereignisse.length = 0;
  beginneBau(s);
  Object.assign(s, { staerke: { stufe: 3, xp: 12 }, parkBis: 0, uebung: { phase: 1 } });
  const t = entpacke(packe(s));
  assert.equal(t.uebung, null, 'mitten im Stemmen geht es nicht weiter');
  for (const k of ['geld', 'platziert', 'spielzeit', 'hand', 'ofen', 'gekauft', 'baender', 'automatik', 'los', 'staerke', 'tempo', 'sprung', 'parkBis', 'anlagen']) assert.deepEqual(t[k], s[k], k);
  assert.deepEqual(t.bauten.map((b) => [b.art, b.x, b.z, b.zustand, b.traeger]), s.bauten.map((b) => [b.art, b.x, b.z, b.zustand, b.traeger]));
  assert.equal(t.bauten.find((b) => b.art === 'sammel').traeger, 7);
  assert.deepEqual([t.bau, t.lager.length, t.arbeit, t.ereignisse], [null, 1, null, []], 'was man gerade hinstellt, kommt ins Lager');
  assert.equal(anzahl(entpacke(packe(t)), 'form'), 3);
  assert.ok(t.baender[0].ware.length, 'auch was gerade auf dem Band fährt');
  assert.equal(new Set([...t.bauten, ...t.lager, ...t.baender].map((b) => b.id)).size, 6);
  assert.ok(t.naechsteId > Math.max(...t.baender.map((b) => b.id)));
});

test('Spielstände bis v0.8.0 laufen weiter: übrige Bandstücke werden zu Geld, der Greifarm bleibt', () => {
  const s = entpacke(JSON.stringify({ version: 4, geld: 12, platziert: 300, automatik: true, gekauft: ['ofen-2', 'walze-2', 'transport-1'], bandstuecke: 7,
    bauten: [{ art: 'form', x: -0.9, z: -1.2 }, { art: 'greifarm', x: 2, z: -2.26 }], lager: [], baender: [{ zellen: [[2, -3], [2, -3.5], [2, -4]], ware: [] }] }));
  assert.deepEqual([s.geld, s.bandstuecke, s.bauten.length, s.baender.length, s.gekauft.length], [19, undefined, 3, 1, 3]);
  assert.deepEqual([anschlussVon(s, s.baender[0]).rein.st.art, laeuftAllein(s).traeger], ['sammel', true], 'der Greifarm steht jetzt am Ausgang, und das Band führt von dort zur Sammelstation, die am Platz des Seilzugs steht');
  assert.equal(entpacke(packe(s)).geld, 19, 'nur einmal');
  assert.equal(preisVon(s, WARE.greifarm), 32, 'der zweite kostet so viel wie bisher');
  const { length } = s.baender[0].zellen;
  assert.ok(hebeBandAuf(s, s.baender[0]) && s.geld === 19 + length);
});

test('Spielstände bis v0.13.0: Maschinen rücken an ihren neuen Platz, Bänder reichen bis zum Eingang, nichts geht verloren', () => {
  const alt = { version: 4, geld: 40, platziert: 700, automatik: true, staerke: { stufe: 5, xp: 0 }, gekauft: ['ofen-2', 'walze-2', 'plan-ruehren', 'plan-walzen', 'transport-1'], lager: [],
    bauten: [{ art: 'form', x: -0.9, z: -1.2 }, { art: 'ruehrmaschine', x: -4.95, z: -1.6 }, { art: 'walzmotor', x: 3.9, z: -1.3 }, { art: 'greifarm', x: 2, z: -2.26 }, { art: 'greifarm', x: 0.5, z: -1.2 }, { art: 'greifarm', x: -5.65, z: 0.62 }],
    baender: [{ zellen: [[2, -3], [2, -3.5], [2, -4], [2, -4.5]], ware: [{ art: 'traeger', ort: 1 }] }, { zellen: [[-5, 0.5], [-4.5, 0.5], [-4, 0.5], [-4, 0]], ware: [] }] };
  const s = entpacke(JSON.stringify(alt));
  assert.deepEqual([s.geld, s.bauten.length, s.lager.length, s.anlagen], [40, 7, 0, {}]);
  for (const b of s.bauten.filter((x) => BAUARTEN[x.art].an)) {
    const st = S[BAUARTEN[b.art].an], [x, z] = BAUARTEN[b.art].plaetze[b.nr];
    assert.ok(gleich([b.x, b.z], [st.x + x, st.z + z]), b.art);
  }
  const allein = laeuftAllein(s);
  assert.ok(allein.traeger && allein.erz && allein.formen.size === 1, 'alles läuft weiter von allein');
  for (const b of s.baender) assert.ok(anschlussVon(s, b).rein);
  const t = entpacke(packe(s));
  assert.deepEqual([t.bauten.map((b) => [b.art, b.x, b.z]), t.baender.map((b) => b.zellen), t.geld], [s.bauten.map((b) => [b.art, b.x, b.z]), s.baender.map((b) => b.zellen), 40], 'nur einmal');
});

test('kaputte Plätze im Spielstand: Dann steht die Anlage wieder am Anfangsplatz', () => {
  const lies = (a) => entpacke(JSON.stringify({ ...JSON.parse(packe(neuesSpiel())), anlagen: a })).anlagen;
  for (const a of [null, [], 7, 'x', { ofen: 3 }, { ofen: { x: 'a', z: 1, dreh: 0 } }, { ofen: { x: 1, z: 1, dreh: 9 } }, { ofen: { x: 99, z: 1, dreh: 0 } }, { gibtsnicht: { x: 1, z: 1, dreh: 0 } }, { ofen: { x: 2.75, z: -1.5, dreh: 0 } }]) assert.deepEqual(lies(a), {}, JSON.stringify(a));
  assert.deepEqual(lies({ ofen: { x: 1.25, z: 2.75, dreh: 1 } }), { ofen: { x: 1.25, z: 2.75, dreh: 1 } });
});

test('Tragen: das Spiel sagt, dass mehr als ein Block geht und wann der Tisch voll ist', () => {
  const s = stark(neuesSpiel(), 16), f = formen(s)[0];
  Object.assign(f, { zustand: 'fertig' });
  assert.equal(aktionAn(s, form(s, 0)).text, 'Block herausnehmen');
  s.hand = { art: 'block', menge: 1 };
  assert.equal(aktionAn(s, form(s, 0)).text, 'Noch einen Block dazunehmen');
  s.hand.menge = 16;
  assert.deepEqual([aktionAn(s, form(s, 0)), hinweisAn(s, form(s, 0))], [null, 'Mehr als 16 Blöcke kannst du nicht tragen']);
  s.staerke.stufe = 8; s.hand.menge = 8;
  assert.equal(hinweisAn(s, form(s, 0)), 'Mehr als 8 Blöcke kannst du nicht tragen. Training macht dich stärker');
  s.hand = null;
  Object.assign(s.walzwerk, { bloecke: 0, traeger: 1 });
  assert.equal(aktionAn(s, S.walzwerk).text, 'Träger nehmen');
  s.walzwerk.bloecke = 1;
  assert.equal(aktionAn(s, S.walzwerk).text, 'Träger nehmen (Tisch voll: 1 von 1)');
});

test('Pfeile am Boden: Eingang und Ausgang stimmen, sind frei und zeigen richtig herum', () => {
  const s = mitArm(4, -1.5);
  stelleSammel(s);
  assert.deepEqual(anschluesse(s), [], 'nur beim Bauen');
  beginneBand(s);
  assert.deepEqual(anschluesse(s).map((a) => a.text), ['Band hier anfangen']);
  assert.ok(armBei(s, [anschluesse(s)[0].x, anschluesse(s)[0].z]));
  s.bandbau.von = [4, -2];
  const [ziel] = anschluesse(s);
  assert.deepEqual([anschluesse(s).length, ziel.text], [1, 'Träger hinein'], 'der Arm nimmt Träger, also nur die Sammelstation');
  assert.ok((AM_TURM[0] - ziel.x) * ziel.dx + (AM_TURM[1] - ziel.z) * ziel.dz > 0, 'zeigt zur Sammelstation');
  s.bandbau.von = [6, 4];
  assert.deepEqual(anschluesse(s).map((a) => a.text), ['Erz und Kohle hinein', 'Erz und Kohle hinein', 'Blöcke hinein', 'Träger hinein'], 'der Ofen hat zwei Öffnungen');
  s.bandbau = null;
  const leer = mitBand();
  leer.lager.push({ id: 77, art: 'greifarm' }); beginneBau(leer);
  assert.deepEqual(anschluesse(leer).filter((a) => !a.rein).map((a) => a.text), ['Erz heraus', 'Kohle heraus', 'Träger heraus', 'Blöcke heraus']);
  for (const a of anschluesse(leer)) assert.ok(zelleFrei(leer, a.x, a.z), a.text);
  assert.equal(bauText(leer, zielOrt(leer, -0.9, -0.3)), 'Hier hinstellen (nimmt Blöcke)');
  assert.equal(bauText(leer, zielOrt(leer, 4, -1.5)), 'Hier hinstellen (nimmt Träger)');
  assert.equal(bauText(leer, zielOrt(leer, -3.4, 0)), 'Für flüssiges Eisen brauchst du die Gießrinne (Upgrades)');
  assert.equal(bauText(leer, zielOrt(leer, 6, 4)), 'Hier gibt es nichts zu holen');
});

test('Tafeln am Boden: zeigen dauerhaft jeden freien Eingang und Ausgang, auch nach dem Umstellen', () => {
  assert.deepEqual(tafeln(neuesSpiel()), [], 'erst wenn es Förderbänder gibt');
  const s = mitBand();
  s.bauten = [];
  assert.deepEqual(tafeln(s).map((t) => t.rein), [true, true, true, false], 'zwei am Ofen, zwei am Walzwerk');
  assert.ok(zieh(s, [0.5, 1], [S.walzwerk.x, S.walzwerk.z]));
  assert.deepEqual(tafeln(s).map((t) => t.rein), [true, true, false], 'liegt dort ein Band, braucht es keine Tafel');
  hebeBandAuf(s, s.baender[0]);
  hebeAnlageAuf(s, 'walzwerk'); dreheBau(s);
  const ort = zielOrt(s, 3, 3), pfeile = anschluesse(s, ort);
  assert.deepEqual(pfeile.map((p) => p.text), ['Blöcke hinein', 'Träger heraus'], 'beim Umstellen sieht man vorher, wo Eingang und Ausgang hinkommen');
  assert.ok(stelleHin(s, ort));
  const [e] = anlage(s, 'walzwerk').rein;
  assert.ok(tafeln(s).some((t) => t.rein && gleich([t.x, t.z], e.zelle) && t.dx === -e.n[0] && t.dz === -e.n[1]));
  assert.ok(pfeile.some((p) => p.rein && gleich([p.x, p.z], e.zelle)));
});

test('Spielstände von vor v0.5.0 beginnen von vorn', () => {
  for (const version of [1, 2, 3]) assert.equal(entpacke(JSON.stringify({ version, geld: 31, platziert: 31, bauten: [{ art: 'form', x: -0.9, z: -1.2 }] })), null);
});

test('kaputte Spielstände bringen das Spiel nicht zum Absturz', () => {
  for (const text of ['', 'null', '[]', '{}', '{"version":99}', 'kein json', null]) assert.equal(entpacke(text), null);
  const s = entpacke('{"version":4,"geld":-5,"platziert":99999,"los":{"erz":7,"kohle":"x"},"gekauft":["schlag-2","quatsch","schlag-2","form","__proto__"],"bauten":[{"art":"rakete"},{"art":"form","x":"a"}],"hand":{"art":"gold"},"figur":{"x":"a","z":1e9}}');
  assert.deepEqual([s.geld, s.platziert, s.gekauft, s.hand, s.figur.z], [0, TURMTEILE.length, ['schlag-2'], null, GRENZE.z2]);
  assert.deepEqual([s.los, s.automatik], [{ erz: 0.999, kohle: 0 }, false]);
  assert.deepEqual([s.bauten.length, s.lager.length], [0, 1], 'eine Form ohne Platz landet im Lager');
  assert.match(naechsterSchritt({ ...s, platziert: 0, ofen: { erz: 9, kohle: 9, fluessig: 1, schmilzt: 0, rest: 0 } }).text, /Stell deine Form auf/);
  const b = entpacke('{"version":4,"baender":[{"zellen":[[0,3],[0.5,3]],"ware":[{"art":"gold","ort":1},{"art":"erz","ort":"x"},{"art":"erz","ort":99}]},{"zellen":[[0,3],[2,3]]},{"zellen":[[0.3,3],[0.8,3]]},{"zellen":"nein"},null],"bandstuecke":-4}');
  assert.deepEqual([b.baender.length, b.baender[0].ware, b.geld], [1, [{ art: 'erz', ort: 1 }], 0]);
  assert.equal(entpacke('{"version":4}').bauten.length, 1);
});

test('Bauabschnitte: lückenlos vom ersten bis zum letzten Teil, die Prämien werden nie kleiner', () => {
  const einer = ABSCHNITTE.filter((a) => !a.pfeiler), von = (p) => ABSCHNITTE.filter((a) => a.pfeiler === p), gleich = einer.slice(0, -1);
  assert.equal(einer.length, GELD.praemien.length, 'jeder Abschnitt hat eine Prämie');
  assert.equal(einer.at(-1).name, 'Fahnenmast', 'den gibt es nur einmal');
  assert.equal(new Set(einer.map((a) => a.name)).size, einer.length, 'jeder hat einen eigenen Namen');
  for (const p of [1, 2, 3]) assert.deepEqual(von(p).map((a) => [a.nr, a.davor, a.voll, a.bis - a.von, a.praemie]), gleich.map((a) => [a.nr, a.davor, a.voll, a.bis - a.von, a.praemie]), 'jeder Pfeiler bringt genauso viel');
  assert.deepEqual(von(1).map((a) => a.name), gleich.map((a) => a.name));
  // Hinten sind vorn und hinten vertauscht. Der Name stimmt mit dem überein, was man sieht
  assert.deepEqual([1, 2, 6].map((i) => [einer[i].name, von(3)[i].name]), [['Vordere Eckstiele', 'Hintere Eckstiele'], ['Hintere Eckstiele', 'Vordere Eckstiele'], ['Erste Kreuze, vorn', 'Erste Kreuze, hinten']]);
  const mitteZ = (a) => TURMTEILE.slice(a.von, a.bis).reduce((summe, t) => summe + t.von[2], 0) / (a.bis - a.von);
  for (const p of [0, 1, 2, 3]) for (const [v, h] of [['Vordere Eckstiele', 'Hintere Eckstiele'], ['Erste Kreuze, vorn', 'Erste Kreuze, hinten'], ['Zweite Kreuze, vorn', 'Zweite Kreuze, hinten']]) assert.ok(mitteZ(von(p).find((a) => a.name === v)) > mitteZ(von(p).find((a) => a.name === h)), `${v} an Pfeiler ${p + 1}`);
  ABSCHNITTE.forEach((a, i) => {
    assert.equal(a.von, i ? ABSCHNITTE[i - 1].bis : 0);
    assert.ok(a.bis - a.von >= 16, a.name);
    assert.equal(a.bis - a.von, a.voll - a.davor);
    // Mit jedem Schritt fängt es wieder kleiner an: Die Abschnitte an der Etage sind kürzer
    if (a.nr > 1 && !BAUSCHRITTE.some((x) => x.davor === a.davor)) assert.ok(a.praemie >= ABSCHNITTE[i - 1].praemie, a.name);
  });
  assert.equal(ABSCHNITTE.at(-1).bis, TURMTEILE.length);
  // Die erste Prämie reicht für das nächste Werkzeug und noch etwas dazu
  assert.ok(ABSCHNITTE[0].praemie >= WARE['schlag-3'].preis + WARE['trag-2'].preis);
  // Ab 112 Trägern reicht jede bis zum Automatisieren für zwei Käufe (der Reihe nach das Günstigste)
  for (const x of BAUSCHRITTE) { const jeTeil = einer.filter((a) => a.davor >= x.davor && a.voll <= x.davor + x.je).reduce((n, a) => n + a.praemie, 0) / x.je; assert.ok(jeTeil > 1.9 && jeTeil < 2.1, `jeder Schritt bringt gleich viel je Träger: ${jeTeil}`); }
  for (const a of ABSCHNITTE.filter((x) => x.bis >= 112 && x.bis <= 208)) assert.ok(a.praemie >= WARE['walze-3'].preis + WARE['trag-4'].preis, a.name);
});

test('Prämie: genau einmal, sobald der Abschnitt fertig ist, auch wenn man darüber hinaus abgibt', () => {
  const s = neuesSpiel(), [a, b] = ABSCHNITTE;
  s.platziert = a.bis - 2;
  assert.equal(abschnittVon(s), a);
  baueHoch(s, 1);
  assert.equal(s.geld, 1, 'vorher gibt es nur das Geld für den Träger');
  baueHoch(s, 5);
  assert.equal(s.geld, 6 + a.praemie);
  assert.equal(abschnittVon(s), b);
  assert.deepEqual(s.ereignisse.filter((x) => x.typ === 'abschnitt').map((x) => x.abschnitt.nr), [1]);
  // Speichern und Laden zahlt nichts noch einmal aus
  const neu = entpacke(packe(s));
  baueHoch(neu, 1);
  assert.equal(neu.geld, 7 + a.praemie);
  // Alles auf einmal: jede Prämie an allen Pfeilern, danach keine mehr
  // Am Schaft geht es nur mit der Hebebühne weiter, sie steht hier immer gleich richtig
  const alles = Object.assign(neuesSpiel(), { gekauft: ['aufzug'] }); alles.aufzug.buehne = 1e3;
  baueHoch(alles, 1e6);
  assert.equal(alles.geld, TURMTEILE.length + 4 * GELD.praemien.slice(0, -1).reduce((x, y) => x + y) + GELD.praemien.at(-1), 'den Fahnenmast gibt es nur einmal');
  assert.deepEqual(alles.ereignisse.filter((x) => x.typ === 'pfeiler-fertig').map((x) => x.pfeiler), [0, 1, 2, 3]);
  assert.equal(abschnittVon(alles), null);
  baueHoch(alles, 5);
  assert.equal(alles.platziert, TURMTEILE.length);
});

test('Bauplan: je Pfeiler 1.500 Teile, 250 für die Etage, 1.000 bis zur zweiten, 102 für die, 1.500 je Ecke im Schaft und 150 an der Spitze, dazu der Fahnenmast, jedes hat eine Länge, keins doppelt, alles hängt zusammen', () => {
  assert.deepEqual([JE_PFEILER, GANZ, TURMTEILE.length], [1500, [4532, 4502, 4502, 4502], 18038]);
  const schon = new Set();
  let hoechstes = 0;
  for (const [nr, t] of TURMTEILE.entries()) {
    if (nr < 4 * JE_PFEILER && nr % JE_PFEILER === 0) hoechstes = 0; // jeder fängt wieder unten an
    if (nr === BAUSCHRITTE[2].ab + pfeilerVon(nr) * BAUSCHRITTE[2].je) hoechstes = ETAGE.y; // und über der Etage noch einmal
    if (nr === BAUSCHRITTE[4].ab + pfeilerVon(nr) * BAUSCHRITTE[4].je) hoechstes = SCHAFT.y(0); // genauso im Schaft
    if (nr >= BAUSCHRITTE[5].ab) hoechstes = Math.max(hoechstes, SCHAFT.y(22) - 1); // und an der Spitze
    const l = Math.hypot(...t.bis.map((w, i) => w - t.von[i]));
    assert.ok(nr < SCHAFT_TEILE ? l > 0.3 && l < 2.2 : l > 0.13 && l < 2.5, `Länge ${l}`); // im Schaft sind es fertige Stücke mit kurzen Stegen darin
    assert.ok(Math.min(t.von[1], t.bis[1]) >= SOCKEL_HOEHE - 0.2);
    const k = [t.von, t.bis].map((p) => p.map((w) => w.toFixed(3)).join()).sort().join('|');
    assert.ok(!schon.has(k), `doppelt: ${k}`);
    schon.add(k);
    // Gebaut wird von unten nach oben: kein Teil schwebt weit über dem, was schon steht
    assert.ok(Math.min(t.von[1], t.bis[1]) <= hoechstes + SOCKEL_HOEHE + 0.05, 'schwebt');
    hoechstes = Math.max(hoechstes, t.von[1], t.bis[1]);
  }
});

// ---------- Auf den Turm ----------

const DT = 1 / 60;
// Läuft geradeaus auf (x, z) zu, bis man dort ist oder die Zeit um ist. springt: gleich am Anfang abspringen
function geh(s, x, z, { sek = 20, springt = false, bis = 0.05 } = {}) {
  const f = s.figur;
  for (let i = 0; i < sek / DT; i++) {
    const dx = x - f.x, dz = z - f.z;
    if (Math.hypot(dx, dz) < bis && !f.luft) return true;
    laufe(s, dx, dz, DT, alleHindernisse(s), springt && i === 0);
  }
  return Math.hypot(x - f.x, z - f.z) < bis;
}
const stehStill = (s, sek = 4) => { for (let i = 0; i < sek / DT; i++) laufe(s, 0, 0, DT, alleHindernisse(s)); };
const amTurm = (platziert, x, z, y = 0) => { const s = neuesSpiel(); s.platziert = platziert; Object.assign(s.figur, { x, z, y }); return s; };
// Lässt einen aus dieser Höhe fallen und gibt die Meldung vom Aufkommen zurück
function falle(x, z, hoehe, platziert = 0) {
  const s = amTurm(platziert, x, z, hoehe);
  s.hand = { art: 'traeger', menge: 2 };
  s.figur.luft = { vy: 0, ab: hoehe };
  for (let i = 0; i < 600 && s.figur.luft; i++) laufe(s, 0, 0, DT, alleHindernisse(s));
  return { s, e: s.ereignisse.find((x_) => x_.typ === 'gelandet') };
}

test('Träger einsetzen: Den Strang wählt man frei, an jedem geht es der Reihe nach', () => {
  const s = neuesSpiel();
  s.hand = { art: 'traeger', menge: 3 };
  assert.deepEqual([...naechsteTeile(s).values()], [0, 4, 8, 12], 'an jedem der vier Füße kann man anfangen');
  // Am dritten Fuß stehen und nur ungefähr hinschauen
  const [x, y, z] = TURMTEILE[9].von;
  Object.assign(s.figur, { x: x + 1.6, z });
  const blick = { x: x + 1.6, y: 0.84, z, rx: -1, ry: (y - 0.84) / 1.6 + 0.25, rz: 0.2 }, l = Math.hypot(blick.rx, blick.ry, blick.rz);
  for (const k of ['rx', 'ry', 'rz']) blick[k] /= l;
  const da = turmstelle(s, blick);
  assert.equal(da.teil, 8);
  mach(s, da, 'einsetzen');
  assert.deepEqual([s.gesetzt, s.platziert, s.geld, s.hand.menge], [[8], 1, 1, 2]);
  assert.deepEqual([istGesetzt(s, 8), istGesetzt(s, 0), offeneTeile(s).length, naechsteTeile(s).get(TURMTEILE[8].strang)], [true, false, 15, 9]);
  assert.equal(setzeEin(s, 8), false, 'dieselbe Stelle geht nicht zweimal');
  // Zu weit weg oder weggeschaut: Es passiert nichts
  Object.assign(s.figur, START);
  assert.equal(turmstelle(s, { ...blick, rx: -blick.rx, rz: -blick.rz })?.teil ?? null, null);
  // Der Spielstand weiß, welche Teile schon sitzen
  const neu = entpacke(packe(s));
  assert.deepEqual([neu.gesetzt, neu.platziert], [[8], 1]);
  const alt = JSON.parse(packe(s)); delete alt.gesetzt; delete alt.figur.y; alt.platziert = 100;
  const geladen = entpacke(JSON.stringify(alt));
  assert.deepEqual([geladen.platziert, istGesetzt(geladen, 99), istGesetzt(geladen, 100)], [100, true, false], 'ältere Spielstände laufen weiter');
});

test('Im Akkord: Wer hält, setzt einen Träger nach dem anderen ein, aber erst nach dem Kauf', () => {
  const halte = (s, sek, klick = true) => { for (let i = 0; i < Math.round(sek * 50); i++) schritt(s, 0.02, turmstelle(s), { haelt: true, klick: klick && !i }); };
  const neu = (gekauft) => { const s = Object.assign(neuesSpiel(), { gekauft, hand: { art: 'traeger', menge: 6 } }), [x, , z] = TURMTEILE[9].von; Object.assign(s.figur, { x: x + 1, z }); return s; };
  const ohne = neu([]);
  halte(ohne, 5);
  assert.deepEqual([ohne.platziert, ohne.hand.menge], [1, 5], 'ohne den Kauf braucht jeder Träger einen Klick');
  const s = neu(['akkord']);
  halte(s, 0.3);
  assert.equal(s.platziert, 1, 'ein kurzer Druck setzt nur einen ein');
  halte(s, 2, false);
  assert.deepEqual([s.platziert, s.hand.menge], [4, 2], 'dann geht es von selbst weiter, so weit man reicht');
  s.figur.x += TURMTEILE[13].von[0] - TURMTEILE[9].von[0]; s.figur.z += TURMTEILE[13].von[2] - TURMTEILE[9].von[2];
  halte(s, 1, false);
  assert.deepEqual([s.platziert, s.hand], [6, null], 'am nächsten Fuß geht es weiter, ohne loszulassen, bis die Hände leer sind');
  assert.equal(s.ereignisse.filter((e) => e.id === 'einsetzen').length, 6);
  // Nimmt man Träger und hält die Taste dabei etwas zu lang, sitzt noch keiner am Turm
  const lager = { id: 9, art: 'sammel', x: s.figur.x, z: s.figur.z, dreh: 0, traeger: 5 };
  s.bauten.push(lager); s.staerke.stufe = 5;
  mach(s, alsStation(lager), 'lager-nehmen');
  halte(s, 0.3, false);
  assert.deepEqual([s.platziert, s.hand.menge], [6, 5]);
  // Kaufen kann man es, sobald der erste Pfeiler steht
  const k = Object.assign(neuesSpiel(), { automatik: true, geld: 600, platziert: JE_PFEILER - 1 });
  assert.equal(lageVon(k, WARE.akkord), 'gesperrt');
  k.platziert++;
  assert.ok(kaufe(k, 'akkord'));
  assert.deepEqual([k.geld, koennen(k).akkord], [100, 5]);
  assert.deepEqual(entpacke(packe(k)).gekauft, ['akkord']);
});

test('jedes Teil ist erreichbar: bis zur ersten Treppe vom Boden, danach von einem Steg, der schon steht', () => {
  const s = neuesSpiel();
  s.hand = { art: 'traeger', menge: 1 };
  for (let n = 0; n < SCHAFT_TEILE; n++) { // den Schaft darüber prüft schaft.test.js
    const z = zielAmTurm(s);
    assert.ok(z, `Teil ${n}: kein Platz`);
    if (n < 4 * JE_PFEILER && n % JE_PFEILER < GERUEST[1].ab) assert.equal(z.ebene, 0, `Teil ${n} vom Boden aus`);
    assert.ok(!z.ebene || stehtEbene(s, z.ebene));
    Object.assign(s.figur, { x: z.x, z: z.z, y: GERUEST[z.ebene].y });
    assert.ok(erreicht(s.figur, z.teil), `Teil ${z.teil} von Ebene ${z.ebene}`);
    setzeEin(s, z.teil);
  }
  assert.equal(s.platziert, SCHAFT_TEILE);
});

test('Springen: auf eine Form hinauf und darüber hinweg, schon ganz am Anfang. Laufen allein reicht nicht', () => {
  for (const dreh of [0, 1]) {
    const s = neuesSpiel(), f = { id: 50, art: 'form', x: 3, z: 3, dreh, zustand: 'leer', rest: 0 }, halb = dreh ? 0.75 : 0.35;
    s.bauten = [f]; s.umbau++;
    const alle = alleHindernisse(s), vor = () => Object.assign(s.figur, { x: 3, y: 0, z: 3 + halb + 0.7 }), geh = (n, springt) => { let hoch = 0; for (let i = 0; i < n; i++) { laufe(s, 0, -1, DT, alle, springt && i === 0); hoch = Math.max(hoch, s.figur.y); } return hoch; };
    vor();
    assert.equal(geh(60, false), 0);
    assert.ok(s.figur.z > 3 + halb, 'zu Fuß bleibt man davor stehen');
    vor();
    assert.ok(geh(90, true) < 0.9);
    assert.ok(s.figur.z < 3 - halb - 0.3 && !s.figur.luft && s.figur.y === 0, 'mit einem Sprung ist man drüben');
    // Man kann auch darauf stehen bleiben und einfach wieder hinunterlaufen
    vor();
    for (let i = 0; i < 90 && s.figur.z > 3.1; i++) laufe(s, 0, -1, DT, alle, i === 0);
    stehStill(s, 1);
    assert.deepEqual([s.figur.y, !!s.figur.luft], [0.3, false], 'man steht auf der Form');
    for (let i = 0; i < 60; i++) { laufe(s, 1, 0, DT, alle); assert.ok(s.figur.y === 0 || s.figur.y <= 0.3 + 1e-9); }
    stehStill(s, 1);
    assert.equal(s.figur.y, 0);
    // Auch von hier oben kann man arbeiten
    Object.assign(s.figur, { x: 3, y: 0.3, z: 3 }); f.zustand = 'fertig';
    assert.equal(stationHier(s)?.schluessel, 'baute-50');
  }
});

test('Springen: ein kleiner Hüpfer, in der Luft kein zweiter, Seil und Steinsockel schafft man', () => {
  const s = neuesSpiel(), hindernisse = alleHindernisse(s);
  let hoch = 0;
  laufe(s, 0, 0, DT, hindernisse, true);
  assert.ok(s.figur.luft && s.ereignisse.some((e) => e.typ === 'gesprungen'));
  for (let i = 0; i < 200 && s.figur.luft; i++) { laufe(s, 0, 0, DT, hindernisse, true); hoch = Math.max(hoch, s.figur.y); }
  assert.ok(Math.abs(hoch - SPRUNG.hoch[0]) < 0.03, `Sprunghöhe ${hoch}`);
  assert.equal(s.ereignisse.filter((e) => e.typ === 'gesprungen').length, 1);
  assert.equal(s.liegt, 0, 'davon fällt man nicht hin');
  // Auf den Steinsockel kommt man nur springend
  const { x, z } = SOCKEL[0], davor = z + 1.4;
  const zuFuss = amTurm(0, x, davor);
  geh(zuFuss, x, z, { sek: 2 });
  assert.equal(zuFuss.figur.y, 0);
  const springend = amTurm(0, x, davor);
  geh(springend, x, z + 0.55, { sek: 3, springt: true, bis: 0.15 });
  assert.ok(springend.figur.y >= 0.3, `steht auf ${springend.figur.y}`);
  // Vom Sockel aus reicht man höher. So kommt man vor der ersten Treppe an das dritte Stück
  assert.ok(springend.figur.y + REICHT.hoch > GERUEST[1].y);
});

test('Treppe und Steg: hinauf bis ganz oben, das Seil hält beim Laufen, springend kommt man darüber', () => {
  assert.equal(GERUEST[1].ab, 112);
  assert.equal(stehtEbene(amTurm(111, 0, 0), 1), false);
  assert.ok(stehtEbene(amTurm(112, 0, 0), 1));
  // Jede Treppe zu Fuß hinauf
  for (const { nr, pfeiler, stufe, unter, ueber, treppe: { fuss, kopf } } of GERUEST.slice(1).filter((e) => !e.schwebt)) {
    const s = amTurm(TURMTEILE.length, ...fuss, GERUEST[unter].y);
    assert.ok(geh(s, ...kopf), `Treppe ${nr}`);
    assert.ok(Math.abs(s.figur.y - GERUEST[nr].y) < 0.01, `Ebene ${nr}: ${s.figur.y}`);
    assert.deepEqual(ebeneVon(s), { nr, ueber, treppe: false });
    assert.equal(ueber, ebeneNr(pfeiler, stufe + 1));
    // und wieder hinunter
    assert.ok(geh(s, ...fuss), `Treppe ${nr} hinunter`);
    assert.ok(Math.abs(s.figur.y - GERUEST[unter].y) < 0.01);
  }
  // Rechts am Rand entlang gibt es keine Lücke
  const e = GERUEST[1], z = (e.aussen.z1 + e.aussen.z2) / 2, start = [e.aussen.x2 - 0.5, z];
  const s = amTurm(120, ...start, e.y);
  geh(s, e.aussen.x2 + 2, z, { sek: 2 });
  assert.ok(s.figur.x < e.aussen.x2 && s.figur.y === e.y, 'das Seil hält auf');
  Object.assign(s.figur, { x: start[0], z: start[1] });
  geh(s, e.aussen.x2 + 2, z, { sek: 3, springt: true, bis: 0.3 });
  assert.equal(s.figur.y, 0, 'hinübergesprungen und unten gelandet');
});

test('Sturz: bis zu einer Ebene nichts, darüber rappelt man sich auf, die Träger behält man', () => {
  assert.equal(falle(3, 3, GERUEST[1].y).e.liegt, 0, 'eine Ebene tief');
  const zwei = falle(3, 3, GERUEST[2].y), ganz = falle(3, 3, GERUEST[8].y);
  assert.ok(zwei.e.liegt >= STURZ.kurz && zwei.e.liegt < 2);
  assert.equal(ganz.e.liegt, STURZ.lang);
  assert.deepEqual(ganz.s.hand, { art: 'traeger', menge: 2 });
  // Solange man liegt, geht nichts. Danach geht es weiter
  const { s } = zwei, { x } = s.figur;
  geh(s, x + 5, 3, { sek: 0.5 });
  assert.equal(s.figur.x, x);
  assert.equal(schritt(s, 0.02, S.erz, { klick: true }), false);
  geh(s, x + 5, 3, { sek: 3 });
  assert.ok(s.figur.x > x + 1);
  // Im Heu landet man weich, auch von ganz oben
  for (const [i, h] of HEUHAUFEN.entries()) { const { e } = falle(h.x, h.z, 18, Math.min(2, Math.floor(i / 3)) * JE_PFEILER); assert.deepEqual([e.heu, e.liegt], [true, 0]); }
  // Auf einem Steg, einem Träger und dem Steinsockel bleibt man stehen
  const steg = GERUEST[1], auf = falle(steg.aussen.x2 - 0.4, -12, steg.y + 2, 120);
  assert.equal(auf.s.figur.y, steg.y);
  const quer = TURMTEILE.findIndex((t) => t.von[1] === t.bis[1] && t.von[1] > 1.4 && Math.hypot(t.bis[0] - t.von[0], t.bis[2] - t.von[2]) > 0.5), t = TURMTEILE[quer], m = t.von.map((w, i) => (w + t.bis[i]) / 2);
  assert.ok(grund(amTurm(quer + 1, m[0], m[2]), m[0], m[2], m[1] + 0.3).y > m[1] - 0.1, 'auf einem Querträger kann man stehen');
});

test('Abkürzung: Über die Bretter springt man bis auf den ersten Steg, das hohe Brett schafft man noch nicht', () => {
  const s = amTurm(120, ...((b) => [(b.x1 + b.x2) / 2, (b.z1 + b.z2) / 2])(GERUEST[1].bretter[0]), GERUEST[1].bretter[0].y);
  for (const b of GERUEST[1].bretter.slice(1)) {
    geh(s, (b.x1 + b.x2) / 2, (b.z1 + b.z2) / 2, { sek: 2, springt: true, bis: 0.12 });
    assert.ok(Math.abs(s.figur.y - b.y) < 0.01, `Brett auf ${b.y}: ${s.figur.y}`);
  }
  geh(s, s.figur.x + 0.3, GERUEST[1].aussen.z2 - 0.4, { sek: 2, springt: true, bis: 0.12 });
  assert.equal(s.figur.y, GERUEST[1].y);
  for (const e of GERUEST) for (const b of e.bretter) {
    const sprung = b.y - GERUEST[e.unter].y;
    if (b.schwer) assert.ok(sprung > SPRUNG.hoch[0] + FIGUR.stufe && sprung < SPRUNG.hoch.at(-1) + FIGUR.stufe, 'dafür braucht man mehr Sprungkraft');
  }
});

test('Spielstand: Man steht wieder dort, wo man war, auch oben. Gibt es den Steg nicht, steht man unten', () => {
  const [x, z] = GERUEST[2].treppe.kopf, s = amTurm(300, x, z, GERUEST[2].y);
  assert.ok(Math.abs(entpacke(packe(s)).figur.y - GERUEST[2].y) < 0.01);
  const alt = JSON.parse(packe(s)); alt.platziert = 10; alt.gesetzt = [];
  assert.equal(entpacke(JSON.stringify(alt)).figur.y, 0);
  s.liegt = 2;
  assert.equal(entpacke(packe(s)).liegt, 0);
});
