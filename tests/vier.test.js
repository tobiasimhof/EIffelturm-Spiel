// Die letzten zwei Pfeiler: Beide gehen zugleich auf, und jeder hat seinen eigenen Stand

import test from 'node:test';
import assert from 'node:assert/strict';
import { laufenLassen, naechsterSchritt, neuesSpiel } from '../src/regeln/spiel.js';
import { beginneBau, hebeAnlageAuf, stelleHin, warumNicht, zielOrtOben } from '../src/regeln/bauen.js';
import { stelleAmSteg } from '../src/regeln/aufhaengen.js';
import { grenzeVon, kaufe, lageVon } from '../src/regeln/ausbau.js';
import { jeMinute } from '../src/regeln/monteur.js';
import { schiebeHeraus } from '../src/regeln/bewegung.js';
import { ebeneVon, stehtEbene } from '../src/regeln/klettern.js';
import { bandWeg, legeBand } from '../src/regeln/transport.js';
import { verbindung } from '../src/regeln/kran.js';
import { turmstelle, zielAmTurm } from '../src/regeln/einsetzen.js';
import { entpacke, packe } from '../src/regeln/speichern.js';
import { abschnittVon, alleOffen, bauplatz, fertig, fertigeAbschnitte, gebautBis, imBau, istGesetzt, jePfeiler, naechsteTeile, offeneTeile, pfeilerFertig, pfeilerHier, setzeEin } from '../src/regeln/turmbau.js';
import { spieleBis } from './bot.js';
import { WARE } from '../src/daten/angebot.js';
import { GRENZE_ALLE, GRENZE_ZWEI, PFEILER, TURM_MITTE, amPfeiler, pfeilerBei, spiegle, spiegleZ } from '../src/daten/baustelle.js';
import { EBENEN, GERUEST, HEUHAUFEN } from '../src/daten/geruest.js';
import { ABSCHNITTE, JE_PFEILER, TURMTEILE, pfeilerVon } from '../src/daten/turm.js';

const VORN = 2 * JE_PFEILER; // die ersten zwei stehen
// So viele Träger sitzen an Pfeiler 3 und 4
const spiel = (drei = 0, vier = 0, mehr = {}) => Object.assign(neuesSpiel(), { platziert: VORN + drei + vier, jePfeiler: [JE_PFEILER, JE_PFEILER, drei, vier], automatik: true, gekauft: ['transport-1', 'plan-kran'], geld: 5000, ...mehr });
const geheZu = (s, x, z, y = 0) => Object.assign(s.figur, { x, z, y });
const DREI = amPfeiler(2, PFEILER.x - 1.5, PFEILER.z + 4.8), VIER = amPfeiler(3, PFEILER.x - 1.5, PFEILER.z + 4.8); // davor, an einem Fuß
let id = 100;
function stelle(s, art, ort, mehr = {}) {
  s.lager.unshift({ id: ++id, art, ...mehr });
  assert.ok(beginneBau(s));
  assert.equal(warumNicht(s, s.bau.baute, ort.x, ort.z, ort.dreh ?? 0, ort.ebene), null, `${art} ${JSON.stringify(ort)}`);
  assert.ok(stelleHin(s, ort));
  return s.bauten.at(-1);
}

test('Mit dem letzten Träger am zweiten Pfeiler geht hinten alles auf, und an beiden Pfeilern sind Stellen frei', () => {
  const s = Object.assign(neuesSpiel(), { platziert: VORN - 1, automatik: true }), weit = () => { const f = { x: 18, z: -90 }; schiebeHeraus(f, [], bauplatz(s)); return f.z; };
  assert.deepEqual([alleOffen(s), bauplatz(s), imBau(s)], [false, GRENZE_ZWEI, [1]]);
  assert.ok(weit() >= GRENZE_ZWEI.z1);
  setzeEin(s, offeneTeile(s)[0]);
  assert.deepEqual(s.ereignisse.filter((e) => e.typ === 'pfeiler-fertig').map((e) => e.pfeiler), [1]);
  assert.deepEqual([alleOffen(s), bauplatz(s), imBau(s), pfeilerFertig(s), fertig(s)], [true, GRENZE_ALLE, [2, 3], 2, false]);
  // Genau die acht Füße der beiden hinteren sind dran, und kein Strang ist doppelt
  assert.deepEqual([offeneTeile(s).length, offeneTeile(s, 2).length, offeneTeile(s, 3).length, naechsteTeile(s).size], [32, 16, 16, 8]);
  for (const nr of offeneTeile(s)) assert.equal(pfeilerBei(TURMTEILE[nr].von[0], TURMTEILE[nr].von[2]), pfeilerVon(nr));
  // Bis ans Ufer kommt man nicht: Dort stehen Bäume, dahinter die Kaimauer
  assert.ok(weit() > -52 && weit() < -51);
});

