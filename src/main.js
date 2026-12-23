// Verbindet Regeln, 3D-Welt, Steuerung und Oberfläche

import { neuesSpiel, schritt, aktionAn, hinweisAn, naechsterSchritt } from './regeln/spiel.js';
import { bewege, stationenInReichweite } from './regeln/bewegung.js';
import { STATIONEN } from './daten/baustelle.js';
import { GELD } from './daten/werte.js';
import { baueWelt } from './welt3d/welt.js';
import { baueEingabe } from './steuerung/eingabe.js';
import { baueKamera } from './steuerung/kamera.js';
import { baueAnzeige } from './oberflaeche/anzeige.js';
import { baueMenue } from './oberflaeche/menue.js';
import { baueKlang } from './oberflaeche/klang.js';
import { ladeStand, speichereStand, ladeEinstellungen, speichereEinstellungen } from './oberflaeche/ablage.js';

const el = (id) => document.getElementById(id);
const leinwand = el('bild');
const einst = ladeEinstellungen();
let s = ladeStand() ?? neuesSpiel();
let zustand = 'start'; // start, spiel, pause

const klang = baueKlang(einst.laut);
const anzeige = baueAnzeige();
const kamera = baueKamera();
const welt = await baueWelt(leinwand, { fortschritt: (w) => { el('ladebalken').style.width = `${w * 100}%`; } });
const eingabe = baueEingabe(leinwand, { aufMenue: () => (zustand === 'spiel' ? pause() : zustand === 'pause' && weiter()) });
const menue = baueMenue(einst, {
  weiter, klick: () => klang.spiele('klick'),
  speichern: () => speichereStand(s),
  neu() { s = neuesSpiel(); speichereStand(s); weiter(); },
  geaendert() { wendeAn(); speichereEinstellungen(einst); },
});

function wendeAn() { klang.lautstaerke(einst.laut); welt.schatten(einst.schatten); }
wendeAn();

function weiter() {
  zustand = 'spiel';
  el('start').hidden = true;
  menue.schliesse();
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
  'erz-nehmen': 'schaufeln', 'kohle-nehmen': 'schaufeln', einwerfen: 'werfen', 'kelle-fuellen': 'blech',
  giessen: 'werfen', 'block-nehmen': 'blech', walzen: 'blech', 'traeger-nehmen': 'blech', platzieren: 'geld',
};
let schrittTon = 0, arbeitTon = 0, gesichert = 0;

function spielzug(dt) {
  const e = eingabe.hole();
  const tasten = (a, b) => (eingabe.ist(a) ? 1 : 0) - (eingabe.ist(b) ? 1 : 0);
  const k = 0.0026 * einst.umsehen;
  kamera.drehe(e.dx * k + tasten('blickRechts', 'blickLinks') * dt * 2.2, e.dy * k + tasten('blickRunter', 'blickHoch') * dt * 1.3, e.rad);

  const haelt = eingabe.ist('tun');
  const richtung = kamera.laufrichtung(tasten('vor', 'zurueck'), tasten('rechts', 'links'));
  let laeuft = false, arbeitet = false, station = null;
  // Bei wenigen Bildern pro Sekunde in kleinen Schritten rechnen, damit nichts in Zeitlupe läuft
  const schritte = Math.ceil(dt / 0.05);
  for (let i = 0; i < schritte; i++) {
    const nah = stationenInReichweite(s.figur);
    station = nah.find((st) => aktionAn(s, st)) ?? nah[0] ?? null;
    arbeitet = haelt && !!station && !!aktionAn(s, station);
    // Beim Arbeiten bleibt die Figur stehen und schaut zur Station
    if (arbeitet) s.figur.blick = Math.atan2(station.x - s.figur.x, station.z - s.figur.z);
    else laeuft = bewege(s.figur, ...richtung, dt / schritte);
    schritt(s, dt / schritte, station, haelt);
  }
  if (arbeitet) laeuft = false;
  for (const x of s.ereignisse) {
    welt.ereignis(x, s);
    if (TON[x.id]) klang.spiele(TON[x.id]);
    if (x.typ === 'abgekuehlt') klang.spiele('blech', { hoehe: 1.5, leiser: 0.6 });
    if (x.typ === 'fuss-fertig') klang.spiele('glocke');
    if (x.id === 'platzieren') { anzeige.geldPlus(GELD.jeTraeger); speichereStand(s); }
  }
  s.ereignisse.length = 0;

  schrittTon -= dt;
  if (laeuft && schrittTon <= 0) { schrittTon = 0.29; klang.spiele('schritt'); }
  arbeitTon -= dt;
  if (arbeitet && arbeitTon <= 0) {
    if (s.arbeit?.id === 'platzieren' && s.arbeit.fortschritt > 0.25) { arbeitTon = 0.42; klang.spiele('hammer'); welt.niete(s); }
    if (s.arbeit?.id === 'walzen') { arbeitTon = 0.5; klang.spiele('blech', { hoehe: 0.6, leiser: 0.6 }); }
    if (s.arbeit?.id === 'ruehren') { arbeitTon = 0.63; klang.spiele('werfen', { hoehe: 0.7, leiser: 0.35 }); }
  }
  klang.feuer(Math.max(0, 1 - Math.hypot(s.figur.x - STATIONEN.ofen.x, s.figur.z - STATIONEN.ofen.z) / 7));
  gesichert += dt;
  if (gesichert > 10) { gesichert = 0; speichereStand(s); }
  return { laeuft, arbeitet, station, haelt };
}

let vorher = performance.now(), bilder = 0, tempo = 1, zeichnen = true; // die Tests spulen vor und zeichnen nur für Fotos
function bild(jetzt) {
  requestAnimationFrame(bild);
  const echt = (jetzt - vorher) / 1000, dt = Math.min(0.3, Math.max(0, echt));
  vorher = jetzt;
  bilder++;
  const spielt = zustand === 'spiel';
  const zug = spielt ? spielzug(dt * tempo) : { laeuft: false, arbeitet: false, station: null, haelt: false };
  if (!spielt) klang.feuer(0);
  const naechster = naechsterSchritt(s);
  if (zustand !== 'pause') {
    if (zustand === 'start') kamera.drehe(dt * 0.04, 0, 0);
    kamera.folge(s.figur, dt);
    welt.zeige(s, dt, { ...zug, ziel: naechster.ziel });
    if (zeichnen) welt.zeichner.render(welt.szene, kamera.kamera);
    anzeige.richtung(zustand === 'spiel' ? welt.zielImBild(kamera.kamera) : null);
  }
  const aktion = spielt && zug.station ? aktionAn(s, zug.station) : null;
  anzeige.zeige(s, {
    schritt: naechster, aktion, haelt: zug.haelt,
    hinweis: spielt && zug.station ? hinweisAn(s, zug.station) : null,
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
  kamera, klang, naechster: () => naechsterSchritt(s), nah: () => stationenInReichweite(s.figur), STATIONEN,
};

// Alles bereit
el('laden').hidden = true;
el('spielen').hidden = false;
