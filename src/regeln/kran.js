// Kräne: heben Träger von einer Sammelstation zu einer anderen, die höher am Turm hängt. Ohne 3D.
//
// Der Haken fährt immer gleich: senkrecht hinauf, der Ausleger schwenkt, wieder hinunter. Danach leer zurück.
// Seitwärts reicht er nicht weit, dafür gibt es Förderbänder. Weiter hinauf geht es mit einem zweiten Kran am Steg.
// b.hub gibt es nur, während er unterwegs ist: { nach: id der Sammelstation, t: Sekunden, zurueck: leer auf dem Rückweg }
// b.hand und b.menge sagen, was am Haken hängt, genau wie beim Greifarm.

import { L } from '../daten/sprache.js';
import { ANGEBOT } from '../daten/angebot.js';
import { pfeilerBei } from '../daten/baustelle.js';
import { GERUEST, darueber, stufeVon } from '../daten/geruest.js';
import { KRAN } from '../daten/werte.js';
import { tempoAn } from './arbeiter.js';
import { obenFrei } from './aufhaengen.js';
import { koennen } from './ausbau.js';
import { alsStation, bauText, rette } from './bauen.js';
import { ZUM } from './einsetzen.js';
import { stehtEbene } from './klettern.js';
import { legeZu, nimmEinen, nimmVon } from './sorten.js';
import { platzIn } from './transport.js';
import { fertig } from './turmbau.js';

const UEBER = 2.65; // so hoch liegt der Ausleger über der höchsten Station, damit er über dem nächsten Steg schwenkt
const HAKEN = 0.75; // so weit darunter hängt der Haken mindestens
const KURZ = 0.7; // näher am Mast fährt die Laufkatze nicht
const amPfeiler = (b) => (b.ebene ? GERUEST[b.ebene].pfeiler : pfeilerBei(b.x, b.z));
const hoeheVon = (b) => (b.ebene ? GERUEST[b.ebene].y : 0);
const weit = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
// Der Haken hängt knapp über dem Stapel
const ueberStapel = (b) => hoeheVon(b) + 1 + Math.ceil((b.traeger ?? 0) / 12) * 0.142;

// Was fehlt, damit ein Kran über so viele Ebenen hebt? null, wenn das keiner schafft
const mastFuer = (ebenen) => ANGEBOT.find((w) => w.wirkt?.hebt >= ebenen)?.name ?? null;

// ---------- Woher und wohin? ----------

const zuHoch = (ebenen) => (mastFuer(ebenen) ? L`Zu hoch: Dafür brauchst du „${mastFuer(ebenen)}“ (Upgrades, Baustelle)` : L('Zu hoch: Dafür brauchst du einen zweiten Kran oben am Steg'));
// Von allen Sammelstationen: welche passt unten, welche oben, und wenn keine passt, warum
function sucheVerbindung(s, kran) {
  const k = koennen(s), ebene = kran.ebene ?? 0, lager = s.bauten.filter((b) => b.art === 'sammel' && !b.boden); // auf die Hebebühne hebt das Wasserrad
  const nah = lager.filter((b) => (b.ebene ?? 0) === ebene && weit(b, kran) <= KRAN.nah).sort((a, b) => weit(a, kran) - weit(b, kran));
  const oberhalb = lager.filter((b) => amPfeiler(b) === amPfeiler(kran) && stufeVon(b) > stufeVon(kran)), erreichbar = oberhalb.filter((b) => stufeVon(b) - stufeVon(kran) <= k.hebt);
  const nach = erreichbar.filter((b) => weit(b, kran) <= KRAN.weit).sort((a, b) => a.ebene - b.ebene);
  const oben = nach.length ? hoeheVon(nach.at(-1)) + UEBER : hoeheVon(kran) + 3.4;
  const von = nah.find((b) => obenFrei(s, b.x, b.z, hoeheVon(b), oben)) ?? null;
  const fehlt = !nah.length ? L('Hier fehlt eine Sammelstation, von der er heben kann')
    : !von ? L('Die Sammelstation muss vor dem Turm stehen, nicht darunter')
      : nach.length ? null
        : erreichbar.length ? L('Die Sammelstation am Steg ist zu weit weg')
          : oberhalb.length ? zuHoch(Math.min(...oberhalb.map(stufeVon)) - stufeVon(kran))
            : stehtEbene(s, darueber(ebene, kran.x, kran.z)) ? L('Häng oben eine Sammelstation an den Steg') : L('Oben fehlt noch ein Steg');
  return { von, nach, oben, fehlt };
}
const gemerkt = new WeakMap(); // ändert sich nur beim Umbauen, Kaufen und wenn der Turm wächst
export function verbindung(s, kran) {
  const id = `${s.umbau}|${s.bauten.length}|${s.gekauft.length}|${s.platziert}|${kran.x}|${kran.z}|${kran.ebene}`;
  let alt = gemerkt.get(kran);
  if (alt?.id !== id || alt.bauten !== s.bauten) gemerkt.set(kran, alt = { id, bauten: s.bauten, ...sucheVerbindung(s, kran) });
  return alt;
}
export const kraene = (s) => s.bauten.filter((b) => b.art === 'kran');
// Schilder an Kränen, denen noch etwas fehlt
export const kranHinweise = (s) => kraene(s).map((b) => ({ x: b.x, z: b.z, y: hoeheVon(b) + 1.5, text: verbindung(s, b).fehlt })).filter((h) => h.text);
// Was er an dieser Stelle könnte
function kranText(s, kran) {
  const { von, nach, fehlt } = sucheVerbindung(s, kran);
  if (!von) return L('Hier hinstellen (daneben fehlt noch eine Sammelstation)');
  return fehlt ? L('Hier hinstellen (oben fehlt noch eine Sammelstation)') : L`Hier hinstellen (hebt auf Ebene ${nach.map(stufeVon).join(L(' und '))})`;
}
// Kommt ein Kran an diese Stelle am Steg heran?
// '' heißt ja, sonst steht da, was fehlt
function reichtBis(s, ort) {
  const hier = kraene(s).filter((k) => amPfeiler(k) === amPfeiler(ort)), nah = hier.filter((k) => stufeVon(ort) > stufeVon(k) && weit(ort, k) <= KRAN.weit).map((k) => stufeVon(ort) - stufeVon(k));
  if (!nah.length) return mastFuer(stufeVon(ort)) || hier.some((k) => k.ebene) ? L('hierher reicht noch kein Kran') : L('so hoch braucht es einen zweiten Kran am Steg');
  const ebenen = Math.min(...nah);
  return ebenen <= koennen(s).hebt ? '' : mastFuer(ebenen) ? L`so hoch hebt der Kran erst mit „${mastFuer(ebenen)}“` : L('so hoch braucht es einen zweiten Kran am Steg');
}