test('Man baut dort, wo man steht. Jeder Pfeiler hat seinen eigenen Abschnitt, seine Prämie und seine Treppe', () => {
  const s = spiel(0, 0, { hand: { art: 'traeger', menge: 8 } });
  geheZu(s, DREI[0], DREI[1]);
  assert.deepEqual([pfeilerHier(s), abschnittVon(s).pfeiler, zielAmTurm(s).pfeiler, pfeilerVon(turmstelle(s).teil)], [2, 2, 2, 2]);
  geheZu(s, VIER[0], VIER[1]);
  assert.deepEqual([pfeilerHier(s), abschnittVon(s).pfeiler, zielAmTurm(s).pfeiler, pfeilerVon(turmstelle(s).teil)], [3, 3, 3, 3]);
  // 16 am vierten, dann ist dort die erste Prämie da, am dritten hat sich nichts getan
  for (let i = 0; i < 16; i++) assert.ok(setzeEin(s, offeneTeile(s, 3)[0]));
  assert.deepEqual([jePfeiler(s), s.platziert, s.gesetzt, abschnittVon(s, 2).nr, abschnittVon(s, 3).nr], [[1500, 1500, 0, 16], VORN + 16, [], 1, 2]);
  assert.deepEqual(s.ereignisse.filter((e) => e.typ === 'abschnitt').map((e) => [e.abschnitt.pfeiler, e.abschnitt.nr, e.praemie]), [[3, 1, 28]]);
  assert.equal(s.geld, 5000 + 16 + 28);
  // Abwechselnd an beiden, auch mitten in der Reihe
  for (let i = 0; i < 100; i++) { assert.ok(setzeEin(s, offeneTeile(s, 3)[0])); if (i < 20) assert.ok(setzeEin(s, offeneTeile(s, 2).at(-1))); }
  assert.deepEqual([jePfeiler(s), s.platziert], [[1500, 1500, 20, 116], VORN + 136]);
  assert.deepEqual(s.ereignisse.filter((e) => e.typ === 'ebene').map((e) => [e.pfeiler, e.stufe]), [[3, 1]], 'die Treppe steht nur am vierten');
  assert.deepEqual([stehtEbene(s, 2 * EBENEN + 1), stehtEbene(s, 3 * EBENEN + 1)], [false, true]);
  assert.equal(fertigeAbschnitte(s), 50 + 1 + 4);
  // Was schon sitzt, geht nicht noch einmal, und an den vorderen geht gar nichts mehr
  for (const nr of [0, JE_PFEILER, ...s.gesetzt]) assert.equal(setzeEin(s, nr), false);
  assert.ok(istGesetzt(s, 0) && istGesetzt(s, 3 * JE_PFEILER) && !istGesetzt(s, gebautBis(s, 3) + 40));
});

test('Pfeil und Hinweis: erst zum nächsten der beiden, dann bleibt es bei dem, wo man ist', () => {
  const s = spiel(0, 0, { hand: { art: 'traeger', menge: 2 } });
  geheZu(s, 0, 0);
  assert.equal(naechsterSchritt(s).text, 'Bring die Träger zum dritten Pfeiler');
  geheZu(s, spiegle(0), 0);
  assert.equal(naechsterSchritt(s).text, 'Bring die Träger zum vierten Pfeiler');
  // Oben auf dem fertigen zweiten: erst hinunter
  const e = GERUEST[EBENEN + 3];
  geheZu(s, 33, e.aussen.z2 - 0.5, e.y);
  assert.deepEqual([ebeneVon(s).nr, zielAmTurm(s).drueben], [e.nr, true]);
  assert.match(naechsterSchritt(s).text, /hinüber zum vierten Pfeiler/);
  // Steht der dritte ganz, geht es von dort zum vierten. Stehen alle, ist Schluss
  const fast = spiel(JE_PFEILER, 5, { hand: { art: 'traeger', menge: 1 } });
  geheZu(fast, DREI[0], DREI[1]);
  assert.deepEqual([pfeilerHier(fast), naechsterSchritt(fast).text], [3, 'Bring den Träger zum vierten Pfeiler']);
  const alle = spiel(JE_PFEILER, JE_PFEILER);
  assert.deepEqual([fertig(alle), pfeilerHier(alle), abschnittVon(alle), offeneTeile(alle).length], [true, null, null, 0]);
  assert.match(naechsterSchritt(alle).text, /Alle vier Pfeiler stehen/);
});

