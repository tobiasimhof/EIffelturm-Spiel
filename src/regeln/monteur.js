// Monteure: holen Träger einzeln aus ihrer Sammelstation, laufen zur nächsten freien Stelle am Turm und setzen sie ein. Ohne 3D.
// Im Schaft tragen sie immer ein ganzes Stück aus fünf Trägern.
//
// a.gang gibt es nur unterwegs: { phase: 'nimmt' | 'hin' | 'setzt' | 'zurueck', t, dauer, teil, traegt, guete, stueck, weg, ort }
// guete: was für ein Träger es ist, stueck: dasselbe für alle fünf (sorten.js)
// weg: Punkte { x, y, z, l } mit der Weglänge bis dorthin. ort: wo er gerade ist { x, y, z, blick, laeuft }

import { MONTEUR } from '../daten/arbeiter.js';
import { WARTET } from '../daten/aufzug.js';
import { PFEILER, SOCKEL, amPfeiler, pfeilerBei } from '../daten/baustelle.js';
import { GERUEST, UEBER, ebeneNr } from '../daten/geruest.js';
import { STUECK, TURMTEILE } from '../daten/turm.js';
import { buehneRuht } from './aufzug.js';
import { alleHindernisse } from './bauen.js';
import { umgehe } from './bewegung.js';
import { amSelbenArm, bisZurBaustelle, obenHerum, platzVor, punktAuf, schaftWeg, standplaetze, stelleAuf, wegAmPfeiler, wegAuf, wegBis } from './einsetzen.js';
import { stehtEbene } from './klettern.js';
import { bleibtHier, quer } from './oben.js';
import { legeLast, mitGuete, nimmEinen } from './sorten.js';
import { amSchaft, brauchtTraeger, schaftDran, fertig, imBau, istGesetzt, jePfeiler, offeneTeile, pfeilerFuer, setzeStueck } from './turmbau.js';
import { ortVon, stehBleiben, streikt, tempoAn } from './arbeiter.js';

const lagerVon = (s, a) => s.bauten.find((b) => b.art === 'sammel' && `baute-${b.id}` === a.platz) ?? null;

