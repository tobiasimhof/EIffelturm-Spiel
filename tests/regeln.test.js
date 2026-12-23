import test from 'node:test';
import assert from 'node:assert/strict';
import { neuesSpiel, schritt, aktionAn, naechsterSchritt, hinweisAn, fertig, formen, stationHier, lohntBesuch } from '../src/regeln/spiel.js';
import { packe, entpacke } from '../src/regeln/speichern.js';
import { bewege, stationenInReichweite } from '../src/regeln/bewegung.js';
import { koennen, kaufe, lageVon, preisVon, anzahl } from '../src/regeln/ausbau.js';
import { alsStation, alleHindernisse, alleStationen, beginneBau, brichBauAb, hebeAuf, passt, stelleHin, zielOrt } from '../src/regeln/bauen.js';
import { STATIONEN as S, GRENZE, START, SOCKEL } from '../src/daten/baustelle.js';
import { TURMTEILE, SOCKEL_HOEHE } from '../src/daten/turm.js';
import { ANGEBOT, WARE, HAENDLER, SPALTEN } from '../src/daten/angebot.js';
import { FIGUR, ANFANG } from '../src/daten/werte.js';
import { spieleBis, stelleAllesAuf } from './bot.js';

const form = (s, i = 0) => alsStation(formen(s)[i]);
const HALTEN = ['herauslassen', 'walzen'];
// Führt einen Handgriff aus: ein Klick, oder halten, bis er fertig ist
function mach(s, station, id) {
  assert.equal(aktionAn(s, station)?.id, id);
  s.ereignisse.length = 0;
  if (HALTEN.includes(id)) for (let i = 0; i < 200 && !s.ereignisse.some((e) => e.id === id); i++) schritt(s, 0.05, station, { haelt: true });
  else schritt(s, 0.02, station, { klick: true });
  assert.ok(s.ereignisse.some((e) => e.id === id), `${id} ist nicht passiert`);
}
const warte = (s, sek) => { for (let i = 0; i < sek * 20; i++) schritt(s, 0.05, null); };
const mitAllem = (...ids) => { const s = neuesSpiel(); s.gekauft = ids; return s; };

test('ein Träger von Hand: vom Erz bis zum Geld', () => {
  const s = neuesSpiel();
  mach(s, S.erz, 'erz-nehmen');
  assert.deepEqual(s.hand, { art: 'erz', menge: 1 });
  assert.equal(aktionAn(s, S.kohle), null, 'man trägt immer nur eine Sorte');
  mach(s, S.ofen, 'einwerfen');
  assert.equal(hinweisAn(s, S.ofen), 'Es fehlt noch Kohle');
  mach(s, S.kohle, 'kohle-nehmen');
  mach(s, S.ofen, 'einwerfen');
  mach(s, S.ofen, 'schmelzen');
  assert.equal(aktionAn(s, S.ofen), null, 'der Ofen arbeitet allein');
  mach(s, S.erz, 'erz-nehmen'); // in der Zeit kann man schon neues Erz holen
  warte(s, 5.1);
  assert.equal(s.ofen.fluessig, 1);
  mach(s, S.ofen, 'einwerfen');
  mach(s, S.ofen, 'herauslassen');
  mach(s, form(s), 'giessen');
  assert.equal(aktionAn(s, form(s)), null, 'heißes Eisen kann man nicht herausnehmen');
  warte(s, 11.8);
  assert.equal(formen(s)[0].zustand, 'kuehlt');
  warte(s, 0.4);
  mach(s, form(s), 'block-nehmen');
  mach(s, S.walzwerk, 'walzen');
  assert.equal(s.geld, 0);
  mach(s, S.walzwerk, 'traeger-nehmen');
  mach(s, S.seilzug, 'abgeben');
  assert.equal(s.platziert, 1);
  assert.equal(s.geld, 1, 'Geld gibt es erst beim Platzieren');
  assert.equal(s.hand, null);
});

