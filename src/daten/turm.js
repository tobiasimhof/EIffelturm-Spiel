// Bauplan des Turms: eine Liste von Teilen in der Reihenfolge, in der gebaut wird.
//
// Der ganze Turm hat 18.038 Teile: alle vier Pfeiler vom Boden bis zur ersten Etage (57,6 m), die Etage selbst und die Pfeiler
// weiter bis auf Höhe der zweiten Etage (115,7 m), dazu die zweite Etage, darüber den Schaft bis auf 275 m und die Spitze. Gebaut wird in Schritten:
// erst die Pfeiler, dann die Etage, dann weiter hinauf, dann die zweite Etage, dann der Schaft, dann die Spitze. Einen neuen Schritt fängt man an, sobald alle vier Pfeiler mit dem alten fertig sind.
// Die Pfeiler sind Spiegelbilder des ersten. In der Liste stehen je Schritt erst alle Teile von Pfeiler 1, dann von 2, 3 und 4.
// Im Schaft sind die vier „Pfeiler“ seine vier Ecken, jede mit der halben Wand nach beiden Seiten.
// Neue Schritte kommen immer hinten dazu: So behält jedes Teil seine Nummer, auch in alten Spielständen.

import { L, mitZahlen } from './sprache.js';
import { MASSSTAB, PFEILER, PFEILERZAHL, TURM_MITTE, amPfeiler, istHinten } from './baustelle.js';
import { GELD } from './werte.js';

export const SOCKEL_HOEHE = 0.6;
const HOEHE = 57.6 * MASSSTAB - SOCKEL_HOEHE;
const FELDER = 4; // große Kreuze übereinander
const STUFEN = 4; // Stücke je Feld in den Eckstielen
const MEHR_STEGE = 10; // so werden es glatt 1.500 Teile
const ECKEN = [[-1, 1], [1, 1], [1, -1], [-1, -1]];
const HOEHE_ZWEI = 58.1 * MASSSTAB; // von der ersten bis zur zweiten Etage

const misch = (a, b, t) => a.map((w, i) => w + (b[i] - w) * t);
const laenge = (a, b) => Math.hypot(...a.map((w, i) => b[i] - w));

// Ecke eines Vierecks auf Höhe t (0 = Sockel, 1 = erste Etage, 2 = zweite). Der Pfeiler wird nach oben
// schmaler und neigt sich zur Turmmitte.
function ecke(i, t, halb) {
  const [a, b] = ECKEN[i], weg = neigung(t);
  return [PFEILER.x + weg + a * halb, hoehe(t), PFEILER.z - weg + b * halb];
}
const hoehe = (t) => SOCKEL_HOEHE + (t > 1 ? HOEHE + HOEHE_ZWEI * (t - 1) : HOEHE * t);
const neigung = (t) => MASSSTAB * (t > 1 ? 22.5 + 19.8 * (t - 1) - 7.8 * (t - 1) ** 2 : 22.5 * (1.12 * t - 0.12 * t * t));
const mitteHalb = (t) => (t > 1 ? 2.1 - 0.8 * (t - 1) + 0.2 * (t - 1) ** 2 : 3.55 - 1.45 * t); // Abstand der Eckstiele von der Pfeilermitte
const kastenHalb = (t) => (t > 1 ? 0.3 - 0.06 * (t - 1) : 0.42 - 0.12 * t); // halbe Breite eines Eckstiels
// Jeder Eckstiel ist selbst ein kleiner Gitterkasten mit vier Kanten
function kante(stiel, k, t) {
  const m = ecke(stiel, t, mitteHalb(t)), d = kastenHalb(t);
  return [m[0] + ECKEN[k][0] * d, m[1], m[2] + ECKEN[k][1] * d];
}

// Auf dieser Höhe (y): die Mitte des ersten Pfeilers, der Abstand der Eckstiele davon und ihre halbe Breite
export function schnitt(y) {
  const h = y - SOCKEL_HOEHE, t = h > HOEHE ? Math.min(2, 1 + (h - HOEHE) / HOEHE_ZWEI) : Math.max(0, h / HOEHE), weg = neigung(t);
  return { x: PFEILER.x + weg, z: PFEILER.z - weg, halb: mitteHalb(t), stiel: kastenHalb(t) };
}
const STUECKE = FELDER * STUFEN; // so viele Stücke hat jeder Eckstiel bis zur ersten Etage, und noch einmal so viele bis zur zweiten
export const stueckOben = (k) => hoehe(k / STUECKE); // Oberkante des k-ten Stücks der Eckstiele

// Eine lange Strecke in Trägerlängen teilen
function stuecke(von, bis, art, n = Math.max(1, Math.round(laenge(von, bis) / 1.35))) {
  return Array.from({ length: n }, (_, i) => ({ art, von: misch(von, bis, i / n), bis: misch(von, bis, (i + 1) / n) }));
}

