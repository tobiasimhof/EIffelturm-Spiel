// Verbindet Regeln, 3D-Welt, Steuerung und Oberfläche

import { L, LAND, zitat } from './daten/sprache.js';
import { fertig, neuesSpiel, schritt, laufenLassen, aktionAn, hinweisAn, naechsterSchritt, stationHier } from './regeln/spiel.js';
import { abstandZu } from './regeln/bewegung.js';
import { laufe } from './regeln/klettern.js';
import { bodenpunkt, imBlick } from './regeln/blick.js';
import { lagereEin, tauscheImLager, verkaufe } from './regeln/abgeben.js';
import { koennen, darfRinne, kaufe } from './regeln/ausbau.js';
import { abschnittVon, jePfeiler } from './regeln/turmbau.js';
import { alleHindernisse, alleVon, beginneBau, brichBauAb, dreheBau, hebeAnlageAuf, hebeAuf, hindernisseUeberall, kannDrehen, kannEinrasten, naechstesAusLager, nichtsHinstellen, stationenUeberall, stelleHin, zielOrt, zielOrtOben } from './regeln/bauen.js';
import { aufstellText } from './regeln/kran.js';
import { bandAnfang, bandHier, bandText, bandWeg, bandZelle, beginneBand, eigenes, hebeBandAuf, legeBand, neuerAnfang, nimmZurueck, setzeAnfang, wechsleBand } from './regeln/transport.js';
import { anlage } from './regeln/anlagen.js';
import { bodenHier, bodenHoehe, kannBand } from './regeln/oben.js';
import { buehneRuht, buehneWill, faehrtMit, fahre, haltHoehe, haltestellen, hatAufzug, inKabine, leiterAuf } from './regeln/aufzug.js';
import { ausgelernt, hoechstens, schneller, sprunghoehe } from './regeln/training.js';
import { hatSchlauch, lasseSchlauch } from './regeln/streik.js';
import { arbeiterNr, bildeAus, entlasse, holeNeueLeute, lageVon, nimmMit, prozent, schubVon, setzeAufBank, stelleEin } from './regeln/arbeiter.js';
import { inhaltVon, werke } from './regeln/werke.js';
import { WARE } from './daten/angebot.js';
import { BERUFE, MARKT } from './daten/arbeiter.js';
import { ARBEITER_AB, BAUARTEN, STATIONEN } from './daten/baustelle.js';
import { GERUEST, UEBER, ebeneNr, haengeSeiten } from './daten/geruest.js';
import { stockBis } from './regeln/spitze.js';
import { DANACH } from './daten/geschichte.js';
import { ALLES_DA, BLICK, FERNROHR_NEU, FERNROHRE, FUNDE } from './daten/fernrohr.js';
import { entdecke, imRohr, zielAuf } from './regeln/fernrohr.js';
import { JE_PFEILER, PFEILERNAME, SCHAFT, SCHAFT_AB, SPITZE_AB, STUECK, TURMTEILE } from './daten/turm.js';
import { FIGUR, GELD } from './daten/werte.js';
import { baueWelt } from './welt3d/welt.js';
import { baueEingabe } from './steuerung/eingabe.js';
import { baueKamera } from './steuerung/kamera.js';
import { baueAnzeige } from './oberflaeche/anzeige.js';
import { baueMenue, kannVollbild, vollbildAn } from './oberflaeche/menue.js';
import { baueMitnehmen, kurz } from './oberflaeche/mitnehmen.js';
import { baueKlang } from './oberflaeche/klang.js';
import { baueMusik } from './oberflaeche/musik.js';
import { IM_FILM } from './daten/musik.js';
import { stimmung } from './regeln/stimmung.js';
import { baueHandel } from './oberflaeche/handel.js';
import { baueFilmBild } from './oberflaeche/film.js';
import { baueFernrohrBild } from './oberflaeche/fernrohr.js';
import { alterStand, ladeStand, speichereStand, ladeEinstellungen, speichereEinstellungen } from './oberflaeche/ablage.js';

const el = (id) => document.getElementById(id);
const leinwand = el('bild');
const einst = ladeEinstellungen();
el('neuanfang').hidden = !alterStand();
let s = ladeStand() ?? neuesSpiel();
let zustand = 'start'; // start, spiel, pause, handel (Fenster eines Händlers), film (Anfang oder Ende), fernrohr

const klang = baueKlang(einst.laut);
const musik = baueMusik(einst.musik), mitMusik = !window.__ohneMusik; // in den Tests meistens aus
const anzeige = baueAnzeige();
const kamera = baueKamera();
kamera.schaue(s.figur.blick - Math.PI);
const welt = await baueWelt(leinwand, {
  fortschritt: (w) => { el('ladebalken').style.width = `${w * 100}%`; },
  // Ein Träger sitzt: Dort steigt „+1“ auf, bei einem polierten „+2“, bei einem Glanzstück „+30“. Je weiter weg, desto leiser. von: wo der Monteur steht, der ihn eingesetzt hat
  gelandet(p, von, geld = 1) {
    const weit = Math.hypot(p.x - s.figur.x, p.y - s.figur.y - 0.8, p.z - s.figur.z);
    klang.spiele('hammer', { leiser: (von ? 0.5 : 1) / (1 + weit / (von ? 3 : 8)) });
    if (von) return; // ein Monteur war es
    kamera.ruck(0.012);
    p.project(kamera.kamera);
    anzeige.turmPlus((p.x + 1) / 2, (1 - p.y) / 2, geld);
  },
});
const eingabe = baueEingabe(leinwand, {
  aufMenue: menueTaste, aufEsc: () => beendeBauen() || menueTaste(),
  knoepfe: { tun: el('tun'), drehen: el('drehen'), frei: el('frei'), umstellen: el('umstellen'), band: el('band'), wechseln: el('wahl'), nimmBand: el('wahl-band'), nimmRinne: el('wahl-rinne'), fertig: el('fertig'), einlagern: el('einlagern'), verkaufen: el('verkaufen'), anderes: el('anderes'), springen: el('springen'), halt1: el('halt1'), halt2: el('halt2'), halt3: el('halt3'), halt4: el('halt4') },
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
  leute: {
    stelleEin: (nr) => mitTon(stelleEin(s, nr) !== null, 'kauf'),
    holeNeue: () => mitTon(holeNeueLeute(s), 'kauf'),
    bildeAus: (id) => mitTon(bildeAus(s, id), 'hinstellen'),
    nimmMit: (id) => mitTon(nimmMit(s, id), 'hinstellen'),
    entlasse: (id) => mitTon(entlasse(s, id), 'zu'),
  },
});
// Ein Knopf im Fenster der Arbeiter: Hat es geklappt?
function mitTon(ok, ton) { klang.spiele(ok ? ton : 'nein'); if (ok) speichereStand(s); return ok; }
// zustand 'start': Beim Neuladen darf der bisherige Stand den neuen nicht wieder überschreiben
const mitnehmen = baueMitnehmen({ stand: () => s, klick: () => klang.spiele('klick'), neuLaden() { zustand = 'start'; location.reload(); } });
const menue = baueMenue(einst, {
  weiter, mitnehmen: mitnehmen.oeffne, klick: () => klang.spiele('klick'),
  speichern: () => speichereStand(s),
  neu() { s = neuesSpiel(); kamera.schaue(s.figur.blick - Math.PI); speichereStand(s); losgehts(); },
  film: (name) => starteFilm(name, true),
  geaendert() { wendeAn(); speichereEinstellungen(einst); },
  neuLaden: () => location.reload(), // gespeichert wird dabei von allein (pagehide)
});

function wendeAn() { klang.lautstaerke(einst.laut); musik.lautstaerke(einst.musik); welt.laub(einst.laub); welt.schatten(einst.schatten); welt.weich(einst.weich); welt.leuchten(einst.leuchten); welt.strahlen(einst.strahlen); welt.spiegel(einst.spiegel); welt.fein(einst.fein); kamera.sichtfeld(einst.sichtfeld); }
wendeAn();

