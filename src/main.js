// Verbindet Regeln, 3D-Welt, Steuerung und Oberfläche

import { neuesSpiel, schritt, laufenLassen, aktionAn, hinweisAn, naechsterSchritt, stationHier } from './regeln/spiel.js';
import { abstandZu, bewege, stationenInReichweite } from './regeln/bewegung.js';
import { kaufe } from './regeln/ausbau.js';
import { alleStationen, alleHindernisse, beginneBau, brichBauAb, hebeAuf, stelleHin, zielOrt } from './regeln/bauen.js';
import { armBei, bandHier, bandWeg, bandZelle, beginneBand, hebeBandAuf, legeBand, stationAmEnde } from './regeln/transport.js';
import { WARE } from './daten/angebot.js';
import { STATIONEN } from './daten/baustelle.js';
import { baueWelt } from './welt3d/welt.js';
import { baueEingabe } from './steuerung/eingabe.js';
import { baueKamera } from './steuerung/kamera.js';
import { baueAnzeige } from './oberflaeche/anzeige.js';
import { baueMenue } from './oberflaeche/menue.js';
import { baueKlang } from './oberflaeche/klang.js';
import { baueHandel } from './oberflaeche/handel.js';
import { alterStand, ladeStand, speichereStand, ladeEinstellungen, speichereEinstellungen } from './oberflaeche/ablage.js';

const el = (id) => document.getElementById(id);
const leinwand = el('bild');
const einst = ladeEinstellungen();
el('neuanfang').hidden = !alterStand();
let s = ladeStand() ?? neuesSpiel();
let zustand = 'start'; // start, spiel, pause, handel (Fenster eines Händlers)

const klang = baueKlang(einst.laut);
const anzeige = baueAnzeige();
const kamera = baueKamera();
const welt = await baueWelt(leinwand, {
  fortschritt: (w) => { el('ladebalken').style.width = `${w * 100}%`; },
  // Ein Träger ist oben angekommen: je weiter weg, desto leiser
  gelandet: (p) => klang.spiele('hammer', { leiser: 1 / (1 + Math.hypot(p.x - s.figur.x, p.y, p.z - s.figur.z) / 8) }),
});
const eingabe = baueEingabe(leinwand, {
  aufMenue: () => ({ spiel: pause, pause: weiter, handel: weiter })[zustand]?.(),
  knoepfe: { tun: el('tun'), drehen: el('drehen'), umstellen: el('umstellen'), band: el('band') },
});
const handel = baueHandel({
  zu: weiter, angesehen: () => klang.spiele('klick'),
  kaufen(id) {
    if (!kaufe(s, id)) { klang.spiele('nein'); handel.nein(); return; }
    klang.spiele('kauf');
    speichereStand(s);
    // Formen, Maschinen und Greifarme stellt man gleich selbst hin
    if (WARE[id].bringt) { weiter(); beginneBau(s); } else handel.zeige();
  },
});
const menue = baueMenue(einst, {
  weiter, klick: () => klang.spiele('klick'),
  speichern: () => speichereStand(s),
  neu() { s = neuesSpiel(); speichereStand(s); weiter(); },
  geaendert() { wendeAn(); speichereEinstellungen(einst); },
});

function wendeAn() { klang.lautstaerke(einst.laut); welt.schatten(einst.schatten); }
wendeAn();

function weiter() {
  if (handel.offen) klang.spiele('zu');
  sammleKaeufe();
  if (neues.length) { anzeige.melde('Neu', neues.splice(0).map((id) => [WARE[id].name, WARE[id].neu])); }
  zustand = 'spiel';
  hielt = false;
  el('start').hidden = true;
  menue.schliesse();
  handel.schliesse();
  document.body.classList.add('spielt');
  document.activeElement?.blur();
  eingabe.aktiv(true);
  eingabe.fange();
  klang.starte();
  klang.pause(false);
}
function pause() {
  zustand = 'pause';
  eingabe.aktiv(false);
  document.body.classList.remove('spielt');
  speichereStand(s);
  klang.spiele('klick');
  menue.oeffne(s);
}