// Was unten im Bild steht, solange man etwas hinstellt
export function aufstellText(s, ort) {
  const { baute } = s.bau;
  if (ort.passt && baute.art === 'kran') return kranText(s, { ...baute, x: ort.x, z: ort.z, dreh: ort.dreh, ebene: ort.ebene });
  if (ort.passt && ort.boden) return L`Hier hinstellen (für den ${ZUM[pfeilerBei(ort.x, ort.z)]} Pfeiler)`;
  if (ort.passt && ort.ebene) return L`An den Steg hängen (${reichtBis(s, ort) || L('der Kran kommt heran')})`;
  return bauText(s, ort);
}

// ---------- Der Weg des Hakens ----------

const winkelZu = (kran, st) => Math.atan2(st.x - kran.x, st.z - kran.z);
const rund = (w) => Math.atan2(Math.sin(w), Math.cos(w)); // zwischen -π und π
const weich = (t) => { const w = Math.min(1, Math.max(0, t)); return w * w * (3 - 2 * w); };
// Wie weit und wohin herum dreht er sich? Der Ausleger soll nicht über den Turm schwenken
function drehung(kran, von, nach) {
  const { innen: t } = GERUEST[nach.ebene], a = winkelZu(kran, von), kurz = rund(winkelZu(kran, nach) - a), turm = winkelZu(kran, { x: (t.x1 + t.x2) / 2, z: (t.z1 + t.z2) / 2 });
  const zumTurm = rund(turm - a), dazwischen = Math.sign(zumTurm) === Math.sign(kurz) && Math.abs(zumTurm) < Math.abs(kurz) - 0.05;
  return dazwischen ? kurz - Math.sign(kurz) * 2 * Math.PI : kurz;
}
// Die Zeiten: anhängen, hinauf, schwenken, hinunter, abladen
function zeiten(s, kran, von, nach, zurueck) {
  const { oben } = verbindung(s, kran), k = koennen(s), v = k.winde * (zurueck ? KRAN.leer : 1), reise = oben - HAKEN;
  const [a, b] = zurueck ? [nach, von] : [von, nach];
  return { reise, halt: KRAN.halt, auf: Math.max(0, reise - ueberStapel(a)) / v, schwenk: KRAN.schwenk / (zurueck ? KRAN.leer : 1), ab: Math.max(0, reise - ueberStapel(b)) / v };
}
const dauer = (z) => z.halt + z.auf + z.schwenk + z.ab;

