// Das Holzgerüst um jeden Pfeiler: Stege rundherum, Treppen dazwischen und Bretter als Abkürzung. Nur Maße, kein 3D.
// Gebaut wird es hier für den ersten, an den anderen steht das Spiegelbild (unten).
//
// Der Pfeiler neigt sich nach rechts hinten. Vorn und links liegt jeder Steg deshalb weiter innen als der darunter,
// rechts und hinten weiter außen. Die Treppen laufen im Kreis: vorn, rechts, hinten, links und wieder vorn.
//
// Der achte Steg liegt auf Höhe der ersten Etage. Ihr Boden schließt rechts und hinten daran an und wächst Feld für Feld (ETAGENBODEN).
// Darüber geht es genauso weiter bis zur zweiten Etage. Dort neigt sich der Pfeiler weniger, vorn und links stehen die Treppen deshalb
// außen neben dem Steg, und man läuft dicht am Turm. Rechts und hinten geht es dort zur Turmmitte: Da hängen keine Seile,
// und wo die nächste Treppe von der Hebebühne aus weit weg ist, stellt sie an der Ecke zur Mitte zusätzlich eine Leiter auf.
//
// Der sechzehnte Steg liegt auf Höhe der zweiten Etage. Ab der Ebene darüber (UEBER) hält nur noch die Hebebühne: Dort gibt es keinen Steg,
// aber an jedem Pfeiler Leitern von der Etage hinauf. So geht es im Schaft bis unter die Spitze (OBERSTE). Statt der Etage hängt dort
// unter der Bühne ein Rundgang um den Turm. Er steigt mit ihr und liegt immer eine Ebene tiefer (RUNDGANG in aufzug.js).

import { L } from './sprache.js';
import { PFEILERZAHL, TURM_MITTE, amPfeiler, istHinten, istRechts, pfeilerBei } from './baustelle.js';
import { ETAGE, ETAGE_ZWEI, SCHAFT, SCHRITTE, STUECK_AB, amArm, schnitt, stueckOben } from './turm.js';

export const EBENEN = 8; // so viele Stege hat jeder Pfeiler bis zur ersten Etage
export const STEGE_JE = 16; // und so viele im Ganzen
export const UEBER = STEGE_JE + 1; // über der zweiten Etage
export const OBERSTE = UEBER + SCHAFT.ebenen - 1; // höher fährt die Hebebühne nicht
export const BUEHNEN_STUFEN = Array.from({ length: OBERSTE - 9 }, (_, i) => 10 + i); // auf diesen hält die Hebebühne in der Mitte (aufzug.js)
const BREIT = 1; // Breite der Stege
const TREPPE = 0.62, TREPPE_AUSSEN = 0.9, TREPPE_DURCH = 0.52; // Breite der Treppen über einem Steg, außen daneben und vorn durch die Hebebühne hindurch
const STEIL = 0.745; // Höhe je Länge einer Treppe
const PODEST = 0.95;
const LEITERN = [11, 12, 15, 16]; // zu diesen Stegen gibt es zusätzlich eine. Zum 13. und 14. steht die Treppe schon auf der Seite zur Mitte
// Eine Leiter braucht nur wenig Boden: tief davon, und nach „lauf“ ist man oben
const LEITER = { breit: 0.6, tief: 0.5, lauf: 0.36 };
export const DICK = 0.07; // so dick sind die Bohlen

// Die vier Seiten: n zeigt nach außen, d läuft im Kreis daran entlang
const SEITEN = [{ n: [0, 1], d: [1, 0] }, { n: [1, 0], d: [0, -1] }, { n: [0, -1], d: [-1, 0] }, { n: [-1, 0], d: [0, 1] }];
const vorneOderLinks = (i) => i === 0 || i === 3; // hier weicht der Turm zurück
// Aus Abstand nach außen und Weg entlang wird ein Ort, aus zwei Bereichen ein Rechteck
const ort = (i, n, d) => { const { n: N, d: D } = SEITEN[i]; return [N[0] * n + D[0] * d, N[1] * n + D[1] * d]; };
function flaeche(i, [n1, n2], [d1, d2], y, mehr = {}) {
  const [xa, za] = ort(i, n1, d1), [xb, zb] = ort(i, n2, d2);
  return { x1: Math.min(xa, xb), x2: Math.max(xa, xb), z1: Math.min(za, zb), z2: Math.max(za, zb), y, ...mehr };
}
const aussenBei = (r, i) => [r.z2, r.x2, -r.z1, -r.x1][i];
const laengs = (r, i) => [[r.x1, r.x2], [-r.z2, -r.z1], [-r.x2, -r.x1], [r.z1, r.z2]][i];

