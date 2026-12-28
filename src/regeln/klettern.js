// Laufen, Springen, Fallen und Landen, auch oben am Turm. Ohne 3D.
//
// figur.y ist, wie hoch man steht. figur.luft gibt es nur in der Luft: { vy: Tempo nach oben, ab: dort sprang man ab }

import { ETAGENBODEN, GERUEST, HEUHAUFEN, UEBER, darueber, ebeneNr } from '../daten/geruest.js';
import { MITTEN, ZWEI_Y } from '../daten/aufzug.js';
import { BAUARTEN, SOCKEL, pfeilerBei } from '../daten/baustelle.js';
import { SCHRITTE, TURMTEILE } from '../daten/turm.js';
import { FIGUR, STURZ } from '../daten/werte.js';
import { aufzugTeile, buehneRuht, hatAufzug, inKabine, leiternAuf } from './aufzug.js';
import { schiebeHeraus } from './bewegung.js';
import { lauftempo, springeAb } from './training.js';
import { bauplatz, istGesetzt, jePfeiler } from './turmbau.js';

const KOPF = 1; // so viel Platz braucht man über den Füßen
const RAND = 0.1; // so weit darf man über einer Kante stehen
const FORM_RAND = FIGUR.radius - 0.02; // an einer Form weiter, sonst schöbe sie einen beim Herunterlaufen weg
const SEIL = 0.42; // so hoch hängen die Seile. Darüber kann man springen
const BREIT = 0.17, DICK = 0.07; // Träger, auf denen man balanciert
const FUSS_HOCH = 0.08; // so hoch müssen die Füße sein, um auf etwas Niedriges hinaufzukommen: Sockel und Formen

// Der Steinsockel hat drei Stufen
const STUFEN = SOCKEL.flatMap((s) => [[1.7, 0.3], [1.45, 0.48], [1.2, 0.6]].map(([b, y]) => ({ x1: s.x - b / 2, x2: s.x + b / 2, z1: s.z - b / 2, z2: s.z + b / 2, y })));
const HOLZ = [...GERUEST.slice(1), ...ETAGENBODEN, ...MITTEN]; // alle Stege und der Boden der Etagen
const SEILE = new Map(HOLZ.map((e) => [e, e.seile.map((f) => ({ x: (f.x1 + f.x2) / 2, z: (f.z1 + f.z2) / 2, b: f.x2 - f.x1, t: f.z2 - f.z1, y: f.y }))]));

// Alle Träger, die flach genug liegen, nach Kacheln von 1 × 1 sortiert
const KACHELN = new Map(), kachel = (x, z) => Math.floor(x) * 1000 + Math.floor(z);
TURMTEILE.forEach(({ von: a, bis: b }, nr) => {
  const l = Math.hypot(b[0] - a[0], b[2] - a[2]);
  if (l < 0.25 || Math.abs(b[1] - a[1]) > l) return;
  for (let x = Math.floor(Math.min(a[0], b[0]) - BREIT); x <= Math.max(a[0], b[0]) + BREIT; x++) for (let z = Math.floor(Math.min(a[2], b[2]) - BREIT); z <= Math.max(a[2], b[2]) + BREIT; z++) {
    const k = kachel(x, z);
    if (!KACHELN.has(k)) KACHELN.set(k, []);
    KACHELN.get(k).push(nr);
  }
});

