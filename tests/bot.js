// Spielt nur mit den Regeln, ohne Grafik: sucht den Weg zum nächsten Ziel, klickt oder hält dort E,
// kauft immer das Günstigste und stellt es auf.

import { formen, neuesSpiel, schritt, naechsterSchritt, stationHier } from '../src/regeln/spiel.js';
import { abstandZu } from '../src/regeln/bewegung.js';
import { grund, laufe, stehtEbene } from '../src/regeln/klettern.js';
import { imWeg, kletterpunkt } from './kletterer.js';
import { darfBand, darfRinne, kaufbarBei, kaufe, koennen, preisVon } from '../src/regeln/ausbau.js';
import { ausgelernt, imGruenen, tragkraft } from '../src/regeln/training.js';
import { beginneBau, brichBauAb, hindernisseUeberall, passt, stationenUeberall, stelleHin, zielOrt } from '../src/regeln/bauen.js';
import { bandAnfang, bandZelle, beginneBand, legeBand, setzeAnfang } from '../src/regeln/transport.js';
import { anlage } from '../src/regeln/anlagen.js';
import { stelleAmSteg } from '../src/regeln/aufhaengen.js';
import { BAUARTEN, GRENZE, GRENZE_ZWEI } from '../src/daten/baustelle.js';
import { GERUEST } from '../src/daten/geruest.js';

const LUFT = 0.34; // so viel Abstand hält der Weg zu Hindernissen
const KLICK = 0.35; // Sekunden zwischen zwei Klicks, wie bei einem Menschen, der zügig klickt

// Schneidet die Strecke a-b das vergrößerte Hindernis?
function versperrt(a, b, o, luft) {
  if (o.r) {
    const dx = b.x - a.x, dz = b.z - a.z;
    const t = Math.max(0, Math.min(1, ((o.x - a.x) * dx + (o.z - a.z) * dz) / (dx * dx + dz * dz || 1)));
    return Math.hypot(a.x + dx * t - o.x, a.z + dz * t - o.z) < o.r + luft;
  }
  const hb = o.b / 2 + luft, ht = o.t / 2 + luft;
  let t0 = 0, t1 = 1;
  for (const [p, d, m, h] of [[a.x, b.x - a.x, o.x, hb], [a.z, b.z - a.z, o.z, ht]]) {
    if (Math.abs(d) < 1e-9) { if (Math.abs(p - m) >= h) return false; continue; }
    const u = (m - h - p) / d, v = (m + h - p) / d;
    t0 = Math.max(t0, Math.min(u, v)); t1 = Math.min(t1, Math.max(u, v));
  }
  return t1 - t0 > 1e-6;
}

// Nächster Wegpunkt auf dem kürzesten Weg zum Ziel (um Ecken herum)
export function wegpunkt(von, ziel, hindernisse) {
  const andere = hindernisse.filter((o) => o.schluessel !== ziel.schluessel);
  // Steht man schon dicht an etwas, darf der erste Schritt genau so knapp sein, aber nicht knapper
  // (bei Kästen eckig gemessen wie in versperrt, sonst hält er sich an einer Ecke für eingesperrt)
  const nah = (o) => (o.r ? abstandZu(o, von.x, von.z).d : Math.max(Math.abs(von.x - o.x) - o.b / 2, Math.abs(von.z - o.z) - o.t / 2));
  const knapp = new Map(andere.map((o) => [o, Math.min(LUFT - 0.06, nah(o) - 0.02)]));
  const frei = (a, b) => !andere.some((o) => versperrt(a, b, o, a === von ? knapp.get(o) : LUFT - 0.06));
  if (frei(von, ziel)) return ziel;
  const g = Math.max(von.x, ziel.x) > GRENZE.x2 ? GRENZE_ZWEI : GRENZE;
  const punkte = andere.flatMap((o) => {
    if (o.r) return Array.from({ length: 8 }, (_, i) => ({ x: o.x + Math.cos(i * Math.PI / 4) * (o.r + LUFT) * 1.09, z: o.z + Math.sin(i * Math.PI / 4) * (o.r + LUFT) * 1.09 }));
    const hb = o.b / 2 + LUFT, ht = o.t / 2 + LUFT;
    return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => ({ x: o.x + i * hb, z: o.z + j * ht }));
  }).filter((p) => p.x >= g.x1 && p.x <= g.x2 && p.z >= g.z1 && p.z <= g.z2); // nicht außen am Zaun entlang
  const knoten = [von, ...punkte, ziel];
  const kosten = knoten.map(() => Infinity), vor = [], offen = new Set(knoten.keys());
  kosten[0] = 0;
  while (offen.size) {
    const i = [...offen].reduce((a, b) => (kosten[b] < kosten[a] ? b : a));
    offen.delete(i);
    if (kosten[i] === Infinity || knoten[i] === ziel) break;
    for (const j of offen) {
      const k = kosten[i] + Math.hypot(knoten[i].x - knoten[j].x, knoten[i].z - knoten[j].z);
      if (k < kosten[j] && frei(knoten[i], knoten[j])) { kosten[j] = k; vor[j] = i; }
    }
  }
  let i = knoten.length - 1;
  // Punkte, auf denen man schon steht, überspringen. Sonst tritt man dort auf der Stelle.
  while (vor[i] > 0 && Math.hypot(knoten[vor[i]].x - von.x, knoten[vor[i]].z - von.z) > 0.03) i = vor[i];
  return knoten[i];
}


