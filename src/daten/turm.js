// Bauplan des Turms: eine Liste von Teilen in der Reihenfolge, in der gebaut wird.
//
// Der ganze Turm hat am Ende 18.038 Teile. Jetzt gibt es alle vier Pfeiler vom Boden bis zur ersten Etage (57,6 m), die Etage selbst und die Pfeiler
// weiter bis auf Höhe der zweiten Etage (115,7 m), dazu die zweite Etage und darüber den Schaft bis unter die Spitze (275 m). Gebaut wird in Schritten:
// erst die Pfeiler, dann die Etage, dann weiter hinauf, dann die zweite Etage, dann der Schaft. Einen neuen Schritt fängt man an, sobald alle vier Pfeiler mit dem alten fertig sind.
// Die Pfeiler sind Spiegelbilder des ersten. In der Liste stehen je Schritt erst alle Teile von Pfeiler 1, dann von 2, 3 und 4.
// Im Schaft sind die vier „Pfeiler“ seine vier Ecken, jede mit der halben Wand nach beiden Seiten.
// Neue Schritte kommen immer hinten dazu: So behält jedes Teil seine Nummer, auch in alten Spielständen.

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
export const STUECK = 5; // So viele Träger sind hier zu einem Stück vernietet. Man setzt es mit einem Handgriff ein
const TIEFER = 0.36; // So weit unter der Ebene hören die Stücke auf: Darüber liegen die Balken der Hebebühne

function schaft() {
  const teile = [], abschnitte = [], hoehen = [];
  const { ebenen, breite, y, halb } = SCHAFT, stahl = (k) => y(k) - (k ? TIEFER : 0), stiel = (k) => 0.24 - (0.07 * k) / ebenen, mitte = (k) => halb(k) - stiel(k);
  // a: Abstand von der Turmmitte nach links, b: nach vorn
  const ort = (a, b, h) => [TURM_MITTE.x - a, h, TURM_MITTE.z + b];
  for (let k = 0; k < ebenen; k++) {
    const von = teile.length, u = stahl(k), o = stahl(k + 1), m = (u + o) / 2, [mu, mo, du, dO] = [mitte(k), mitte(k + 1), stiel(k), stiel(k + 1)], halbe = (mu + mo) / 2, dm = (du + dO) / 2;
    // achse: So liegt das ganze Stück, danach richten sich Blick und Reichweite. Zu tief liegt es, sobald man auf der Hebebühne darüber steht
    let strang = 0;
    const neu = (achse, mehr, ...strecken) => { if (strecken.length !== STUECK) throw new Error('Ein Stück hat fünf Träger'); for (const [art, p, q] of strecken) teile.push({ art, von: p, bis: q, strang, achse, tief: 0.2, ...mehr }); };
    // Der Eckstiel: ein Gitterkasten aus vier Seiten
    const kante = (i, h, mm, d) => ort(mm - ECKEN[i][0] * d, mm + ECKEN[i][1] * d, h);
    for (let i = 0; i < 4; i++, strang++) {
      const j = (i + 1) % 4, [iu, im, io, ju, jm, jo] = [i, j].flatMap((e) => [kante(e, u, mu, du), kante(e, m, halbe, dm), kante(e, o, mo, dO)]);
      neu([misch(iu, ju, 0.5), misch(io, jo, 0.5)], {}, ['kante', iu, im], ['strebe', iu, jm], ['kante', im, io], ['strebe', jm, io], ['ring', io, jo]);
    }
    // Eine Strecke als schmaler Gitterträger: zwei Gurte aus je zwei Trägern, dazwischen ein Steg. quer: von einem Gurt zum anderen
    const gurte = (p, q, quer, mehr) => {
      const auf = (w, s) => misch(p, q, w).map((v, i) => v + quer[i] * s);
      neu([p, q], mehr, ['kreuz', auf(0, -1), auf(0.5, -1)], ['kreuz', auf(0, 1), auf(0.5, 1)], ['steg', auf(0.5, -1), auf(0.5, 1)], ['kreuz', auf(0.5, -1), auf(1, -1)], ['kreuz', auf(0.5, 1), auf(1, 1)]);
    };
    const breit = k < breite;
    // Die halbe Wand nach vorn und die nach links, jede bis zur Mitte. Dort trifft sie die der Nachbarecke
    for (const links of [0, 1]) {
      const wand = (l, tief, h) => (links ? ort(tief, l, h) : ort(l, tief, h));
      // Das halbe Kreuz: von unten an der Ecke zur Mitte, und von oben an der Ecke zur Mitte. In der oberen Hälfte liegt es eine Spur weiter außen
      for (const [ab, mm, d, aussen] of [[u + 0.1, mu, du, 0], [o - 0.34, mo, dO, 0.05]]) {
        const p = wand(mm - d, mm + aussen, ab), q = wand(0, halbe + aussen, (u + o - 0.24) / 2), quer = wand(0, 0, 0.1).map((v, i) => v - [TURM_MITTE.x, 0, TURM_MITTE.z][i]);
        if (breit) { gurte(p, misch(p, q, 0.5), quer); gurte(misch(p, q, 0.5), q, quer); } else gurte(p, q, quer);
        strang++;
      }
      // Oben ein Riegel: zwei Gurte mit Streben im Zickzack
      const riegel = (l1, l2) => { const h = [o, o - 0.24], z = (w, i) => wand(l1 + (l2 - l1) * w, mo, h[i]); neu([z(0, 0), z(1, 0)], {}, ['riegel', z(0, 1), z(1, 1)], ['steg', z(0, 1), z(1 / 3, 0)], ['steg', z(1 / 3, 0), z(2 / 3, 1)], ['steg', z(2 / 3, 1), z(1, 0)], ['riegel', z(0, 0), z(1, 0)]); };
      const ende = mo - dO;
      if (breit) { riegel(ende, ende / 2); riegel(ende / 2, 0); } else riegel(ende, 0);
      strang++;
    }
    // Wo er noch breit ist, innen ein Querverband von Wandmitte zu Wandmitte. Man schiebt ihn von außen hinein
    if (breit) for (const links of [0, 1]) {
      const p = links ? ort(mo, 0, o - 0.12) : ort(0, mo, o - 0.12), q = ort(mo / 2, mo / 2, o - 0.12);
      gurte(p, q, [0.07, 0, -0.07], { griff: [p, p] });
      strang++;
    }
    abschnitte.push({ name: `Schaft, Stück ${k + 1} von ${ebenen}`, von, bis: teile.length });
    hoehen.push(teile.length);
  }
  return { teile, abschnitte, ebenen: hoehen };
}