// Der Rand eines Stegs
function rahmen(nr) {
  const y = stueckOben(2 * nr), u = schnitt(y), o = schnitt(y + 1), r = (s) => s.halb + s.stiel + 0.15;
  const innen = { x1: u.x - r(u), x2: o.x + r(o), z1: o.z - r(o), z2: u.z + r(u) };
  const aussen = { x1: innen.x1 - BREIT, x2: innen.x2 + BREIT, z1: innen.z1 - BREIT, z2: innen.z2 + BREIT };
  // Vorn und links ragen Treppen und Bretter der nächsten Ebene über den Steg. Dort ist er breiter, damit man daran vorbeikommt
  aussen.z2 += 0.45; aussen.x1 -= 0.45;
  return { nr, y, innen, aussen };
}

// Rechts an der Ecke zur Turmmitte, quer zum Steg. Sie gehört zur Hebebühne und steht nur da, solange die auf der Ebene darunter hält (leiterAuf in aufzug.js)
// neben: Über diese beiden Punkte kommt man vom Steg vor die Leiter
function baueLeiter(e, unten) {
  const n = aussenBei(e.aussen, 1), bis = laengs(unten.aussen, 1)[1], d = [bis - LEITER.breit, bis], mitte = bis - LEITER.breit / 2, vor = n + LEITER.tief + 0.4, vorbei = d[0] - 0.3, { n: [nx, nz] } = SEITEN[1];
  return {
    leiter: true, lauf: LEITER.lauf, ...flaeche(1, [n, n + LEITER.tief], d, unten.y), y1: unten.y, y2: e.y, start: ort(1, n + LEITER.tief, mitte),
    richtung: [-nx, -nz], fuss: ort(1, vor, mitte), kopf: ort(1, n - 0.4, mitte),
    neben: [ort(1, aussenBei(unten.aussen, 1) - BREIT / 2, vorbei), ort(1, vor, vorbei)],
  };
}

// Über der zweiten Etage: Die Leiter steht auf dem Steg, rechts an der Ecke zur Turmmitte, und führt nach außen auf die Hebebühne.
// Dort ist am Rand ohnehin Platz für die Leiter eine Ebene tiefer frei geblieben. schwebt: Hier hält nur die Bühne
function baueUeber(e, unten) {
  const n = aussenBei(e.aussen, 1), bis = laengs(unten.aussen, 1)[1], d = [bis - LEITER.breit, bis], mitte = bis - LEITER.breit / 2, y = SCHAFT.y(1), { n: richtung } = SEITEN[1];
  const [x, z] = ort(1, n + 0.4, mitte), bahn = { x1: x - 1, x2: x, z1: z, z2: z + 1 }; // die Ecke zur Mitte hin ist genau das obere Ende der Leiter
  return {
    nr: UEBER, schwebt: true, y, ab: SCHRITTE[3].davor, innen: e.innen, aussen: e.aussen, bahn, amTurm: bahn, flaechen: [], seile: [], bretter: [], haengt: [], treppe: null,
    leiter: { leiter: true, lauf: LEITER.lauf, ...flaeche(1, [n - LEITER.tief, n], d, e.y), y1: e.y, y2: y, start: ort(1, n - LEITER.tief, mitte), richtung, fuss: ort(1, n - LEITER.tief - 0.45, mitte), kopf: [x, z] },
  };
}