// Gibt es diese Ebene schon? Über der zweiten Etage nur, solange die Hebebühne dort hält. Eine tiefer hängt der Rundgang
export function stehtEbene(s, nr) {
  if (!(nr > 0 && nr < GERUEST.length) || jePfeiler(s)[GERUEST[nr].pfeiler] < GERUEST[nr].ab) return false;
  const { schwebt, stufe } = GERUEST[nr], ruht = schwebt ? buehneRuht(s) : 0;
  return !schwebt || stufe === ruht || (stufe === ruht - 1 && !s.aufzug.abgebaut);
}
// Ist die Hebebühne oben an den Stegen schon weg? Dann hängen dort Seile, bis der Boden der zweiten Etage liegt
const buehneWeg = (s, alle) => alle && (!hatAufzug(s) || s.aufzug.buehne > ZWEI_Y + 0.5);
// Alles aus Holz, was gerade steht, dazu Bühne, Kabine und Schacht. Ändert sich nur, wenn ein Träger dazukommt oder etwas fährt
const gemerkt = new WeakMap();
export function holz(s) {
  const je = jePfeiler(s), alle = (ab) => je.every((n) => n >= ab), faehrt = aufzugTeile(s), weg = buehneWeg(s, alle(SCHRITTE[3].davor));
  let alt = gemerkt.get(s);
  if (alt?.je !== je || alt.weg !== weg) gemerkt.set(s, alt = { je, weg, fest: HOLZ.filter((e) => (!e.ohneBuehne || weg) && (e.alle ? alle(e.ab) : je[e.pfeiler] >= e.ab) && !e.bis?.some((b) => je[b.pfeiler] >= b.ab) && !(e.bisAlle && alle(e.bisAlle))) });
  if (alt.faehrt !== faehrt) Object.assign(alt, { faehrt, da: faehrt.length ? [...alt.fest, ...faehrt] : alt.fest });
  return alt.da;
}
const darin = (f, x, z, r = RAND) => x > f.x1 - r && x < f.x2 + r && z > f.z1 - r && z < f.z2 + r;
// Die Treppe hinauf zu diesem Steg, dazu die Leitern, wenn sie gerade stehen
const KEINE = [], OHNE = new Map(HOLZ.map((e) => [e, e.treppe ? [e.treppe] : KEINE]));
function stiegen(s, e, ruht) { const l = e.leiter || e.leitern ? leiternAuf(s, e, ruht) : KEINE; return !l.length ? OHNE.get(e) ?? KEINE : e.treppe ? [e.treppe, ...l] : l; }
function aufTreppe(t, x, z) {
  if (!darin(t, x, z, 0)) return null;
  const l = t.lauf ?? Math.max(t.richtung[0] ? t.x2 - t.x1 : t.z2 - t.z1, 1e-6);
  return t.y1 + (t.y2 - t.y1) * Math.min(1, Math.max(0, ((x - t.start[0]) * t.richtung[0] + (z - t.start[1]) * t.richtung[1]) / l));
}

// Alle Höhen, auf denen man an dieser Stelle stehen könnte. ruft(höhe, heu)
function jedeHoehe(s, x, z, ruf) {
  ruf(0);
  for (const f of STUFEN) if (darin(f, x, z)) ruf(f.y);
  for (const b of s.bauten) if (b.art === 'form') { const { b: lang, t: kurz, h } = BAUARTEN.form, quer = b.dreh % 2; if (Math.abs(x - b.x) < (quer ? kurz : lang) / 2 + FORM_RAND && Math.abs(z - b.z) < (quer ? lang : kurz) / 2 + FORM_RAND) ruf(h); }
  for (const h of HEUHAUFEN) { const d = Math.hypot(x - h.x, z - h.z) / h.r; if (d < 1) ruf(h.h * (1 - d * d), true); }
  const ruht = buehneRuht(s);
  for (const e of holz(s)) {
    for (const f of e.flaechen) if (darin(f, x, z)) ruf(f.y);
    for (const f of e.bretter) if (darin(f, x, z)) ruf(f.y);
    for (const q of stiegen(s, e, ruht)) { const h = aufTreppe(q, x, z); if (h !== null) ruf(h); }
  }
  for (const nr of KACHELN.get(kachel(x, z)) ?? []) {
    const { von: a, bis: b } = TURMTEILE[nr], dx = b[0] - a[0], dz = b[2] - a[2];
    const t = Math.min(1, Math.max(0, ((x - a[0]) * dx + (z - a[2]) * dz) / (dx * dx + dz * dz)));
    if (Math.hypot(a[0] + dx * t - x, a[2] + dz * t - z) < BREIT && istGesetzt(s, nr)) ruf(a[1] + (b[1] - a[1]) * t + DICK);
  }
}
// Worauf steht man hier? Das Höchste, das nicht höher als „bis“ liegt
export function grund(s, x, z, bis) {
  let y = 0, heu = false;
  jedeHoehe(s, x, z, (h, weich = false) => { if (h <= bis + 1e-6 && h >= y) { y = h; heu = weich; } });
  return { y, heu };
}
// Ein Brett, ein Steg oder eine Treppe auf Höhe von Bauch oder Kopf. Unter einer Leiter ist gar kein Platz
function stoesstAn(s, x, z, y) {
  const zu = (h) => h - y > FIGUR.stufe + 1e-6 && h - y < KOPF, ruht = buehneRuht(s);
  return holz(s).some((e) => e.flaechen.some((f) => zu(f.y) && darin(f, x, z)) || e.bretter.some((f) => zu(f.y) && darin(f, x, z)) || stiegen(s, e, ruht).some((q) => { const h = aufTreppe(q, x, z) ?? NaN; return q.leiter ? h - y > FIGUR.stufe + 1e-6 : zu(h); }));
}
// Wie hoch darf man hier steigen, bis der Kopf an ein Brett, einen Steg oder eine Treppe darüber stößt?
function bisDecke(s, x, z, y) {
  const ruht = buehneRuht(s);
  let bis = Infinity;
  const ruf = (h) => { if (h - y >= KOPF && h - KOPF < bis) bis = h - KOPF; };
  for (const e of holz(s)) {
    for (const f of e.flaechen) if (darin(f, x, z)) ruf(f.y);
    for (const f of e.bretter) if (darin(f, x, z)) ruf(f.y);
    for (const q of stiegen(s, e, ruht)) ruf(aufTreppe(q, x, z) ?? NaN);
  }
  return bis;
}
// Was auf dieser Höhe im Weg ist: am Boden alles, oben die Seile und was am Steg hängt. Über Formen und Sockel kann man springen,
// über Maschinen auch mit der höchsten Sprungkraft nicht: Sonst landete man mittendrin
function imWeg(s, y, hindernisse) {
  const hoch = s.figur.luft?.ab < 1 ? Infinity : 1.8, aus = hindernisse.filter((o) => (o.y ? y + KOPF > o.y - 0.2 && y < o.y + o.h : y < hoch && ((o.art !== 'stein' && o.art !== 'form') || y < FUSS_HOCH)));
  for (const e of holz(s)) for (const o of e.stangen ?? SEILE.get(e)) if (y > o.y - 0.3 && y < o.y + (o.hoch ?? SEIL)) aus.push(o);
  return aus;
}

