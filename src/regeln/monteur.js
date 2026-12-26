// Monteure: holen Träger einzeln aus ihrer Sammelstation, laufen zur nächsten freien Stelle am Turm und setzen sie ein. Ohne 3D.
//
// a.gang gibt es nur unterwegs: { phase: 'nimmt' | 'hin' | 'setzt' | 'zurueck', t, dauer, teil, traegt, weg, ort }
// weg: Punkte { x, y, z, l } mit der Weglänge bis dorthin. ort: wo er gerade ist { x, y, z, blick, laeuft }

import { MONTEUR } from '../daten/arbeiter.js';
import { WARTET } from '../daten/aufzug.js';
import { SOCKEL, pfeilerBei } from '../daten/baustelle.js';
import { ETAGENSTEG, GERUEST, darueber } from '../daten/geruest.js';
import { TURMTEILE } from '../daten/turm.js';
import { alleHindernisse } from './bauen.js';
import { amSelbenArm, bisZurBaustelle, obenHerum, platzVor, punktAuf, standplaetze, stelleAuf, wegAuf, wegBis } from './einsetzen.js';
import { stehtEbene } from './klettern.js';
import { bleibtHier } from './oben.js';
import { fertig, istGesetzt, offeneTeile, pfeilerFuer, setzeEin } from './turmbau.js';
import { ortVon, stehBleiben, streikt, tempoAn } from './arbeiter.js';

const SEITLICH = 0.22; // so weit geht er an etwas Hohem vorbei
const lagerVon = (s, a) => s.bauten.find((b) => b.art === 'sammel' && `baute-${b.id}` === a.platz) ?? null;

// So hoch ist der Boden hier: Über die Steinsockel klettert er
function bodenhoehe(x, z) {
  let y = 0;
  for (const o of SOCKEL) { const rand = Math.min(o.b / 2 + 0.1 - Math.abs(x - o.x), o.t / 2 + 0.1 - Math.abs(z - o.z)); if (rand > 0) y = Math.max(y, o.h * Math.min(1, rand / 0.3)); }
  return y;
}
// Am Boden geradeaus, um alles Hohe außen herum
function umgehe([ax, az], [bx, bz], hohe, tiefe = 0) {
  const trifft = hohe.map((o) => {
    const hb = (o.r ?? o.b / 2) + SEITLICH, ht = (o.r ?? o.t / 2) + SEITLICH;
    let t0 = 0, t1 = 1;
    for (const [p, d, m, h] of [[ax, bx - ax, o.x, hb], [az, bz - az, o.z, ht]]) {
      if (Math.abs(d) < 1e-9) { if (Math.abs(p - m) >= h) return null; continue; }
      t0 = Math.max(t0, Math.min((m - h - p) / d, (m + h - p) / d)); t1 = Math.min(t1, Math.max((m - h - p) / d, (m + h - p) / d));
    }
    // Steht er selbst dicht daran, geht er einfach los
    return t0 < t1 - 1e-6 && t0 > 0 && t1 < 1 ? { o, t: t0, hb, ht } : null;
  }).filter(Boolean).sort((p, q) => p.t - q.t)[0];
  if (!trifft || tiefe > 4) return [[bx, bz]];
  const { o, hb, ht } = trifft, lang = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]), e = 0.01;
  const ecke = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => [o.x + i * (hb + e), o.z + j * (ht + e)]).sort((p, q) => lang([ax, az], p) + lang(p, [bx, bz]) - lang([ax, az], q) - lang(q, [bx, bz]))[0];
  return [...umgehe([ax, az], ecke, hohe, tiefe + 1), ...umgehe(ecke, [bx, bz], hohe, tiefe + 1)];
}