// Im Schaft: Links und vorn an der Ecke lehnt je eine Leiter am Rand der Hebebühne. Unten steht sie außen auf dem Rundgang, am Turm entlang bleibt der Weg frei.
// Weiter oben wird der Turm schmaler, dann rücken die Leitern mit nach innen. Ist an der Ecke nur noch wenig Platz, bleibt allein die vordere oder hintere. rand: So weit reicht die Bühne von der Mitte zur Seite
const LEITER_BREIT = 0.7;
export const rundgangInnen = (k) => SCHAFT.halb(k) + 0.1, rundgangAussen = (k) => rundgangInnen(k) + 1.65; // auf der k-ten Ebene des Schafts, von der Mitte aus
function baueImSchaft(ueber, nr) {
  const k = nr - UEBER, y = SCHAFT.y(k + 1), y1 = SCHAFT.y(k), { x: mx, z: mz } = TURM_MITTE, rand = mx - ueber.aussen.x2, d1 = rundgangInnen(k) + 0.75, eng = d1 < rand + LEITER.tief + 0.46, mitte = d1 + LEITER_BREIT / 2;
  // l: Abstand der Leiter vom Rand der Bühne nach außen, d: von der Mitte aus am Rand entlang
  const leiter = (vorn) => {
    const ort = (l, d) => (vorn ? [mx - rand - l, mz + d] : [mx - d, mz + rand + l]), [xa, za] = ort(0, d1), [xb, zb] = ort(LEITER.tief, d1 + LEITER_BREIT);
    return { leiter: true, lauf: LEITER.lauf, x1: Math.min(xa, xb), x2: Math.max(xa, xb), z1: Math.min(za, zb), z2: Math.max(za, zb), y: y1, y1, y2: y, start: ort(LEITER.tief, mitte), richtung: vorn ? [1, 0] : [0, -1], fuss: ort(LEITER.tief + 0.45, mitte), kopf: ort(-0.4, mitte) };
  };
  return { ...ueber, nr, y, ab: SCHRITTE[4].davor + SCHRITTE[4].ebenen[k - 1], leiter: undefined, leitern: eng ? [leiter(true)] : [leiter(true), leiter(false)], imSchaft: k };
}