function menueTaste() { if (mitnehmen.offen) mitnehmen.schliesse(); else ({ spiel: pause, pause: weiter, handel: weiter, film: filmBild.weiter, fernrohr: schaueAuf })[zustand]?.(); }
function weiter() {
  if (handel.offen) klang.spiele('zu');
  sammleKaeufe();
  if (neues.length) { anzeige.melde(L('Neu'), neues.splice(0).map((id) => [WARE[id].name, WARE[id].neu])); }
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

// Anfang und Ende (daten/geschichte.js). Die Tests schalten sie aus und sehen sie sich nur einmal eigens an (film.cjs)
const mitFilm = !window.__ohneFilm;
const ENDE_NACH = 8; // Sekunden nach dem letzten Träger: Erst liest man noch die Meldung und sieht die Fahne steigen
let filmStand = null, ausDemMenue = false, endeIn = 0;
const filmBild = baueFilmBild({ spiele: klang.spiele, fertig: filmFertig });
function starteFilm(name, menue1 = false) {
  zustand = 'film'; ausDemMenue = menue1;
  eingabe.aktiv(false);
  document.body.classList.remove('spielt');
  el('start').hidden = true;
  menue.schliesse(); handel.schliesse();
  // Am Anfang steht noch nichts, auch wenn man ihn sich später noch einmal ansieht
  const von = name === 'anfang' ? neuesSpiel() : s;
  filmStand = { ...von, figur: { ...von.figur }, hand: null, bau: null, bandbau: null, uebung: null, ereignisse: [] };
  delete filmStand.figur.luft;
  klang.starte(); klang.pause(false);
  filmBild.starte(name, s);
}
function filmFertig(name) {
  welt.filmEnde();
  filmStand = null;
  kamera.sichtfeld(einst.sichtfeld);
  const zumErstenMal = name === 'ende' && !s.ende;
  if (name === 'ende') { s.ende = true; speichereStand(s); }
  if (ausDemMenue) { pause(); return; }
  weiter();
  if (zumErstenMal) anzeige.melde(...DANACH, 'gold');
}
// Durch ein Fernrohr schauen. Solange läuft die Baustelle weiter
let rohr = null; // { nr, dreh, neig, feld: Sichtfeld, soll: wohin es zoomt, fund, seit }
const zoome = (um) => { if (rohr) rohr.soll = Math.min(BLICK.weit, Math.max(BLICK.nah, rohr.soll * (1 + um))); };
const rohrBild = baueFernrohrBild({ zurueck: () => schaueAuf(), zoome });
function schaueDurch(nr) {
  zustand = 'fernrohr';
  rohr = { nr, dreh: 0, neig: 0.52, feld: BLICK.anfang, soll: BLICK.anfang, fund: null, seit: 0 };
  document.body.classList.remove('spielt');
  eingabe.hole(); klang.spiele('auf');
}
function schaueAuf() {
  if (!rohr) return;
  const { w } = FERNROHRE[rohr.nr];
  kamera.schaue(w + rohr.dreh, 0.1); kamera.sichtfeld(einst.sichtfeld);
  rohr = null; rohrBild.weg(); klang.spiele('zu');
  weiter();
}
function rohrzug(dt) {
  const e = eingabe.hole(), tasten = (a, b) => (eingabe.ist(a) ? 1 : 0) - (eingabe.ist(b) ? 1 : 0), klemme = (v, a, b) => Math.min(b, Math.max(a, v));
  if (e.klicks.has('tun') || e.klicks.has('fertig')) { schaueAuf(); return; }
  // Je näher man heranzoomt, desto feiner dreht es sich
  const k = 0.0026 * einst.umsehen * (rohr.feld / 34);
  rohr.dreh = klemme(rohr.dreh - e.dx * k - (tasten('blickRechts', 'blickLinks') + tasten('rechts', 'links')) * dt * rohr.feld * 0.03, -BLICK.seite, BLICK.seite);
  rohr.neig = klemme(rohr.neig + e.dy * k + tasten('blickRunter', 'blickHoch') * dt * rohr.feld * 0.03, -BLICK.hoch, BLICK.runter);
  zoome(e.rad * 0.12 + tasten('zurueck', 'vor') * dt * 1.1);
  rohr.feld += (rohr.soll - rohr.feld) * Math.min(1, dt * 7);
  // Schaut man lange genug auf etwas Verstecktes, ist es entdeckt, und das Fernrohr zoomt von allein näher heran
  const w = FERNROHRE[rohr.nr].w + rohr.dreh, c = Math.cos(rohr.neig), richtung = [-Math.sin(w) * c, -Math.sin(rohr.neig), -Math.cos(w) * c], fund = imRohr(rohr.nr, richtung, rohr.feld, welt.fundOrt);
  rohr.seit = fund && fund === rohr.fund ? rohr.seit + dt : 0;
  rohr.fund = fund;
  if (fund && rohr.seit > BLICK.schaut && entdecke(s, fund.id)) rohr.soll = Math.min(rohr.soll, 6);
  const weit = Math.min(140, (FERNROHRE[rohr.nr].y + 1) / Math.max(0.2, -richtung[1])), { x, z } = FERNROHRE[rohr.nr];
  welt.fernrohr(s, dt, kamera.kamera, rohr.nr, rohr, [x + richtung[0] * weit, 0, z + richtung[2] * weit]);
  if (zeichnen) welt.zeichne(kamera.kamera);
  rohrBild.zeige(s, rohr.nr, fund && s.entdeckt.includes(fund.id) ? fund : null);
}

// Ein neues Spiel fängt mit dem Film an
function losgehts() { if (mitFilm && !s.spielzeit && !s.platziert) starteFilm('anfang'); else weiter(); }

// Was man bei einem Besuch gekauft hat. Steht nach dem Schließen kurz auf dem Bildschirm
const neues = [];
function sammleKaeufe() {
  for (const x of s.ereignisse) if (x.typ === 'gekauft' && !x.gemerkt) { x.gemerkt = true; if (WARE[x.ware].neu && !neues.includes(x.ware)) neues.push(x.ware); }
}

function sprich(haendler, mehr) {
  zustand = 'handel';
  eingabe.aktiv(false);
  klang.spiele('auf');
  handel.oeffne(haendler, s, mehr);
}

el('spielen').textContent = s.spielzeit > 0 ? L('Weiterspielen') : L('Spielen');
el('spielen').addEventListener('click', losgehts);
el('spielen-gross').addEventListener('click', () => { vollbildAn(); losgehts(); });
el('start-was').textContent = s.spielzeit > 0 ? L`Dein Stand: ${kurz(s)}` : '';
el('start-was').hidden = !(s.spielzeit > 0);
el('start-umzug').textContent = s.spielzeit > 0 ? L('Spielstand mitnehmen oder laden') : L('Spielstand von einem anderen Gerät laden');
el('start-umzug').addEventListener('click', () => { klang.spiele('klick'); mitnehmen.oeffne(); });
el('menueknopf').addEventListener('click', pause);
addEventListener('pointerdown', (e) => eingabe.merkeZeiger(e.pointerType), true);
document.addEventListener('visibilitychange', () => {
  if (document.hidden && zustand === 'spiel') pause();
  klang.pause(document.hidden);
  musik.pause(document.hidden);
});
addEventListener('pagehide', () => { if (zustand !== 'start') speichereStand(s); });

// Auflösung passt sich an, damit es auch auf schwächeren Geräten flüssig läuft
let schaerfe = Math.min(devicePixelRatio || 1, 2), langsam = 0, zuvor = 0;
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
const komma = (w) => w.toLocaleString(LAND);
const GELERNT = {
  staerke: (stufe) => [L`Stärke ${stufe}!`, L`Du trägst jetzt ${stufe} Blöcke oder Träger auf einmal.`],
  tempo: (stufe) => [L`Tempo ${stufe}!`, L`Du läufst jetzt ${Math.round((schneller(s) - 1) * 100)} % schneller als am Anfang.`],
  sprung: (stufe) => [L`Sprungkraft ${stufe}!`, L`Du springst jetzt ${komma(sprunghoehe(s))} m hoch.${stufe === 3 ? L(' Damit kommst du am Turm auf die Bretter mit rotem Rand.') : stufe === hoechstens('sprung') ? L(' Damit springst du von der Hebebühne gleich auf den nächsten Steg.') : ''}`],
};
const RUFE = ['Sacrebleu!', 'Zut alors!', 'Oh là là!', 'Mon Dieu!'];
let schrittTon = 0, arbeitTon = 0, gesichert = 0, klickRest = 0, sprungRest = 0, ruf = 0;

// Bedient wird, worauf man schaut. Mit dem Stift gilt kurz auch das, was man angetippt hat
let tipp = null; // { x, y, rest }: Stelle im Bild von -1 bis 1
// hoch: So viel höher oder tiefer als die Station darf man sein
const nah = (hoch = 1.5) => stationenUeberall(s).filter((st) => Math.abs((st.y ?? 0) - s.figur.y) < hoch && abstandZu(st, s.figur.x, s.figur.z).d < 1);
function gemeint(haelt) {
  // Beim Walzen bleibt man an der Station, auch wenn der Blick wandert. Bei der Sprungglocke auch, während man ausholt und springt, egal wie hoch
  const springt = s.uebung?.uebt === 'sprung' && (s.uebung.kraft !== null || s.figur.luft);
  const st = haelt && s.arbeit ? nah().find((x) => x.schluessel === s.arbeit.schluessel) : springt && nah(Infinity).find((x) => x.uebt === 'sprung');
  return st || (tipp && stationHier(s, kamera.strahl(tipp.x, tipp.y))) || stationHier(s, kamera.strahl());
}

// Auf welche Gießrinne oder welches Förderband zeigt man? Sie sind so hoch, dass man den Boden dahinter nicht sieht: Es zählt das erste Stück,
// das der Blick von oben nach unten trifft
const RINNE_HOEHEN = [0.3, 0.25, 0.2, 0.15, 0.1, 0.05, 0], BAND_HOEHEN = [0.49, 0.42, 0.31, 0.2, 0.13, 0.07, 0];
// So weit oben liegen nur Brücken, etwas tiefer auch ihre Auffahrten
const brueckenTeile = (hoch) => (hoch > 0.4 ? ['oben'] : hoch > 0.15 ? ['oben', 'hinauf', 'hinunter'] : null);
// Wohin zeigt man? [x, z], oben im Turm mit dem Boden dazu. hoch: so weit darüber zählt es schon
function zeigtAuf(x, y, weit, hindernisse, hoch = 0) {
  const boden = bodenHier(s);
  return boden ? [...kamera.boden(x, y, weit, [], bodenHoehe(s, boden) + hoch), boden] : kamera.boden(x, y, weit, hindernisse, hoch);
}
function stueckBei(rinne, x, y, weit, hindernisse) {
  if (!s.baender.some((b) => !!b.rinne === rinne)) return null;
  for (const hoch of rinne ? RINNE_HOEHEN : BAND_HOEHEN) {
    const ort = zeigtAuf(x, y, weit, hindernisse, hoch), hier = bandHier(s, ort, 0, rinne ? null : brueckenTeile(hoch));
    if (hier && !!hier.band.rinne === rinne) return { ...hier, ort };
  }
  return null;
}

// Was macht die Taste Q gerade? Umstellen kann man alles, was man genau anschaut, auch die großen Anlagen
function umstellbar() {
  if (s.bandbau) return s.bandbau.von ? { art: 'abbrechen', text: s.bandbau.band ? L('Letztes Stück zurück') : L('Doch nicht') } : null;
  if (s.bau) return { art: 'abbrechen', text: L('Doch nicht') };
  if (inKabine(s)) return null; // hier drückt man nur Knöpfe
  const oben = s.figur.y > 1, wartet = naechstesAusLager(s);
  if (wartet && !wartet.weg && !(oben && nichtsHinstellen(s))) return { art: 'aufstellen', text: oben && !(wartet.art === 'sammel' && bodenHier(s) === 'buehne') ? L`${BAUARTEN[wartet.art].name} an den Steg hängen` : L`${BAUARTEN[wartet.art].name} aufstellen` };
  const strahl = kamera.strahl(), alle = imBlick(s.figur, stationenUeberall(s), strahl), genau = alle[0]?.w === 0 ? alle[0].station : null;
  // Ein Band meint man, wenn man direkt darauf schaut oder darauf steht. Weg kommt es ab dieser Stelle bis zum Ende
  const b = genau || (oben && !bodenHier(s)) ? null : stueckBei(true, 0, 0, 1.6) ?? stueckBei(false, 0, 0, 1.6) ?? bandHier(s, zeigtAuf(0, 0, 1.6), 0.2) ?? bandHier(s, undefined, 0.1);
  if (b) return { art: 'band', band: b.band, nr: b.nr, text: b.nr ? L`${b.band.rinne ? L('Rinne') : L('Band')} ab hier aufheben (${b.band.zellen.length - b.nr} von ${b.band.zellen.length})` : L`${b.band.rinne ? L('Gießrinne') : L('Förderband')} aufheben` };
  // Nicht mit vollen Händen und nicht mitten in der Arbeit
  if (genau && !genau.baute) return ['loeschwagen', 'aufzug', 'radunten', 'radoben', 'fernrohr'].includes(genau.art) || s.hand || s.arbeit || s.uebung?.serie ? null : { art: 'anlage', id: genau.schluessel, text: L`${genau.art === 'haendler' ? L('Stand') : genau.name} umstellen` };
  // Was man selbst ins Lager gelegt hat, drängt sich nicht vor: Umstellen kann man weiter alles, was man genau anschaut
  if (wartet && !genau) return { art: 'aufstellen', text: L`Aus dem Lager: ${BAUARTEN[wartet.art].name}` };
  const baute = genau?.baute ?? alle.find((e) => e.station.baute)?.station.baute;
  return baute ? { art: 'umstellen', baute, text: L`${BAUARTEN[baute.art].name} umstellen` } : null;
}
function stelleUm() {
  const u = umstellbar();
  if (!u) return;
  if (u.art === 'abbrechen') { if (s.bandbau) nimmZurueck(s); else brichBauAb(s); }
  else if (u.art === 'band') hebeBandAuf(s, u.band, u.nr);
  else if (u.art === 'aufstellen') beginneBau(s);
  else if (u.art === 'anlage') hebeAnlageAuf(s, u.id);
  else hebeAuf(s, u.baute);
  klang.spiele('klick');
}
// Der Umriss steht dort, wo man hinschaut, höchstens ein paar Schritte weit weg.
// Hinter Hohem wie dem Ofen oder einem Stand verschwindet er nicht, sondern bleibt davor
function bauOrt() {
  if (!s.bau) return null;
  if (s.figur.y > 1) {
    const strahl = kamera.strahl(), dort = zielOrtOben(s, ...bodenpunkt({ ...strahl, y: strahl.y - s.figur.y }, 2.6));
    return { ...dort, text: aufstellText(s, dort) };
  }
  const [x, z] = kamera.laufrichtung(1, 0), [px, pz] = kamera.boden(0, 0, STATIONEN[s.bau.baute.art] ? 4.6 : 3.4), max = Math.max(1, Math.hypot(px - s.figur.x, pz - s.figur.z));
  const hohe = alleHindernisse(s).filter((o) => o.h >= 1);
  const frei = (w) => !hohe.some((o) => Math.abs(s.figur.x + x * w - o.x) < o.b / 2 && Math.abs(s.figur.z + z * w - o.z) < o.t / 2);
  let weit = 0.6;
  while (weit < max && frei(weit + 0.1)) weit += 0.1;
  const ort = zielOrt(s, s.figur.x + x * weit, s.figur.z + z * weit);
  return { ...ort, text: aufstellText(s, ort) };
}

// Förderband legen: Jeder Klick legt es bis dorthin, wohin man zeigt, und am Ende geht es gleich weiter.
// Wer die Taste hält, sieht den Weg und legt beim Loslassen. Am Eingang einer Station ist es von selbst fertig
const BAND_WEIT = 9; // so weit reicht man von der Figur aus
let hielt = false, bandZug = null, zuletztRinne = null;
// Förderband oder Gießrinne? Schaut man auf den Ofen, eine Rinne oder ein Band, ist das gemeint, sonst das, was man zuletzt gebaut hat
function beginneBauen() {
  if (!beginneBand(s, true) || !s.bandbau.rinne) return;
  const rinne = zuletztRinne ?? !s.baender.some((b) => b.rinne), wo = [0, 0, BAND_WEIT, alleHindernisse(s)];
  // Direkt auf ein Förderband geschaut: Dort zweigt man ab. Nur die allererste Gießrinne geht vor
  if (stueckBei(false, ...wo) && !stueckBei(true, ...wo) && s.baender.some((b) => b.rinne)) wechsleBand(s, false);
  else if (!rinne && !stueckBei(true, ...wo) && !bandAnfang(s, ...kamera.boden(...wo))) wechsleBand(s, false);
}
function waehle(rinne) { if (wechsleBand(s, rinne)) zuletztRinne = s.bandbau.rinne; }
// Esc oder „Fertig“: hört auf zu bauen. Was man gerade hinstellen wollte, kommt zurück
function beendeBauen() {
  if (zustand !== 'spiel' || (!s.bandbau && !s.bau)) return false;
  if (s.bandbau) s.bandbau = null; else brichBauAb(s);
  klang.spiele('klick');
  return true;
}
function ziehBand(e, haelt) {
  if (!s.bandbau) { bandZug = null; hielt = haelt; return; }
  const b = s.bandbau, klick = e.klicks.has('tun');
  // Mit der Maus: wohin man schaut. Der Stift zeigt direkt auf den Boden. Es zählt, wo er aufsetzt, auch wenn er gleich weiterzieht
  const stift = e.ansatz ?? e.punkt, wo = [...(stift ? imBild(stift) : [0, 0]), BAND_WEIT, alleHindernisse(s)], hier = stueckBei(b.rinne, ...wo);
  const p = hier?.ort ?? zeigtAuf(...wo), darauf = (hier ?? bandHier(s, p, 0))?.band ?? null;
  if (!b.von && klick) { const anfang = bandAnfang(s, ...p); if (anfang) setzeAnfang(s, anfang); klang.spiele(anfang ? 'klick' : 'nein'); }
  // Zeigt man beim Rinnenlegen auf eine andere Rinne oder den Ofen, geht es dort weiter. Beim Förderband auf dem eigenen Band
  let neu = haelt && !klick ? null : neuerAnfang(s, ...p);
  if (neu && klick) { setzeAnfang(s, neu); klang.spiele('klick'); neu = null; }
  const zelle = neu ? neu.zelle : b.von ? (darauf && (darauf === b.band || eigenes(s, darauf)) ? b.von : bandZelle(s, p[0], p[1], true, p[2])) : bandAnfang(s, ...p)?.zelle ?? null;
  const id = `${b.rinne}|${b.von}|${zelle}|${!!neu}|${s.umbau}|${s.geld}`;
  if (bandZug?.id !== id) bandZug = { id, neu: !!neu, ...(b.von && !neu ? bandWeg(s, b.von, zelle, b.band, b.rinne) : { zellen: zelle ? [zelle] : [], geht: !!zelle, grund: zelle ? null : 'weg' }) };
  bandZug.text = bandText(s, zelle, bandZug);
  bandZug.rinne = b.rinne;
  if (b.von && !neu && !haelt && (hielt || klick)) {
    if (bandZug.geht) { legeBand(s, b.von, zelle, !!darauf); bandZug = null; } else if (bandZug.grund !== 'kurz') klang.spiele('nein');
  }
  hielt = haelt;
}

// So weit ist man von einem Ofen oder Walzwerk weg, und vom nächsten Walzwerk, das gerade läuft
const entfernt = (st) => { const o = st.baute ?? anlage(s, st.art); return Math.hypot(s.figur.x - o.x, s.figur.y, s.figur.z - o.z); };
const walztBei = (stand) => Math.min(...werke(stand, 'walzwerk').filter((st) => inhaltVon(stand, st).lauf > 0).map(entfernt));

const imBild = (p) => [(p.x / innerWidth) * 2 - 1, 1 - (p.y / innerHeight) * 2]; // aus Pixeln

const aufHolz = () => s.figur.y > 0.7; // Treppe, Stege und Bretter. Die Steinsockel sind niedriger

function spielzug(dt) {
  const e = eingabe.hole();
  const tasten = (a, b) => (eingabe.ist(a) ? 1 : 0) - (eingabe.ist(b) ? 1 : 0);
  const k = 0.0026 * einst.umsehen;
  // Zeichnet der Stift ein Band bis an den Rand, dreht sich der Blick mit
  const rand = s.bandbau?.von && e.punkt && eingabe.ist('tun') ? imBild(e.punkt)[0] : 0;
  const mit = Math.abs(rand) > 0.86 ? Math.sign(rand) * dt * 1.2 : 0;
  kamera.drehe(e.dx * k + mit + tasten('blickRechts', 'blickLinks') * dt * 2.2, e.dy * k + tasten('blickRunter', 'blickHoch') * dt * 1.3);

  if (e.klicks.has('umstellen')) stelleUm();
  if (inKabine(s)) haltestellen(s).forEach(({ id }, i) => { if (e.klicks.has(`halt${i + 1}`) && !fahre(s, id) && haltHoehe(s, id) === null) klang.spiele('nein'); });
  // Was man gerade in der Hand hat: weglegen, verkaufen oder gegen etwas anderes aus dem Lager tauschen
  if (e.klicks.has('einlagern') && (!s.bau && hatSchlauch(s) ? lasseSchlauch(s) : s.hand?.art === 'arbeiter' && !s.bau ? setzeAufBank(s) : lagereEin(s))) klang.spiele('hinstellen');
  if (e.klicks.has('verkaufen') && s.bau && !verkaufe(s)) klang.spiele('nein');
  const tauscht = !!s.bau && (e.klicks.has('band') || e.klicks.has('anderes'));
  if (tauscht && tauscheImLager(s)) klang.spiele('klick');
  // Bänder verlegt man am Boden, auf der ersten Etage und auf der Hebebühne. Geht man weg, ist Schluss
  if (s.bandbau && (!kannBand(s) || (s.bandbau.von && s.bandbau.von[2] !== bodenHier(s)))) s.bandbau = null;
  const mitRinne = darfRinne(s) && !bodenHier(s);
  // B öffnet das Bauen und wechselt dann zwischen Förderband und Gießrinne. Ohne Gießrinne hört man mit B wieder auf
  if (e.klicks.has('band') && !s.bandbau && !s.bau && kannBand(s)) { beginneBauen(); klang.spiele('klick'); }
  else if (s.bandbau) {
    if (e.klicks.has('fertig') || (e.klicks.has('band') && !mitRinne)) beendeBauen();
    else if (e.klicks.has('band') || e.klicks.has('wechseln')) { waehle(); klang.spiele('klick'); }
    else if (e.klicks.has('nimmBand') || e.klicks.has('nimmRinne')) { waehle(e.klicks.has('nimmRinne')); klang.spiele('klick'); }
  }
  eingabe.malen(!!s.bandbau);
  ziehBand(e, eingabe.ist('tun'));
  if (e.klicks.has('frei') && kannEinrasten(s)) { s.freiBauen = !s.freiBauen; klang.spiele('klick'); }
  if (e.klicks.has('drehen') && kannDrehen(s)) { dreheBau(s); klang.spiele('klick'); }
  klickRest = e.klicks.has('tun') && !s.bandbau ? KLICK_GILT : klickRest - dt;
  if (s.bau && klickRest > 0) {
    klickRest = 0;
    const dort = bauOrt();
    if (!dort.passt || !stelleHin(s, dort)) klang.spiele('nein');
  }

  // Kurz vor der Landung gedrückt zählt noch
  sprungRest = e.klicks.has('springen') ? 0.15 : sprungRest - dt;
  const haelt = eingabe.ist('tun');
  // Der Stift meldet das Antippen erst beim Abheben. Beim Training zählt, wann er aufgesetzt hat
  const vor = e.tipp ? Math.max(0, performance.now() - e.tipp.seit) / 1000 * tempo : 0;
  if (e.tipp) { const [x, y] = imBild(e.tipp); tipp = { x, y, rest: KLICK_GILT }; } else if (tipp && !haelt && (tipp.rest -= dt) <= 0) tipp = null;
  // Das Wasser aus dem Schlauch folgt dem Stift, und beim Einsetzen im Akkord auch die Stelle am Turm
  if (e.halt && tipp && (hatSchlauch(s) || (koennen(s).akkord && s.hand?.art === 'traeger'))) [tipp.x, tipp.y] = imBild(e.halt);
  const richtung = kamera.laufrichtung(tasten('vor', 'zurueck'), tasten('rechts', 'links'));
  let laeuft = false, arbeitet = false, station = null;
  const hindernisse = hindernisseUeberall(s);
  // Bei wenigen Bildern pro Sekunde in kleinen Schritten rechnen, damit nichts in Zeitlupe läuft
  const schritte = Math.ceil(dt / 0.05);
  for (let i = 0; i < schritte; i++) {
    station = gemeint(haelt);
    arbeitet = haelt && !!station && !!aktionAn(s, station)?.dauer;
    // Beim Arbeiten bleibt man stehen
    laeuft = laufe(s, ...(arbeitet ? [0, 0] : richtung), dt / schritte, hindernisse, sprungRest > 0 && !arbeitet);
    if (s.figur.luft) sprungRest = Math.min(sprungRest, s.figur.luft.vy > 0 ? 0 : sprungRest);
    if (schritt(s, dt / schritte, station, { haelt, klick: klickRest > 0, vor })) klickRest = 0;
  }
  if (arbeitet) laeuft = false;
  s.figur.blick = Math.atan2(...kamera.laufrichtung(1, 0));
  meldeEreignisse();

  schrittTon -= dt;
  if (laeuft && !s.figur.luft && schrittTon <= 0) { schrittTon = FIGUR.schritt / schneller(s); klang.spiele(aufHolz() ? 'schrittHolz' : 'schritt'); }
  arbeitTon -= dt;
  if (arbeitTon <= 0 && ((arbeitet && s.arbeit?.id === 'walzen') || walztBei(s) < Infinity)) { arbeitTon = 0.5; klang.spiele('blech', { hoehe: 0.6, leiser: arbeitet ? 0.6 : 0.3 / (1 + walztBei(s) / 8) }); }
  const aktion = station && aktionAn(s, station), haufen = aktion?.schlag ? station.art : null, spritzt = haelt && !!aktion?.strahl;
  return { laeuft, arbeitet, station, haelt, haufen, spritzt };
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
    welt.ereignis(x, kamera.strahl(), kamera.kamera);
    if (x.typ === 'erledigt' && TON[x.id]) klang.spiele(TON[x.id]);
    if (x.typ === 'geschlagen') { schlagTon(x); kamera.ruck(0.012 + x.anteil * 0.02); }
    if (x.typ === 'losgebrochen') { klang.spiele('werfen', { hoehe: 1.3, leiser: 0.6 }); anzeige.kiloPlus(); }
    if (x.typ === 'automatik') {
      klang.spiele('glocke');
      anzeige.melde(L('5 Träger auf dem Tisch!'), [L('Jetzt darfst du automatisieren: Förderbänder und Maschinen erst bei den Upgrades freischalten, dann geht es bei den Werkzeugen weiter.')]);
    }
    // Jeder Treffer in Folge klingt etwas höher
    if (x.typ === 'geuebt') {
      const hoeher = Math.min(10, x.serie) * 0.06;
      if (x.treffer) anzeige.xpPlus(x.xp);
      if (!x.treffer) { klang.spiele('hammer', { hoehe: 0.6, leiser: 0.45 }); kamera.ruck(0.02); }
      else if (x.uebt === 'staerke') klang.spiele('blech', { hoehe: 0.8 + hoeher, leiser: 0.9 });
      else if (x.uebt === 'tempo') klang.spiele('schrittHolz', { hoehe: 0.85 + hoeher, leiser: 1.6 });
      else klang.spiele('glocke', { hoehe: 1.3 + hoeher, leiser: 0.45 });
    }
    if (x.typ === 'gelernt') {
      klang.spiele('glocke', { hoehe: 1.25, leiser: 0.8 });
      klang.spiele('kauf', { leiser: 0.8 });
      const [titel, text] = GELERNT[x.uebt](x.stufe);
      anzeige.melde(titel, [`${text}${ausgelernt(s, x.uebt) ? L(' Mehr geht nicht.') : ''}`], 'gold');
      speichereStand(s);
    }
    if (x.typ === 'zu-schwer') anzeige.melde(L('Mehr kannst du noch nicht tragen'), [L('An der Hantel im Trainingspark bei den Händlern wirst du stärker. Du musst nicht hin, aber es spart dir Wege.')]);
    if (x.typ === 'abgekuehlt') klang.spiele('blech', { hoehe: 1.5, leiser: 0.6 });
    if (x.typ === 'geschmolzen') klang.spiele('werfen', { hoehe: 0.7, leiser: 0.5 / (1 + entfernt(x.werk) / 8) });
    if (x.typ === 'hingestellt') { klang.spiele('hinstellen'); speichereStand(s); }
    // Bandstücke kosten beim Ziehen und bringen beim Aufheben ihr Geld zurück
    if (x.typ === 'aufgehoben') { klang.spiele('geld', { leiser: 0.7 }); speichereStand(s); }
    if (x.typ === 'verkauft') klang.spiele('kauf');
    if (x.typ === 'verkauft' || x.typ === 'eingelagert') speichereStand(s);
    if (['hingestellt', 'aufgehoben', 'verkauft'].includes(x.typ) && x.geld) anzeige.geldPlus(x.geld);
    if (x.typ === 'abschnitt') {
      const a = x.abschnitt, weiterMit = abschnittVon(s, a.pfeiler);
      klang.spiele('glocke', { hoehe: 1.25, leiser: 0.8 });
      klang.spiele('kauf', { leiser: 0.8 });
      anzeige.praemie(x.praemie);
      anzeige.melde(L`${a.name}: fertig!`, [[L`+${x.praemie} Prämie`, a.davor >= SCHAFT_AB ? L`Diese Ecke ist so weit. Sind es alle vier, ${a.voll >= SPITZE_AB ? L('geht es weiter hinauf') : L('steigt die Hebebühne')}.` : weiterMit ? L`Als Nächstes ${a.pfeiler > 1 || a.davor >= JE_PFEILER ? L`an Pfeiler ${a.pfeiler + 1}` : L('am Turm')}: ${weiterMit.name}` : `${PFEILERNAME[a.pfeiler]} ${a.voll > JE_PFEILER ? L('ist mit seinem Teil fertig') : L('steht')}!`]], 'gold');
    }
    if (x.typ === 'arbeiter-da') {
      klang.spiele('glocke', { hoehe: 1.1 });
      anzeige.melde(L`${ARBEITER_AB} Träger sitzen!`, [L('Neu neben den Händlern: Am dritten Stand stellst du Arbeiter ein. Jeder macht eine Maschine schneller, zum Beispiel ein Schmelzer den Ofen.'), L`Alle paar Minuten stehen andere zur Wahl. Mit etwas Glück ist jemand richtig Gutes dabei. Der erste in jedem Beruf kostet nur ${MARKT.erster}.`, L('In der Nähe ist auch die Ausbildung. Dort lernen sie dazu.')], 'gold');
      speichereStand(s);
    }
    if (x.typ === 'pfeiler-fertig') {
      klang.spiele('glocke');
      if (x.pfeiler < 2) klang.spiele('hinstellen', { hoehe: 0.6 }); // der Zaun fällt
      anzeige.melde(L`Der ${[L('erste'), L('zweite'), L('dritte'), L('vierte')][x.pfeiler]} Pfeiler steht!`, pfeilerText(x.pfeiler), 'gold');
    }
    if (x.typ === 'schritt-fertig') {
      klang.spiele('glocke', { hoehe: 0.8 });
      anzeige.melde(...(x.nr === 1 ? [L('Die erste Etage steht!'), [L('Oben kommst du jetzt zu Fuß von Pfeiler zu Pfeiler, ohne hinunterzugehen. Auch in der Mitte liegt jetzt Boden.'), ...WEITER_HINAUF, AUFZUG_NEU]]
        : x.nr === 2 ? [L('Jetzt kommt die zweite Etage!'), ZWEITE_BEGINNT]
          : x.nr === 3 ? [L('Die zweite Etage steht!'), [...(hatAufzug(s) ? [L('Der Aufzug hält jetzt auch hier: Taste 3. Zur Hebebühne kommst du ab jetzt mit Taste 4.')] : []), FERNROHR_NEU, ...schaftBeginnt()]]
            : x.nr === 4 ? [L('Der Schaft steht!'), [L('Du bist 275 Meter hoch. So hoch hat vorher noch niemand gebaut.'), ...SPITZE_BEGINNT]]
              : x.nr === 5 ? [L('Nur noch der Fahnenmast!'), [L('Sechs Stücke, dann ist es geschafft. Eine Leiter führt auf das Dach der Laterne.')]]
                : [L('Der Turm steht!'), [L`Alle ${TURMTEILE.length.toLocaleString(LAND)} Träger sitzen. Schau hinauf, da steigt die Fahne.`, L('Am 31. März 1889 hat Gustave Eiffel sie hier oben selbst gehisst. Er ist dafür die Treppe gelaufen.')]]), 'gold');
      if (x.nr === 6) endeIn = ENDE_NACH;
      speichereStand(s);
    }
    if (x.typ === 'neu-oben') { klang.spiele('glocke'); anzeige.melde(L('Am Turm geht es weiter!'), [ETAGE_BEGINNT, WEITER_HINAUF, ZWEITE_BEGINNT, schaftBeginnt(), SPITZE_BEGINNT][x.nr - 1], 'gold'); }
    if (x.typ === 'dritte-etage') { klang.spiele('glocke', { hoehe: 0.8 }); klang.spiele('hinstellen', { hoehe: 0.6 }); if (x.geld) anzeige.geldPlus(x.geld); anzeige.melde(L('Die dritte Etage steht!'), [L`Hier ist jetzt Schluss für die Hebebühne. ${x.stationen ? L`Was darauf stand, liegt in deinem Lager, und alle Träger daraus im Trog am Wasserrad.` : L('Träger holst du ab jetzt aus dem Trog am Wasserrad.')}`, L`${x.leute ? L('Deine Monteure haben Feierabend: ') : ''}Die Spitze baust du ganz allein. Der Aufzug hält hier oben mit Taste 4.`], 'gold'); speichereStand(s); }
    if (x.typ === 'abschnitt' && x.abschnitt.name === L('Kuppel, unterer Teil') && stockBis(s) === 1) anzeige.melde(L('Links führt jetzt eine Treppe hinauf'), [L('Einen Zaun hat sie nicht. Wer hinunterfällt, landet meistens auf der Etage. Meistens.')]);
    if (x.typ === 'aufzug-neu') { klang.spiele('glocke'); anzeige.melde(L('Neu auf der ersten Etage'), [L('In der Mitte liegt jetzt Boden, und um den Schacht läuft ein Geländer.'), AUFZUG_NEU], 'gold'); }
    if (x.typ === 'monteure-weg') { klang.spiele('kauf'); anzeige.geldPlus(x.geld); anzeige.melde(L('Vier Monteure reichen jetzt'), [[`+${x.geld}`, L`für ${x.zahl === 1 ? L('einen Monteur, der') : L`${x.zahl} Monteure, die`} jetzt woanders arbeitet${x.zahl === 1 ? '' : 'en'}. Deine besten vier sind geblieben.`], L('Jeder baut an seinem eigenen Pfeiler.')], 'gold'); speichereStand(s); }
    if (x.typ === 'training-neu') { klang.spiele('glocke'); anzeige.melde(L('Im Trainingspark geht es weiter'), [L`Stärke bis ${hoechstens('staerke')}, Tempo und Sprungkraft bis ${hoechstens('tempo')}.`, L('An der Hantel bringt eine lange Serie jetzt bis zu 12 XP je Treffer. Dafür wird der Zeiger immer schneller.')], 'gold'); }
    if (x.typ === 'polier-neu') { klang.spiele('glocke'); anzeige.melde(L('Neu: die Poliermaschine'), [L('Sie sitzt am Walzwerk und poliert jeden Träger. Eingesetzt bringt er dann 2 Geld statt 1.'), L('Du bekommst sie beim Händler für Werkzeuge, eine je Walzwerk.')], 'gold'); }
    if (x.typ === 'blank-neu') { klang.spiele('glocke'); anzeige.melde(L('Polierte Träger siehst du jetzt am Turm'), [L('Alles, was du oder deine Monteure ab jetzt poliert einsetzen, bleibt dort blanker Stahl.'), L('Was schon sitzt, bleibt braun.')], 'gold'); }
    if (x.typ === 'glueck-neu') { klang.spiele('glocke'); anzeige.melde(L('Neu: Glück'), [L`Mit etwas Glück wird ein Träger beim Polieren zum Glanzstück. Er ist golden und bringt beim Einsetzen ${GELD.glanz} Geld.`, L('Glück gibt es beim Händler für Upgrades auf einer eigenen Seite.')], 'gold'); }
    // Zwei helle Glöckchen, weiter weg leiser, aber auch oben am Turm noch zu hören
    if (x.typ === 'glanzstueck' && x.funkelt) { const leiser = Math.max(0.22, 0.8 / (1 + entfernt(x.werk) / 8)); klang.spiele('glocke', { hoehe: 2.1, leiser }); setTimeout(() => klang.spiele('glocke', { hoehe: 2.8, leiser: leiser * 0.8 }), 110); }
    if (x.typ === 'glanzstueck' && x.erstes) { anzeige.melde(L('Dein erstes Glanzstück!'), [[`+${GELD.glanz}`, L('Geld, sobald es am Turm sitzt.')], L('Es kommt golden aus dem Walzwerk. Genommen und eingesetzt werden Glanzstücke immer zuerst.')], 'gold'); speichereStand(s); }
    if (x.typ === 'rad-neu') { klang.spiele('glocke'); anzeige.melde(L('Neu in deinem Aufzug'), [RAD_NEU, L('Oben auf der Hebebühne geht es genauso weiter: vom Wasserrad zu Sammelstationen, die du dort hinstellst.')], 'gold'); }
    meldeAufzug(x);
    if (x.typ === 'gegossen') klang.spiele('werfen', { hoehe: 0.8, leiser: 0.3 / (1 + Math.hypot(x.baute.x - s.figur.x, x.baute.z - s.figur.z) / 5) });
    // Was die Bänder bringen, klingt leiser als das, was man selbst abgibt
    if (x.typ === 'angekommen') klang.spiele(x.art === 'block' || x.art === 'traeger' ? 'blech' : 'werfen', { leiser: 0.35 / (1 + Math.hypot(x.station.x - s.figur.x, (x.station.y ?? 0) - s.figur.y, x.station.z - s.figur.z) / 5) });
    // Der Kran: Träger klirren, wenn er sie anhängt und oben ablegt
    if (x.typ === 'gehoben' || x.typ === 'angehaengt') klang.spiele('blech', { hoehe: x.typ === 'gehoben' ? 0.8 : 1.1, leiser: 0.6 / (1 + Math.hypot(x.station.x - s.figur.x, (x.station.y ?? 0) - s.figur.y, x.station.z - s.figur.z) / 5) });
    if (x.typ === 'platziert' && !x.von && !x.mit) { klang.spiele('geld', { leiser: 0.8, hoehe: x.guete === 2 ? 1.35 : 1 }); speichereStand(s); }
    if (x.typ === 'erstattet') { klang.spiele('kauf'); anzeige.geldPlus(x.geld); anzeige.melde(L('Du bekommst Geld zurück'), [[`+${x.geld}`, L('für die Verbesserungen, die Ofen, Formen, Walze, Greifarme und Kran schneller gemacht haben. Es gibt sie nicht mehr.')], L`Dafür kommen Arbeiter, sobald ${ARBEITER_AB} Träger am Turm sitzen. Sie machen jede Maschine schneller.`], 'gold'); speichereStand(s); }
    meldeArbeiter(x);
    meldeStreik(x);
    if (x.typ === 'gesprungen') klang.spiele(aufHolz() ? 'schrittHolz' : 'schritt', { hoehe: 1.25 });
    if (x.typ === 'gelandet') {
      const wucht = Math.min(1, x.tief / 4);
      if (x.tief > 0.15 || x.heu) kamera.federe(x.heu ? 0.4 : 0.12 + wucht * 0.28);
      klang.spiele(x.heu || x.tief > 1.2 ? 'werfen' : aufHolz() ? 'schrittHolz' : 'schritt', { hoehe: x.heu ? 1.4 : 1 - wucht * 0.3, leiser: x.heu ? 0.7 : 0.6 + wucht * 0.4 });
      if (x.liegt) { anzeige.ruf(RUFE[ruf++ % RUFE.length], x.liegt); }
    }
    if (x.typ === 'ebene') {
      klang.spiele('hinstellen');
      if (x.pfeiler && x.stufe === 1) anzeige.melde(L('Auch hier steht die erste Treppe!'), [L`Sammelstationen und Kräne hängst du an diesem Pfeiler ${haengeSeiten(x.pfeiler)} an den Steg.`]);
      else if (x.stufe === 1) anzeige.melde(L('Die erste Treppe steht!'), [L('Sie wächst mit dem Turm. Von jedem Steg erreichst du das Stück darüber.'), L('Mit der Leertaste springst du, auch über das Seil.'), L('Im Trainingspark lernst du, schneller zu laufen und höher zu springen.')]);
      else anzeige.melde(L('Treppe und Steg reichen jetzt höher'), [L`Du kommst ${x.pfeiler > 1 ? L`an Pfeiler ${x.pfeiler + 1} ` : ''}auf Ebene ${x.stufe}.`, ...(leiterAuf(GERUEST[ebeneNr(x.pfeiler, x.stufe)], buehneRuht(s)) && !buehneWill(s) ? [L('Von der Hebebühne führt an der Ecke zur Mitte eine Leiter dorthin.')] : [])]);
    }
    if (x.typ === 'haendler') sprich(x.haendler);
    if (x.typ === 'fernrohr') schaueDurch(x.nr);
    if (x.typ === 'fernrohr-neu') { klang.spiele('glocke'); anzeige.melde(L('Neu auf der zweiten Etage'), [FERNROHR_NEU], 'gold'); }
    if (x.typ === 'entdeckt') {
      klang.spiele('glocke', { hoehe: 1.9, leiser: 0.6 }); klang.spiele('geld', { hoehe: 1.3, leiser: 0.6 });
      speichereStand(s);
      if (x.alle) anzeige.melde(...ALLES_DA, 'gold');
    }
    if (x.typ === 'mannschaft') sprich('arbeiter', { wer: x.wer, eigene: true });
  }
}