// Für die Namen der Bauabschnitte
const ZAHL = ['Erst', 'Zweit', 'Dritt', 'Viert', 'Fünft', 'Sechst', 'Siebt', 'Acht'];

// Ein Stück eines Eckstiels: vier Kanten, vier Streben und oben ein Ring
const eckstiel = (e, u, o, st) => [0, 1, 2, 3].map((k) => ({ art: 'kante', von: kante(e, k, u), bis: kante(e, k, o), strang: e }))
  .concat([0, 1, 2, 3].map((k) => ({ art: 'strebe', von: kante(e, (k + st) % 4, u), bis: kante(e, (k + st + 1) % 4, o), strang: e })))
  .concat([0, 1, 2, 3].map((k) => ({ art: 'ring', von: kante(e, k, o), bis: kante(e, (k + 1) % 4, o), strang: e })));

// Gibt alle Teile zurück und dazu, wo jeder Bauabschnitt endet und nach wie vielen Teilen jedes Stück der Eckstiele steht.
// strang: Teile desselben Strangs setzt man der Reihe nach ein, zum Beispiel an einem Eckstiel von unten nach oben. Mit welchem Strang man anfängt, ist frei
function pfeiler() {
  const teile = [], abschnitte = [], hoehen = [];
  const ende = (name) => abschnitte.push({ name, von: abschnitte.at(-1)?.bis ?? 0, bis: teile.length });
  let mehrStege = MEHR_STEGE;
  // Ring um den Fuß jedes Eckstiels
  for (let e = 0; e < 4; e++) for (let k = 0; k < 4; k++) teile.push({ art: 'ring', von: kante(e, k, 0), bis: kante(e, (k + 1) % 4, 0), strang: e });
  ende('Die vier Füße');
  for (let feld = 0; feld < FELDER; feld++) {
    for (let st = 0; st < STUFEN; st++) {
      const u = (feld + st / STUFEN) / FELDER, o = (feld + (st + 1) / STUFEN) / FELDER;
      for (let e = 0; e < 4; e++) {
        teile.push(...eckstiel(e, u, o, st));
        // Ganz am Anfang sind die Abschnitte klein, damit die erste Prämie schnell kommt
        if (!feld && !st && e % 2) ende(e === 1 ? 'Vordere Eckstiele' : 'Hintere Eckstiele');
      }
      const nr = feld * STUFEN + st + 1;
      hoehen[nr] = teile.length;
      if (feld === 1 || (!feld && st)) ende(`Eckstiele, Stück ${nr}`);
      else if (feld > 1 && st % 2) ende(`Eckstiele, Stück ${nr - 1}–${nr}`);
    }
    const u = feld / FELDER, o = (feld + 1) / FELDER;
    // Auf jeder Seite ein großes Kreuz aus Doppelträgern
    for (let e = 0; e < 4; e++) {
      const f = (e + 1) % 4;
      for (const [a, b] of [[e, f], [f, e]]) {
        const A = ecke(a, u, mitteHalb(u)), B = ecke(b, o - 0.045, mitteHalb(o));
        // Die zweite Strebe läuft knapp außen an der ersten vorbei
        const weit = a === e ? 0 : 0.09, aussen = [weit * (ECKEN[e][0] + ECKEN[f][0]), 0, weit * (ECKEN[e][1] + ECKEN[f][1])];
        const plus = (p, y) => [p[0] + aussen[0], p[1] + y, p[2] + aussen[2]], hoch = 0.17, runter = -0.17;
        const eins = stuecke(plus(A, hoch), plus(B, hoch), 'kreuz'), zwei = stuecke(plus(A, runter), plus(B, runter), 'kreuz', eins.length);
        const strang = e * 2 + (a === e ? 0 : 1);
        eins.forEach((t, i) => { teile.push({ ...t, strang }, { ...zwei[i], strang }); if (i % 2 === 0 || mehrStege-- > 0) teile.push({ art: 'steg', von: zwei[i].bis, bis: t.bis, strang }); });
      }
      if (feld < 2 && e === 1) ende(`${ZAHL[feld]}e Kreuze, vorn`);
    }
    ende(`${ZAHL[feld]}e Kreuze${feld < 2 ? ', hinten' : ''}`);
    // Darüber rundherum ein Gitterträger
    for (let e = 0; e < 4; e++) {
      const f = (e + 1) % 4;
      const oben = stuecke(ecke(e, o, mitteHalb(o)), ecke(f, o, mitteHalb(o)), 'riegel');
      const unten = stuecke(ecke(e, o - 0.04, mitteHalb(o)), ecke(f, o - 0.04, mitteHalb(o)), 'riegel', oben.length);
      oben.forEach((t, i) => {
        teile.push({ ...unten[i], strang: e }, { ...t, strang: e }, { art: 'steg', von: unten[i].von, bis: t.bis, strang: e });
        if (i) teile.push({ art: 'steg', von: unten[i].von, bis: t.von, strang: e });
      });
      if (!feld && e === 1) ende('Erster Kranz, vorn');
    }
    // Innen ein Kreuz, damit sich nichts verzieht. griff: Man schiebt die Träger von außen hinein, muss also nur an ein Ende heranreichen
    for (const [a, b] of [[0, 2], [1, 3]]) {
      const griff = [ecke(a, o, mitteHalb(o)), ecke(b, o, mitteHalb(o))];
      teile.push(...stuecke(...griff, 'riegel').map((t) => ({ ...t, strang: 4 + a, griff })));
    }
    ende(`${ZAHL[feld]}er Kranz${feld ? '' : ', hinten'}`);
  }
  return { teile, abschnitte, stuecke: hoehen };
}