function baue() {
  const ebenen = [{ nr: 0, y: 0, ab: 0, flaechen: [], seile: [], bretter: [], haengt: [], treppe: null }];
  for (let nr = 1; nr <= STEGE_JE; nr++) ebenen.push({ ...rahmen(nr), ab: STUECK_AB[2 * nr], flaechen: [], seile: [], bretter: [], haengt: [], treppe: null });
  const luecken = ebenen.map(() => [[], [], [], []]); // wo das Seil offen ist
  const daneben = ebenen.map(() => [[], [], [], []]); // wo außen am Steg eine Treppe nach oben steht

  for (let nr = 1; nr <= STEGE_JE; nr++) {
    const e = ebenen[nr], unten = ebenen[nr - 1], { innen: a, aussen: b, y } = e;
    e.flaechen.push({ x1: b.x1, x2: b.x2, z1: a.z2, z2: b.z2, y }, { x1: b.x1, x2: b.x2, z1: b.z1, z2: a.z1, y }, { x1: b.x1, x2: a.x1, z1: a.z1, z2: a.z2, y }, { x1: a.x2, x2: b.x2, z1: a.z1, z2: a.z2, y });

    // Die Treppe von der Ebene darunter
    // Von der Etage geht es rechts weiter: Dort steht sie auf ihrem Boden, und vorn und links bleibt Platz für Kräne
    const hoch2 = nr > EBENEN, i = (hoch2 ? nr : nr - 1) % 4, n = aussenBei(b, i), ende = laengs(b, i)[1], oben = ende - PODEST, start = oben - (y - unten.y) / STEIL;
    // aussen: Sie steht neben dem unteren Steg, von n1 an. Liegt der obere Steg weiter innen, reicht sein Podest bis dorthin
    const aussen = hoch2 || !vorneOderLinks(i), breite = i === 1 && BUEHNEN_STUFEN.includes(nr) ? TREPPE_DURCH : aussen ? TREPPE_AUSSEN : TREPPE, rand = nr > 1 ? aussenBei(unten.aussen, i) : n, n1 = aussen ? Math.max(n, rand) : n;
    e.treppe = { seite: i, ...flaeche(i, [n1, n1 + breite], [start, oben], unten.y), y1: unten.y, y2: y, start: ort(i, 0, start), richtung: SEITEN[i].d, fuss: ort(i, n1 + breite / 2, start - 0.4), kopf: ort(i, n1 + breite / 2, oben + 0.4) };
    e.flaechen.push(flaeche(i, [n, n1 + breite], [oben, ende], y, { podest: true }));
    luecken[nr][i].push([oben - 0.42, ende]); // schon von der letzten Stufe kommt man auf den Steg
    e.seile.push({ i, n: [n1 + breite, n1 + breite], d: [oben, ende], y }, { i, n: [n, n1 + breite], d: [ende, ende], y });
    if (n1 > n) { e.flaechen.push(flaeche(i, [n, n1], [oben - 0.42, oben], y, { podest: true })); e.seile.push({ i, n: [n, n1], d: [oben - 0.42, oben - 0.42], y }); }
    if (hoch2) daneben[nr - 1][i].push([start - PODEST - 0.3, ende]);
    if (nr > 1) {
      const stufen = 6, hoch = (y - unten.y) / stufen, lang = (oben - start) / stufen;
      // Das Seil an der Treppe steigt in Stufen mit
      for (let k = 0; k < stufen; k++) {
        const d = [start + k * lang, start + (k + 1) * lang], h = unten.y + (k + 0.5) * hoch;
        if (k < stufen - 1) e.seile.push({ i, n: [n1, n1], d, y: h, schraeg: hoch });
        if (aussen) e.seile.push({ i, n: [n1 + breite, n1 + breite], d, y: h, schraeg: hoch });
      }
      // Liegt die Treppe außerhalb des unteren Stegs, führt ein Podest hinüber. Auf der Etage ist dort schon Boden
      if (aussen && nr !== EBENEN + 1) {
        const d = [start - PODEST, start];
        e.flaechen.push(flaeche(i, [rand, n1 + breite], d, unten.y, { podest: true }));
        luecken[nr - 1][i].push(d);
        e.seile.push({ i, n: [n1 + breite, n1 + breite], d, y: unten.y }, { i, n: [rand, n1 + breite], d: [d[0], d[0]], y: unten.y });
        if (n1 > rand) e.seile.push({ i, n: [rand, n1], d: [start, start], y: unten.y });
      }
    }
    if (LEITERN.includes(nr)) e.leiter = baueLeiter(e, unten);

    // Abkürzung vorn links: Bretter, über die man hinaufspringt. Von Ebene zu Ebene abwechselnd nach rechts und links
    const vorn = aussenBei(b, 0), [links] = laengs(b, 0), hoch = y - unten.y, anzahl = Math.ceil(hoch / 0.62) - 1, hin = nr % 2 || (hoch2 && !i) ? 1 : -1; // das niedrigste nicht vor eine Treppe
    const erstes = links + (hin > 0 ? 0.45 : 0.45 + 0.62 * anzahl);
    for (let k = 1; k <= anzahl; k++) {
      if (nr === 1 && k === 1) continue; // hier springt man vom Steinsockel ab
      const d = erstes + hin * 0.62 * (k - 1);
      e.bretter.push(flaeche(0, [vorn, vorn + 0.44], [d - 0.27, d + 0.27], unten.y + (hoch / (anzahl + 1)) * k * 1.02));
    }
    const letztes = erstes + hin * 0.62 * (anzahl - 1);
    luecken[nr][0].push([letztes - 0.5 + Math.min(0, hin * 0.4), letztes + 0.5 + Math.max(0, hin * 0.4)]);
    // Links eine schwierige: nur ein Brett, dafür so hoch, dass man mehr Sprungkraft braucht
    if (nr % 2 && nr > 1 && i !== 3) {
      const l = aussenBei(b, 3), d = laengs(b, 3)[1] - 2;
      e.bretter.push(flaeche(3, [l, l + 0.46], [d - 0.35, d + 0.35], unten.y + hoch / 2, { schwer: true }));
      luecken[nr][3].push([d - 0.5, d + 0.5]);
    }
  }

  // Die Seile außen an den Stegen, unterbrochen an Treppen und Abkürzungen
  for (let nr = 1; nr <= STEGE_JE; nr++) for (let i = 0; i < 4; i++) {
    const e = ebenen[nr], n = aussenBei(e.aussen, i);
    let [d, bis] = laengs(e.aussen, i);
    for (const [v, b] of [...luecken[nr][i].sort((p, q) => p[0] - q[0]), [bis, bis]]) {
      // Der achte geht rechts und hinten auf der Etage weiter
      if (v - d > 0.1 && (nr !== EBENEN || vorneOderLinks(i))) e.seile.push({ i, n: [n, n], d: [d, v], y: e.y });
      d = Math.max(d, b);
    }
  }
  // Freie Strecken, an denen eine Sammelstation oder ein Kran außen am Steg hängen kann. Nur vorn und links:
  // Rechts und hinten ragt der nächste Steg darüber hinaus, dort käme kein Kranseil vorbei
  for (let nr = 1; nr <= STEGE_JE; nr++) for (const [i, dreh] of [[0, 0], [3, 3]]) {
    const e = ebenen[nr], belegt = [...luecken[nr][i], ...daneben[nr][i], ...e.bretter.filter((b) => !!b.schwer === (i === 3)).map((b) => [laengs(b, i)[0] - 0.3, laengs(b, i)[1] + 0.3])];
    let [d, bis] = laengs(e.aussen, i);
    if (e.treppe.seite === i) belegt.push([laengs(e.treppe, i)[0] - 0.3, bis]);
    for (const [v, b] of [...belegt.sort((p, q) => p[0] - q[0]), [bis, bis]]) {
      if (v - d > 0.9) e.haengt.push({ i, dreh, von: d, bis: v, n: aussenBei(e.aussen, i) });
      d = Math.max(d, b);
    }
  }
  // Über der ersten Etage bleibt die Seite zur Turmmitte offen. Nur ganz außen, am Ende der Treppen hinten, hängt noch ein Seil
  const bleibt = (e, { i, d }) => e.nr <= EBENEN || vorneOderLinks(i) || (i === 2 && d[0] === laengs(e.aussen, i)[1]);
  for (const e of ebenen) e.seile = e.seile.filter((q) => bleibt(e, q)).map(({ i, n, d, y, schraeg = 0 }) => ({ ...flaeche(i, n, d, y), von: ort(i, n[0], d[0]), bis: ort(i, n[1], d[1]), schraeg }));

  // Die Linie, auf der man rundherum läuft: an den Treppen außen vorbei. Ab der Etage innen, unter dem nächsten Steg
  for (let nr = 1; nr <= STEGE_JE; nr++) {
    const e = ebenen[nr], mitte = [0, 1, 2, 3].map((i) => aussenBei(e.aussen, i) - BREIT / 2);
    if (nr < STEGE_JE) for (const i of [0, 3]) mitte[i] = ((nr < EBENEN ? aussenBei(e.aussen, i) + TREPPE : aussenBei(e.innen, i)) + aussenBei(ebenen[nr + 1].aussen, i)) / 2;
    e.bahn = { x1: -mitte[3], x2: mitte[1], z1: -mitte[2], z2: mitte[0] };
    e.amTurm = { x1: e.innen.x1 - 0.3, x2: e.innen.x2 + 0.3, z1: e.innen.z1 - 0.3, z2: e.innen.z2 + 0.3 }; // dicht an der Innenkante, zum Einsetzen
  }
  ebenen.push(baueUeber(ebenen[STEGE_JE], ebenen[STEGE_JE - 1]));
  for (let nr = UEBER + 1; nr <= OBERSTE; nr++) ebenen.push(baueImSchaft(ebenen[UEBER], nr));
  return ebenen;
}