// So hoch ist der Boden hier: Über die Steinsockel klettert er
function bodenhoehe(x, z) {
  let y = 0;
  for (const o of SOCKEL) { const rand = Math.min(o.b / 2 + 0.1 - Math.abs(x - o.x), o.t / 2 + 0.1 - Math.abs(z - o.z)); if (rand > 0) y = Math.max(y, o.h * Math.min(1, rand / 0.3)); }
  return y;
}
// Der ganze Weg von einer Stelle zu einer anderen, über Stege, Treppen und die Etage. von, nach: { ebene, x, z }
// frei: Die Stelle ist auf der Hebebühne. Von dort und dorthin geht es geradeaus, gleich an den richtigen Pfeiler
export function laufweg(s, von, nach) {
  const imSchaft = von.ebene && nach.ebene && schaftDran(s) && schaftWeg(s, von, nach);
  if (imSchaft) return mitLaenge([{ x: von.x, y: GERUEST[von.ebene].y, z: von.z }, ...imSchaft.punkte.map(([x, y, z]) => ({ x, y, z }))]);
  const amSelben = (ort, dort) => (ort.frei && dort.ebene ? { ...ort, ebene: ebeneNr(GERUEST[dort.ebene].pfeiler, GERUEST[ort.ebene].stufe) } : ort);
  [von, nach] = [amSelben(von, nach), amSelben(nach, von)];
  const punkte = [{ x: von.x, y: von.ebene ? GERUEST[von.ebene].y : bodenhoehe(von.x, von.z), z: von.z }];
  const hohe = alleHindernisse(s).filter((o) => o.art !== 'stein' && o.art !== 'form');
  let nr = von.ebene, frei = !!von.frei;
  const zu = (x, y, z) => { const p = punkte.at(-1); if (Math.hypot(p.x - x, p.y - y, p.z - z) > 0.02) punkte.push({ x, y, z }); };
  const boden = (x, z) => {
    const { x: ax, z: az } = punkte.at(-1);
    let [px, pz] = [ax, az];
    for (const [qx, qz] of umgehe([ax, az], [x, z], hohe)) {
      const n = Math.max(1, Math.ceil(Math.hypot(qx - px, qz - pz) / 0.15));
      for (let i = 1; i <= n; i++) { const w = i / n, gx = px + (qx - px) * w, gz = pz + (qz - pz) * w, y = bodenhoehe(gx, gz); if (i === n || y || punkte.at(-1).y) zu(gx, y, gz); }
      [px, pz] = [qx, qz];
    }
  };
  // Auf dem Steg rundherum, an den Ecken entlang der Mitte
  const steg = (x, z, querhin = false) => {
    const { bahn: b, y, stufe } = GERUEST[nr], p = punkte.at(-1);
    if (frei || querhin) { frei = false; for (const [qx, qz] of quer(stufe, [p.x, p.z], [x, z])) zu(qx, y, qz); return; }
    if (amSelbenArm(nr, p, { x, z })) { zu(x, y, z); return; }
    const u = stelleAuf(b, p.x, p.z), d = wegAuf(b, u, stelleAuf(b, x, z)), w = b.x2 - b.x1, t = b.z2 - b.z1, U = 2 * (w + t);
    const auf = (v) => { const q = punktAuf(b, v); zu(q.x, y, q.z); };
    auf(u);
    const ecken = [0, w, w + t, 2 * w + t].flatMap((e) => [e - U, e, e + U]).filter((e) => (d > 0 ? e > u && e < u + d : e < u && e > u + d)).sort((p1, p2) => (d > 0 ? p1 - p2 : p2 - p1));
    for (const e of [...ecken, u + d]) auf(e);
  };
  const gehe = (x, z) => (nr ? steg(x, z) : boden(x, z)), start = { nr: von.ebene, treppe: false, frei };
  // Eine Treppe ist eine Schräge vom Fuß bis zum Kopf. Vor und hinter einer Leiter geht es eben weiter
  const hoch = (t) => (t.leiter ? [[t.fuss[0], t.y1, t.fuss[1]], [t.start[0], t.y1, t.start[1]], [t.start[0] + t.richtung[0] * t.lauf, t.y2, t.start[1] + t.richtung[1] * t.lauf], [t.kopf[0], t.y2, t.kopf[1]]] : [[t.fuss[0], t.y1, t.fuss[1]], [t.kopf[0], t.y2, t.kopf[1]]]);
  // Zu einem anderen Pfeiler: oben über die Etage, wenn das kürzer ist
  const herum = von.ebene && nach.ebene && GERUEST[von.ebene].pfeiler !== GERUEST[nach.ebene].pfeiler ? obenHerum(s, von, start, nach) : null;
  if (herum && herum.d <= wegBis(von, start, nach, s)) for (const { gerade, nach: n } of herum.etappen) {
    if (gerade) { nr = ebeneNr(pfeilerBei(n.x, n.z), herum.stufe); zu(n.x, GERUEST[nr].y, n.z); } else anDiesem(n);
  } else anDiesem(nach);
  function anDiesem(nach) {
    const { pfeiler } = GERUEST[nach.ebene];
    if (nr && (!nach.ebene || GERUEST[nr].pfeiler !== pfeiler)) steige({ ebene: 0, x: nach.x, z: nach.z });
    if (nach.ebene !== nr) steige(nach);
    if (nach.frei) steg(nach.x, nach.z, true); else gehe(nach.x, nach.z);
    if (nr) zu(nach.x, GERUEST[nr].y, nach.z);
  }
  // Alle Treppen und Leitern bis auf diese Ebene
  function steige(ziel) {
    const alle = wegAmPfeiler(punkte.at(-1), { nr, treppe: false, frei }, ziel, s).stiegen;
    alle.forEach(({ t, nr: neu }, i) => {
      if (GERUEST[neu].stufe > GERUEST[nr].stufe) {
        // Vor eine Leiter kommt man vom Steg aus nur an ihr vorbei, von der Bühne aus gleich
        if (t.neben && !frei) { steg(...t.neben[0]); zu(t.neben[1][0], t.y1, t.neben[1][1]); } else gehe(...t.fuss);
        for (const p of hoch(t)) zu(...p);
      } else {
        steg(...t.kopf);
        for (const p of hoch(t).reverse()) zu(...p);
        if (t.neben && !(ziel.frei && i === alle.length - 1)) for (const [x, z] of t.neben.toReversed()) zu(x, t.y1, z);
      }
      nr = neu;
    });
  }
  return mitLaenge(punkte);
}
// l: So weit ist es bis zu diesem Punkt
function mitLaenge(punkte) {
  let l = 0;
  return punkte.map((p, i) => { if (i) l += Math.hypot(p.x - punkte[i - 1].x, p.y - punkte[i - 1].y, p.z - punkte[i - 1].z); return { ...p, l }; });
}
const laenge = (weg) => weg.at(-1).l;
function stelleBei(weg, l) {
  let i = 1;
  while (i < weg.length - 1 && weg[i].l < l) i++;
  const a = weg[i - 1] ?? weg[0], b = weg[i] ?? a, w = b.l > a.l ? Math.min(1, Math.max(0, (l - a.l) / (b.l - a.l))) : 1;
  return { x: a.x + (b.x - a.x) * w, y: a.y + (b.y - a.y) * w, z: a.z + (b.z - a.z) * w, ...(Math.hypot(b.x - a.x, b.z - a.z) > 0.01 ? { blick: Math.atan2(b.x - a.x, b.z - a.z) } : {}) };
}