// Wo ist der Haken gerade? { oben: Höhe des Auslegers, laenge: so weit reicht er, winkel, r: Abstand vom Mast, y, last: wie die Träger liegen }
export function hakenVon(s, kran) {
  const { von, nach, oben } = verbindung(s, kran), alle = [von, ...nach].filter(Boolean);
  const laenge = Math.max(2, ...alle.map((b) => weit(b, kran))) + 0.35, ziel = nach.find((b) => b.id === kran.hub?.nach);
  const quer = (b) => ((b.dreh ?? 0) % 2) * Math.PI / 2; // so liegen die Träger in der Station
  const ueber = (b) => ({ oben, laenge, winkel: winkelZu(kran, b), r: Math.max(KURZ, weit(b, kran)), y: ueberStapel(b), last: quer(b) });
  if (!von) return { oben, laenge, winkel: Math.PI + ((kran.dreh ?? 0) * Math.PI) / 2, r: 1.4, y: oben - HAKEN, last: 0 };
  if (!ziel) return ueber(von);
  const { zurueck, t } = kran.hub, z = zeiten(s, kran, von, ziel, zurueck), [a, b] = zurueck ? [ueber(ziel), ueber(von)] : [ueber(von), ueber(ziel)];
  const w = weich((t - z.halt - z.auf) / z.schwenk), dreh = drehung(kran, von, ziel);
  const hoch = weich((t - z.halt) / (z.auf || 1e-6)), tief = weich((t - z.halt - z.auf - z.schwenk) / (z.ab || 1e-6));
  // Beim Schwenken holt er die Last nah an den Mast
  const r = Math.max(KURZ, a.r + (b.r - a.r) * w - Math.sin(w * Math.PI) * Math.min(a.r, b.r) * 0.45);
  return { oben, laenge, winkel: ueber(von).winkel + dreh * (zurueck ? 1 - w : w), r, last: a.last + (b.last - a.last) * w, y: tief > 0 ? z.reise + (b.y - z.reise) * tief : a.y + (z.reise - a.y) * hoch };
}

// ---------- Heben ----------

// Wohin zuerst? Dorthin, wo am wenigsten liegt. So füllen sich alle
const wohin = (s, nach) => nach.filter((b) => platzIn(s, b) > 0).sort((a, b) => (a.traeger ?? 0) - (b.traeger ?? 0) || b.ebene - a.ebene)[0] ?? null;

// Was am Haken hängt, geht nicht verloren: zurück nach unten, sonst zum Walzwerk
export function leereHaken(s, kran) {
  const { von } = verbindung(s, kran);
  if (kran.hand && von) legeZu(von, kran.menge, nimmVon(kran, kran.menge, 'menge'));
  else if (kran.hand) for (let i = kran.menge; i > 0; i--) rette(s, kran.hand, null, nimmEinen(kran, 'menge'));
  Object.assign(kran, { hand: null, menge: 0, hub: null, wartet: 0 });
}

export function laufeKraene(s, dt) {
  for (const b of s.bauten) {
    if (b.art !== 'kran') continue;
    const { von, nach } = verbindung(s, b);
    if (b.hub) {
      let ziel = nach.find((x) => x.id === b.hub.nach);
      if (!von || !ziel) { leereHaken(s, b); continue; } // unterwegs umgebaut
      b.hub.t += dt * tempoAn(s, `baute-${b.id}`);
      if (b.hub.t < dauer(zeiten(s, b, von, ziel, b.hub.zurueck))) continue;
      if (b.hub.zurueck) { b.hub = null; continue; }
      const m = Math.min(b.menge, platzIn(s, ziel));
      if (m) { legeZu(ziel, m, nimmVon(b, m, 'menge')); s.ereignisse.push({ typ: 'gehoben', menge: m, station: alsStation(ziel) }); }
      if (b.menge) continue; // inzwischen voll: wartet, bis wieder Platz ist
      b.hand = null;
      b.hub = { nach: ziel.id, t: 0, zurueck: true };
      continue;
    }
    const ziel = von && wohin(s, nach);
    if (!ziel || !von.traeger || fertig(s)) { b.wartet = 0; continue; }
    const voll = Math.min(koennen(s).last, platzIn(s, ziel));
    b.wartet = (b.wartet ?? 0) + dt;
    if (von.traeger < voll && b.wartet < KRAN.geduld) continue;
    const menge = Math.min(voll, von.traeger);
    Object.assign(b, { hand: 'traeger', menge, ...nimmVon(von, menge), wartet: 0, hub: { nach: ziel.id, t: 0, zurueck: false } });
    s.ereignisse.push({ typ: 'angehaengt', station: alsStation(von) });
  }
}
// Kräne, die gerade Träger heraufbringen: die Sammelstation, zu der sie fahren
export const bringtHinauf = (s) => kraene(s).filter((b) => b.hub && !b.hub.zurueck).map((b) => verbindung(s, b).nach.find((x) => x.id === b.hub.nach)).filter(Boolean);