// Eine Etage verbindet die Pfeiler. Jeder baut zwei Arme bis zur Mitte zum Nachbarn: einen nach rechts, einen nach hinten.
// Außen und innen ein hoher Gitterträger, dazwischen alle paar Schritte ein Rahmen. Es geht Feld für Feld voran: Auf jedem fertigen
// liegt gleich der Boden, von dort reicht man an das nächste heran (geruest.js)
const etageBei = (t, name, felder) => { const halb = mitteHalb(t), lang = TURM_MITTE.x - PFEILER.x - neigung(t) - halb; return { name, y: hoehe(t), felder, halb, lang, bis: Array.from({ length: felder + 1 }, (_, k) => k * (lang / felder)) }; };
// bis: Dort endet jedes Feld, vom Pfeiler aus
export const ETAGE = etageBei(1, 'Erste Etage', 5);
// Die zweite ist klein: nur zwei Felder. Das erste reicht weiter, denn das meiste davon liegt unter dem Steg
export const ETAGE_ZWEI = etageBei(2, 'Zweite Etage', 2);
ETAGE_ZWEI.bis[1] = 1.95;
// Eine Stelle auf einem Arm. l: so weit vom Pfeiler weg, q: quer dazu, zur Turmmitte hin positiv
export function amArm(arm, l, q, { y, halb } = ETAGE) {
  const { x, z } = schnitt(y);
  return arm ? [x + q, z - halb - l] : [x + halb + l, z - q];
}
function etage(E) {
  const teile = [], abschnitte = [], { name, felder, halb, y } = E;
  const O = y - 0.15, U = O - 0.95, D = halb / 3; // Ober- und Unterkante der Gitterträger, dazwischen drei Balken nebeneinander
  for (let k = 0; k < felder; k++) {
    // e: Der letzte Rahmen steht knapp vor der Mitte, gleich dahinter kommt der vom Nachbarn
    const von = teile.length, a = E.bis[k], b = E.bis[k + 1], letztes = k === felder - 1, e = letztes ? b - 0.1 : b;
    for (const arm of [0, 1]) {
      const p = (l, q, h) => { const [x, z] = amArm(arm, l, q, E); return [x, h, z]; };
      // tief: So weit darf es unter den Füßen liegen, man lässt die Träger hinunter
      const neu = (strang, art, ...orte) => { for (let i = 1; i < orte.length; i++) teile.push({ art, von: orte[i - 1], bis: orte[i], strang: arm * 3 + strang, tief: 1.3 }); };
      for (const [strang, q] of [[0, -halb], [1, halb]]) {
        neu(strang, 'riegel', p(a, q, U), p(b, q, U));
        neu(strang, 'steg', p(e, q, U), p(e, q, O));
        neu(strang, 'strebe', p(a, q, O), p(e, q, U));
        neu(strang, 'strebe', p(a, q, U), p(e, q, O));
        neu(strang, 'riegel', p(a, q, O), p(b, q, O));
      }
      const quer = (h) => [-3, -1, 1, 3].map((i) => p(e, i * D, h)), schraeg = [0, 1, 2, 3].map((i) => p(a + ((e - a) * i) / 3, (k % 2 ? 1 : -1) * (halb - 2 * i * D), U));
      neu(2, 'riegel', ...quer(U));
      neu(2, 'strebe', ...schraeg);
      for (const q of [-1, 1]) { neu(2, 'steg', p(e, q * D, U), p(e, q * D, O)); neu(2, 'steg', p(e, q * halb, U), p(e, q * D, O)); }
      neu(2, 'riegel', ...quer(O));
      for (const q of [-1, 1]) neu(2, 'riegel', p(a, q * D, O), p(b, q * D, O));
      // An der zweiten noch einer unten in der Mitte: So bleiben für den Schaft genau 1.326 Stücke zu 5 Trägern
      if (letztes && E === ETAGE_ZWEI) neu(2, 'riegel', p(a, 0, U), p(e, 0, U));
    }
    abschnitte.push({ name: `${name}, Feld ${k + 1}`, von, bis: teile.length });
  }
  return { teile, abschnitte };
}