test('nur Herauslassen und Walzen muss man halten, sonst löst ein Klick genau einen Handgriff aus', () => {
  const s = neuesSpiel();
  schritt(s, 5, S.erz, { haelt: true });
  assert.equal(s.hand, null, 'Halten allein nimmt kein Erz');
  assert.equal(schritt(s, 0.01, S.erz, { klick: true }), true);
  assert.equal(s.hand.art, 'erz');
  s.hand = { art: 'block', menge: 1 };
  schritt(s, 2, S.walzwerk, { haelt: true });
  assert.ok(Math.abs(s.arbeit.fortschritt - 0.5) < 1e-9);
  schritt(s, 0.4, S.walzwerk);
  assert.ok(s.arbeit.fortschritt < 0.5 && s.arbeit.fortschritt > 0, 'losgelassen: läuft langsam zurück');
  schritt(s, 0.01, S.walzwerk, { klick: true });
  assert.equal(s.hand.art, 'block', 'ein kurzer Klick walzt nichts');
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
  s.geld = 11;
  assert.equal(lageVon(s, WARE.schaufel), 'teuer');
  assert.equal(kaufe(s, 'schaufel'), false);
  s.geld = 12;
  assert.deepEqual(lohntBesuch(s), ['werkzeuge', 'upgrades']);
  assert.equal(naechsterSchritt(s).ziel, 'werkzeuge', 'der erste Kauf wird gezeigt');
  mach(s, S.werkzeuge, 'sprechen');
  assert.equal(naechsterSchritt(s).ziel, 'erz', 'danach geht es normal weiter');
  assert.ok(kaufe(s, 'schaufel'));
  assert.deepEqual([s.geld, koennen(s).hol, lageVon(s, WARE.schaufel)], [0, 3, 'gekauft']);
  mach(s, S.erz, 'erz-nehmen');
  assert.equal(s.hand.menge, 3);
  s.geld = 1000;
  assert.equal(lageVon(s, WARE['gurt-2']), 'gesperrt');
  assert.equal(kaufe(s, 'gurt-2'), false);
  assert.equal(kaufe(s, 'gibt-es-nicht'), false);
  // Formen: die zweite ist beim Freischalten dabei, jede weitere wird teurer
  assert.ok(kaufe(s, 'formen-1'));
  assert.equal(anzahl(s, 'form'), 2);
  const preise = [];
  while (lageVon(s, WARE.form) === 'kaufbar') { preise.push(preisVon(s, WARE.form)); kaufe(s, 'form'); }
  assert.deepEqual(preise, [12, 16, 20, 24, 28, 32]);
  assert.equal(lageVon(s, WARE.form), 'voll');
  assert.equal(anzahl(s, 'form'), 8);
});

test('alles im Angebot ist erreichbar und sinnvoll eingetragen', () => {
  const s = neuesSpiel();
  s.geld = 1e6;
  for (let r = 0; r < 60; r++) for (const w of ANGEBOT) kaufe(s, w.id);
  for (const w of ANGEBOT) {
    assert.ok(['gekauft', 'voll'].includes(lageVon(s, w)), w.id);
    assert.ok(HAENDLER[w.bei] && (w.bei !== 'upgrades' || SPALTEN[w.spalte]), w.id);
    for (const k of Object.keys(w.wirkt ?? {})) assert.ok(k in ANFANG, k);
  }
  stelleAllesAuf(s);
  assert.equal(s.bauten.length, 10, '8 Formen und 2 Maschinen haben Platz');
  const summe = 1e6 - s.geld;
  console.log(`   alles zusammen kostet ${summe} Geld, der Pfeiler bringt ${TURMTEILE.length}`);
  assert.ok(summe < TURMTEILE.length * 0.75, 'mit einem Pfeiler kann man sich alles leisten');
});