// Was man bei einem Besuch gekauft hat. Steht nach dem Schließen kurz auf dem Bildschirm
const neues = [];
function sammleKaeufe() {
  for (const x of s.ereignisse) if (x.typ === 'gekauft' && !x.gemerkt) { x.gemerkt = true; if (WARE[x.ware].neu && !neues.includes(x.ware)) neues.push(x.ware); }
}

function sprich(haendler) {
  zustand = 'handel';
  eingabe.aktiv(false);
  klang.spiele('auf');
  handel.oeffne(haendler, s);
}

el('spielen').textContent = s.spielzeit > 0 ? 'Weiterspielen' : 'Spielen';
el('spielen').addEventListener('click', weiter);
el('menueknopf').addEventListener('click', pause);
addEventListener('pointerdown', (e) => eingabe.merkeZeiger(e.pointerType), true);
document.addEventListener('visibilitychange', () => {
  if (document.hidden && zustand === 'spiel') pause();
  klang.pause(document.hidden);
});
addEventListener('pagehide', () => { if (zustand !== 'start') speichereStand(s); });

// Auflösung passt sich an, damit es auch auf schwächeren Geräten flüssig läuft
let schaerfe = Math.min(devicePixelRatio || 1, 2), langsam = 0;
function groesse() {
  const b = innerWidth, h = innerHeight;
  welt.zeichner.setPixelRatio(schaerfe);
  welt.zeichner.setSize(b, h, false);
  kamera.kamera.aspect = b / h;
  kamera.kamera.updateProjectionMatrix();
}
addEventListener('resize', groesse);
groesse();

const TON = {
  einwerfen: 'werfen', schmelzen: 'werfen', herauslassen: 'blech', zurueckgiessen: 'werfen',
  giessen: 'werfen', 'block-nehmen': 'blech', auflegen: 'blech', walzen: 'blech', 'traeger-nehmen': 'blech',
};
const KLICK_GILT = 0.25; // Sekunden: Ein Klick kurz vor der Station zählt noch
let schrittTon = 0, arbeitTon = 0, gesichert = 0, klickRest = 0;

// Was macht die Taste Q gerade?
function umstellbar() {
  if (s.bau || s.bandbau) return { art: 'abbrechen' };
  if (s.lager.length) return { art: 'aufstellen', was: s.lager[0].art };
  const st = stationenInReichweite(s.figur, alleStationen(s)).find((x) => x.baute), b = bandHier(s);
  if (b && (!st || b.d < abstandZu(st, s.figur.x, s.figur.z).d)) return { art: 'band', band: b.band };
  return st ? { art: 'umstellen', was: st.baute.art, baute: st.baute } : null;
}
function stelleUm() {
  const u = umstellbar();
  if (!u) return;
  if (u.art === 'abbrechen') { brichBauAb(s); s.bandbau = null; }
  else if (u.art === 'band') hebeBandAuf(s, u.band);
  else if (u.art === 'aufstellen') beginneBau(s);
  else hebeAuf(s, u.baute);
  klang.spiele('klick');
}
// Der Umriss steht vor der Figur, dort wo man hinschaut. Blick nach oben: weiter weg.
// Hinter Hohem wie dem Ofen oder einem Stand verschwindet er nicht, sondern bleibt davor
function bauOrt() {
  if (!s.bau) return null;
  const [x, z] = kamera.laufrichtung(1, 0), max = Math.min(3.2, Math.max(1.2, 2.7 - kamera.neigung * 1.5));
  const hohe = alleHindernisse(s).filter((o) => o.h >= 1);
  const frei = (w) => !hohe.some((o) => Math.abs(s.figur.x + x * w - o.x) < o.b / 2 && Math.abs(s.figur.z + z * w - o.z) < o.t / 2);
  let weit = 0.6;
  while (weit < max && frei(weit + 0.1)) weit += 0.1;
  return zielOrt(s, s.figur.x + x * weit, s.figur.z + z * weit);
}