// Der ganze Weg von einer Stelle zu einer anderen, über Stege, Treppen und die Etage. von, nach: { ebene, x, z }
// ueber: Die Stelle ist auf der Hebebühne, und über diese Punkte geht es hinüber auf den Steg
export function laufweg(s, von, nach) {
  const punkte = [{ x: von.x, y: von.ebene ? GERUEST[von.ebene].y : bodenhoehe(von.x, von.z), z: von.z }];
  const herein = nach.ueber ? [...[...nach.ueber].reverse(), [nach.x, nach.z]] : null;
  for (const [x, z] of von.ueber ?? []) punkte.push({ x, y: GERUEST[von.ebene].y, z });
  if (von.ueber) von = { ebene: von.ebene, x: punkte.at(-1).x, z: punkte.at(-1).z };
  if (herein) nach = { ebene: nach.ebene, x: herein[0][0], z: herein[0][1] };
  const hohe = alleHindernisse(s).filter((o) => o.art !== 'stein' && o.art !== 'form');
  let nr = von.ebene;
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
  const steg = (x, z) => {
    const { bahn: b, y } = GERUEST[nr], p = punkte.at(-1);
    if (amSelbenArm(nr, p, { x, z })) { zu(x, y, z); return; }
    const u = stelleAuf(b, p.x, p.z), d = wegAuf(b, u, stelleAuf(b, x, z)), w = b.x2 - b.x1, t = b.z2 - b.z1, U = 2 * (w + t);
    const auf = (v) => { const q = punktAuf(b, v); zu(q.x, y, q.z); };
    auf(u);
    const ecken = [0, w, w + t, 2 * w + t].flatMap((e) => [e - U, e, e + U]).filter((e) => (d > 0 ? e > u && e < u + d : e < u && e > u + d)).sort((p1, p2) => (d > 0 ? p1 - p2 : p2 - p1));
    for (const e of [...ecken, u + d]) auf(e);
  };
  const gehe = (x, z) => (nr ? steg(x, z) : boden(x, z)), start = { nr: von.ebene, treppe: false };
  // Zu einem anderen Pfeiler: oben über die Etage, wenn das kürzer ist
  const herum = von.ebene && nach.ebene && GERUEST[von.ebene].pfeiler !== GERUEST[nach.ebene].pfeiler ? obenHerum(s, von, start, nach) : null;
  if (herum && herum.d <= wegBis(von, start, nach)) for (const { gerade, nach: n } of herum.etappen) {
    if (gerade) { nr = ETAGENSTEG(pfeilerBei(n.x, n.z)); zu(n.x, GERUEST[nr].y, n.z); } else anDiesem(n);
  } else anDiesem(nach);
  function anDiesem(nach) {
    const ziel = GERUEST[nach.ebene];
    while (nr && (!nach.ebene || GERUEST[nr].pfeiler !== ziel.pfeiler || GERUEST[nr].stufe > ziel.stufe)) {
      const { treppe: t, unter } = GERUEST[nr];
      steg(...t.kopf); zu(t.kopf[0], t.y2, t.kopf[1]); zu(t.fuss[0], t.y1, t.fuss[1]);
      nr = unter;
    }
    while (nr !== nach.ebene) {
      const naechste = darueber(nr, ziel.innen.x1, ziel.innen.z1), { treppe: t } = GERUEST[naechste];
      gehe(...t.fuss); zu(t.fuss[0], t.y1, t.fuss[1]); zu(t.kopf[0], t.y2, t.kopf[1]);
      nr = naechste;
    }
    gehe(nach.x, nach.z);
    if (nr) zu(nach.x, ziel.y, nach.z);
  }
  for (const [x, z] of herein ?? []) zu(x, GERUEST[nach.ebene].y, z);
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

// Die nächste Stelle, zu der noch keiner unterwegs ist. In jedem Strang der Reihe nach. von: { ebene, x, z }
// Er bleibt an dem Pfeiler, an dem seine Station steht. Ist der fertig, hilft er am nächstgelegenen
function sucheStelle(s, von, lager) {
  const vergeben = new Set(s.arbeiter.map((a) => a.gang?.teil)), straenge = new Set(), hier = { nr: von.ebene, treppe: false };
  let gut = null;
  for (const teil of offeneTeile(s, pfeilerFuer(s, lager))) {
    if (vergeben.has(teil) || straenge.has(TURMTEILE[teil].strang)) continue;
    straenge.add(TURMTEILE[teil].strang);
    for (const p of standplaetze(teil)) {
      if (p.ebene && !stehtEbene(s, p.ebene)) continue;
      const d = wegBis(von, hier, p, s);
      if (!gut || d < gut.d) gut = { teil, p: { ebene: p.ebene, x: p.x, z: p.z }, d };
    }
  }
  return gut;
}

const phase = (g, name, dauer) => Object.assign(g, { phase: name, t: 0, dauer });
function gehe(s, g, name, von, nach) { g.weg = laufweg(s, von, nach); g.nach = nach; phase(g, name, laenge(g.weg) / MONTEUR.tempo); }

function arbeite(s, a, dt) {
  const lager = lagerVon(s, a);
  if (!lager) { stehBleiben(s, a); return; } // seine Station wird gerade umgestellt
  const start = platzVor(lager), ruhe = ortVon(s, { ...a, gang: null });
  const bleibt = bleibtHier(s, lager);
  if (bleibt && a.gang && s.aufzug.wartet > WARTET) { stehBleiben(s, a); return; } // Er braucht zu lange: Die Bühne nimmt ihn so mit
  if (!a.gang) {
    if (!lager.traeger || fertig(s) || bleibt) return;
    const hin = sucheStelle(s, start, lager);
    if (!hin) return;
    lager.traeger -= 1;
    a.gang = phase({ teil: hin.teil, p: hin.p, traegt: true, weg: null, ort: ruhe }, 'nimmt', MONTEUR.griff);
  }
  const g = a.gang, zuhause = { ebene: start.ebene, x: ruhe.x, z: ruhe.z, ueber: start.ueber };
  g.t += dt * tempoAn(s, a.platz);
  if (g.t >= g.dauer) {
    const mehr = g.t - g.dauer;
    if (g.phase === 'nimmt') gehe(s, g, 'hin', zuhause, g.p);
    else if (g.phase === 'hin') {
      if (istGesetzt(s, g.teil) || fertig(s)) { // jemand war schneller: gleich die nächste Stelle
        g.teil = null;
        const neu = fertig(s) || bleibt ? null : sucheStelle(s, g.nach, lager);
        if (neu) { g.teil = neu.teil; gehe(s, g, 'hin', g.nach, neu.p); } else gehe(s, g, 'zurueck', g.nach, zuhause);
      } else phase(g, 'setzt', MONTEUR.griff);
    } else if (g.phase === 'setzt') {
      // Hat inzwischen jemand anders hier eingesetzt, sucht er von hier aus weiter
      if (setzeEin(s, g.teil, { x: g.ort.x, y: g.ort.y, z: g.ort.z })) { g.traegt = false; g.teil = null; gehe(s, g, 'zurueck', g.nach, zuhause); } else phase(Object.assign(g, { weg: [{ ...g.ort, l: 0 }] }), 'hin', 0);
    } else {
      if (g.traegt) lager.traeger = (lager.traeger ?? 0) + 1;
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
  for (const a of s.arbeiter) if (a.beruf === 'monteur' && a.platz && !streikt(a)) arbeite(s, a, dt);
}

// So viele Träger setzt er in der Minute ein, wenn seine Station nie leer ist
export function jeMinute(s, a) {
  const lager = streikt(a) ? null : lagerVon(s, a), weg = lager && bisZurBaustelle(s, lager);
  return weg < Infinity && lager ? 60 * tempoAn(s, a.platz) / (2 * MONTEUR.griff + (2 * weg) / MONTEUR.tempo) : 0;
}