// Auf einer Leiter kommt man hinauf wie hinunter nur langsam vorwärts, dafür geht es steil nach oben
const KLETTERN = 0.7; // so schnell, verglichen mit dem Laufen
const alleLeitern = (s) => { const ruht = buehneRuht(s); return ruht ? holz(s).flatMap((e) => (e.leiter || e.leitern ? leiternAuf(s, e, ruht) : KEINE)) : KEINE; };
function aufLeiter(s, x, z, y) {
  const t = alleLeitern(s).find((l) => y > l.y1 - 0.3 && y < l.y2 + 0.1 && darin(l, x, z, 0));
  return t ? (KLETTERN * t.lauf) / (t.y2 - t.y1) : 1;
}
// Wer dicht vor einer Leiter ungefähr auf sie zuläuft, rutscht nicht daran vorbei, sondern kommt in ihre Mitte. Unterwegs hält man sich an den Holmen fest.
// Gibt den Weg (dx, dz) zurück, etwas zur Seite gerückt. eng: An dieser Leiter geht man dicht vorbei, sie zieht einen nicht von der Seite heran
const FANG = { seite: 0.4, obenSeite: 0.15, davor: 0.7 }; // so weit daneben und so weit davor zieht sie. Oben weniger, da läuft man oft nur vorbei
function zurLeiter(s, f, dx, dz) {
  const l = Math.hypot(dx, dz);
  for (const t of l > 1e-6 ? alleLeitern(s) : KEINE) {
    if (f.y < t.y1 - 0.3 || f.y > t.y2 + 0.3) continue;
    const [rx, rz] = t.richtung, quer = rx ? 'z' : 'x', breit = (t[`${quer}2`] - t[`${quer}1`]) / 2, neben = f[quer] - (t[`${quer}1`] + t[`${quer}2`]) / 2, vor = (f.x - t.start[0]) * rx + (f.z - t.start[1]) * rz, hinein = (dx * rx + dz * rz) / l;
    const drauf = vor > 0 && vor < t.lauf + 0.02 && f.y > t.y1 + 0.5 && f.y < t.y2 - 0.05, unten = f.y < t.y1 + 0.5, hin = unten ? (vor < 0.5 * t.lauf ? hinein : 0) : -hinein; // von unten hinauf, aber nicht von hinten, und von oben hinunter
    if (Math.abs(neben) > breit + (t.eng ? 0 : unten ? FANG.seite : FANG.obenSeite) || vor < -FANG.davor || vor > 0.5 + FANG.davor || (!drauf && hin < 0.6)) continue;
    const zurMitte = Math.max(-0.9 * l, Math.min(0.9 * l, -neben)); // nie schneller, als man läuft
    return rx ? [dx, zurMitte] : [zurMitte, dz];
  }
  return [dx, dz];
}