const PLAN = pfeiler();
export const JE_PFEILER = PLAN.teile.length; // so viele Teile hat ein Pfeiler bis zur ersten Etage
export const PFEILERNAME = ['Erster Pfeiler', 'Zweiter Pfeiler', 'Dritter Pfeiler', 'Vierter Pfeiler'];
export const ALLE_PFEILER = PFEILERNAME.map((_, p) => p);
// Die Schritte. je: Teile an jedem Pfeiler, davor: so viele sitzen dort, wenn es losgeht, ab: ab dieser Nummer stehen sie in TURMTEILE
export const SCHRITTE = [PLAN, etage(ETAGE), hinauf(), etage(ETAGE_ZWEI), schaft()].reduce((aus, plan) => { const v = aus.at(-1); return [...aus, { ...plan, je: plan.teile.length, davor: v ? v.davor + v.je : 0, ab: v ? v.ab + v.je * PFEILERNAME.length : 0 }]; }, []);
export const GANZ = SCHRITTE.at(-1).davor + SCHRITTE.at(-1).je; // so viele hat jeder Pfeiler, wenn alles steht, was es bisher gibt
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
export const TURMTEILE = SCHRITTE.flatMap((x) => ALLE_PFEILER.flatMap((p) => x.teile.map((t) => gespiegelt(t, p))));
// Ab hier sitzen immer fünf Träger zusammen. Gibt die Nummern aller Träger, die man mit diesem zugleich einsetzt
export const SCHAFT_TEILE = SCHRITTE[4].ab, SCHAFT_AB = SCHRITTE[4].davor;
export const imStueck = (nr) => { if (nr < SCHAFT_TEILE) return [nr]; const erstes = nr - ((nr - SCHAFT_TEILE) % STUECK); return Array.from({ length: STUECK }, (_, i) => erstes + i); };
// Nach so vielen Teilen eines Pfeilers steht das k-te Stück aller vier Eckstiele. Über der Etage zählen die Stücke weiter
export const STUECK_AB = SCHRITTE.filter((x) => x.stuecke).reduce((aus, x, i) => { x.stuecke.forEach((n, k) => { aus[i * STUECKE + k] = x.davor + n; }); return aus; }, []);
// Bauabschnitte: { nr, name, pfeiler, von, bis, davor, voll, praemie }. Dazu gehören die Teile von „von“ bis vor „bis“.
// davor und voll: so viele Teile sitzen an diesem Pfeiler, wenn der Abschnitt anfängt und wenn er fertig ist
const NUMMER = SCHRITTE.map((_, i) => SCHRITTE.slice(0, i).reduce((n, x) => n + x.abschnitte.length, 0));
export const ABSCHNITTE = SCHRITTE.flatMap((x, i) => ALLE_PFEILER.flatMap((pfeiler) => x.abschnitte.map((a, k) => ({
  nr: NUMMER[i] + k + 1, name: istHinten(pfeiler) ? andersherum(a.name) : a.name, pfeiler,
  von: x.ab + pfeiler * x.je + a.von, bis: x.ab + pfeiler * x.je + a.bis, davor: x.davor + a.von, voll: x.davor + a.bis, praemie: GELD.praemien[NUMMER[i] + k],
}))));