// Gute Plätze für weitere Formen, in dieser Reihenfolge
export const PLAETZE = [[-0.9, 0.5], [-0.9, -2.5], [-0.9, -3.8], [-0.9, 1.9], [2.7, 0.7], [-3.05, 1.2], [2.7, 1.9], [-3.05, 2.4], [2.7, 3.1], [1, 3.4], [-0.9, 3.2], [-4.6, 3.2]];

// So baut der Bot seine Bänder, der Reihe nach: erst Sammelstation und Greifarm, dann das Band vom Arm bis zum Ziel
export const BANDPLAN = [
  { sammel: [2, -3.75] }, { arm: [4, -1.5] }, { von: [4, -2], bis: [2.9, -3.9] }, // Träger vom Ausgang der Walze in eine Sammelstation am Turm
  { arm: [0.2, -1.8] }, { von: [1, -3.5], bis: [1.7, -1.5] }, { arm: [0.2, -3.2] }, // Blöcke auf ein Band, das ins Walzwerk führt
  { arm: [0.2, 0.5] }, { von: [1, 0.5], bis: [1, -1] }, // und die vorderen Formen darauf
  { arm: [-5.6, 0.6] }, { von: [-5, 0], bis: [-4.3, -1.3] }, // Erz zum Ofen
  { arm: [-5.4, -3.3] }, { von: [-4.8, -3], bis: [-3, -2.2] }, // Kohle zum Ofen
];
// Zwei Gießrinnen vom Ofen: hinten an den Formen vorbei und vorn
export const RINNEN = [{ von: [-3, 0], bis: [-2, -4] }, { von: [-3.5, 0], bis: [-2, 2] }];
const offenerPlan = (s) => BANDPLAN.slice(s.planNr ?? 0);
// Danach die Kräne: einer am Boden, einer auf Ebene 4, und an jedem Steg eine Sammelstation, sobald er steht und ein Kran hinkommt
export const KRANPLAN = [
  { art: 'kran', x: 2.85, z: -4.95 }, { art: 'sammel', ebene: 1, x: 2.1 }, { art: 'sammel', ebene: 2, x: 3 }, { art: 'sammel', ebene: 3, x: 4, hebt: 3 }, { art: 'sammel', ebene: 4, x: 5.2, hebt: 4 },
  { art: 'kran', ebene: 4, x: 7.4 }, { art: 'sammel', ebene: 5, x: 6.4 }, { art: 'sammel', ebene: 6, x: 7.6 }, { art: 'sammel', ebene: 7, x: 8.4, hebt: 3 }, { art: 'sammel', ebene: 8, x: 9.8, hebt: 4 },
];
function naechsterKranschritt(s) {
  const p = offenerPlan(s).length ? null : KRANPLAN[s.kranNr ?? 0];
  return p && (!p.ebene || stehtEbene(s, p.ebene)) && koennen(s).hebt >= (p.hebt ?? 0) ? p : null;
}
function baueKran(s) {
  for (let p; (p = naechsterKranschritt(s));) {
    const i = s.lager.findIndex((b) => b.art === p.art);
    if (i < 0) return;
    s.lager.unshift(...s.lager.splice(i, 1));
    beginneBau(s);
    const ort = p.ebene ? stelleAmSteg(p.ebene, p.art, p.x, GERUEST[p.ebene].aussen.z2) : { x: p.x, z: p.z, dreh: 0 };
    if (!stelleHin(s, ort)) { brichBauAb(s); return; }
    s.kranNr = (s.kranNr ?? 0) + 1;
  }
}
const nachPlan = (p) => (p.arm ? 'greifarm' : p.sammel ? 'sammel' : null);