// Förderband ziehen: drücken, wo es anfängt, bis zum Ziel ziehen, loslassen.
// Wer nur kurz klickt, setzt den Anfang und klickt danach auf das Ziel.
const BAND_WEIT = 9; // so weit reicht man von der Figur aus
let gezogen = null, hielt = false, bandZug = null;
function ziehBand(e, haelt) {
  if (!s.bandbau) { gezogen = bandZug = null; hielt = haelt; return; }
  const b = s.bandbau, klick = e.klicks.has('tun'), { x, z } = s.figur;
  let p = e.punkt && kamera.boden((e.punkt.x / innerWidth) * 2 - 1, 1 - (e.punkt.y / innerHeight) * 2);
  if (!p && b.von && gezogen && (haelt || hielt)) {
    // Die Maus schiebt das Ende über den Boden. Beim Loslassen gilt noch, wohin man gezogen hat
    const k = 0.0012 * kamera.abstand * einst.umsehen, [rx, rz] = kamera.laufrichtung(-e.dy * k * 1.7, e.dx * k);
    p = [gezogen[0] + rx, gezogen[1] + rz];
  }
  if (!p) {
    // Sonst liegt der Punkt vor der Figur. Blick nach oben: weiter weg
    const w = Math.min(7, Math.max(0.9, 4 - kamera.neigung * 3.6)), [vx, vz] = kamera.laufrichtung(1, 0);
    p = [x + vx * w, z + vz * w];
  }
  const weit = Math.hypot(p[0] - x, p[1] - z);
  if (weit > BAND_WEIT) p = [x + ((p[0] - x) * BAND_WEIT) / weit, z + ((p[1] - z) * BAND_WEIT) / weit];
  gezogen = p;
  const zelle = bandZelle(s, ...p, !!b.von);
  if (klick && !b.von) { if (zelle) { b.von = zelle; klang.spiele('klick'); } else klang.spiele('nein'); }
  const id = `${b.von}|${zelle}|${s.umbau}|${s.bandstuecke}`;
  if (bandZug?.id !== id) bandZug = { id, ...(b.von ? bandWeg(s, b.von, zelle) : { zellen: zelle ? [zelle] : [], geht: !!zelle, grund: zelle ? null : 'weg' }) };
  bandZug.text = !b.von ? (!zelle ? 'Hier ist kein Platz' : armBei(s, zelle) ? 'Hier am Greifarm anfangen' : 'Hier anfangen') : {
    kurz: 'Bis zum Ziel ziehen', weg: 'Hier ist kein Weg frei', stuecke: `Dafür brauchst du ${bandZug.zellen.length} Stück, du hast ${s.bandstuecke}`,
  }[bandZug.grund] ?? `Bis ${ZUM[stationAmEnde(s, zelle)?.art] ?? 'hier'}: ${bandZug.zellen.length} von ${s.bandstuecke} Stück`;
  // Losgelassen: verlegen, wenn es geht. Sonst bleibt der Anfang stehen, und man zieht einfach weiter
  if (b.von && !haelt && (hielt || klick)) {
    if (bandZug.geht) { legeBand(s, b.von, zelle); gezogen = bandZug = null; } else if (bandZug.grund !== 'kurz') klang.spiele('nein');
  }
  hielt = haelt;
}
const ZUM = { ofen: 'zum Ofen', walzwerk: 'zum Walzwerk', seilzug: 'zum Seilzug' };