// Von der ersten bis zur zweiten Etage: dieselbe Bauart, aber schlanker und leichter. Glatt 1.000 Teile je Pfeiler
function hinauf() {
  const teile = [], abschnitte = [], hoehen = [];
  const ende = (name) => abschnitte.push({ name, von: abschnitte.at(-1)?.bis ?? 0, bis: teile.length });
  for (let feld = 0; feld < FELDER; feld++) {
    for (let st = 0; st < STUFEN; st++) {
      const nr = feld * STUFEN + st + 1;
      for (let e = 0; e < 4; e++) teile.push(...eckstiel(e, 1 + (nr - 1) / STUECKE, 1 + nr / STUECKE, st));
      hoehen[nr] = teile.length;
      if (st % 2) ende(`Eckstiele, Stück ${STUECKE + nr - 1}–${STUECKE + nr}`);
    }
    const u = 1 + feld / FELDER, o = 1 + (feld + 1) / FELDER, halb = mitteHalb(o);
    // Auf jeder Seite ein großes Kreuz. Die zweite Strebe läuft knapp außen an der ersten vorbei
    for (let e = 0; e < 4; e++) {
      const f = (e + 1) % 4;
      for (const [a, b] of [[e, f], [f, e]]) {
        const weit = a === e ? 0 : 0.09, plus = ([x, y, z]) => [x + weit * (ECKEN[e][0] + ECKEN[f][0]), y, z + weit * (ECKEN[e][1] + ECKEN[f][1])];
        teile.push(...stuecke(plus(ecke(a, u, mitteHalb(u))), plus(ecke(b, o - 0.045, halb)), 'kreuz', 4).map((t) => ({ ...t, strang: e * 2 + (a === e ? 0 : 1) })));
      }
    }
    ende(`${ZAHL[FELDER + feld]}e Kreuze`);
    // Darüber rundherum zwei Träger übereinander, in der Mitte verbunden, und innen ein Kreuz
    for (let e = 0; e < 4; e++) {
      const f = (e + 1) % 4, [oben, unten] = [o, o - 0.04].map((t) => stuecke(ecke(e, t, halb), ecke(f, t, halb), 'riegel', 2));
      teile.push(...[unten[0], oben[0], { art: 'steg', von: unten[0].bis, bis: oben[0].bis }, unten[1], oben[1]].map((t) => ({ ...t, strang: e })));
    }
    for (const [a, b] of [[0, 2], [1, 3]]) {
      const griff = [ecke(a, o, halb), ecke(b, o, halb)];
      teile.push(...stuecke(...griff, 'riegel', 3).map((t) => ({ ...t, strang: 4 + a, griff })));
    }
    ende(`${ZAHL[FELDER + feld]}er Kranz`);
  }
  return { teile, abschnitte, stuecke: hoehen };
}

// ---------- Der Schaft über der zweiten Etage ----------

// Ein einziger hohler Kasten, der nach oben hin schmaler wird. Er wächst in Stücken von der Höhe einer Ebene, an allen vier Ecken zugleich.
// halb(k): So weit reicht er auf der k-ten Ebene von der Mitte nach außen (0: zweite Etage)
export const HUB = HOEHE_ZWEI / 8;
export const SCHAFT = {
  ebenen: 22, breite: 10, // so viele Ebenen, und auf den ersten davon ist die Wand so breit, dass sie mehr Stücke braucht
  y: (k) => hoehe(2) + k * HUB,
  halb: (k) => ((31.7 * MASSSTAB) / 2) * Math.exp((-Math.log(3.17) * k) / 22), // außen 31,7 m breit auf der zweiten Etage, 10 m unter der Spitze
};
export const STUECK = 5; // So viele Teile sind hier zu einem Stück vernietet. Ein Träger und ein Handgriff reichen dafür
const TIEFER = 0.36; // So weit unter der Ebene hören die Stücke auf: Darüber liegen die Balken der Hebebühne