test('Hinten gelten dieselben Maße, nur gespiegelt. Alles liegt vor dem Ufer', () => {
  for (const e of GERUEST.slice(1, EBENEN + 1)) for (const p of [2, 3]) {
    const d = GERUEST[e.nr + p * EBENEN], x = p === 3 ? spiegle : (w) => w;
    assert.deepEqual([d.stufe, d.y, d.pfeiler, d.ab], [e.stufe, e.y, p, e.ab + p * JE_PFEILER]);
    assert.ok(Math.abs(d.aussen.z1 - spiegleZ(e.aussen.z2)) < 1e-9 && Math.abs(d.treppe.kopf[1] - spiegleZ(e.treppe.kopf[1])) < 1e-9 && Math.abs(d.treppe.kopf[0] - x(e.treppe.kopf[0])) < 1e-9);
    for (const f of [...d.flaechen, ...d.bretter, d.treppe]) assert.ok(f.x1 < f.x2 && f.z1 < f.z2 && f.z1 > GRENZE_ALLE.z1 + 0.5 && f.z2 < TURM_MITTE.z);
  }
  assert.equal(HEUHAUFEN.length, 12);
  for (const h of HEUHAUFEN) assert.ok(h.z - h.r > GRENZE_ALLE.z1 && h.x + h.r < GRENZE_ALLE.x2 && h.x - h.r > GRENZE_ALLE.x1);
  // Die Teile auch
  for (let i = 0; i < JE_PFEILER; i += 7) { const a = TURMTEILE[i], b = TURMTEILE[i + 3 * JE_PFEILER]; assert.ok(Math.abs(b.bis[0] - spiegle(a.bis[0])) < 1e-9 && Math.abs(b.bis[2] - spiegleZ(a.bis[2])) < 1e-9 && a.bis[1] === b.bis[1]); }
});

test('Hinten darf alles stehen, nur Ofen und Haufen nicht. Unter den Pfeilern ist kein Platz für Großes', () => {
  const s = spiel(), mitte = { x: 18.5, z: -30 };
  for (const art of ['form', 'sammel', 'kran']) assert.equal(warumNicht(s, { id: 1, art }, mitte.x, mitte.z, 0), null, art);
  assert.notEqual(warumNicht(s, { id: 1, art: 'form' }, 18.5, -53, 0), null, 'am Ufer ist Schluss');
  for (const [anlage, x, z, erwartet] of [['walzwerk', 18.5, -30, null], ['walzwerk', ...amPfeiler(2, PFEILER.x, PFEILER.z), 'Unter dem Turm ist dafür kein Platz'], ['ofen', 18.5, -30, 'Ofen: nur auf dem ersten Bauplatz'], ['upgrades', 18.5, -40, null]]) {
    const t = spiel();
    hebeAnlageAuf(t, anlage);
    assert.equal(warumNicht(t, t.bau.baute, x, z, 0), erwartet, `${anlage} ${x} ${z}`);
  }
});