function spielzug(dt) {
  const e = eingabe.hole();
  const tasten = (a, b) => (eingabe.ist(a) ? 1 : 0) - (eingabe.ist(b) ? 1 : 0);
  const k = 0.0026 * einst.umsehen;
  // Beim Ziehen eines Bandes bewegt die Maus das Ende. Läuft es aus dem Bild, dreht sich die Kamera mit
  const zieht = s.bandbau?.von && eingabe.ist('tun') && gezogen, rand = zieht ? kamera.imBild(...gezogen)[0] : 0;
  const mit = Math.abs(rand) > 0.7 ? Math.sign(rand) * dt * 1.5 : 0;
  kamera.drehe((zieht ? mit : e.dx * k) + tasten('blickRechts', 'blickLinks') * dt * 2.2, (zieht ? 0 : e.dy * k) + tasten('blickRunter', 'blickHoch') * dt * 1.3, e.rad);

  if (e.klicks.has('umstellen')) stelleUm();
  if (e.klicks.has('band')) { if (s.bandbau) s.bandbau = null; else beginneBand(s); klang.spiele('klick'); }
  eingabe.malen(!!s.bandbau);
  ziehBand(e, eingabe.ist('tun'));
  if (e.klicks.has('drehen') && s.bau) { s.bau.dreh = s.bau.dreh ? 0 : 1; klang.spiele('klick'); }
  klickRest = e.klicks.has('tun') && !s.bandbau ? KLICK_GILT : klickRest - dt;
  if (s.bau && klickRest > 0) {
    klickRest = 0;
    if (!stelleHin(s, bauOrt())) klang.spiele('nein');
  }

  const haelt = eingabe.ist('tun');
  const richtung = kamera.laufrichtung(tasten('vor', 'zurueck'), tasten('rechts', 'links'));
  let laeuft = false, arbeitet = false, station = null;
  const hindernisse = alleHindernisse(s);
  // Bei wenigen Bildern pro Sekunde in kleinen Schritten rechnen, damit nichts in Zeitlupe läuft
  const schritte = Math.ceil(dt / 0.05);
  for (let i = 0; i < schritte; i++) {
    station = stationHier(s);
    arbeitet = haelt && !!station && !!aktionAn(s, station)?.dauer;
    // Beim Arbeiten bleibt die Figur stehen und schaut zur Station
    if (arbeitet) s.figur.blick = Math.atan2(station.x - s.figur.x, station.z - s.figur.z);
    else laeuft = bewege(s.figur, ...richtung, dt / schritte, hindernisse);
    if (schritt(s, dt / schritte, station, { haelt, klick: klickRest > 0 })) klickRest = 0;
  }
  if (arbeitet) laeuft = false;
  meldeEreignisse();

  schrittTon -= dt;
  if (laeuft && schrittTon <= 0) { schrittTon = 0.29; klang.spiele('schritt'); }
  arbeitTon -= dt;
  if (arbeitTon <= 0 && ((arbeitet && s.arbeit?.id === 'walzen') || s.walzwerk.lauf > 0)) { arbeitTon = 0.5; klang.spiele('blech', { hoehe: 0.6, leiser: arbeitet ? 0.6 : 0.25 }); }
  const haufen = station && aktionAn(s, station)?.schlag ? station.art : null;
  return { laeuft, arbeitet, station, haelt, haufen };
}

// Besseres Werkzeug klingt schwerer und tiefer. Kohle ist weicher als Erz
function schlagTon(x) {
  const k = x.anteil;
  klang.spiele('schlag', { hoehe: (1.45 - Math.sqrt(k) * 0.7) * (x.art === 'kohle' ? 0.9 : 1), leiser: 0.45 + Math.sqrt(k) * 0.6 });
  if (k === 1) klang.spiele('blech', { hoehe: 0.55, leiser: 0.35 });
}

function meldeEreignisse() {
  sammleKaeufe();
  const alle = s.ereignisse.splice(0);
  for (const x of alle) {
    welt.ereignis(x);
    if (x.typ === 'erledigt') {
      if (TON[x.id]) klang.spiele(TON[x.id]);
      if (x.id !== 'sprechen') s.figur.blick = Math.atan2(x.station.x - s.figur.x, x.station.z - s.figur.z);
    }
    if (x.typ === 'geschlagen') { schlagTon(x); s.figur.blick = Math.atan2(x.station.x - s.figur.x, x.station.z - s.figur.z); }
    if (x.typ === 'losgebrochen') { klang.spiele('werfen', { hoehe: 1.3, leiser: 0.6 }); anzeige.kiloPlus(); }
    if (x.typ === 'automatik') {
      klang.spiele('glocke');
      anzeige.melde('5 Träger auf einmal!', ['Jetzt darfst du automatisieren. Bei den Händlern gibt es ab sofort Maschinen, Förderbänder und Greifarme.']);
    }
    if (x.typ === 'abgekuehlt') klang.spiele('blech', { hoehe: 1.5, leiser: 0.6 });
    if (x.typ === 'geschmolzen') klang.spiele('werfen', { hoehe: 0.7, leiser: 0.5 });
    if (x.typ === 'hingestellt') { klang.spiele('hinstellen'); speichereStand(s); }
    if (x.typ === 'pfeiler-fertig') klang.spiele('glocke');
    // Was die Bänder bringen, klingt leiser als das, was man selbst abgibt
    if (x.typ === 'angekommen' && x.art !== 'traeger') klang.spiele(x.art === 'block' ? 'blech' : 'werfen', { leiser: 0.35 / (1 + Math.hypot(x.station.x - s.figur.x, x.station.z - s.figur.z) / 5) });
    if (x.typ === 'platziert') { klang.spiele('geld', { leiser: alle.some((y) => y.id === 'abgeben') ? 1 : 0.35 }); anzeige.geldPlus(x.geld); speichereStand(s); }
    if (x.typ === 'haendler') sprich(x.haendler);
  }
}

