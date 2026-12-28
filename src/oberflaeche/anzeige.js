// Die Anzeigen über dem 3D-Bild: Geld, Träger, Hinweis, Hand, Fortschrittsbalken

import { L, LAND } from '../daten/sprache.js';
import { ALLE_PFEILER, GANZ, JE_PFEILER, SCHAFT_AB, SPITZE_AB, TURMTEILE, STUECK } from '../daten/turm.js';
import { kannDrehen, kannEinrasten } from '../regeln/bauen.js';
import { anderesImLager, erloes, kannEinlagern } from '../regeln/abgeben.js';
import { darfBand, darfRinne, koennen } from '../regeln/ausbau.js';
import { arbeiterNr } from '../regeln/arbeiter.js';
import { buehneWartet, haltHoehe, haltestellen, inKabine, kabineSteht } from '../regeln/aufzug.js';
import { besteGuete } from '../regeln/sorten.js';
import { wieNass } from '../regeln/streik.js';
import { BERUFE } from '../daten/arbeiter.js';
import { BAUARTEN, pfeilerBei } from '../daten/baustelle.js';
import { GELD, LAUFBAND } from '../daten/werte.js';
import { bodenHier, kannBand } from '../regeln/oben.js';
import { KOENNEN, brauchtXp, fussspuren, tragkraft, wertVon, zeigerOrt } from '../regeln/training.js';
import { abschnittVon, alleOffen, brauchtAufzug, drinIn, jePfeiler, fertig, machtPlatz, offenBis, schaftDran, spitzeBis, wirdGebaut } from '../regeln/turmbau.js';

const el = (id) => document.getElementById(id);
const kilo = (m, k) => (k.hol > 1 ? L`${m} von ${k.hol} kg` : L`${m} kg`);
const TRAEGT = {
  erz: (m, k) => L`Erz, ${kilo(m, k)}`, kohle: (m, k) => L`Kohle, ${kilo(m, k)}`,
  kelle: (m) => (m > 1 ? L`Volle Kelle für ${m} Formen` : L('Volle Kelle')),
  block: (m, k, kann) => (kann > 1 ? L`${m} von ${kann} Blöcken` : L('1 Block')), traeger: (m, k, kann, s) => `${kann > 1 ? L`${m} von ${kann} Trägern` : L('1 Träger')}${darunter(s.hand, m)}`,
  arbeiter: (m, k, kann, s) => { const a = arbeiterNr(s, s.hand.wer[0]); return m > 1 ? L`${m} Arbeiter` : `${a.name}, ${BERUFE[a.beruf].name}`; },
  schlauch: () => L('Wasserschlauch'),
};
// „, 2 Glanzstücke, 5 poliert“. Sind alle gleich, steht keine Zahl dabei
function darunter({ poliert = 0, glanz = 0 }, m) {
  if (glanz === m) return m > 1 ? L(', alle golden') : L(', ein Glanzstück');
  return `${glanz ? `, ${glanz > 1 ? L`${glanz} Glanzstücke` : L('1 Glanzstück')}` : ''}${poliert ? (poliert < m ? L`, ${poliert} poliert` : L(', poliert')) : ''}`;
}
const prozent = (w) => `${(w * 100).toFixed(1)}%`;
const ZAHL = (n) => n.toLocaleString(LAND);