test('Zwei Kräne bringen Träger auch hinten bis zum obersten Steg: Aufhängen geht zur Seine hin', () => {
  const s = spiel(0, JE_PFEILER - 1, { gekauft: ['transport-1', 'plan-kran', 'kran-2', 'kran-3', 'winde'] }), x = (w) => spiegle(w), z = spiegleZ;
  const unten = stelle(s, 'sammel', { x: x(2), z: z(-3.75), dreh: 0 }, { traeger: 10 }), eins = stelle(s, 'kran', { x: x(2.85), z: z(-4.95), dreh: 0 });
  const oben = (art, stufe, wo, mehr) => {
    const e = GERUEST[3 * EBENEN + stufe];
    geheZu(s, x(wo), e.aussen.z1 + 0.4, e.y);
    s.lager.unshift({ id: ++id, art, ...mehr }); assert.ok(beginneBau(s));
    const ort = zielOrtOben(s, x(wo), e.aussen.z1 - 0.4);
    assert.deepEqual([ort.passt, ort.dreh], [true, 2], `${art} auf ${stufe}: ${ort.warum}`);
    assert.ok(ort.z < e.aussen.z1, 'hängt außen, auf der Seite der Seine');
    assert.ok(stelleHin(s, ort));
    return s.bauten.at(-1);
  };
  const vier = oben('sammel', 4, 5.2, { traeger: 0 }), zwei = oben('kran', 4, 7.4), acht = oben('sammel', 8, 9.8, { traeger: 0 });
  assert.deepEqual([verbindung(s, eins).fehlt, verbindung(s, zwei).fehlt, verbindung(s, eins).nach, verbindung(s, zwei).nach], [null, null, [vier], [acht]]);
  for (let i = 0; i < 90 * 20 && acht.traeger < 10; i++) laufenLassen(s, 0.05);
  assert.deepEqual([unten.traeger, vier.traeger, acht.traeger], [0, 0, 10]);
  // Vorn, zur Mitte hin, geht es dort nicht. Das Spiel sagt, wo
  const e = GERUEST[3 * EBENEN + 4];
  geheZu(s, x(7), e.aussen.z2 - 0.4, e.y);
  s.lager.unshift({ id: ++id, art: 'sammel', traeger: 0 }); beginneBau(s);
  assert.equal(zielOrtOben(s, x(7), e.aussen.z2 + 0.4).warum, 'Aufhängen kannst du zur Seine hin und rechts, außen am Steg');
  assert.match(naechsterSchritt(s).text, /zur Seine hin oder rechts über das Seil/);
  s.bau = null;
  // Und an der Seite: am dritten links, am vierten rechts
  for (const [p, dreh] of [[2, 3], [3, 1]]) { const steg = GERUEST[p * EBENEN + 2], a = steg.aussen, st = stelleAmSteg(steg.nr, 'sammel', p === 2 ? a.x1 : a.x2, (a.z1 + a.z2) / 2); assert.ok(st?.dreh === dreh && (p === 2 ? st.x < a.x1 : st.x > a.x2), JSON.stringify(st)); }
});

test('Kräne: drei am ersten Pfeiler, ein vierter mit dem zweiten, danach bis zu acht', () => {
  for (const [platziert, viele] of [[0, 3], [JE_PFEILER - 1, 3], [JE_PFEILER, 4], [VORN - 1, 4], [VORN, 8], [TURMTEILE.length, 8]]) {
    const s = Object.assign(neuesSpiel(), { platziert, automatik: true, gekauft: ['plan-kran'], geld: 1e5 });
    let n = 0;
    while (kaufe(s, 'kran')) n++;
    assert.deepEqual([n, grenzeVon(s, WARE.kran), lageVon(s, WARE.kran)], [viele, viele, 'voll'], `${platziert}`);
  }
});

test('Monteure bauen an dem Pfeiler, an dem ihre Station steht. Ist er fertig, helfen sie am nächsten', () => {
  const monteur = (lager) => ({ id: ++id, beruf: 'monteur', selten: 'standard', name: 'Luc', bart: true, stufe: 1, platz: `baute-${lager.id}`, lernt: null, zurueck: null });
  const s = spiel(0, 0, { streik: { an: false, anteil: 0, wahl: 0, naechster: 20 }, kenntArbeiter: true });
  geheZu(s, 0, 0);
  const a = stelle(s, 'sammel', { x: 2, z: spiegleZ(-3.75), dreh: 0 }, { traeger: 10 }), b = stelle(s, 'sammel', { x: spiegle(2), z: spiegleZ(-3.75), dreh: 0 }, { traeger: 5 });
  s.arbeiter = [monteur(a), monteur(b)];
  const eins = jeMinute(s, s.arbeiter[0]);
  assert.ok(eins > 6 && Math.abs(eins - jeMinute(s, s.arbeiter[1])) < 0.5, `${eins} je Minute`);
  for (let i = 0; i < 100 * 20; i++) laufenLassen(s, 0.05);
  assert.deepEqual(jePfeiler(s), [1500, 1500, 10, 5], 'jeder an seinem, und es geht keiner verloren');
  // Der dritte wird fertig: Der Monteur trägt ab jetzt zum vierten, das dauert länger
  const t = spiel(JE_PFEILER - 1, 0, { streik: { an: false, anteil: 0, wahl: 0, naechster: 20 }, kenntArbeiter: true });
  geheZu(t, 0, 0);
  const c = stelle(t, 'sammel', { x: 2, z: spiegleZ(-3.75), dreh: 0 }, { traeger: 4 });
  t.arbeiter = [monteur(c)];
  const vorher = c.traeger;
  setzeEin(t, offeneTeile(t, 2)[0]);
  assert.ok(jeMinute(t, t.arbeiter[0]) < 4);
  for (let i = 0; i < 150 * 20; i++) laufenLassen(t, 0.05);
  assert.deepEqual([jePfeiler(t), vorher - c.traeger], [[1500, 1500, 1500, 4], 4]);
});