let vorher = performance.now(), bilder = 0, tempo = 1, zeichnen = true; // die Tests spulen vor und zeichnen nur für Fotos
function bild(jetzt) {
  requestAnimationFrame(bild);
  const echt = (jetzt - vorher) / 1000, dt = Math.min(0.3, Math.max(0, echt));
  vorher = jetzt;
  bilder++;
  const spielt = zustand === 'spiel';
  const zug = spielt ? spielzug(dt * tempo) : { laeuft: false, arbeitet: false, station: null, haelt: false };
  // Beim Händler laufen Ofen, Formen und Maschinen weiter
  if (zustand === 'handel') { laufenLassen(s, dt * tempo); meldeEreignisse(); handel.zeige(); }
  klang.feuer(zustand === 'spiel' || zustand === 'handel' ? Math.max(0, 1 - Math.hypot(s.figur.x - STATIONEN.ofen.x, s.figur.z - STATIONEN.ofen.z) / 7) : 0);
  gesichert += dt;
  if (gesichert > 10 && zustand !== 'start') { gesichert = 0; speichereStand(s); }

  const naechster = naechsterSchritt(s), ort = bauOrt();
  if (zustand !== 'pause') {
    if (zustand === 'start') kamera.drehe(dt * 0.04, 0, 0);
    kamera.folge(s.figur, dt, alleHindernisse(s));
    welt.zeige(s, dt, { ...zug, ort, zug: bandZug, kamera: kamera.kamera, ziel: alleStationen(s).find((st) => st.schluessel === naechster.ziel) });
    if (zeichnen) welt.zeichner.render(welt.szene, kamera.kamera);
    anzeige.richtung(zustand === 'spiel' ? welt.zielImBild(kamera.kamera) : null);
  }
  const amZug = zustand === 'spiel' && zug.station;
  anzeige.zeige(s, {
    schritt: naechster, haelt: zug.haelt, bau: ort, zug: spielt && s.bandbau ? bandZug : null, umstellen: umstellbar(),
    aktion: amZug ? aktionAn(s, zug.station) : null,
    hinweis: amZug ? hinweisAn(s, zug.station) : null,
    klick: eingabe.brauchtKlick(),
  });
  if (spielt && echt < 0.5) {
    langsam = echt > 1 / 38 ? langsam + echt : Math.max(0, langsam - echt * 2);
    if (langsam > 3 && schaerfe > 1) { schaerfe = Math.max(1, schaerfe - 0.25); langsam = 0; groesse(); }
  }
}
requestAnimationFrame(bild);

// Für die automatischen Tests
window.__spiel = {
  get stand() { return s; }, get zustand() { return zustand; }, get bilder() { return bilder; }, get zahlen() { return welt.zeichner.info.render; },
  set tempo(w) { tempo = w; }, set zeichnen(w) { zeichnen = w; },
  kamera, klang, handel, naechster: () => naechsterSchritt(s), stationen: () => alleStationen(s), hier: () => stationHier(s), ort: bauOrt, band: () => bandZug,
};

// Alles bereit
el('laden').hidden = true;
el('spielen').hidden = false;