// Dieselbe Ebene an Pfeiler p, gespiegelt
function gespiegelt(e, p) {
  const punkt = ([x, z]) => amPfeiler(p, x, z), alle = (liste) => liste.map(rechteck), { treppe: t } = e;
  function rechteck(r) { const [xa, za] = punkt([r.x1, r.z1]), [xb, zb] = punkt([r.x2, r.z2]); return { ...r, x1: Math.min(xa, xb), x2: Math.max(xa, xb), z1: Math.min(za, zb), z2: Math.max(za, zb) }; }
  const strecken = (liste) => liste.map((f) => ({ ...rechteck(f), von: punkt(f.von), bis: punkt(f.bis) }));
  const boden = { ...e, flaechen: alle(e.flaechen), bretter: alle(e.bretter), seile: strecken(e.seile), ...(e.streben ? { streben: strecken(e.streben) } : {}) };
  if (!e.innen) return boden; // ein Stück vom Boden der Etage
  const stiege = (q) => ({ ...rechteck(q), start: punkt(q.start), richtung: [istRechts(p) ? -q.richtung[0] : q.richtung[0], istHinten(p) ? -q.richtung[1] : q.richtung[1]], fuss: punkt(q.fuss), kopf: punkt(q.kopf), ...(q.neben ? { neben: q.neben.map(punkt) } : {}) });
  return {
    ...boden, innen: rechteck(e.innen), aussen: rechteck(e.aussen), bahn: rechteck(e.bahn), amTurm: rechteck(e.amTurm),
    // Gedreht wird es so, dass es wieder vom Turm weg zeigt: links wird rechts, vorn wird hinten
    haengt: e.haengt.map((h) => ({ ...h, pfeiler: p, dreh: h.dreh === 3 ? (istRechts(p) ? 1 : 3) : istHinten(p) ? 2 : 0 })),
    treppe: t && stiege(t), ...(e.leiter ? { leiter: stiege(e.leiter) } : {}), ...(e.leitern ? { leitern: e.leitern.map(stiege) } : {}),
  };
}
// Ebene 0 ist der Boden, 1 bis 8 sind die Stege am ersten Pfeiler bis zur ersten Etage, 9 bis 16 die am zweiten und so weiter.
// Die über der Etage stehen dahinter: 33 bis 40 am ersten Pfeiler, 41 bis 48 am zweiten. Ganz hinten die über der zweiten Etage, dort Ebene für Ebene alle vier Pfeiler.
// So behält jede ihre Nummer, auch in alten Spielständen.
// ab: steht, sobald an diesem Pfeiler so viele Teile sitzen. treppe, flaechen, seile und bretter kommen mit ihr dazu.
// haengt: freie Strecken außen am Steg (von und bis entlang der Seite i, n: die Kante)
// pfeiler: 0 bis 3. stufe: der wievielte Steg an diesem Pfeiler. unter: die Ebene darunter, ueber: die darüber (null: keine)
const [BODEN, ...STEGE] = baue();
// der wievielte Steg an diesem Pfeiler → Nummer der Ebene
export const ebeneNr = (p, stufe) => (!stufe ? 0 : stufe <= EBENEN ? p * EBENEN + stufe : stufe >= UEBER ? PFEILERZAHL * (STEGE_JE + stufe - UEBER) + p + 1 : PFEILERZAHL * EBENEN + p * (STEGE_JE - EBENEN) + stufe - EBENEN);
export const GERUEST = [{ ...BODEN, stufe: 0 }];
for (let p = 0; p < PFEILERZAHL; p++) for (const e of STEGE) { const stufe = e.nr, nr = ebeneNr(p, stufe); GERUEST[nr] = { ...gespiegelt(e, p), nr, pfeiler: p, stufe, unter: ebeneNr(p, stufe - 1), ueber: stufe < OBERSTE ? ebeneNr(p, stufe + 1) : null }; }
export const ersteEbene = (p) => ebeneNr(p, 1);
export const ETAGENSTEG = (p) => ebeneNr(p, EBENEN); // dieser Steg gehört zur ersten Etage
// Welche Ebene kommt über dieser? Vom Boden aus hängt das davon ab, an welchem Pfeiler man ist
export const darueber = (nr, x, z) => (nr ? GERUEST[nr].ueber : ersteEbene(pfeilerBei(x, z)));
export const stufeVon = (baute) => GERUEST[baute.ebene ?? 0].stufe; // auf dem wievielten Steg etwas hängt, 0: am Boden
// Eine Stelle außen am Steg, siehe haengt
export function amSteg(h, n, d) { return amPfeiler(h.pfeiler, ...ort(h.i, n, d)); }
// An welchen beiden Seiten kann man dort aufhängen? Hinten sagt man besser „zur Seine“, sonst weiß niemand, wo hinten ist
export const haengeSeiten = (p) => L`${istHinten(p) ? L('zur Seine hin') : L('vorn')} und ${istRechts(p) ? L('rechts') : L('links')}`;