test('mehrere auf einmal: großer Ofen, Kelle, Zange und Gurt', () => {
  const s = mitAllem('ofen-1', 'kelle-2', 'zange-2', 'gurt-2');
  s.ofen.erz = 3; s.ofen.kohle = 2;
  s.lager.push({ id: 9, art: 'form', zustand: 'leer', rest: 0 });
  stelleAllesAuf(s);
  mach(s, S.ofen, 'schmelzen');
  assert.deepEqual([s.ofen.erz, s.ofen.kohle, s.ofen.schmilzt], [1, 0, 2]);
  warte(s, 5.1);
  mach(s, S.ofen, 'herauslassen');
  assert.deepEqual(s.hand, { art: 'kelle', menge: 2 });
  mach(s, form(s, 0), 'giessen');
  mach(s, form(s, 1), 'giessen');
  assert.equal(s.hand, null);
  warte(s, 12.1);
  mach(s, form(s, 0), 'block-nehmen');
  mach(s, form(s, 1), 'block-nehmen');
  mach(s, S.walzwerk, 'walzen');
  mach(s, S.walzwerk, 'walzen');
  mach(s, S.walzwerk, 'traeger-nehmen');
  assert.deepEqual(s.hand, { art: 'traeger', menge: 2 });
  mach(s, S.seilzug, 'abgeben');
  assert.deepEqual([s.geld, s.platziert], [2, 2]);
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
    s.geld = wuerfel(300);
    for (let i = 0; i < 400; i++) {
      const alle = alleStationen(s);
      schritt(s, 0.1 + wuerfel(20) / 10, alle[wuerfel(alle.length)], { haelt: wuerfel(4) > 0, klick: wuerfel(2) > 0 });
      if (wuerfel(6) === 0) kaufe(s, ANGEBOT[wuerfel(ANGEBOT.length)].id);
      if (wuerfel(8) === 0) { if (s.bau) stelleHin(s, zielOrt(s, wuerfel(20) - 9, wuerfel(20) - 14)) || brichBauAb(s); else if (wuerfel(2)) beginneBau(s); else hebeAuf(s, s.bauten[wuerfel(s.bauten.length || 1)]); }
      s.ereignisse.length = 0;
    }
    brichBauAb(s);
    if (!formen(s).length) stelleAllesAuf(s);
    const vorher = s.platziert;
    spieleBis((x) => x.platziert > vorher, { s, maxSekunden: s.spielzeit + 300 });
  }
});

test('Laufen: nie in Hindernisse hinein und nie über den Zaun', () => {
  const figur = { ...START }, alle = alleHindernisse(neuesSpiel());
  for (let i = 0; i < 40000; i++) {
    const w = Math.floor(i / 90) * 2.4;
    bewege(figur, Math.sin(w), Math.cos(w), 1 / 30, alle);
    assert.ok(figur.x >= GRENZE.x1 && figur.x <= GRENZE.x2 && figur.z >= GRENZE.z1 && figur.z <= GRENZE.z2);
    for (const o of alle) {
      const innen = o.r ? Math.hypot(figur.x - o.x, figur.z - o.z) < o.r
        : Math.abs(figur.x - o.x) < o.b / 2 && Math.abs(figur.z - o.z) < o.t / 2;
      assert.ok(!innen, `steckt in ${o.name ?? o.schluessel}`);
    }
  }
  const s = neuesSpiel();
  assert.equal(stationHier(s), null, 'am Start ist nichts in Reichweite');
  assert.equal(stationenInReichweite({ x: S.ofen.x, z: S.ofen.z + S.ofen.t / 2 + FIGUR.radius }, alleStationen(s))[0], S.ofen);
});