// ---------- Wer baut an welchem Pfeiler? ----------

// a.pfeiler: Jeder Monteur hat seinen eigenen Pfeiler und behält ihn, bis der fertig ist oder seine Station woanders steht.
// Auf der Hebebühne nimmt er den nächsten zu seiner Station, an dem noch keiner baut. Sind alle vergeben, hilft er dort, wo die wenigsten sind.
// Hängt die Station an einem Steg oder steht sie am Boden, bleibt er an diesem Pfeiler: Zu einem anderen wäre der Weg zu weit
// Im Schaft kommt nur noch zur Baustelle, wer seine Station auf der Hebebühne hat. Am ersten Stück geht es noch über die zweite Etage
export const kommtHin = (s, lager) => !schaftDran(s) || !!lager.boden || buehneRuht(s) === UEBER;
export const kommtNichtHin = (s, a) => { const lager = lagerVon(s, a); return !!lager && !kommtHin(s, lager); };
export function verteile(s) {
  const offen = imBau(s), je = jePfeiler(s), alle = s.arbeiter.filter((a) => a.beruf === 'monteur' && a.platz).map((a) => ({ a, lager: lagerVon(s, a) })).filter((m) => { const geht = m.lager && kommtHin(s, m.lager); if (!geht) delete m.a.pfeiler; return geht; });
  if (!offen.length) { for (const { a } of alle) delete a.pfeiler; return; }
  for (const { a, lager } of alle) if (!lager.boden) a.pfeiler = pfeilerFuer(s, lager); else if (!offen.includes(a.pfeiler)) delete a.pfeiler;
  const zahl = (p) => alle.filter((m) => m.a.pfeiler === p).length, weit = (lager, p) => { const [x, z] = amPfeiler(p, PFEILER.x, PFEILER.z); return Math.hypot(x - lager.x, z - lager.z); };
  // Erst die kürzesten Wege: Wer am dichtesten an einem freien Pfeiler steht, bekommt ihn
  for (let ohne = alle.filter((m) => m.a.pfeiler === undefined); ohne.length; ohne = ohne.filter((m) => m.a.pfeiler === undefined)) {
    const wahl = ohne.flatMap((m) => offen.map((p) => ({ m, p, n: zahl(p), d: weit(m.lager, p) }))).reduce((x, y) => (y.n - x.n || (y.n ? je[y.p] - je[x.p] : 0) || y.d - x.d) < 0 ? y : x);
    wahl.m.a.pfeiler = wahl.p;
  }
  // Ein Pfeiler ohne Monteur liegt zu weit zurück, oder zwei teilen sich einen anderen: Dann wechselt einer, sobald er wieder auf der Bühne steht
  const leer = offen.filter((p) => !zahl(p)).sort((p, q) => je[p] - je[q])[0];
  if (leer === undefined) return;
  const geht = alle.filter((m) => m.lager.boden && !m.a.gang).sort((x, y) => zahl(y.a.pfeiler) - zahl(x.a.pfeiler) || je[y.a.pfeiler] - je[x.a.pfeiler])[0];
  if (geht && (zahl(geht.a.pfeiler) > 1 || je[geht.a.pfeiler] - je[leer] > MONTEUR.zurueck)) geht.a.pfeiler = leer;
}

// Die nächste Stelle an diesem Pfeiler, zu der noch keiner unterwegs ist. In jedem Strang der Reihe nach. von: { ebene, x, z }
function sucheStelle(s, von, pfeiler) {
  const vergeben = new Set(s.arbeiter.map((a) => a.gang?.teil)), straenge = new Set(), hier = { nr: von.ebene, treppe: false, frei: von.frei };
  let gut = null;
  for (const teil of pfeiler === undefined ? [] : offeneTeile(s, pfeiler)) {
    if (vergeben.has(teil) || straenge.has(TURMTEILE[teil].strang)) continue;
    straenge.add(TURMTEILE[teil].strang);
    for (const p of standplaetze(teil)) {
      if (p.ebene && !stehtEbene(s, p.ebene)) continue;
      const d = wegBis(von, hier, p, s);
      if (!gut || d < gut.d) gut = { teil, p: { ebene: p.ebene, x: p.x, z: p.z }, d };
    }
  }
  return gut?.d < Infinity ? gut : null; // sonst führt gerade kein Weg dorthin
}