// Werkzeug für Stücke aus fünf Trägern. Alles ist für die Ecke vorn links gedacht. a: Abstand von der Turmmitte nach links, b: nach vorn
const ausDerMitte = (a, b, h) => [TURM_MITTE.x - a, h, TURM_MITTE.z + b];
function werkstatt() {
  const w = { teile: [], strang: 0, neu, gurte, eckstiel, riegel };
  // achse: So liegt das ganze Stück, danach richten sich Blick und Reichweite. Zu tief liegt es, sobald man auf der Hebebühne darüber steht
  function neu(achse, mehr, ...strecken) { if (strecken.length !== STUECK) throw new Error('Ein Stück hat fünf Träger'); for (const [art, p, q] of strecken) w.teile.push({ art, von: p, bis: q, strang: w.strang, achse, tief: 0.2, ...mehr }); }
  // Eine Strecke als schmaler Gitterträger: zwei Gurte aus je zwei Trägern, dazwischen ein Steg. quer: von einem Gurt zum anderen
  function gurte(p, q, quer, mehr) {
    const auf = (t, s) => misch(p, q, t).map((v, i) => v + quer[i] * s);
    neu([p, q], mehr, ['kreuz', auf(0, -1), auf(0.5, -1)], ['kreuz', auf(0, 1), auf(0.5, 1)], ['steg', auf(0.5, -1), auf(0.5, 1)], ['kreuz', auf(0.5, -1), auf(1, -1)], ['kreuz', auf(0.5, 1), auf(1, 1)]);
  }
  // Ein Eckstiel als Gitterkasten aus vier Seiten, jede ein Stück. u, o: { h: Höhe, m: Abstand von der Turmmitte, d: halbe Breite }
  function eckstiel(u, o) {
    const m = { h: (u.h + o.h) / 2, m: (u.m + o.m) / 2, d: (u.d + o.d) / 2 }, ecke = (i, k) => ausDerMitte(k.m - ECKEN[i][0] * k.d, k.m + ECKEN[i][1] * k.d, k.h);
    for (let i = 0; i < 4; i++, w.strang++) {
      const j = (i + 1) % 4, [iu, im, io, ju, jm, jo] = [i, j].flatMap((e) => [u, m, o].map((k) => ecke(e, k)));
      neu([misch(iu, ju, 0.5), misch(io, jo, 0.5)], {}, ['kante', iu, im], ['strebe', iu, jm], ['kante', im, io], ['strebe', jm, io], ['ring', io, jo]);
    }
  }
  // Ein Riegel in einer Wand: zwei Gurte mit Streben im Zickzack. ort(t, i): die Stelle nach dem Anteil t, i: 0 oben, 1 unten
  function riegel(z) { neu([z(0, 0), z(1, 0)], {}, ['riegel', z(0, 1), z(1, 1)], ['steg', z(0, 1), z(1 / 3, 0)], ['steg', z(1 / 3, 0), z(2 / 3, 1)], ['steg', z(2 / 3, 1), z(1, 0)], ['riegel', z(0, 0), z(1, 0)]); }
  return w;
}
// Eine Stelle in der Wand nach vorn (links: 0) oder nach links (1). l: Abstand von ihrer Mitte, tief: von der Turmmitte
const inWand = (links) => (l, tief, h) => (links ? ausDerMitte(tief, l, h) : ausDerMitte(l, tief, h));

function schaft() {
  const w = werkstatt(), { teile } = w, abschnitte = [], hoehen = [];
  const { ebenen, breite, y, halb } = SCHAFT, stahl = (k) => y(k) - (k ? TIEFER : 0), stiel = (k) => 0.24 - (0.07 * k) / ebenen, mitte = (k) => halb(k) - stiel(k);
  for (let k = 0; k < ebenen; k++) {
    const von = teile.length, u = stahl(k), o = stahl(k + 1), [mu, mo, du, dO] = [mitte(k), mitte(k + 1), stiel(k), stiel(k + 1)], halbe = (mu + mo) / 2;
    w.strang = 0;
    w.eckstiel({ h: u, m: mu, d: du }, { h: o, m: mo, d: dO });
    const breit = k < breite;
    // Die halbe Wand nach vorn und die nach links, jede bis zur Mitte. Dort trifft sie die der Nachbarecke
    for (const links of [0, 1]) {
      const wand = inWand(links);
      // Das halbe Kreuz: von unten an der Ecke zur Mitte, und von oben an der Ecke zur Mitte. In der oberen Hälfte liegt es eine Spur weiter außen
      for (const [ab, mm, d, aussen] of [[u + 0.1, mu, du, 0], [o - 0.34, mo, dO, 0.05]]) {
        const p = wand(mm - d, mm + aussen, ab), q = wand(0, halbe + aussen, (u + o - 0.24) / 2), quer = [0, 0.1, 0];
        if (breit) { w.gurte(p, misch(p, q, 0.5), quer); w.gurte(misch(p, q, 0.5), q, quer); } else w.gurte(p, q, quer);
        w.strang++;
      }
      // Oben ein Riegel
      const riegel = (l1, l2) => w.riegel((t, i) => wand(l1 + (l2 - l1) * t, mo, o - i * 0.24)), ende = mo - dO;
      if (breit) { riegel(ende, ende / 2); riegel(ende / 2, 0); } else riegel(ende, 0);
      w.strang++;
    }
    // Wo er noch breit ist, innen ein Querverband von Wandmitte zu Wandmitte. Man schiebt ihn von außen hinein
    if (breit) for (const links of [0, 1]) {
      const p = inWand(links)(0, mo, o - 0.12), q = ausDerMitte(mo / 2, mo / 2, o - 0.12);
      w.gurte(p, q, [0.07, 0, -0.07], { griff: [p, p] });
      w.strang++;
    }
    abschnitte.push({ name: `Schaft, Stück ${k + 1} von ${ebenen}`, von, bis: teile.length });
    hoehen.push(teile.length);
  }
  return { teile, abschnitte, ebenen: hoehen };
}