// Ein Zeitschritt in Richtung (rx, rz). Gibt zurück, ob die Figur wirklich läuft
export function laufe(s, rx, rz, dt, hindernisse, springt = false) {
  const f = s.figur, l = Math.hypot(rx, rz);
  f.y ??= 0;
  s.liegt = Math.max(0, (s.liegt ?? 0) - dt);
  const laeuft = l > 1e-3 && !s.liegt;
  if (laeuft) {
    let weg = lauftempo(s) * dt * Math.min(1, l) / l;
    if (!f.luft) weg *= Math.min(aufLeiter(s, f.x, f.z, f.y), aufLeiter(s, f.x + rx * weg, f.z + rz * weg, f.y));
    const [dx, dz] = f.luft ? [rx * weg, rz * weg] : zurLeiter(s, f, rx * weg, rz * weg);
    let x = f.x + dx, z = f.z + dz;
    if (stoesstAn(s, x, z, f.y) && !stoesstAn(s, f.x, f.z, f.y)) {
      if (!stoesstAn(s, x, f.z, f.y)) z = f.z; else { x = f.x; if (stoesstAn(s, x, z, f.y)) z = f.z; }
    }
    Object.assign(f, { x, z, blick: Math.atan2(rx, rz) });
  }
  schiebeHeraus(f, imWeg(s, f.y, hindernisse), bauplatz(s));
  if (!f.luft) {
    if (springt && !s.liegt && !inKabine(s)) springeAb(s); else {
      const { y } = grund(s, f.x, f.z, f.y + FIGUR.stufe);
      if (y >= f.y - 0.3) f.y = y; else f.luft = { vy: 0, ab: f.y };
      return laeuft;
    }
  }
  let neu = f.y + f.luft.vy * dt - (FIGUR.schwere * dt * dt) / 2;
  if (neu > f.y) { const bis = bisDecke(s, f.x, f.z, f.y); if (neu > bis) { neu = bis; f.luft.vy = 0; } }
  f.luft.vy = Math.max(-FIGUR.fallHoechstens, f.luft.vy - FIGUR.schwere * dt);
  if (neu < f.y) {
    const u = grund(s, f.x, f.z, f.y + FIGUR.stufe);
    if (u.y >= neu) { f.y = u.y; lande(s, u.heu); return laeuft; }
  }
  f.y = neu;
  return laeuft;
}
function lande(s, heu) {
  const f = s.figur, tief = f.luft.ab - f.y;
  delete f.luft;
  if (tief > STURZ.frei && !heu) { s.stuerze += 1; s.liegt = STURZ.kurz + (STURZ.lang - STURZ.kurz) * Math.min(1, (tief - STURZ.frei) / (STURZ.ganz - STURZ.frei)); }
  s.ereignisse.push({ typ: 'gelandet', tief, heu, liegt: s.liegt, x: f.x, y: f.y, z: f.z });
}

// Auf welcher Ebene ist man? 0 ist der Boden. ueber: die nächste darüber. treppe: die Treppe oder Leiter dorthin, wenn man gerade darauf steht, sonst false
export function ebeneVon(s) {
  const { x, z, y = 0 } = s.figur, ruht = buehneRuht(s);
  // Im Schaft gibt es über der zweiten Etage nur die Hebebühne und darunter den Rundgang, später nur die dritte Etage und was darüber liegt (spitze.js)
  if (ruht > UEBER) {
    const b = GERUEST[ebeneNr(pfeilerBei(x, z), ruht)], r = GERUEST[b.unter];
    if (y >= b.y - 0.05) return { nr: b.nr, ueber: b.ueber, treppe: false };
    if (y >= r.y - 0.05 && !s.aufzug.abgebaut) return { nr: r.nr, ueber: b.nr, treppe: leiternAuf(s, b, ruht).find((t) => Math.abs((aufTreppe(t, x, z) ?? NaN) - y) < 0.4) ?? false };
  }
  let nr = 0, ueber = darueber(0, x, z);
  while (stehtEbene(s, ueber) && GERUEST[ueber].y <= y + 0.05) { nr = ueber; ueber = darueber(nr); }
  const treppe = stehtEbene(s, ueber) && stiegen(s, GERUEST[ueber], ruht).find((t) => Math.abs((aufTreppe(t, x, z) ?? NaN) - y) < 0.4);
  return { nr, ueber, treppe: treppe || false };
}
