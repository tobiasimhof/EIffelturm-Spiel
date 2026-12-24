// Formen und Maschinen hinstellen, umstellen und wieder ins Lager legen

import { BAUARTEN, FEST, GRENZE, STATIONEN } from '../daten/baustelle.js';
import { FREIHALTEN } from '../daten/geruest.js';
import { FIGUR, BAND } from '../daten/werte.js';
import { abstandZu } from './bewegung.js';
import { aufRaster, hilfslinien, stellenInLinie } from './einrasten.js';

const LUECKE = 0.1;

// Von hier kann ein Greifarm etwas nehmen, und zwar das
export const GIBT = { erz: 'erz', kohle: 'kohle', form: 'block', walzwerk: 'traeger' };
const ARM_NAH = 0.7; // so nah muss er dafür stehen

// Eine Baute so, wie die anderen Regeln eine Station sehen
export function alsStation(b) {
  const m = BAUARTEN[b.art];
  return { schluessel: `baute-${b.id}`, art: b.art, name: m.name, x: b.x, z: b.z, b: b.dreh ? m.t : m.b, t: b.dreh ? m.b : m.t, h: m.h, baute: b };
}
export const alleStationen = (s) => [...Object.values(STATIONEN), ...s.bauten.map(alsStation)];
export const alleHindernisse = (s) => [...FEST, ...s.bauten.map(alsStation)];

function ueberlappt(a, o, luecke = LUECKE) {
  const dx = Math.abs(a.x - o.x), dz = Math.abs(a.z - o.z);
  if (o.r) return Math.hypot(Math.max(0, dx - a.b / 2), Math.max(0, dz - a.t / 2)) < o.r + luecke;
  return dx < (a.b + o.b) / 2 + luecke - 1e-6 && dz < (a.t + o.t) / 2 + luecke - 1e-6;
}

// Kommt mit einer neuen Version eine Station dazu, steht in alten Spielständen vielleicht schon etwas an ihrem Platz
const BELEGT = [...FEST, ...FREIHALTEN];
export const stehtImWeg = (b) => BELEGT.some((o) => ueberlappt(alsStation(b), o, -0.02));
export const liegtImWeg = (band) => band.zellen.some(([x, z]) => BELEGT.some((o) => ueberlappt({ x, z, b: BAND.zelle, t: BAND.zelle }, o, -0.02)));

// Liegt hier schon ein Förderband?
const aufBand = (s, a, luecke) => s.baender.some((b) => b.zellen.some(([x, z]) => ueberlappt(a, { x, z, b: BAND.zelle, t: BAND.zelle }, luecke)));
// Passt an diese Stelle ein Bandstück? Bänder dürfen dicht an allem vorbei, die Figur läuft darüber.
export function zelleFrei(s, x, z) {
  const a = { x, z, b: BAND.zelle, t: BAND.zelle }, r = BAND.zelle / 2;
  if (x - r < GRENZE.x1 || x + r > GRENZE.x2 || z - r < GRENZE.z1 || z + r > GRENZE.z2) return false;
  return ![...alleHindernisse(s), ...FREIHALTEN].some((o) => ueberlappt(a, o, -0.02)) && !aufBand(s, a, -0.02);
}

// Alles, wovon ein Greifarm an dieser Stelle nehmen könnte, das Nächste zuerst
export const quellenBei = (s, x, z) => alleStationen(s).filter((st) => GIBT[st.art])
  .map((st) => ({ st, d: abstandZu(st, x, z).d })).filter((e) => e.d <= ARM_NAH).sort((a, b) => a.d - b.d).map((e) => e.st);

export function passt(s, baute, x, z, dreh) {
  const a = alsStation({ ...baute, x, z, dreh });
  if (x - a.b / 2 < GRENZE.x1 || x + a.b / 2 > GRENZE.x2 || z - a.t / 2 < GRENZE.z1 || z + a.t / 2 > GRENZE.z2) return false;
  if (alleHindernisse(s).some((o) => ueberlappt(a, o)) || FREIHALTEN.some((o) => ueberlappt(a, o, 0))) return false;
  if (aufBand(s, a, 0)) return false;
  if (baute.art === 'greifarm' && !quellenBei(s, x, z).length) return false;
  if (ueberlappt(a, { x: s.figur.x, z: s.figur.z, r: FIGUR.radius - LUECKE })) return false;
  const neben = BAUARTEN[baute.art].neben;
  return !neben || stellenNeben(baute, x, z, dreh).some((p) => Math.hypot(p.x - x, p.z - z) < 0.02);
}

// Maschinen rasten links, rechts oder hinten an ihrer Station ein. Vorn arbeitet man.
function stellenNeben(baute, x, z, dreh) {
  const st = STATIONEN[BAUARTEN[baute.art].neben], a = alsStation({ ...baute, x, z, dreh });
  const dx = (st.b + a.b) / 2 + LUECKE, dz = (st.t + a.t) / 2 + LUECKE;
  const klemme = (w, m, weit) => Math.min(m + weit, Math.max(m - weit, w));
  return [
    { x: st.x - dx, z: klemme(z, st.z, st.t / 2) }, { x: st.x + dx, z: klemme(z, st.z, st.t / 2) }, { x: klemme(x, st.x, st.b / 2), z: st.z - dz },
  ];
}