// ---------- Die Spitze: dritte Etage, Kuppel, Laterne und Fahnenmast ----------

// Höhen von der dritten Etage aus. stock: Dort steht man, sobald der Abschnitt darunter fertig ist (spitze.js). bogen(h): So weit sind die vier Bögen
// der Kuppel auf dieser Höhe von der Mitte weg. mast: So hoch reicht der Fahnenmast, 312 Meter über dem Boden
const BOGEN = [[0, 2.3], [1.2, 2.24], [2.35, 2], [3.5, 1.5], [4.7, 0.8]];
export const SPITZE = {
  y: SCHAFT.y(SCHAFT.ebenen), halb: 3.3, stock: [0, 2.4, 4.8, 7], mast: 312.27 * MASSSTAB - SCHAFT.y(SCHAFT.ebenen),
  bogen(h) { const i = Math.max(1, BOGEN.findIndex(([x]) => x >= h)), [a, b] = [BOGEN[i - 1], BOGEN[i]]; return a[1] + ((b[1] - a[1]) * (h - a[0])) / (b[0] - a[0]); },
};
function spitze() {
  const w = werkstatt(), { teile } = w, abschnitte = [], ebenen = [], Y = SPITZE.y, { bogen } = SPITZE;
  const ende = (name) => { abschnitte.push({ name, von: abschnitte.at(-1)?.bis ?? 0, bis: teile.length }); ebenen.push(teile.length); w.strang = 0; };
  const stueck = (tu) => { tu(); w.strang++; }, beide = (tu) => [0, 1].forEach((links) => stueck(() => tu(inWand(links))));

  // Die dritte Etage ragt weit über den Schaft hinaus. Darunter Konsolen, außen herum und in der Mitte je ein Gurt, dazwischen ein Rost
  const I = SCHAFT.halb(SCHAFT.ebenen), A = SPITZE.halb - 0.1, o = Y - TIEFER, u = o - 0.3;
  const konsole = (von, bis) => { const [a, c, b, d] = [[von, o], [bis, o], [von, o - 0.9], [bis, u + 0.05]].map(([f, h]) => f(h)); w.neu([misch(a, b, 0.5), misch(c, d, 0.5)], {}, ['riegel', a, misch(a, c, 0.5)], ['riegel', misch(a, c, 0.5), c], ['kreuz', b, misch(b, d, 0.5)], ['kreuz', misch(b, d, 0.5), d], ['steg', misch(b, d, 0.5), misch(a, c, 0.5)]); };
  stueck(() => konsole((h) => ausDerMitte(I, I, h), (h) => ausDerMitte(A, A, h)));
  for (const l of [0.5, 1.45]) beide((wand) => konsole((h) => wand(l, I, h), (h) => wand(l, A, h)));
  for (const t of [2.4, A]) beide((wand) => w.gurte(wand(t, t, o - 0.12), wand(0, t, o - 0.12), [0, 0.12, 0]));
  stueck(() => w.gurte(ausDerMitte(I, A, o - 0.1), ausDerMitte(A, I, o - 0.1), [0, 0.08, 0]));
  // Der Rost: fünf Träger nebeneinander, darauf liegen die Bohlen
  const rost = (wand, l1, l2, h) => { const l = (i) => l1 + ((l2 - l1) * (i + 0.5)) / 5; w.neu([wand((l1 + l2) / 2, I + 0.1, h), wand((l1 + l2) / 2, A, h)], {}, ...[0, 1, 2, 3, 4].map((i) => ['steg', wand(l(i), I + 0.05, h), wand(l(i), A, h)])); };
  beide((wand) => rost(wand, 0, I, o + 0.08));
  beide((wand) => rost(wand, I, A, o + (wand(1, 2, 0)[0] === ausDerMitte(1, 2, 0)[0] ? 0.08 : 0.15)));
  ende('Dritte Etage');

  // Die Kuppel: vier Bögen, die sich oben treffen, auf halber Höhe ein Kranz. Unten bleibt zwischen ihnen Platz zum Hindurchgehen
  const bein = (h1, h2, d1, d2, art = 'kante') => {
    const e = (i, h, d) => { const m = h > 4.7 ? 0.62 - (h - 4.7) * 0.03 : bogen(h) - d; return ausDerMitte(m - ECKEN[i][0] * d, m + ECKEN[i][1] * d, Y + h); }, mitte = (h, d) => misch(e(0, h, d), e(2, h, d), 0.5);
    w.neu([mitte(h1, d1), mitte(h2, d2)], {}, ...[0, 1, 2, 3].map((i) => [art, e(i, h1, d1), e(i, h2, d2)]), ['strebe', e(0, h1, d1), e(2, h2, d2)]);
  };
  stueck(() => { bein(0, 1.2, 0.14, 0.13); bein(1.2, 2.35, 0.13, 0.12); });
  const kranz = bogen(2.3) - 0.12;
  beide((wand) => w.riegel((t, i) => wand(kranz * (1 - t), kranz, Y + 2.28 - i * 0.24)));
  beide((wand) => w.gurte(wand(bogen(1) - 0.26, bogen(1) - 0.13, Y + 1), wand(1, kranz, Y + 1.98), [0, 0.08, 0])); // Knaggen, wie bei einem Türrahmen
  ende('Kuppel, unterer Teil');

  stueck(() => { bein(2.35, 3.5, 0.12, 0.1); bein(3.5, 4.7, 0.1, 0.08); });
  beide((wand) => w.gurte(wand(bogen(2.5) - 0.24, bogen(2.5) - 0.12, Y + 2.5), wand(0, bogen(3.5) - 0.1, Y + 3.5), [0, 0.08, 0]));
  const winkel = (m, h, hoch) => { const [vorn, seite] = [0, 1].map((links) => (l, i) => inWand(links)(l * m, m, Y + h - i * hoch)); w.neu([vorn(0, 0), seite(0, 0)], {}, ['riegel', vorn(0, 0), vorn(1, 0)], ['riegel', vorn(0, 1), vorn(1, 1)], ['riegel', seite(0, 0), seite(1, 0)], ['riegel', seite(0, 1), seite(1, 1)], ['steg', vorn(1, 1), vorn(1, 0)]); };
  stueck(() => winkel(0.72, 4.66, 0.2));
  ende('Kuppel, oberer Teil');

  // Die Laterne: ein schmales Türmchen mit rundem Dach
  stueck(() => { bein(4.7, 5.8, 0.07, 0.07, 'steg'); bein(5.8, 6.9, 0.07, 0.07, 'steg'); });
  stueck(() => { const [vorn, seite] = [0, 1].map((links) => (l, h) => inWand(links)(l, 0.6, Y + h)); w.neu([vorn(0, 5.8), seite(0, 5.8)], {}, ['steg', vorn(0.5, 4.85), vorn(0, 5.8)], ['steg', vorn(0, 5.8), vorn(0.5, 6.75)], ['steg', seite(0.5, 4.85), seite(0, 5.8)], ['steg', seite(0, 5.8), seite(0.5, 6.75)], ['steg', vorn(0, 5.8), seite(0, 5.8)]); });
  stueck(() => winkel(0.62, 6.92, 0.14));
  stueck(() => { const rippe = [[0.62, 6.92], [0.52, 7.2], [0.34, 7.42], [0.1, 7.56]], ecke = rippe.map(([m, h]) => ausDerMitte(m, m, Y + h)); w.neu([ecke[0], ecke[3]], {}, ...[0, 1, 2].map((i) => ['ring', ecke[i], ecke[i + 1]]), ...[0, 1].map((links) => ['ring', inWand(links)(0.22, 0.62, Y + 6.92), inWand(links)(0.13, 0.36, Y + 7.42)])); });
  ende('Laterne');
  return { teile, abschnitte, ebenen };
}
// Der Fahnenmast steht genau in der Mitte. Er gehört ganz zur ersten Ecke. Was zu hoch ist, schiebt man von unten hinauf
function fahnenmast() {
  const w = werkstatt(), h = [7.5, 8.2, 8.9, 9.6, 10.3, 11, SPITZE.mast];
  for (let k = 0; k < 6; k++) {
    const d = (i) => 0.1 - i * 0.011, ecke = (i, n) => ausDerMitte(-ECKEN[i][0] * d(n), ECKEN[i][1] * d(n), SPITZE.y + h[n]), griff = Math.min(k, 1);
    w.neu([ausDerMitte(0, 0, SPITZE.y + h[griff]), ausDerMitte(0, 0, SPITZE.y + h[griff + 1])], {}, ...[0, 1, 2, 3].map((i) => ['steg', ecke(i, k), ecke(i, k + 1)]), ['steg', ecke(0, k), ecke(2, k + 1)]);
  }
  return { teile: w.teile, abschnitte: [{ name: 'Fahnenmast', von: 0, bis: w.teile.length }], ebenen: [w.teile.length], nur: 1 };
}