test('Ein Förderband reicht von der Fabrik bis hinter die hinteren Pfeiler, und der Weg ist schnell gefunden', () => {
  const s = spiel(), ziel = stelle(s, 'sammel', { x: 2, z: spiegleZ(-3.75), dreh: 0 }, { traeger: 0 });
  s.bandbau = { von: null, band: null, rinne: false };
  const von = [6.5, -2.5], bis = [ziel.x - 1, ziel.z - 0.25], start = performance.now(), weg = bandWeg(s, von, bis, null, false), ms = performance.now() - start;
  console.log(`   ${weg.zellen?.length} Stücke bis zum dritten Pfeiler, gesucht in ${ms.toFixed(0)} ms`);
  assert.ok(weg.geht && weg.zellen.length > 90 && weg.zellen.length < 130, `${weg.grund} ${weg.zellen?.length}`);
  assert.ok(ms < 400);
  assert.ok(legeBand(s, von, bis));
  assert.equal(5000 - s.geld, s.baender[0].zellen.length);
});

test('Laden: Jeder Pfeiler behält seinen Stand. Alte und kaputte Spielstände laufen weiter', () => {
  const s = spiel(300, 700);
  setzeEin(s, offeneTeile(s, 2).at(-1)); setzeEin(s, offeneTeile(s, 3)[3]);
  geheZu(s, 18, -40);
  const sammel = stelle(s, 'sammel', { x: 18, z: -45, dreh: 0 }, { traeger: 7 });
  const neu = entpacke(packe(s));
  assert.deepEqual([neu.jePfeiler, neu.platziert, neu.gesetzt, neu.figur.z, neu.bauten.at(-1).traeger, neu.bauten.at(-1).z], [[1500, 1500, 301, 701], VORN + 1002, s.gesetzt, -40, 7, sammel.z]);
  for (const nr of [2, 3].flatMap((p) => [gebautBis(s, p) - 1, gebautBis(s, p), gebautBis(s, p) + 1])) assert.equal(istGesetzt(neu, nr), istGesetzt(s, nr));
  // Bis v0.24.1 gab es nur eine Zahl
  const roh = JSON.parse(packe(s)), alt = (mehr) => { const x = { ...roh, ...mehr }; if (!('jePfeiler' in mehr)) delete x.jePfeiler; return entpacke(JSON.stringify(x)); };
  assert.deepEqual(jePfeiler(alt({ platziert: 700, gesetzt: [] })), [700, 0, 0, 0]);
  assert.deepEqual(jePfeiler(alt({ platziert: 1900, gesetzt: [] })), [1500, 400, 0, 0]);
  const fertigBeide = alt({ platziert: VORN, gesetzt: [] });
  assert.deepEqual([jePfeiler(fertigBeide), alleOffen(fertigBeide), offeneTeile(fertigBeide).length], [[1500, 1500, 0, 0], true, 32], 'wer schon beide hatte, baut gleich hinten weiter');
  // Unsinn: hinten etwas, obwohl vorn noch fehlt, oder die Summe stimmt nicht
  assert.deepEqual(jePfeiler(alt({ platziert: 2000, jePfeiler: [500, 500, 500, 500], gesetzt: [] })), [1500, 500, 0, 0]);
  assert.deepEqual(jePfeiler(alt({ platziert: 3100, jePfeiler: [1500, 1500, 900, 'x'], gesetzt: [] })), [1500, 1500, 100, 0]);
  assert.equal(ABSCHNITTE.length, 100);
});

test('Der Bot nimmt hinten Träger aus der Sammelstation, steigt hinauf, setzt sie ein und springt wieder herunter', () => {
  for (const [p, schon] of [[2, 40], [2, 700], [3, 300], [3, 1430]]) {
    const s = p === 2 ? spiel(schon, 0) : spiel(0, schon);
    Object.assign(s, { geld: 0, warBeimHaendler: true, kenntArbeiter: true, streik: { an: false, anteil: 0, wahl: 0, naechster: 20 } });
    const [x, z] = amPfeiler(p, 2, -3.75);
    stelle(s, 'sammel', { x, z, dreh: 0 }, { traeger: 10 });
    geheZu(s, x, z + 2);
    spieleBis((q) => q.bauten.at(-1).traeger === 0 && !q.hand, { s, maxSekunden: s.spielzeit + 900 });
    assert.deepEqual([jePfeiler(s)[p], jePfeiler(s)[5 - p]], [schon + 10, 0], `Pfeiler ${p + 1} ab ${schon}`);
  }
});