const phase = (g, name, dauer) => Object.assign(g, { phase: name, t: 0, dauer });
function gehe(s, g, name, von, nach) { g.weg = laufweg(s, von, nach); g.nach = nach; phase(g, name, laenge(g.weg) / MONTEUR.tempo); }

function arbeite(s, a, dt) {
  const lager = lagerVon(s, a);
  if (!lager) { stehBleiben(s, a); delete a.pfeiler; return; } // seine Station wird gerade umgestellt
  const start = platzVor(lager), ruhe = ortVon(s, { ...a, gang: null });
  const bleibt = bleibtHier(s, lager);
  if (bleibt && a.gang && s.aufzug.wartet > WARTET) { stehBleiben(s, a); return; } // Er braucht zu lange: Die Bühne nimmt ihn so mit
  if (!a.gang) {
    if (!lager.traeger || fertig(s) || bleibt || !kommtHin(s, lager)) return;
    const hin = sucheStelle(s, start, a.pfeiler);
    if (!hin) return;
    const viele = brauchtTraeger(hin.teil);
    if (lager.traeger < viele) return;
    const gueten = Array.from({ length: viele }, () => nimmEinen(lager)); // das beste zuerst
    a.gang = phase({ teil: hin.teil, p: hin.p, traegt: true, ...mitGuete(gueten[0]), ...(viele > 1 ? { stueck: gueten } : {}), weg: null, ort: ruhe }, 'nimmt', MONTEUR.griff);
  }
  const g = a.gang, zuhause = { ebene: start.ebene, x: ruhe.x, z: ruhe.z, frei: start.frei };
  g.t += dt * tempoAn(s, a.platz);
  if (g.t >= g.dauer) {
    const mehr = g.t - g.dauer;
    if (g.phase === 'nimmt') gehe(s, g, 'hin', zuhause, g.p);
    else if (g.phase === 'hin') {
      if (istGesetzt(s, g.teil) || fertig(s)) { // jemand war schneller: gleich die nächste Stelle
        g.teil = null;
        const neu = fertig(s) || bleibt ? null : sucheStelle(s, g.nach, a.pfeiler);
        if (neu && brauchtTraeger(neu.teil) === (g.stueck?.length ?? 1)) { g.teil = neu.teil; gehe(s, g, 'hin', g.nach, neu.p); } else gehe(s, g, 'zurueck', g.nach, zuhause);
      } else phase(g, 'setzt', MONTEUR.griff);
    } else if (g.phase === 'setzt') {
      // Hat inzwischen jemand anders hier eingesetzt, sucht er von hier aus weiter
      if (setzeStueck(s, g.teil, { x: g.ort.x, y: g.ort.y, z: g.ort.z }, g.stueck ?? [g.guete])) { g.traegt = false; g.teil = null; gehe(s, g, 'zurueck', g.nach, zuhause); } else phase(Object.assign(g, { weg: [{ ...g.ort, l: 0 }] }), 'hin', 0);
    } else {
      if (g.traegt) legeLast(lager, g);
      delete a.gang;
      return;
    }
    g.t = Math.min(mehr, g.dauer);
  }
  const laeuft = g.phase === 'hin' || g.phase === 'zurueck';
  if (laeuft) g.ort = { blick: g.ort.blick, ...stelleBei(g.weg, (g.t / (g.dauer || 1)) * laenge(g.weg)), laeuft };
  else {
    const t = g.phase === 'setzt' ? TURMTEILE[g.teil] : null, blick = t ? Math.atan2((t.von[0] + t.bis[0]) / 2 - g.ort.x, (t.von[2] + t.bis[2]) / 2 - g.ort.z) : ruhe.blick;
    g.ort = { ...g.ort, ...(t && Math.hypot((t.von[0] + t.bis[0]) / 2 - g.ort.x, (t.von[2] + t.bis[2]) / 2 - g.ort.z) < 0.1 ? {} : { blick }), laeuft };
  }
}
export function laufeMonteure(s, dt) {
  if (s.arbeiter.some((a) => a.beruf === 'monteur' && a.platz)) verteile(s);
  for (const a of s.arbeiter) if (a.beruf === 'monteur' && a.platz && !streikt(a)) arbeite(s, a, dt);
}

// So viele Träger setzt er in der Minute ein, wenn seine Station nie leer ist
export function jeMinute(s, a) {
  const lager = streikt(a) ? null : lagerVon(s, a), weg = lager && bisZurBaustelle(s, lager, a.pfeiler);
  return weg < Infinity && lager ? (amSchaft(s) ? STUECK : 1) * 60 * tempoAn(s, a.platz) / (2 * MONTEUR.griff + (2 * weg) / MONTEUR.tempo) : 0;
}
