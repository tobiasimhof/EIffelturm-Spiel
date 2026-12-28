// Sammelstationen und Kräne außen an einen Steg hängen: wo ist dort Platz?
//
// Was oben hängt, hat eine Ebene (ebene, siehe geruest.js). Fehlt sie, steht es am Boden. Die freien Strecken stehen in geruest.js.

import { L } from '../daten/sprache.js';
import { AM_STEG, BAUARTEN } from '../daten/baustelle.js';
import { ETAGENBODEN, GERUEST, STEGE_JE, amSteg } from '../daten/geruest.js';
import { ebeneVon, holz, stehtEbene } from './klettern.js';

const LUECKE = 0.1, RAND = 0.03;
export const kannHaengen = (art) => AM_STEG.includes(art);

// Die nächste freie Stelle an diesem Steg zu (x, z): { x, z, dreh, ebene, d }. passt(stelle): Steht dort schon etwas?
export function stelleAmSteg(ebene, art, x, z, passt = () => true) {
  const { b, t } = BAUARTEN[art];
  let gut = null;
  for (const h of GERUEST[ebene]?.haengt ?? []) {
    const { dreh, von, bis, n } = h, a = Math.ceil((von + b / 2 + RAND) * 10), e = Math.floor((bis - b / 2 - RAND) * 10);
    for (let k = a; k <= e; k++) {
      const [px, pz] = amSteg(h, n + t / 2 + RAND, k / 10), d = Math.hypot(px - x, pz - z);
      if (gut && d >= gut.d) continue;
      const stelle = { x: px, z: pz, dreh, ebene, d };
      if (passt(stelle)) gut = stelle;
    }
  }
  return gut;
}

const imKasten = (a, o, luecke) => Math.abs(a.x - o.x) < (a.b + o.b) / 2 + luecke - 1e-6 && Math.abs(a.z - o.z) < (a.t + o.t) / 2 + luecke - 1e-6;
const MAST = { b: 0.5, t: 0.5 };
// Warum geht es an dieser Stelle nicht? a: das Neue, andere: alles, was steht oder hängt, beides als Station
export function warumNichtOben(s, a, andere) {
  if (!kannHaengen(a.art)) return L('Das geht nur unten am Boden');
  if (!stehtEbene(s, a.ebene)) return L('So hoch reicht der Turm noch nicht');
  if (a.art === 'kran' && GERUEST[a.ebene].stufe >= STEGE_JE) return L('Höher geht es nicht mehr');
  const platz = stelleAmSteg(a.ebene, a.art, a.x, a.z);
  if (!platz || platz.d > 0.02) return L('Hier passt es nicht');
  for (const o of andere) {
    if ((o.ebene ?? 0) === a.ebene) { if (imKasten(a, o, LUECKE)) return L('Hier passt es nicht'); continue; }
    // Der Mast eines Krans geht weit nach oben
    const [unten, oben] = (o.ebene ?? 0) < a.ebene ? [o, a] : [a, o];
    if (unten.art === 'kran' && imKasten({ ...unten, ...MAST }, oben, 0)) return L('Hier ist ein Kran im Weg');
  }
  return null;
}

// Ist über dieser Stelle der Himmel frei, von der Höhe „von“ bis „bis“? Dann kommt ein Kranseil durch
const ueber = (x, z, rand) => (f) => x > f.x1 - rand && x < f.x2 + rand && z > f.z1 - rand && z < f.z2 + rand;
export const obenFrei = (s, x, z, von, bis, rand = 0.3) => !holz(s).some((e) => e.y > von + 0.1 && e.y < bis && e.flaechen.some(ueber(x, z, rand)));
// Hier wächst der Turm noch darüber: kein Platz für einen Mast. oben: was schon am Steg hängt
const DARUEBER = [...GERUEST, ...ETAGENBODEN.filter((e) => !e.etage)]; // die zweite Etage liegt ganz über der ersten
export const mastGeht = (x, z, oben) => !DARUEBER.some((e) => e.flaechen.some(ueber(x, z, 0.45))) && !oben.some((o) => imKasten({ x, z, ...MAST }, o, 0));

// Auf welchem Steg steht man gerade fest? 0: am Boden, auf einer Treppe oder in der Luft
export function stegHier(s) {
  const { nr, treppe } = ebeneVon(s);
  return !treppe && !s.figur.luft && Math.abs((s.figur.y ?? 0) - GERUEST[nr].y) < 0.1 ? nr : 0;
}