// Stellt alles aus dem Lager auf, ohne hinzulaufen (das kostet den Bot nur etwas Zeit)
export function stelleAllesAuf(s) {
  for (const b of s.lager) delete b.weg;
  for (let n = s.lager.length; n > 0; n--) {
    if (['greifarm', 'sammel', 'kran'].includes(s.lager[0].art)) { s.lager.push(s.lager.shift()); continue; } // die kommen nach dem Plan unten
    beginneBau(s);
    const { baute } = s.bau, { an } = BAUARTEN[baute.art];
    const orte = an ? [zielOrt(s, anlage(s, an).x - 0.5, anlage(s, an).z)] : PLAETZE.map(([x, z]) => ({ x, z }));
    const ort = orte.find((o) => passt(s, baute, o.x, o.z, o.dreh ?? 0));
    if (!ort) throw new Error(`Kein Platz für ${baute.art}`);
    stelleHin(s, ort);
  }
  for (const p of RINNEN.slice(s.baender.filter((b) => b.rinne).length)) {
    if (s.lager.some((b) => b.art === 'form') || !darfRinne(s) || s.geld < 26 || !beginneBand(s, true)) break;
    setzeAnfang(s, bandAnfang(s, ...p.von));
    legeBand(s, s.bandbau.von, bandZelle(s, ...p.bis, true));
    s.bandbau = null;
  }
  for (const p of offenerPlan(s)) {
    if (nachPlan(p)) {
      const i = s.lager.findIndex((b) => b.art === nachPlan(p));
      if (i < 0) return;
      s.lager.unshift(...s.lager.splice(i, 1));
      beginneBau(s);
      const ort = zielOrt(s, ...(p.arm ?? p.sammel));
      if (!stelleHin(s, ort)) { brichBauAb(s); return; } // steht gerade selbst im Weg: beim nächsten Mal
    } else {
      if (!beginneBand(s)) return;
      s.geldBeimZiehen = s.geld;
      setzeAnfang(s, bandAnfang(s, ...p.von));
      const liegt = legeBand(s, s.bandbau.von, bandZelle(s, ...p.bis, true));
      s.bandbau = null;
      if (!liegt) return;
    }
    s.geldBeimZiehen = null;
    s.planNr = (s.planNr ?? 0) + 1;
  }
  baueKran(s);
}
// Greifarme, Sammelstationen und Kräne kauft er nur, solange sein Plan noch welche braucht, die Rinne erst, wenn er sie auch ganz verlegen kann
function willKaufen(s) {
  const fehlt = (art) => (offenerPlan(s).some((p) => nachPlan(p) === art) || naechsterKranschritt(s)?.art === art) && !s.lager.some((b) => b.art === art), braucht = { greifarm: fehlt('greifarm'), sammel: fehlt('sammel'), kran: fehlt('kran'), 'noch-ein-ofen': false, 'noch-ein-walzwerk': false, form: formen(s).length + s.lager.filter((b) => b.art === 'form').length < PLAETZE.length }; // ihm reicht die erste Fabrik
  return ['werkzeuge', 'upgrades'].flatMap((h) => kaufbarBei(s, h)).filter((w) => (braucht[w.id] ?? true) && (w.id !== 'rinne' || s.geld >= preisVon(s, w) + 26)).sort((a, b) => preisVon(s, a) - preisVon(s, b))[0] ?? null;
}