test('Speichern und Laden: alles bleibt erhalten', () => {
  const s = spieleBis((x) => x.platziert >= 3 && formen(x)[0].zustand === 'kuehlt');
  Object.assign(s, { geld: 500 });
  for (const id of ['schaufel', 'formen-1', 'form', 'ofen-1']) assert.ok(kaufe(s, id), id);
  beginneBau(s); assert.ok(stelleHin(s, zielOrt(s, 4, 3))); beginneBau(s);
  const t = entpacke(packe(s));
  for (const k of ['geld', 'platziert', 'spielzeit', 'hand', 'ofen', 'gekauft']) assert.deepEqual(t[k], s[k], k);
  assert.deepEqual(t.bauten.map((b) => [b.art, b.x, b.z, b.zustand]), s.bauten.map((b) => [b.art, b.x, b.z, b.zustand]));
  assert.deepEqual([t.bau, t.lager.length, t.arbeit, t.ereignisse], [null, 1, null, []], 'was man gerade hinstellt, kommt ins Lager');
  assert.equal(anzahl(entpacke(packe(t)), 'form'), 3);
  assert.equal(new Set([...t.bauten, ...t.lager].map((b) => b.id)).size, 3);
});

test('Spielstand aus v0.2.0 läuft weiter', () => {
  const s = entpacke(JSON.stringify({ version: 1, geld: 31, platziert: 31, spielzeit: 900, hand: { art: 'traeger', menge: 1 }, ofen: { erz: 1, kohle: 0, fluessig: true }, formen: [{ zustand: 'kuehlt', rest: 4 }], walzwerk: { traeger: 2 }, figur: { x: 0.2, z: -4.3, blick: 1 } }));
  assert.deepEqual([s.geld, s.platziert, s.hand.art, s.ofen.fluessig, formen(s)[0].zustand, formen(s)[0].rest, s.walzwerk.traeger], [31, 31, 'traeger', 1, 'kuehlt', 4, 2]);
  spieleBis((x) => x.platziert >= 40, { s });
});

test('kaputte Spielstände bringen das Spiel nicht zum Absturz', () => {
  for (const text of ['', 'null', '[]', '{}', '{"version":99}', 'kein json', null]) assert.equal(entpacke(text), null);
  const s = entpacke('{"version":2,"geld":-5,"platziert":99999,"gekauft":["schaufel","quatsch","schaufel","form","__proto__"],"bauten":[{"art":"rakete"},{"art":"form","x":"a"}],"hand":{"art":"gold"},"figur":{"x":"a","z":1e9}}');
  assert.deepEqual([s.geld, s.platziert, s.gekauft, s.hand, s.figur.z], [0, TURMTEILE.length, ['schaufel'], null, GRENZE.z2]);
  assert.deepEqual([s.bauten.length, s.lager.length], [0, 1], 'eine Form ohne Platz landet im Lager');
  assert.match(naechsterSchritt({ ...s, platziert: 0, ofen: { erz: 9, kohle: 9, fluessig: 1, schmilzt: 0, rest: 0 } }).text, /Stell deine Form auf/);
  assert.equal(entpacke('{"version":2}').bauten.length, 1);
  assert.equal(entpacke('{"version":1}').bauten.length, 1);
});

test('Bauplan: 1.500 Teile, jedes hat eine Länge, keins doppelt, alles hängt zusammen', () => {
  assert.equal(TURMTEILE.length, 1500);
  const schon = new Set();
  let hoechstes = 0;
  for (const t of TURMTEILE) {
    const l = Math.hypot(...t.bis.map((w, i) => w - t.von[i]));
    assert.ok(l > 0.3 && l < 2.2, `Länge ${l}`);
    assert.ok(Math.min(t.von[1], t.bis[1]) >= SOCKEL_HOEHE - 0.2);
    const k = [t.von, t.bis].map((p) => p.map((w) => w.toFixed(3)).join()).sort().join('|');
    assert.ok(!schon.has(k), `doppelt: ${k}`);
    schon.add(k);
    // Gebaut wird von unten nach oben: kein Teil schwebt weit über dem, was schon steht
    assert.ok(Math.min(t.von[1], t.bis[1]) <= hoechstes + SOCKEL_HOEHE + 0.05, 'schwebt');
    hoechstes = Math.max(hoechstes, t.von[1], t.bis[1]);
  }
});