// Neues von den Arbeitern. Beim Einsetzen steht nur beim ersten Mal je Beruf eine Meldung da
const eingearbeitet = new Set();
const ETAGE_BEGINNT = [L('Jetzt baust du oben an allen vier zugleich weiter. Jeder Pfeiler streckt sich bis zur Mitte zu seinen Nachbarn: Das wird die erste Etage.'), L('Nach jedem Feld wächst der Boden mit, von dort erreichst du das nächste.')];
const WEITER_HINAUF = [L('Alle vier Pfeiler wachsen jetzt gleichzeitig weiter, bis zur zweiten Etage. Die Treppen gehen von der ersten Etage aus hinauf.'), L('Kräne darfst du jetzt bis zu 16 haben. Häng sie auf Höhe der Etage außen an den Steg, dort heben sie weiter.')];
const ZWEITE_BEGINNT = [L('Alle vier Pfeiler sind gleich hoch. Jeder streckt sich jetzt oben zu seinen beiden Nachbarn.'), L('Es sind nur zwei Felder je Pfeiler, und nach jedem wächst der Boden mit.')];
const schaftBeginnt = () => [L`Ab hier ist der Turm ein einziger Schaft, und du baust an seinen vier Ecken. Mit jedem Träger wächst er gleich um ein ganzes Stück aus ${STUECK} Teilen.`, hatAufzug(s) ? L('Träger holst du auf der Hebebühne, gebaut wird eine Ebene tiefer. Sind alle vier Ecken so weit, steigt sie weiter.') : L('Dafür brauchst du den Aufzug mit der Hebebühne: Den Bauplan gibt es bei den Upgrades.')];
const SPITZE_BEGINNT = [L('Jetzt kommt die Spitze. Zuerst die dritte Etage: Die baust du noch vom Rundgang aus, und deine Monteure helfen mit.')];
const RAD_NEU = L('In der Mitte dreht sich ein Wasserrad und hebt Träger hinauf. Zieh auf der ersten Etage Förderbänder von den Sammelstationen am Steg dorthin: Taste B.');
const AUFZUG_NEU = L('Bei den Upgrades gibt es dafür einen neuen Bauplan.');
// Kabine und Hebebühne
function meldeAufzug(x) {
  if (x.typ === 'kabine-los') { klang.spiele('klick'); klang.spiele('blech', { hoehe: 0.6, leiser: 0.5 }); }
  if (x.typ === 'kabine-da') klang.spiele('glocke', { hoehe: 1.6, leiser: x.drin ? 0.45 : 0.3 });
  if (x.typ === 'buehne-steigt') {
    klang.spiele('blech', { hoehe: 0.5, leiser: 0.8 });
    klang.spiele('glocke', { hoehe: 0.9, leiser: 0.7 });
    // Im Schaft kommt das alle paar Minuten. Nur beim ersten Mal ist etwas neu
    if (x.stufe > UEBER && !x.zuerst) { if (x.stufe === UEBER + 1) anzeige.melde(L('Die Hebebühne steigt'), [L('Darunter hängt jetzt ein Rundgang um den Turm. Er steigt immer mit.'), L('Leitern führen hinunter. Mit genug Sprungkraft kommst du daneben auch mit einem Sprung hinauf.'), ...(s.arbeiter.some((a) => a.beruf === 'monteur' && s.bauten.some((b) => b.art === 'sammel' && !b.boden && `baute-${b.id}` === a.platz)) ? [L('Ab jetzt kommen nur noch Monteure mit, deren Sammelstation auf der Hebebühne steht.')] : [])], 'gold'); else anzeige.melde(L`Die Hebebühne steigt: noch ${SCHAFT.ebenen - (x.stufe - UEBER)} Stück${SCHAFT.ebenen - (x.stufe - UEBER) === 1 ? '' : 'e'}`, [L('Alle vier Ecken sind so weit.')]); }
    else if (x.stufe === UEBER && !x.zuerst) anzeige.melde(L('Die Hebebühne macht Platz'), [L('Sie fährt eine Ebene über die zweite Etage und nimmt alles mit. Gebaut wird jetzt darunter.'), L('An jedem Pfeiler führt eine Leiter hinunter, an der Ecke zur Mitte.')], 'gold');
    else anzeige.melde(x.zuerst ? L('Die Hebebühne fährt aus!') : L`Die Hebebühne steigt auf Ebene ${x.stufe}`, x.zuerst ? [L('Sie steigt von selbst mit, sobald alle vier Pfeiler den nächsten Steg haben. Was darauf steht, fährt mit. Im Aufzug bringt dich Taste ') + haltestellen(s).length + L(' hinauf.'), L('Das Wasserrad dreht sich jetzt und hebt Träger hinauf. Zieh oben Bänder von dort zu Sammelstationen, die du auf die Bühne stellst: Taste B.')] : [L('Alle vier Pfeiler sind so weit.')], 'gold');
    speichereStand(s);
  }
  if (x.typ === 'buehne-da') { klang.spiele('hinstellen', { hoehe: 0.7 }); speichereStand(s); }
}
// Was sich öffnet, wenn dieser Pfeiler steht
function pfeilerText(p) {
  if (!p) return [L('Rechts ist der Zaun weg. Der Weg führt hinüber zum zweiten Pfeiler, und bauen kannst du jetzt überall. Nur Öfen und Haufen bleiben auf dieser Seite.'), L('Beim Händler für Maschinen gibt es jetzt einen vierten Kran, einen zweiten Ofen und ein zweites Walzwerk.'), L('Beide Pfeiler beliefern: Taste B, dann mitten auf ein Förderband klicken, das schon liegt. Dort zweigt ein neues ab.')];
  if (p === 1) return [L('Der Zaun hinten ist weg, und der Bauplatz reicht jetzt bis kurz vor die Seine.'), L('Dort warten die letzten zwei Pfeiler. Du baust an dem, bei dem du gerade stehst, und darfst jederzeit wechseln.'), L('Monteure bauen an dem Pfeiler, an dem ihre Sammelstation steht. Kräne darfst du jetzt bis zu acht haben, Öfen und Walzwerke je vier.')];
  return Math.min(...jePfeiler(s)) >= JE_PFEILER ? ETAGE_BEGINNT : [L`Jetzt fehlt nur noch der ${p === 2 ? L('vierte') : L('dritte')}.`];
}
function meldeArbeiter(x) {
  const a = x.wer ? arbeiterNr(s, x.wer) : null, b = a && BERUFE[a.beruf];
  if (!a) return;
  if (x.typ === 'eingeteilt') {
    klang.spiele('hinstellen', { hoehe: 1.3 });
    speichereStand(s);
    if (!eingearbeitet.has(a.beruf)) anzeige.melde(L`${a.name} legt los!`, [a.beruf === 'monteur' ? L('Holt Träger aus dieser Sammelstation und setzt sie am Turm ein.') : L`${b.bringt} geht hier ${prozent(schubVon(a)).slice(1)} schneller.`, L('Schau genau hin und drück E: Dann kannst du ausbilden, mitnehmen oder entlassen.')]);
    eingearbeitet.add(a.beruf);
  }
  if (x.typ === 'lernt' && !handel.offen) { klang.spiele('klick'); speichereStand(s); anzeige.melde(L`${a.name} lernt jetzt`, [L`Stufe ${a.stufe + 1} in ${Math.round(a.lernt / 60)} min.`]); }
  if (x.typ === 'ausgelernt') {
    klang.spiele('glocke', { hoehe: 1.25, leiser: 0.7 });
    speichereStand(s);
    anzeige.melde(L`${a.name} ist jetzt Stufe ${a.stufe}!`, [`${b.name}: ${b.bringt} ${prozent(schubVon(a))}. ${lageVon(s, a) === 'arbeit' ? L('Arbeitet schon wieder.') : L('Wartet auf der Bank neben der Ausbildung.')}`], 'gold');
  }
}