export function baueAnzeige() {
  const alt = {};
  // Nur ändern, was sich wirklich geändert hat
  const setze = (id, text) => { if (alt[id] !== text) { alt[id] = text; el(id).textContent = text; } };
  const zeige = (id, an) => { if (alt[`${id}?`] !== an) { alt[`${id}?`] = an; el(id).hidden = !an; } };
  // Meldungen kommen nacheinander, jede bleibt mindestens ein paar Sekunden stehen
  const wartet = [];
  let uhr = 0, seit = -1e9;
  function naechsteMeldung() {
    clearTimeout(uhr);
    if (!wartet.length) { el('meldung').hidden = true; return; }
    const rest = el('meldung').hidden ? 0 : seit + 2600 - performance.now();
    if (rest > 0) { uhr = setTimeout(naechsteMeldung, rest); return; }
    const { titel, zeilen, art } = wartet.shift();
    schreibe(titel, zeilen, art);
    seit = performance.now();
    uhr = setTimeout(naechsteMeldung, wartet.length ? 2600 : 4500 + zeilen.length * 1500);
  }
  function schreibe(titel, zeilen, art) {
    const m = el('meldung');
    m.className = `zettel ${art}`;
    m.replaceChildren(...[titel, ...zeilen].map((z, i) => {
      const o = document.createElement(i ? 'p' : 'b');
      if (Array.isArray(z)) { const n = document.createElement('strong'); n.textContent = z[0]; o.append(n, z[1]); } else o.textContent = z;
      return o;
    }));
    m.hidden = false;
    m.classList.remove('da'); void m.offsetWidth; m.classList.add('da');
  }
  // Die Fußspuren auf dem Laufband. Jede behält ihr Bild, bis sie links hinausläuft
  const spuren = Array.from({ length: 5 }, () => { const o = document.createElement('i'); o.className = 'spur'; el('skala').append(o); return o; });
  function zeigeSpuren(u) {
    const da = fussspuren(u);
    spuren.forEach((o, i) => {
      const x = da.find((e) => e.nr % 5 === i);
      o.hidden = !x;
      if (!x) return;
      o.style.left = prozent(x.ort);
      o.className = `spur ${x.nr % 2 ? 'links' : 'rechts'} ${x.gut ? 'gut' : x.vorbei ? 'vorbei' : ''}`;
    });
  }
  return {
    // Kurz sagen, was neu ist: [[Name, was es bringt], …]. art: 'gold' für eine Prämie
    melde(titel, zeilen, art = '') { wartet.push({ titel, zeilen, art }); naechsteMeldung(); },
    praemie(betrag) {
      this.geldPlus(betrag, 'gross');
      const k = el('kasse');
      k.classList.remove('praemie'); void k.offsetWidth; k.classList.add('praemie');
    },
    // Ein Kilo ist losgebrochen: Die Anzeige unten links hüpft kurz
    kiloPlus() { const h = el('hand'); h.classList.remove('plus1'); void h.offsetWidth; h.classList.add('plus1'); },
    geldPlus(betrag, art = '') {
      const o = document.createElement('span');
      o.className = `plus ${betrag < 0 ? 'minus' : art}`; o.textContent = `${betrag < 0 ? '−' : '+'}${Math.abs(betrag)}`;
      el('geldkasten').append(o);
      setTimeout(() => o.remove(), art ? 2600 : 1100);
    },
    // Getroffen: „+3 XP“ steigt kurz über dem grünen Bereich auf
    xpPlus(xp) {
      const o = document.createElement('span');
      o.className = 'xp-plus'; o.textContent = L`+${xp} XP`; o.style.left = alt.uebt === 'tempo' ? prozent(LAUFBAND.ziel) : el('skala-zeiger').style.left;
      el('tun-uebung').append(o);
      setTimeout(() => o.remove(), 800);
    },
    // „+1“ steigt dort auf, wo der Träger jetzt sitzt, bei einem polierten „+2“, bei einem Glanzstück groß „+30“. x und y: Anteil des Bildes
    turmPlus(x, y, geld = 1) {
      const o = document.createElement('span');
      o.className = `turm-plus${geld >= GELD.glanz ? ' gross' : ''}`; o.textContent = `+${geld}`; o.style.left = `${x * 100}%`; o.style.top = `${y * 100}%`;
      el('hud').append(o);
      setTimeout(() => o.remove(), 900);
    },
    // Nach einem tiefen Sturz: ein Ausruf, bis man wieder steht
    ruf(text, sekunden) {
      const o = document.createElement('div');
      o.className = 'ruf'; o.textContent = text; o.style.animationDuration = `${sekunden + 0.6}s`;
      el('hud').append(o);
      setTimeout(() => o.remove(), (sekunden + 0.6) * 1000);
    },
    // Liegt das Ziel außerhalb des Bildes, zeigt ein Pfeil am Rand die Richtung
    richtung(p) {
      const weg = !!p && (p.hinten || Math.abs(p.x) > 1);
      zeige('richtung', weg);
      if (!weg) return;
      const rechts = p.seite >= 0, y = p.hinten ? 0 : Math.max(-0.5, Math.min(rechts ? 0.5 : 0.1, p.y)); // links oben steht, wie weit die Pfeiler sind
      const o = el('richtung');
      o.style.left = rechts ? 'calc(100% - 44px)' : '44px';
      o.style.top = `${(1 - y) * 50}%`;
      o.style.setProperty('--dreh', rechts ? '90deg' : '-90deg');
    },
    // umstellen: { text } für die Taste Q. bau: beim Hinstellen, mit { passt }. zug: beim Bandverlegen, mit { text, geht }
    zeige(s, { schritt, station, aktion, hinweis, haelt, klick, umstellen, bau, zug }) {
      setze('geld', s.geld.toLocaleString(LAND));
      const a = abschnittVon(s), je = jePfeiler(s), p = a?.pfeiler ?? pfeilerBei(s.figur.x, s.figur.z), alle = a ? a.voll - a.davor : 1, drin = a ? drinIn(s, a) : 1;
      // Im Schaft und an der Spitze zählen die vier Ecken, jede für sich. Am Ende zählt der ganze Turm
      const schaft = schaftDran(s), spitze = Math.min(...je) >= SPITZE_AB, ganz = fertig(s), wo = schaft ? L('Ecke') : L('Pfeiler'), ab = spitze ? SPITZE_AB : schaft ? SCHAFT_AB : 0, gleich = machtPlatz(s);
      setze('pfeiler', ganz ? L('Der ganze Turm:') : `${wo} ${p + 1}:`);
      setze('traeger', ganz ? `${ZAHL(s.platziert)} / ${ZAHL(TURMTEILE.length)}` : `${ZAHL(je[p] - ab)} / ${ZAHL((spitzeBis(s) === 4 ? GANZ[p] : spitze ? Math.min(...GANZ) : schaft ? SPITZE_AB : offenBis(s, p)) - ab)}`);
      setze('abschnitt', a ? a.name : brauchtAufzug(s) ? L('Schaft: Aufzug fehlt') : gleich ? (schaft ? L('Gleich: nächstes Stück') : L('Gleich: zweite Etage')) : L('Alle Abschnitte'));
      setze('abschnitt-zahl', a ? `${drin} / ${alle}` : gleich || brauchtAufzug(s) ? '' : L('fertig'));
      setze('praemie-zahl', a ? String(a.praemie) : '');
      zeige('praemie', !!a);
      // Man baut an mehreren Pfeilern zugleich: darunter klein, wie weit die anderen sind
      const oben = Math.min(...je) >= JE_PFEILER, andere = alleOffen(s) && a && spitzeBis(s) < 4 ? ALLE_PFEILER.filter((q) => q !== p && (oben || wirdGebaut(s, q))) : [];
      for (let i = 0; i < 3; i++) {
        const q = andere[i], b = q === undefined ? null : abschnittVon(s, q);
        zeige(`anderer-${i}`, q !== undefined);
        if (q !== undefined) { setze(`anderer-rest-${i}`, b ? L`Noch ${b.voll - je[q]} zur Prämie` : L('Fertig')); setze(`anderer-zahl-${i}`, `${wo} ${q + 1}: ${ZAHL(je[q] - ab)}`); }
      }
      // Wann kommt oder steigt die Hebebühne? Darunter, welche Pfeiler dafür noch fehlen
      const hebt = buehneWartet(s), fehlen = hebt?.fehlen.length;
      for (const id of ['buehne-wann', 'buehne-fehlt']) zeige(id, !!hebt);
      if (hebt) { setze('buehne-bereit', L`${je.length - fehlen} von ${je.length}`); setze('buehne-was', schaft ? L('Ecken bereit:') : L('Pfeiler bereit:')); setze('buehne-stufe', schaft ? L`Bis sie steigt, ${fehlen > 1 ? L('fehlen') : L('fehlt')}` : L`Bis Ebene\u00a0${hebt.stufe} ${fehlen > 1 ? L('fehlen') : L('fehlt')}`); setze('buehne-pfeiler', fehlen === je.length ? (schaft ? L('alle Ecken') : L('alle Pfeiler')) : `${wo} ${hebt.fehlen.map((q) => q + 1).join(', ')}`); }
      // An der Spitze gibt es keine Hebebühne mehr, und die Monteure haben Feierabend. Das steht hier, bis die Fahne weht
      const selbst = !!s.aufzug.abgebaut && !ganz;
      for (const id of ['spitze-rest', 'spitze-woher']) zeige(id, selbst);
      if (selbst) { const n = (TURMTEILE.length - s.platziert) / STUECK; setze('spitze-zahl', n > 1 ? L`noch ${n} Stücke` : L('das letzte Stück')); }
      const b = `${(drin / alle) * 100}%`;
      if (alt.balken !== b) { alt.balken = b; el('turmbalken').style.width = b; }
      const k = koennen(s);
      setze('ziel', schritt.text);
      zeige('hand', !!s.hand);
      if (s.hand) setze('hand-text', TRAEGT[s.hand.art](s.hand.menge, k, Math.max(tragkraft(s), s.hand.menge), s));
      const inHand = s.hand && (['', 'poliert', 'glanz'][besteGuete(s.hand)] || s.hand.art);
      if (inHand && alt.handArt !== inHand) { alt.handArt = inHand; el('hand').dataset.art = inHand; }
      zeige('tun', !!aktion || !!bau || !!zug);
      const rinne = darfRinne(s) && !bodenHier(s); // oben im Turm gibt es nur Förderbänder
      zeige('band', darfBand(s) && kannBand(s) && !bau && !zug);
      setze('band-text', rinne ? L('Band oder Rinne') : L('Förderband'));
      zeige('bauen', !!zug);
      if (zug) {
        zeige('wahl', rinne);
        if (alt.rinne !== zug.rinne) { alt.rinne = zug.rinne; el('wahl-rinne').classList.toggle('an', zug.rinne); el('wahl-band').classList.toggle('an', !zug.rinne); }
      }
      zeige('drehen', kannDrehen(s));
      zeige('frei', kannEinrasten(s));
      setze('frei-text', s.freiBauen ? L('Einrasten') : L('Frei bauen'));
      zeige('umstellen', !!umstellen);
      if (umstellen) setze('umstellen-text', umstellen.text);
      const fuer = bau ? erloes(s) : null, anderes = bau ? anderesImLager(s) : null, leute = !bau && !zug && ['arbeiter', 'schlauch'].includes(s.hand?.art), weg = leute || (!!bau && kannEinlagern(s));
      zeige('abgeben', fuer !== null || !!anderes || weg);
      zeige('verkaufen', fuer !== null);
      if (fuer !== null) setze('verkaufen-preis', `+${fuer}`);
      zeige('einlagern', weg);
      setze('einlagern-text', !leute ? L('Ins Lager') : s.hand.art === 'schlauch' ? L('Schlauch loslassen') : L('Auf die Bank'));
      zeige('anderes', !!anderes);
      if (anderes) setze('anderes-text', L`Lieber: ${BAUARTEN[anderes.art].name}`);
      if (bau) {
        setze('tun-text', bau.text);
        zeige('tun-halten', false);
      }
      if (zug) { setze('tun-text', zug.text); zeige('tun-halten', false); }
      // Am Haufen: wie viel vom nächsten Kilo schon los ist. Ein Feld je Schlag
      const schlaegt = !!aktion?.schlag && k.schlaege > 1;
      zeige('tun-schlag', schlaegt);
      if (schlaegt) {
        if (alt.felder !== k.schlaege) { alt.felder = k.schlaege; el('tun-schlag').style.setProperty('--felder', k.schlaege); }
        const los = Math.round(s.los[aktion.art] * 100);
        if (alt.los !== los) { alt.los = los; el('schlag-balken').style.width = `${los}%`; }
      }
      // Im Trainingspark: Skala, grüner Bereich und wie viel XP noch fehlen. Dazu ein Zeiger (Hantel),
      // Fußspuren (Laufband) oder ein Balken, der sich füllt (Sprungglocke)
      const u = aktion?.uebung ? s.uebung : null;
      zeige('tun-uebung', !!u);
      if (u) {
        const lage = u.erfolg && u.her < 0.25 ? 'treffer' : u.erfolg === false && u.sperre > 0 ? 'daneben' : '';
        if (alt.lage !== lage || alt.uebt !== u.uebt) { Object.assign(alt, { lage, uebt: u.uebt }); el('skala').className = `${u.uebt} ${lage}`; }
        const [mitte, breit] = u.uebt === 'tempo' ? [LAUFBAND.ziel, 2 * LAUFBAND.breit * LAUFBAND.abstand] : [u.mitte, u.breit], gut = `${prozent(mitte - breit / 2)}|${prozent(breit)}`;
        if (alt.gut !== gut) { alt.gut = gut; [el('skala-gut').style.left, el('skala-gut').style.width] = gut.split('|'); }
        setze('skala-wert', `+${wertVon(u)}`);
        if (u.uebt === 'tempo') zeigeSpuren(u);
        else {
          // Nach dem Sprung bleibt stehen, wie weit man ausgeholt hat
          const ort = u.uebt === 'sprung' && u.kraft === null && s.figur.luft ? alt.ort ?? '0%' : prozent(zeigerOrt(u));
          if (alt.ort !== ort) { alt.ort = ort; el('skala-zeiger').style.left = ort; el('skala-fuellung').style.width = ort; }
        }
        const { stufe, xp } = s[u.uebt], name = KOENNEN[u.uebt], noetig = brauchtXp(s, u.uebt), teil = prozent(xp / noetig);
        setze('uebung-stufe', `${name} ${stufe}`);
        setze('uebung-xp', L`${xp} von ${noetig} XP bis ${name} ${stufe + 1}`);
        if (alt.xp !== teil) { alt.xp = teil; el('uebung-balken').style.width = teil; }
        if (lage === 'daneben') aktion = { ...aktion, text: u.uebt === 'sprung' ? (u.zuviel ? L('Zu lang gehalten') : L('Zu kurz gehalten')) : u.uebt === 'tempo' ? L('Aus dem Takt') : L('Daneben') };
      }
      // In der Kabine: die Haltestellen, zum Drücken und Antippen. Die vierte gibt es erst mit der zweiten Etage
      const faehrt = inKabine(s);
      zeige('fahrt', faehrt);
      if (faehrt) zeige('halt4', haltestellen(s).length > 3);
      if (faehrt) haltestellen(s).forEach(({ id, name }, i) => { const l = haltHoehe(s, id) === null ? 'zu' : s.aufzug.nach !== id ? '' : kabineSteht(s) ? 'hier' : 'ziel'; if (alt[`haltName${i}`] !== name) { alt[`haltName${i}`] = name; el(`halt${i + 1}`).querySelector('b').textContent = name; } if (alt[`halt${i}`] !== l) { alt[`halt${i}`] = l; el(`halt${i + 1}`).className = `zettel taste klein ${l}`; } });
      const nein = (!!bau && !bau.passt) || (!!zug && !zug.geht);
      if (alt.nein !== nein) { alt.nein = nein; el('tun').classList.toggle('nein', nein); }
      zeige('info', !aktion && !bau && !zug && !!hinweis);
      if (hinweis) setze('info', hinweis);
      if (aktion) {
        setze('tun-text', aktion.text);
        const reihe = !!aktion.reihe?.(k);
        zeige('tun-halten', !!(aktion.dauer || aktion.strahl) || reihe);
        zeige('tun-balken-feld', !reihe);
        const w = Math.round((aktion.strahl ? wieNass(s, station) : s.arbeit?.fortschritt ?? 0) * 100);
        if (alt.w !== w) { alt.w = w; el('tun-balken').style.width = `${w}%`; }
        if (alt.haelt !== haelt) { alt.haelt = haelt; el('tun').classList.toggle('haelt', haelt); }
      }
      zeige('klick', klick);
      // Der Punkt in der Mitte: wird zum Ring, wenn man hier etwas tun kann. Der Ring füllt sich beim Schlagen und Walzen
      const ring = aktion ? (aktion.strahl && !station.wer.length ? '' : 'an') : bau || zug ? (nein ? 'nein' : 'an') : '';
      if (alt.ring !== ring) { alt.ring = ring; el('punkt').className = ring; }
      const voll = Math.round((aktion?.dauer ? s.arbeit?.fortschritt ?? 0 : aktion?.schlag ? s.los[aktion.art] : aktion?.strahl ? wieNass(s, station) : 0) * 100);
      if (alt.voll !== voll) { alt.voll = voll; el('punkt').style.setProperty('--voll', `${voll}%`); }
    },
  };
}