// Greifarme rasten rund um alles ein, wovon sie nehmen können
function stellenFuerArm(s, x, z) {
  const weg = BAUARTEN.greifarm.b / 2 + LUECKE + 0.01, klemme = (w, m, weit) => Math.min(m + weit, Math.max(m - weit, w));
  return alleStationen(s).filter((st) => GIBT[st.art]).flatMap((st) => {
    if (st.r) {
      const w = Math.atan2(x - st.x, z - st.z), r = st.r + weg + 0.1;
      return [0, 0.4, -0.4, 0.8, -0.8].map((d) => ({ x: st.x + Math.sin(w + d) * r, z: st.z + Math.cos(w + d) * r }));
    }
    const hb = st.b / 2, ht = st.t / 2;
    return [...[-1, 1].map((i) => ({ x: st.x + i * (hb + weg), z: klemme(z, st.z, ht) })), ...[-1, 1].map((i) => ({ x: klemme(x, st.x, hb), z: st.z + i * (ht + weg) }))];
  });
}

// Wo landet die Baute, wenn man auf (x, z) zielt? Formen in einer Linie mit anderen Formen (außer man baut frei), Maschinen neben ihrer Station.
// linien: woran sie sich gerade ausrichtet
export function zielOrt(s, x, z) {
  const { baute, dreh } = s.bau;
  let ort = { x: aufRaster(x), z: aufRaster(z) };
  if (BAUARTEN[baute.art].neben || baute.art === 'greifarm') {
    const nah = (baute.art === 'greifarm' ? stellenFuerArm(s, x, z) : stellenNeben(baute, x, z, dreh)).map((p) => ({ ...p, d: Math.hypot(p.x - x, p.z - z) })).sort((a, b) => a.d - b.d);
    const gut = nah.find((p) => passt(s, baute, p.x, p.z, dreh)) ?? nah[0];
    if (gut.d < (baute.art === 'greifarm' ? 1.3 : 2.2)) ort = { x: gut.x, z: gut.z };
  } else if (!s.freiBauen) {
    const andere = s.bauten.filter((b) => b.art === baute.art).map(alsStation), a = alsStation({ ...baute, x, z, dreh });
    const gut = stellenInLinie(andere, a, x, z).find((p) => passt(s, baute, p.x, p.z, dreh));
    if (gut) return { x: gut.x, z: gut.z, dreh, passt: true, linien: hilfslinien(andere, a, gut.x, gut.z) };
  }
  return { ...ort, dreh, passt: passt(s, baute, ort.x, ort.z, dreh), linien: [] };
}

// Was an dieser Stelle passiert, wenn man es hier hinstellt. Oder warum es nicht geht
const NIMMT_ARM = { erz: 'Erz', kohle: 'Kohle', form: 'Blöcke', walzwerk: 'Träger' };
export const NUR_KELLE = 'Flüssiges Eisen geht nur mit der Kelle';
export const amOfen = (x, z, weit) => abstandZu(STATIONEN.ofen, x, z).d < weit;
export function bauText(s, ort) {
  const arm = s.bau.baute.art === 'greifarm', quellen = arm ? quellenBei(s, ort.x, ort.z) : [];
  if (ort.passt) return arm ? `Hier hinstellen (nimmt ${[...new Set(quellen.map((st) => NIMMT_ARM[st.art]))].join(' und ')})` : 'Hier hinstellen';
  if (!arm || quellen.length) return 'Hier passt es nicht';
  return amOfen(ort.x, ort.z, 0.9) ? NUR_KELLE : 'Hier gibt es nichts zu holen';
}

export function beginneBau(s) {
  if (s.bau || s.bandbau || !s.lager.length) return false;
  s.bau = { baute: s.lager.shift(), dreh: 0, alt: null };
  s.arbeit = null;
  return true;
}

// Was ein Greifarm gerade hält oder auf einem Band liegt, geht beim Umbauen nicht verloren
export function rette(s, art) {
  if (art === 'block') s.walzwerk.bloecke++;
  else if (art === 'traeger') s.walzwerk.traeger++;
  else if (art) s.ofen[art]++;
}

export function hebeAuf(s, baute) {
  const i = s.bauten.indexOf(baute);
  if (s.bau || s.bandbau || i < 0) return false;
  s.bauten.splice(i, 1);
  if (baute.hand) { rette(s, baute.hand); baute.hand = null; baute.rest = 0; }
  s.umbau++;
  s.bau = { baute, dreh: baute.dreh, alt: { x: baute.x, z: baute.z, dreh: baute.dreh } };
  s.arbeit = null;
  return true;
}

export function stelleHin(s, ort) {
  if (!s.bau || !passt(s, s.bau.baute, ort.x, ort.z, s.bau.dreh)) return false;
  s.bauten.push(Object.assign(s.bau.baute, { x: ort.x, z: ort.z, dreh: s.bau.dreh }));
  s.bau = null;
  s.umbau++;
  s.ereignisse.push({ typ: 'hingestellt' });
  return true;
}

// Abbrechen: zurück an den alten Platz oder ins Lager
export function brichBauAb(s) {
  if (!s.bau) return;
  if (s.bau.alt) s.bauten.push(Object.assign(s.bau.baute, s.bau.alt));
  else s.lager.unshift(s.bau.baute);
  s.bau = null;
  s.umbau++;
}

// Formen rasten ein, Maschinen und Greifarme haben ohnehin feste Plätze
export const kannEinrasten = (s) => s.bau?.baute.art === 'form';
export const hatBaute = (s, art) => s.bauten.some((b) => b.art === art);