// Streik: Beim ersten Mal steht dabei, was man tun kann. Danach reicht die Zeile oben
const GREVE = ['Vive la grève!', 'On arrête tout!', 'Liberté!', 'Y en a marre!'];
let streiks = 0;
function meldeStreik(x) {
  const a = x.wer ? arbeiterNr(s, x.wer) : null;
  if (x.typ === 'streik') {
    klang.spiele('glocke', { hoehe: 1.5, leiser: 0.8 });
    klang.spiele('nein', { leiser: 0.8 });
    anzeige.melde(`${a.name}: ${zitat(GREVE[streiks % GREVE.length])}`, streiks++ ? [L('Streik! Am Eingang steht wieder der Löschwagen.')] : [L('Streik! Wer mitmacht, macht seine Maschine nicht mehr schneller, und alle 20 Sekunden kommt einer dazu.'), L('Am Eingang steht ein Löschwagen der Polizei. Hol den Schlauch, halt E und spritz sie nass.')]);
    speichereStand(s);
  }
  if (x.typ === 'streikt' && x.viele > 1) klang.spiele('nein', { leiser: 0.35 });
  if (x.typ === 'nass') klang.spiele('werfen', { hoehe: 1.7, leiser: 0.8 });
  if (x.typ === 'streik-ende') {
    klang.spiele('glocke', { hoehe: 1.25, leiser: 0.8 });
    klang.spiele('kauf', { leiser: 0.7 });
    anzeige.melde(L('Der Streik ist vorbei!'), [L('Wer nass geworden ist, arbeitet eine halbe Minute lang besonders schnell.')], 'gold');
    speichereStand(s);
  }
}

