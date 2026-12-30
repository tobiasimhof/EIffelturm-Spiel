// Verbindet Regeln, 3D-Welt, Steuerung und Oberfläche. Hier steht nur, wer wann drankommt, keine Spielregel.

import './oberflaeche/seite.js';
import { L } from './texte/sprache.js';
import { VORGABE } from './daten/werte.js';
import { GERAEUSCHE } from './daten/klang.js';
import { TASTEN } from './daten/tasten.js';
import { baueAblage, alsDatei } from './kern/ablage.js';
import { baueEingabe } from './kern/eingabe.js';
import { baueKlang } from './kern/klang.js';
import { baueTakt } from './kern/takt.js';
import { befehl, kisteImBlick, neuesSpiel, schritt } from './regeln/spiel.js';
import { entpacke, packe } from './regeln/speichern.js';
import { baueKamera } from './welt3d/kamera.js';
import { baueWelt } from './welt3d/welt.js';
import { baueAnzeige } from './oberflaeche/anzeige.js';
import { baueMenue } from './oberflaeche/menue.js';

const KENNUNG = 'mein-spiel', ICH = 0; // KENNUNG nie mehr ändern, sobald jemand spielt. ICH: Nummer in s.spieler
const el = (id) => document.getElementById(id), leinwand = el('bild');
const saat = () => crypto.getRandomValues(new Int32Array(1))[0];

const ablage = baueAblage({ kennung: KENNUNG, packe, entpacke, vorgabe: VORGABE });
const einst = ablage.ladeEinstellungen(), geladen = ablage.ladeStand();
let s = geladen ?? neuesSpiel(saat());
let zustand = 'start'; // start, spiel, pause

const klang = baueKlang(GERAEUSCHE, einst.laut), kamera = baueKamera(einst.sichtfeld), welt = baueWelt(leinwand), anzeige = baueAnzeige(), takt = baueTakt();
const eingabe = baueEingabe(leinwand, { tasten: TASTEN, aufMenue: () => ({ spiel: pause, pause: weiter })[zustand]?.() });
const menue = baueMenue(einst, {
  weiter,
  geaendert() { klang.lautstaerke(einst.laut); kamera.sichtfeld(einst.sichtfeld); ablage.speichereEinstellungen(einst); },
  neuLaden: () => location.reload(), // gespeichert wird dabei von allein (pagehide)
  speichern: () => alsDatei(`${KENNUNG}.json`, packe(s)),
  laden(text) { const neu = entpacke(text); if (neu) { s = neu; merke(); weiter(); } return !!neu; },
  neu() { s = neuesSpiel(saat()); merke(); weiter(); },
});

function weiter() {
  zustand = 'spiel';
  el('start').hidden = true; el('punkt').hidden = false;
  menue.schliesse();
  document.activeElement?.blur();
  eingabe.aktiv(true); eingabe.fange();
  klang.starte(); klang.pause(false);
}
function pause() {
  zustand = 'pause';
  el('punkt').hidden = true;
  eingabe.aktiv(false);
  ablage.speichereStand(s);
  klang.spiele('klick');
  menue.oeffne();
}

// Was zu einem Ereignis aus den Regeln passiert. Ein neues Ereignis ist hier eine neue Zeile
const BEI = {
  aufgehoben() { klang.spiele('aufheben'); ablage.speichereStand(s); },
  'neue-kiste'() { klang.spiele('neu'); },
};

let vorher = performance.now(), gesichert = 0, zeichnen = true, alt = null; // alt: wo man einen Schritt vorher stand
function merke() { const { x, z } = s.spieler[ICH]; alt = { x, z }; }
merke();

function spielzug(dt) {
  const e = eingabe.hole(), taste = (a, b) => (eingabe.ist(a) ? 1 : 0) - (eingabe.ist(b) ? 1 : 0), k = 0.0026 * einst.umsehen;
  kamera.drehe(e.dx * k, e.dy * k);
  befehl(s, ICH, { art: 'laufe', richtung: kamera.laufrichtung(taste('vor', 'zurueck'), taste('rechts', 'links')) });
  const rest = takt.laufe(dt, (t) => { merke(); schritt(s, t); }), p = s.spieler[ICH];
  kamera.folge(alt.x + (p.x - alt.x) * rest, alt.z + (p.z - alt.z) * rest); // zwischen zwei Schritten, sonst ruckelt es
  const strahl = e.tipp ? kamera.strahl((e.tipp.x / innerWidth) * 2 - 1, 1 - (e.tipp.y / innerHeight) * 2) : kamera.strahl();
  const blick = kisteImBlick(s, ICH, strahl);
  if (blick && e.klicks.has('tun')) { befehl(s, ICH, { art: 'nimm', kiste: blick.id }); return null; }
  return blick;
}

function bild(jetzt) {
  requestAnimationFrame(bild);
  const dt = (jetzt - vorher) / 1000;
  vorher = jetzt;
  let blick = null;
  if (zustand === 'spiel') {
    blick = spielzug(dt);
    for (const e of s.ereignisse.splice(0)) BEI[e.typ]?.(e);
    if ((gesichert += dt) > 10) { gesichert = 0; ablage.speichereStand(s); }
  } else kamera.folge(s.spieler[ICH].x, s.spieler[ICH].z);
  anzeige.zeige(s, ICH, { kannNehmen: !!blick, brauchtKlick: eingabe.brauchtKlick() });
  welt.zeige(s, blick);
  if (zeichnen) welt.zeichne(kamera.kamera);
}

function groesse() {
  welt.groesse(innerWidth, innerHeight, Math.min(devicePixelRatio || 1, 2));
  kamera.kamera.aspect = innerWidth / innerHeight;
  kamera.kamera.updateProjectionMatrix();
}
addEventListener('resize', groesse);
groesse();
addEventListener('pointerdown', (e) => eingabe.merkeZeiger(e.pointerType), true);
document.addEventListener('visibilitychange', () => { if (document.hidden && zustand === 'spiel') pause(); klang.pause(document.hidden); });
addEventListener('pagehide', () => { if (zustand !== 'start') ablage.speichereStand(s); });

el('spielen').textContent = geladen ? L('Weiterspielen') : L('Spielen');
el('spielen').addEventListener('click', weiter);
el('spielen').hidden = false;

// Für die automatischen Tests
window.__spiel = { get stand() { return s; }, get zustand() { return zustand; }, set zeichnen(w) { zeichnen = w; }, kamera, klang };
requestAnimationFrame(bild);
