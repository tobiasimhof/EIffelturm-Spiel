// Der Streik: Einer legt die Arbeit nieder, alle 20 Sekunden macht der Nächste mit. Am Eingang steht dann der Löschwagen
// der Polizei: Wer den Schlauch holt und die Leute nass spritzt, bringt sie wieder an die Arbeit. Ohne 3D.
//
// s.streik: { an, anteil, wahl, naechster }
// anteil: wie viel von der Ruhe schon um ist (0 bis 1). wahl: der wievielte Wert aus STREIK.laenger gilt.
// Beim Arbeiter steht streik: 'an' (streikt) oder 'nass' (macht bei diesem Streik nicht mehr mit),
// nass: wie nass er schon ist (0 bis 1), eifer: so viele Sekunden arbeitet er noch besonders schnell.
// Den Schlauch hat man in der Hand: { art: 'schlauch', menge: 1 }

import { L } from '../daten/sprache.js';
import { LOESCHWAGEN, SCHLAUCH, STREIK } from '../daten/streik.js';
import { GROSS, alleOrte, arbeiterNr, streikt, stehBleiben } from './arbeiter.js';
import { koennen } from './ausbau.js';
import { wegZu } from './einsetzen.js';

export const streikende = (s) => s.arbeiter.filter(streikt);
export const hatSchlauch = (s) => s.hand?.art === 'schlauch';
export const neuerStreik = () => ({ an: false, anteil: 0, wahl: Math.floor(Math.random() * STREIK.laenger.length), naechster: 0 });
// So viele Sekunden ist diesmal Ruhe
export const ruhe = (s) => (koennen(s).ruhe + STREIK.laenger[s.streik.wahl]) * 60;

// Wo stehen die, die gerade streiken? { a, ort, st }
const orte = (s) => alleOrte(s).filter((o) => o.wo === 'arbeit' && streikt(o.a));

function macheMit(s, a) {
  stehBleiben(s, a); // ein Monteur legt seinen Träger zurück
  a.streik = 'an';
  s.ereignisse.push({ typ: 'streikt', wer: a.id, viele: streikende(s).length });
}
function beginne(s, a) {
  Object.assign(s.streik, { an: true, naechster: STREIK.weiter });
  s.ereignisse.push({ typ: 'streik', wer: a.id });
  macheMit(s, a);
}
function beende(s) {
  for (const a of s.arbeiter) { delete a.streik; delete a.nass; }
  s.streik = neuerStreik();
  if (hatSchlauch(s)) s.hand = null; // die Polizei rollt ihn wieder auf
  s.ereignisse.push({ typ: 'streik-ende' });
}
// Als Nächstes macht mit, wer am nächsten bei einem steht, der schon streikt
function derNaechste(s) {
  const schon = orte(s), andere = alleOrte(s).filter((o) => o.wo === 'arbeit' && !o.a.streik);
  const weit = ({ ort }) => Math.min(...schon.map((x) => Math.hypot(x.ort.x - ort.x, 2 * (x.ort.y - ort.y), x.ort.z - ort.z)));
  return andere.map((o) => [o.a, weit(o)]).sort((a, b) => a[1] - b[1])[0]?.[0] ?? null;
}

export function laufeStreik(s, dt) {
  const k = s.streik;
  for (const a of s.arbeiter) if (a.eifer && (a.eifer -= dt) <= 0) delete a.eifer;
  if (!k.an) {
    // Ohne Leute bei der Arbeit steht die Uhr
    const leute = s.arbeiter.filter((a) => a.platz);
    if (!leute.length) return;
    k.anteil += dt / ruhe(s);
    if (k.anteil >= 1) beginne(s, leute[Math.floor(Math.random() * leute.length)]);
    return;
  }
  if (!streikende(s).length) { beende(s); return; }
  k.naechster -= dt;
  if (k.naechster > 0) return;
  k.naechster = STREIK.weiter;
  const a = derNaechste(s);
  if (a) macheMit(s, a);
}

// ---------- Der Schlauch ----------

export function holeSchlauch(s) { s.hand = { art: 'schlauch', menge: 1 }; }
export function lasseSchlauch(s) { if (!hatSchlauch(s)) return false; s.hand = null; return true; }

// Wohin das Wasser gerade zeigt, in der Form einer Station. strahl: der Blick. weit: bis zum Boden oder so weit er reicht. wer: Wen trifft er?
export function amSchlauch(s, strahl) {
  const weit = strahl.ry < -1e-3 ? Math.min(SCHLAUCH.weit, Math.max(0.4, (0.03 - strahl.y) / strahl.ry)) : SCHLAUCH.weit, wer = [];
  for (const { a, ort } of orte(s)) {
    const d = [ort.x - strahl.x, ort.y + GROSS / 2 - strahl.y, ort.z - strahl.z], t = Math.min(weit, Math.max(0, d[0] * strahl.rx + d[1] * strahl.ry + d[2] * strahl.rz));
    if (Math.hypot(d[0] - strahl.rx * t, d[1] - strahl.ry * t, d[2] - strahl.rz * t) < SCHLAUCH.breit) wer.push(a.id);
  }
  return { schluessel: 'schlauch', art: 'schlauch', strahl, weit, wer };
}
// Wie nass ist der, den man gerade trifft? 0 bis 1
export const wieNass = (s, st) => Math.max(0, ...st.wer.map((id) => arbeiterNr(s, id)?.nass ?? 0));

export function spritze(s, dt, { wer }) {
  for (const id of wer) {
    const a = arbeiterNr(s, id);
    if (!a || !streikt(a)) continue;
    a.nass = (a.nass ?? 0) + dt / STREIK.nass;
    if (a.nass < 1) continue;
    delete a.nass;
    Object.assign(a, { streik: 'nass', eifer: STREIK.eifer });
    s.ereignisse.push({ typ: 'nass', wer: id, noch: streikende(s).length });
  }
  if (s.streik.an && !streikende(s).length) beende(s);
}

// Was jetzt zu tun ist, für den Hinweis und den Pfeil. null: Man hat gerade etwas anderes in der Hand
export function gegenStreik(s) {
  const da = s.streik.an ? orte(s) : [], n = da.length;
  if (!n || (s.hand && !hatSchlauch(s))) return null;
  if (!s.hand) return { ziel: LOESCHWAGEN.schluessel, text: L`Streik! ${n > 1 ? L`${n} Arbeiter machen` : L`${da[0].a.name} macht`} nicht mehr mit. Hol den Schlauch am Eingang` };
  const { x, y, z } = s.figur, weit = ({ ort: o }) => Math.hypot(o.x - x, 3 * (o.y - y), o.z - z), { a, ort, st } = da.sort((p, q) => weit(p) - weit(q))[0];
  const hin = st.ebene && Math.abs(ort.y - y) > 1.2 ? wegZu(s, st.baute) : { teil: null, punkt: { x: ort.x, y: ort.y + GROSS + 0.72, z: ort.z } };
  return { ziel: st.schluessel, text: L`Spritz ${a.name} nass${n > 1 ? L`. Noch ${n} streiken` : ''}`, am: hin };
}
