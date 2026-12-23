// Spielstand in Text umwandeln und zurück. Wo der Text liegt, entscheidet die Oberfläche.

import { neuesSpiel, formen, STAND_VERSION } from './spiel.js';
import { alleHindernisse, rette } from './bauen.js';
import { schiebeHeraus } from './bewegung.js';
import { TURMTEILE } from '../daten/turm.js';
import { WARE, ENTFALLEN } from '../daten/angebot.js';
import { BAND } from '../daten/werte.js';
import { GRENZE, BAUARTEN } from '../daten/baustelle.js';

const HAND = ['erz', 'kohle', 'kelle', 'block', 'traeger'];
const FORM = ['leer', 'kuehlt', 'fertig'];

export function packe(s) {
  const { arbeit, ereignisse, bau, bandbau, umbau, ...stand } = s;
  // Was man gerade in der Hand hat, um es hinzustellen, kommt an den alten Platz oder ins Lager
  if (bau?.alt) stand.bauten = [...s.bauten, { ...bau.baute, ...bau.alt }];
  else if (bau) stand.lager = [bau.baute, ...s.lager];
  return JSON.stringify(stand);
}

const zahl = (w, min, max, ersatz) => (Number.isFinite(w) ? Math.min(max, Math.max(min, w)) : ersatz);
const ganz = (w, max = 1e9) => Math.floor(zahl(w, 0, max, 0));
const liste = (w) => (Array.isArray(w) ? w : []);

// Spielstände aus v0.2.x: eine feste Form, Geld und Träger bleiben erhalten
function vonVersion1(r) {
  const neu = neuesSpiel(), f = r.formen?.[0];
  return {
    ...r, version: 2, gekauft: [], lager: [],
    ofen: { ...r.ofen, fluessig: r.ofen?.fluessig === true ? 1 : 0 },
    bauten: [{ ...neu.bauten[0], zustand: f?.zustand, rest: f?.rest }],
  };
}

// Spielstände aus v0.3.x: Für Werkzeug, das es nicht mehr einzeln gibt, kommt das Geld zurück
function vonVersion2(r) {
  const alt = [...new Set(liste(r.gekauft))].filter((id) => Object.hasOwn(ENTFALLEN, id));
  return { ...r, version: 3, geld: ganz(r.geld) + alt.reduce((summe, id) => summe + ENTFALLEN[id], 0) };
}

const WAREN = ['erz', 'kohle', 'block', 'traeger'];
// Ein Band ist nur gültig, wenn jedes Stück im Raster liegt und an das vorige anschließt
function lesBand(b, id) {
  const zellen = liste(b?.zellen).slice(0, 200);
  const gut = zellen.length > 1 && zellen.every((c, i) => Array.isArray(c) && c.length === 2 && c.every((w) => Number.isFinite(w) && Number.isInteger(w / BAND.zelle))
    && c[0] > GRENZE.x1 && c[0] < GRENZE.x2 && c[1] > GRENZE.z1 && c[1] < GRENZE.z2
    && (!i || Math.abs(c[0] - zellen[i - 1][0]) + Math.abs(c[1] - zellen[i - 1][1]) === BAND.zelle));
  if (!gut) return null;
  return { id, zellen, ware: liste(b.ware).filter((w) => WAREN.includes(w?.art) && Number.isFinite(w.ort)).map((w) => ({ art: w.art, ort: zahl(w.ort, 0, zellen.length - 1, 0) })).sort((x, y) => y.ort - x.ort) };
}

function lesBaute(b, id) {
  if (!Object.hasOwn(BAUARTEN, b?.art ?? '')) return null;
  const aus = { id, art: b.art, x: zahl(b.x, GRENZE.x1, GRENZE.x2, NaN), z: zahl(b.z, GRENZE.z1, GRENZE.z2, NaN), dreh: b.dreh ? 1 : 0 };
  if (b.art === 'form') Object.assign(aus, FORM.includes(b.zustand) ? { zustand: b.zustand, rest: zahl(b.rest, 0, 60, 0), dauer: zahl(b.dauer, 1, 60, 12) } : { zustand: 'leer', rest: 0 });
  if (b.art === 'greifarm') Object.assign(aus, { hand: WAREN.includes(b.hand) ? b.hand : null, rest: 0 });
  return aus;
}

// Gibt null zurück, wenn der Text kein brauchbarer Spielstand ist
export function entpacke(text) {
  let roh;
  try { roh = JSON.parse(text); } catch { return null; }
  if (!roh || typeof roh !== 'object') return null;
  if (roh.version === 1) roh = vonVersion1(roh);
  if (roh.version === 2) roh = vonVersion2(roh);
  if (roh.version !== STAND_VERSION) return null;
  const s = neuesSpiel();
  s.geld = ganz(roh.geld);
  s.platziert = ganz(roh.platziert, TURMTEILE.length);
  s.spielzeit = zahl(roh.spielzeit, 0, 1e9, 0);
  s.gekauft = [...new Set(liste(roh.gekauft).filter((id) => Object.hasOwn(WARE, id) && !WARE[id].hoechstens))];
  s.warBeimHaendler = roh.warBeimHaendler === true;
  if (HAND.includes(roh.hand?.art)) s.hand = { art: roh.hand.art, menge: Math.max(1, ganz(roh.hand.menge, 99)) };
  s.ofen = { erz: ganz(roh.ofen?.erz), kohle: ganz(roh.ofen?.kohle), fluessig: ganz(roh.ofen?.fluessig, 99), schmilzt: ganz(roh.ofen?.schmilzt, 99), rest: zahl(roh.ofen?.rest, 0, 60, 0) };
  s.walzwerk = { bloecke: ganz(roh.walzwerk?.bloecke), traeger: ganz(roh.walzwerk?.traeger), lauf: 0 };
  let id = 1;
  const alle = [...liste(roh.bauten), ...liste(roh.lager)].slice(0, 60).map((b) => lesBaute(b, id++)).filter(Boolean);
  const steht = (b) => Number.isFinite(b.x) && Number.isFinite(b.z);
  if (alle.some((b) => b.art === 'form')) {
    s.bauten = alle.filter(steht);
    s.lager = alle.filter((b) => !steht(b));
    s.naechsteId = id;
  }
  s.baender = liste(roh.baender).slice(0, 60).map((b) => lesBand(b, id++)).filter(Boolean);
  s.bandstuecke = ganz(roh.bandstuecke, 1000);
  s.naechsteId = Math.max(s.naechsteId, id);
  for (const b of s.lager) if (b.hand) { rette(s, b.hand); b.hand = null; }
  s.figur = {
    x: zahl(roh.figur?.x, GRENZE.x1, GRENZE.x2, s.figur.x),
    z: zahl(roh.figur?.z, GRENZE.z1, GRENZE.z2, s.figur.z),
    blick: zahl(roh.figur?.blick, -10, 10, s.figur.blick),
  };
  schiebeHeraus(s.figur, alleHindernisse(s));
  // Eine Form, die abkühlt, aber keine Zeit mehr hat, ist fertig
  for (const f of formen(s)) if (f.zustand === 'kuehlt' && f.rest <= 0) f.zustand = 'fertig';
  return s;
}