// Hier landet man weich: links, vorn rechts und unter der höchsten Ebene, an den anderen Pfeilern gespiegelt
const HEU = [{ x: -3.9, z: -8.6 }, { x: 8.9, z: -4.7 }, { x: 13.5, z: -14.8 }];
export const HEUHAUFEN = Array.from({ length: PFEILERZAHL }, (_, p) => HEU.map((o) => { const [x, z] = amPfeiler(p, o.x, o.z); return { x, z, r: 1.2, h: 0.55 }; })).flat();

// Dort darf man nichts hinstellen, auch wenn die Treppe noch nicht steht
const alsKasten = (f, mehr = 0) => ({ x: (f.x1 + f.x2) / 2, z: (f.z1 + f.z2) / 2, b: f.x2 - f.x1 + mehr, t: f.z2 - f.z1 });
export const FREIHALTEN = [...Array.from({ length: PFEILERZAHL }, (_, p) => ersteEbene(p)).flatMap((nr) => [alsKasten(GERUEST[nr].treppe, 1.6), ...GERUEST[nr].bretter.map((b) => alsKasten(b))]), ...HEUHAUFEN];

// ---------- Der Boden der beiden Etagen ----------

// Was dort nach und nach dazukommt und zum Teil wieder verschwindet: { pfeiler, ab, bis, flaechen, seile }, sonst wie eine Ebene.
// ab: steht, sobald an diesem Pfeiler so viele Teile sitzen. bis: [{ pfeiler, ab }, …] und verschwindet, sobald an einem davon so viele sitzen,
// bisAlle: sobald an jedem so viele sitzen. Dann liegt auch in der Mitte ein Boden (aufzug.js)
// etage: 0 oder 1. ohneBuehne: Diese Seile hängen erst, wenn die Hebebühne weg ist (klettern.js). Bis dahin schließt sie dort an
export const nachbarVon = (p, arm) => (arm ? p ^ 2 : p ^ 1); // Arm 0 führt nach rechts oder links hinüber, Arm 1 nach hinten oder vorn
// Maße, auf diesem Steg liegt sie, bei so vielen Teilen je Pfeiler fängt sie an, und so viele sind es nach jedem Feld
const BAUPLAN = [[ETAGE, EBENEN, 1], [ETAGE_ZWEI, STEGE_JE, 3]].map(([E, stufe, nr]) => ({ E, stufe, davor: SCHRITTE[nr].davor, voll: SCHRITTE[nr].abschnitte.map((a) => SCHRITTE[nr].davor + a.bis) }));
function etagenboden(p, etage) {
  const { E, stufe, davor, voll: FELD_VOLL } = BAUPLAN[etage], { innen, aussen, y } = GERUEST[ebeneNr(0, stufe)], { x, z } = schnitt(y), aus = [], VOLL = FELD_VOLL.at(-1);
  // Wie weit der Boden quer reicht (außen, zur Mitte hin), und wo er am Steg anfängt
  const quer = [-(aussen.z2 - z), z - aussen.z1], start = aussen.x2 - x - E.halb, erstes = E.bis.findIndex((b) => b > start) - 1;
  const kasten = (arm, l, q, h) => { const [xa, za] = amArm(arm, l[0], q[0], E), [xb, zb] = amArm(arm, l[1], q[1], E); return { x1: Math.min(xa, xb), x2: Math.max(xa, xb), z1: Math.min(za, zb), z2: Math.max(za, zb), y: h }; };
  const seil = (arm, l, q) => ({ ...kasten(arm, l, q, y), von: amArm(arm, l[0], q[0], E), bis: amArm(arm, l[1], q[1], E), schraeg: 0 });
  const neu = (ab, bis, teil) => aus.push({ etage, pfeiler: p, ab, bis, y, flaechen: [], seile: [], bretter: [], treppe: null, ...teil });
  const beide = (f) => [0, 1].flatMap(f), mitte = z - (aussen.z1 + aussen.z2) / 2, bohle = [mitte - 0.6, mitte + 0.6];
  // Ein Seil schließt den Rand ab, bis das nächste Feld fertig ist. Kommt vom Nachbarn schon ein Bohlensteg herüber, ist es dort offen
  const rand = (ab, bis, l, mehr) => {
    neu(ab, bis, { ...mehr, seile: beide((arm) => [seil(arm, [l, l], [quer[0], bohle[0]]), seil(arm, [l, l], [bohle[1], quer[1]])]) });
    for (const arm of [0, 1]) neu(ab, [...bis, { pfeiler: nachbarVon(p, arm), ab: VOLL }], { ...mehr, seile: [seil(arm, [l, l], bohle)] });
  };
  rand(davor, [{ pfeiler: p, ab: FELD_VOLL[erstes] }], start, etage ? { ohneBuehne: true } : {});
  for (let k = erstes; k < E.felder; k++) {
    const l = [k === erstes ? start : E.bis[k], E.bis[k + 1]], ende = k === E.felder - 1;
    neu(FELD_VOLL[k], null, { flaechen: beide((arm) => [kasten(arm, l, quer, y)]), seile: beide((arm) => [seil(arm, l, [quer[0], quer[0]])]), streben: beide((arm) => quer.map((q) => seil(arm, l, [q, q]))), feld: k });
    neu(FELD_VOLL[k], null, { seile: beide((arm) => [seil(arm, l, [quer[1], quer[1]])]), bisAlle: VOLL });
    if (!ende) rand(FELD_VOLL[k], [{ pfeiler: p, ab: FELD_VOLL[k + 1] }], l[1]);
    // In der Mitte bleibt es neben dem Bohlensteg zu, bis der Nachbar auch so weit ist
    else for (const arm of [0, 1]) neu(VOLL, [{ pfeiler: nachbarVon(p, arm), ab: VOLL }], { seile: [seil(arm, [l[1], l[1]], [quer[0], bohle[0]]), seil(arm, [l[1], l[1]], [bohle[1], quer[1]])] });
    // Wer zuerst fertig ist, legt einen Bohlensteg zum Nachbarn hinüber. Er verschwindet Stück für Stück, wenn dort der Boden kommt
    for (const arm of [0, 1]) {
      const drueben = [2 * E.lang - l[1], 2 * E.lang - l[0]];
      neu(VOLL, [{ pfeiler: nachbarVon(p, arm), ab: FELD_VOLL[k] }], { flaechen: [kasten(arm, drueben, bohle, y)], seile: bohle.map((q) => seil(arm, drueben, [q, q])), bohlen: true });
    }
  }
  // Zuletzt der Boden im Pfeiler selbst, ein Brett höher: Dort liegen Träger darunter
  neu(VOLL, null, { flaechen: [{ ...innen, y: y + 0.09 }] });
  return aus;
}
export const ETAGENBODEN = BAUPLAN.flatMap((_, etage) => Array.from({ length: PFEILERZAHL }, (_p, p) => etagenboden(p, etage).map((e) => ({ ...gespiegelt(e, p), pfeiler: p }))).flat());
// Die Arme, von jedem Pfeiler zwei: { pfeiler, nach: Nachbar, laengs: 0 in x-Richtung, 1 in z-Richtung, hin: 1 oder -1, felder: Boden je Feld, kasten: alles zusammen }
const huelle = (liste) => ({ x1: Math.min(...liste.map((r) => r.x1)), x2: Math.max(...liste.map((r) => r.x2)), z1: Math.min(...liste.map((r) => r.z1)), z2: Math.max(...liste.map((r) => r.z2)) });
const arme = (etage) => Array.from({ length: PFEILERZAHL }, (_, p) => [0, 1].map((arm) => {
  const felder = [];
  for (const e of ETAGENBODEN) if (e.etage === etage && e.pfeiler === p && e.feld !== undefined) felder[e.feld] = e.flaechen[arm];
  return { pfeiler: p, nach: nachbarVon(p, arm), laengs: arm, hin: arm ? (istHinten(p) ? 1 : -1) : istRechts(p) ? -1 : 1, felder, kasten: huelle(felder.filter(Boolean)) };
})).flat();
// Beide Etagen: stufe: auf diesem Steg liegen sie. ab: Ab so vielen Teilen an einem von beiden kommt man dort von einem Pfeiler zum Nachbarn
export const ETAGEN = BAUPLAN.map(({ E, stufe, voll }, i) => ({ nr: i, stufe, y: E.y, felder: E.felder, ab: voll.at(-1), arme: arme(i) }));
export const ETAGE_AB = ETAGEN[0].ab, ARME = ETAGEN[0].arme;