// kaeufe: Liste, in die jeder Kauf mit Zeitpunkt eingetragen wird. kauft = false: nur arbeiten.
// waehle: was er als Nächstes kauft (sonst das Günstigste). trainiert: Er stemmt Hanteln, sobald die Walze mehr schafft, als er trägt,
// und geht aufs Laufband, sobald er automatisieren darf, bis Tempo 5.
// trifft: So oft trifft er dabei den grünen Bereich (1 = immer)
export function spieleBis(ziel, { maxSekunden = 3600, dt = 1 / 30, s = neuesSpiel(), kauft = false, kaeufe = [], waehle = willKaufen, trainiert = true, trifft = 1 } = {}) {
  const willTrainieren = () => {
    if (!trainiert || s.hand || will) return null;
    if (!ausgelernt(s) && koennen(s).walze > tragkraft(s)) return 'hantel';
    return s.automatik && s.tempo.stufe < 5 ? 'laufband' : null;
  };
  let versuche = 0, treffer = 0;
  // Fehlte ihm beim Ziehen Geld, versucht er es erst mit mehr Geld wieder
  const willZiehen = () => !!offenerPlan(s)[0]?.von && darfBand(s) && s.geld > (s.geldBeimZiehen ?? 2);
  let punkt = null, neuBei = 0, klickBei = 0, will = null, zuletzt = s.spielzeit, stand = s.platziert;
  while (!ziel(s)) {
    if (s.spielzeit > maxSekunden) throw new Error(`Nicht geschafft in ${maxSekunden} s: ${JSON.stringify(s)}`);
    if (s.platziert !== stand) { stand = s.platziert; zuletzt = s.spielzeit; }
    if (s.spielzeit - zuletzt > 300) throw new Error(`Seit 5 Minuten kein Träger mehr, der Bot steckt fest: ${naechsterSchritt(s).text} ${JSON.stringify(s)}`);
    if (kauft && !s.hand && !will) { if (s.lager.length || willZiehen()) stelleAllesAuf(s); will = waehle(s); }
    const weiter = naechsterSchritt(s), id = will?.bei ?? (willTrainieren() ?? weiter.ziel);
    const soll = stationenUeberall(s).find((st) => st.schluessel === id);
    // Steht er eng zwischen zwei Dingen, schaut er wie ein Mensch das richtige an und nicht das nächste
    const eng = !!soll && id !== 'turm' && s.figur.y < 0.1 && !soll.y && abstandZu(soll, s.figur.x, s.figur.z).d < 0.3;
    const hier = eng ? soll : stationHier(s), dort = !!soll && hier?.schluessel === id;
    if (dort && will) {
      kaeufe.push({ name: will.name, preis: preisVon(s, will), min: s.spielzeit / 60, traeger: s.platziert });
      kaufe(s, will.id);
      stelleAllesAuf(s);
      for (let i = 0; i < 4 / dt; i++) schritt(s, dt, null); // 4 Sekunden im Fenster des Händlers
      will = null;
      continue;
    }
    const aufHeu = grund(s, s.figur.x, s.figur.z, s.figur.y + 0.01).heu; // einfach darüber weiterlaufen
    const oben = (s.figur.y > 0.5 && !aufHeu) || s.figur.luft, amTurm = id === 'turm' || (id === weiter.ziel && !!weiter.am);
    const sitztGleich = id === 'turm' && hier?.schluessel === 'turm' && hier.teil !== null;
    if (amTurm || oben) {
      if (sitztGleich || (dort && amTurm)) punkt = null;
      // Auf langen Wegen am Boden reicht es, ab und zu neu zu überlegen
      else if (oben || !punkt || s.spielzeit >= neuBei || Math.hypot(punkt.x - s.figur.x, punkt.z - s.figur.z) < 1.5) { punkt = kletterpunkt(s, amTurm ? weiter.am : null, imWeg(s)); neuBei = s.spielzeit + 0.4; }
    }
    else if (soll && !dort) { if (s.spielzeit >= neuBei) { punkt = wegpunkt(s.figur, soll, imWeg(s)); neuBei = s.spielzeit + 0.4; } } else punkt = null;
    laufe(s, punkt ? punkt.x - s.figur.x : 0, punkt ? punkt.z - s.figur.z : 0, dt, hindernisseUeberall(s), !!punkt?.springt);
    if (sitztGleich) {
      if (schritt(s, dt, hier, { klick: s.spielzeit >= klickBei })) klickBei = s.spielzeit + KLICK;
      s.ereignisse.length = 0;
      continue;
    }
    if (dort && id === 'laufband') { // bei jedem Schritt klicken
      const u = s.uebung;
      schritt(s, dt, hier, { klick: !!u && u.sperre <= 0 && Math.abs(u.ort - u.nr) < 0.1 });
      zuletzt = s.spielzeit;
      s.ereignisse.length = 0;
      continue;
    }
    if (dort && id === 'hantel') { // im richtigen Moment klicken, ab und zu daneben
      const u = s.uebung, will = !u || u.sperre > 0 ? null : treffer < (versuche + 1) * trifft - 1e-9;
      const klick = will === null ? false : will ? imGruenen({ ...u, breit: u.breit * 0.5 }) : !imGruenen(u);
      if (klick) { versuche++; if (will) treffer++; }
      schritt(s, dt, hier, { klick });
      zuletzt = s.spielzeit;
      s.ereignisse.length = 0;
      continue;
    }
    if (schritt(s, dt, hier, { haelt: dort, klick: dort && s.spielzeit >= klickBei })) klickBei = s.spielzeit + KLICK;
    s.ereignisse.length = 0;
  }
  return s;
}