const PLAN = pfeiler();
export const JE_PFEILER = PLAN.teile.length; // so viele Teile hat ein Pfeiler bis zur ersten Etage
export const PFEILERNAME = [L('Erster Pfeiler'), L('Zweiter Pfeiler'), L('Dritter Pfeiler'), L('Vierter Pfeiler')];
export const ALLE_PFEILER = PFEILERNAME.map((_, p) => p);
// Die Schritte. je: Teile an jedem Pfeiler, davor: so viele sitzen dort, wenn es losgeht, ab: ab dieser Nummer stehen sie in TURMTEILE.
// an: an diesen Pfeilern gibt es etwas zu tun, beim Fahnenmast nur am ersten. ebenen: Nach so vielen Teilen müssen erst alle vier so weit sein
export const SCHRITTE = [PLAN, etage(ETAGE), hinauf(), etage(ETAGE_ZWEI), schaft(), spitze(), fahnenmast()].reduce((aus, plan) => { const v = aus.at(-1); return [...aus, { ...plan, an: ALLE_PFEILER.slice(0, plan.nur), je: plan.teile.length, davor: v ? v.davor + v.je : 0, ab: v ? v.ab + v.je * v.an.length : 0 }]; }, []);
const ganz = (p) => SCHRITTE.reduce((n, x) => (x.an.includes(p) ? x.davor + x.je : n), 0);
export const GANZ = ALLE_PFEILER.map(ganz); // so viele hat jeder Pfeiler, wenn alles steht. Der erste hat noch den Fahnenmast dazu
const schrittVon = (teil) => SCHRITTE.findLast((x) => teil >= x.ab) ?? SCHRITTE[0];
export const pfeilerVon = (teil) => { const x = schrittVon(teil); return Math.floor((teil - x.ab) / x.je); }; // an welchem Pfeiler sitzt das Teil mit dieser Nummer?
// Gespiegelt liegt „vorn“ hinten. Stränge zählen über alle Pfeiler weiter, damit keiner doppelt ist
const andersherum = (name) => name.replace(/vorn$|hinten$/, (w) => (w === 'vorn' ? 'hinten' : 'vorn')).replace(/^(Vorder|Hinter)e/, (_, w) => (w === 'Vorder' ? 'Hintere' : 'Vordere'));
const STRAENGE = Math.max(...SCHRITTE.flatMap((x) => x.teile.map((t) => t.strang))) + 1;
function gespiegelt(t, p) {
  const ort = ([x, y, z]) => { const [a, b] = amPfeiler(p, x, z); return [a, y, b]; };
  return { ...t, von: ort(t.von), bis: ort(t.bis), strang: t.strang + p * STRAENGE, ...(t.griff ? { griff: t.griff.map(ort) } : {}), ...(t.achse ? { achse: t.achse.map(ort) } : {}) };
}
if (PFEILERNAME.length !== PFEILERZAHL) throw new Error('Jeder Pfeiler braucht einen Namen');
export const TURMTEILE = SCHRITTE.flatMap((x) => x.an.flatMap((p) => x.teile.map((t) => gespiegelt(t, p))));
// Ab hier gehören immer fünf Teile zusammen. Gibt die Nummern aller, die mit diesem zugleich sitzen
export const SCHAFT_TEILE = SCHRITTE[4].ab, SCHAFT_AB = SCHRITTE[4].davor, SPITZE_AB = SCHRITTE[5].davor;
export const imStueck = (nr) => { if (nr < SCHAFT_TEILE) return [nr]; const erstes = nr - ((nr - SCHAFT_TEILE) % STUECK); return Array.from({ length: STUECK }, (_, i) => erstes + i); };
// Nach so vielen Teilen eines Pfeilers steht das k-te Stück aller vier Eckstiele. Über der Etage zählen die Stücke weiter
export const STUECK_AB = SCHRITTE.filter((x) => x.stuecke).reduce((aus, x, i) => { x.stuecke.forEach((n, k) => { aus[i * STUECKE + k] = x.davor + n; }); return aus; }, []);
// Bauabschnitte: { nr, name, pfeiler, von, bis, davor, voll, praemie }. Dazu gehören die Teile von „von“ bis vor „bis“.
// davor und voll: so viele Teile sitzen an diesem Pfeiler, wenn der Abschnitt anfängt und wenn er fertig ist
const NUMMER = SCHRITTE.map((_, i) => SCHRITTE.slice(0, i).reduce((n, x) => n + x.abschnitte.length, 0));
export const ABSCHNITTE = SCHRITTE.flatMap((x, i) => x.an.flatMap((pfeiler) => x.abschnitte.map((a, k) => ({
  nr: NUMMER[i] + k + 1, name: mitZahlen(istHinten(pfeiler) ? andersherum(a.name) : a.name), pfeiler,
  von: x.ab + pfeiler * x.je + a.von, bis: x.ab + pfeiler * x.je + a.bis, davor: x.davor + a.von, voll: x.davor + a.bis, praemie: GELD.praemien[NUMMER[i] + k],
}))));