// Auf dem Laufband wippt der Blick im Takt der Schritte mit
const laufschritt = ({ laeuft }) => (!laeuft && s.uebung?.uebt === 'tempo' && s.uebung.serie ? { laeuft: true, schnell: FIGUR.schritt / s.uebung.takt } : { laeuft, schnell: schneller(s) });
let vorher = performance.now(), bilder = 0, tempo = 1, zeichnen = true; // die Tests spulen vor und zeichnen nur für Fotos
function bild(jetzt) {
  requestAnimationFrame(bild);
  const echt = (jetzt - vorher) / 1000, dt = Math.min(0.3, Math.max(0, echt));
  vorher = jetzt;
  bilder++;
  if (zustand === 'film') {
    const b = filmBild.laufe(dt * tempo);
    if (mitMusik) musik.zeige(b ? IM_FILM[b.id] : null, dt * tempo);
    if (b) { welt.film(filmStand, b.id, b.t, b.dauer, dt * tempo, kamera.kamera, einst.sichtfeld); if (zeichnen) welt.zeichne(kamera.kamera); }
    return;
  }
  // Der Turm steht: Das Ende kommt von allein, auch beim nächsten Laden, falls man es noch nicht gesehen hat
  if (zustand === 'spiel' && mitFilm && fertig(s) && !s.ende && (endeIn -= dt * tempo) <= 0) { starteFilm('ende'); return; }
  const spielt = zustand === 'spiel';
  if (mitMusik) musik.zeige(zustand === 'start' ? null : stimmung(s), dt);
  const zug = spielt ? spielzug(dt * tempo) : { laeuft: false, arbeitet: false, station: null, haelt: false };
  // Beim Händler laufen Ofen, Formen und Maschinen weiter
  klang.wasser(!!zug.spritzt);
  if (zustand === 'handel') { laufenLassen(s, dt * tempo); meldeEreignisse(); handel.zeige(); }
  if (zustand === 'fernrohr') { laufenLassen(s, dt * tempo); rohrzug(dt); meldeEreignisse(); if (rohr) return; }
  klang.feuer(zustand === 'spiel' || zustand === 'handel' ? Math.max(0, 1 - Math.min(...alleVon(s, 'ofen').map(entfernt)) / 6) : 0);
  gesichert += dt;
  if (gesichert > 10 && zustand !== 'start') { gesichert = 0; speichereStand(s); }

  const naechster = naechsterSchritt(s), ort = bauOrt();
  if (zustand !== 'pause') {
    if (zustand === 'start') kamera.ueberblick(dt);
    else kamera.folge(s.figur, dt, { ...laufschritt(zug), hoehe: welt.hoehe(s), luft: !!s.figur.luft, liegt: s.liegt > 0.45 ? 1 : 0, wackeln: einst.wackeln, faehrt: faehrtMit(s) });
    welt.zeige(s, dt, { ...zug, ich: zustand !== 'start', gang: kamera.gang, wackeln: einst.wackeln, ort, zug: bandZug, kamera: kamera.kamera, ziel: stationenUeberall(s).find((st) => st.schluessel === naechster.ziel), am: naechster.am ?? null });
    if (zeichnen) welt.zeichne(kamera.kamera);
    anzeige.richtung(zustand === 'spiel' ? welt.zielImBild(kamera.kamera) : null);
  }
  const amZug = zustand === 'spiel' && zug.station;
  anzeige.zeige(s, {
    schritt: naechster, station: amZug, haelt: zug.haelt, bau: ort, zug: spielt && s.bandbau ? bandZug : null, umstellen: umstellbar(),
    aktion: amZug ? aktionAn(s, zug.station) : null,
    hinweis: amZug ? hinweisAn(s, zug.station) : null,
    klick: eingabe.brauchtKlick(),
  });
  if (spielt && echt < 0.5) {
    // Immer zwei Bilder zusammen: Nur bei jedem zweiten kommen die Schatten dazu
    langsam = echt + zuvor > 2 / 45 ? langsam + echt : Math.max(0, langsam - echt * 2);
    zuvor = echt;
    if (langsam > 3 && schaerfe > 1) { schaerfe = Math.max(1, schaerfe - 0.25); langsam = 0; groesse(); }
  }
}
requestAnimationFrame(bild);

// Für die automatischen Tests
window.__spiel = {
  film: filmBild, starteFilm, musik, get rohr() { return rohr; }, funde: FUNDE, ziele(id, feld = 6) { if (rohr) Object.assign(rohr, zielAuf(rohr.nr, welt.fundOrt(id) ?? FUNDE.find((f) => f.id === id).ort), { feld, soll: feld }); }, get stand() { return s; }, get zustand() { return zustand; }, get bilder() { return bilder; }, get zahlen() { return welt.zeichner.info.render; },
  set tempo(w) { tempo = w; }, set zeichnen(w) { zeichnen = w; },
  feiert: () => welt.feiert, welt, kamera, klang, handel, naechster: () => naechsterSchritt(s), stationen: () => stationenUeberall(s), hier: () => stationHier(s, kamera.strahl()), ort: bauOrt, band: () => bandZug,
};

// Alles bereit
el('laden').hidden = true;
el('spielen').hidden = false; el('start-stand').hidden = false;
el('spielen-gross').hidden = self === top || !kannVollbild(); // auf itch.io läuft das Spiel in einem kleinen Rahmen
