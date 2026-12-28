// Der Aufzug in der Mitte: Die Kabine fährt die Figur vom Boden zu den Etagen und zur Hebebühne. Die Bühne steigt von selbst mit dem Turm. Ohne 3D.
//
// s.aufzug = { y: so hoch ist die Kabine, nach: Haltestelle, an der sie steht oder zu der sie fährt, buehne: so hoch ist die Bühne (0: noch nicht ausgefahren),
//   wartet: so lange wartet die Bühne schon auf Monteure }. Was zum Wasserrad gehört, steht in rad.js
//
// Im Schaft hängt unter der Bühne ein Rundgang um den Turm und steigt mit ihr. Leitern führen von dort hinauf.

import { L } from '../daten/sprache.js';
import { AUFZUG_PLATZ, BUEHNEN, BUEHNE_TEMPO, DRITTE, ETAGE_Y, HALTE, KABINE, RUNDGANG, SCHACHT, TUER, UM_DEN_SCHACHT, ZWEI_Y } from '../daten/aufzug.js';
import { BAUARTEN, TURM_MITTE, pfeilerBei } from '../daten/baustelle.js';
import { EBENEN, GERUEST, UEBER, ebeneNr } from '../daten/geruest.js';
import { ALLE_PFEILER, HUB, SCHRITTE } from '../daten/turm.js';
import { neuesRad } from './rad.js';
import { baueBuehneAb, galerien, stockBis } from './spitze.js';
import { etageFertig, jePfeiler } from './turmbau.js';

const { x: X, z: Z } = TURM_MITTE;
export const neuerAufzug = () => ({ y: KABINE.boden, nach: 'boden', buehne: 0, wartet: 0, ...neuesRad() });
export const hatAufzug = (s) => s.gekauft.includes('aufzug');
export const kenntAufzug = (s) => s.gekauft.includes('plan-aufzug') || hatAufzug(s); // ab dann bleibt sein Platz am Boden frei

// Bis hierher darf die Bühne steigen: Dort stehen die Stege aller vier Pfeiler schon
export function buehneBis(s) {
  if (!hatAufzug(s)) return null;
  const je = jePfeiler(s);
  return BUEHNEN.findLast((b) => je.every((n) => n >= b.ab)) ?? null;
}
// Worauf wartet sie? { stufe: die nächste Ebene, auf der sie hält, fehlen: welche Pfeiler dafür noch nicht hoch genug sind }. null: Sie ist ganz oben, oder es gibt keinen Aufzug
export function buehneWartet(s) {
  const je = jePfeiler(s), b = hatAufzug(s) && BUEHNEN.find((x) => je.some((n) => n < x.ab));
  return b ? { stufe: b.stufe, fehlen: ALLE_PFEILER.filter((p) => je[p] < b.ab) } : null;
}
// Auf welcher Ebene steht die Bühne gerade fest? 0: Sie steigt noch, oder es gibt sie noch nicht
export function buehneRuht(s) {
  const y = hatAufzug(s) ? s.aufzug.buehne : 0;
  return y ? BUEHNEN.find((b) => Math.abs(b.y - y) < 1e-6)?.stufe ?? 0 : 0;
}

// Die Leiter hinauf zu diesem Steg (e: ein Eintrag aus GERUEST). Sie gehört zur Bühne und steht nur, solange die eine Ebene tiefer hält.
// Über der zweiten Etage führt sie zur Bühne selbst hinauf. ruht: siehe buehneRuht
export const leiterAuf = (e, ruht) => (e.leiter && ruht && e.stufe === ruht + (e.schwebt ? 0 : 1) ? e.leiter : null);

// Alle Leitern, die gerade zu dieser Ebene hinaufführen. Im Schaft lehnen an jeder Ecke zwei an der Bühne.
// Steht oben an der einen schon eine Sammelstation, bleibt sie weg. Eine je Ecke gibt es immer
const verstellt = (s, { kopf: [x, z] }) => s.bauten.some((b) => { if (!b.boden) return false; const { b: breit, t: tief } = BAUARTEN[b.art], quer = b.dreh % 2; return Math.abs(b.x - x) < (quer ? tief : breit) / 2 + 0.3 && Math.abs(b.z - z) < (quer ? breit : tief) / 2 + 0.3; });
const KEINE = [], freie = new WeakMap(); // Spiel → { id, je Ebene die freien Leitern }
export function leiternAuf(s, e, ruht = buehneRuht(s)) {
  if (!e.leitern) return leiterAuf(e, ruht) ? [e.leiter] : KEINE;
  if (e.fest) return e.leitern;
  if (!ruht || s.aufzug.abgebaut || e.stufe !== ruht) return KEINE;
  let alt = freie.get(s);
  const id = `${s.umbau}|${s.bauten.length}|${ruht}`;
  if (alt?.id !== id) freie.set(s, alt = { id, je: new Map() });
  if (!alt.je.has(e.nr)) { const frei = e.leitern.filter((t) => !verstellt(s, t)); alt.je.set(e.nr, frei.length ? frei : [e.leitern[0]]); }
  return alt.je.get(e.nr);
}

// Der Rundgang unter der Bühne, sobald es ihn gibt: { form: einer aus RUNDGANG, y: So hoch ist er gerade }. Unterwegs ist er schon so eng wie auf der nächsten Ebene
export function rundgang(s) {
  const form = buehneForm(s), k = form && !s.aufzug.abgebaut ? form.stufe - UEBER : 0;
  return k > 0 ? { form: RUNDGANG[k], y: buehneRuht(s) ? RUNDGANG[k].y : s.aufzug.buehne - HUB } : null;
}

// Soll sie gleich steigen? Dann wartet sie nur noch, bis die Monteure ihrer Sammelstationen zurück sind
export const buehneWill = (s) => { const bis = s.aufzug.buehne ? buehneBis(s) : null; return !!bis && !!buehneRuht(s) && Math.abs(s.aufzug.buehne - bis.y) > 1e-6; };
const unterwegs = (s) => s.arbeiter.some((a) => a.gang && s.bauten.some((b) => b.boden && `baute-${b.id}` === a.platz));

// Die Form der Bühne auf dieser Höhe. Unterwegs ist sie schon so schmal wie auf der nächsten Ebene, sonst käme sie nicht an den Stegen vorbei
// Ganz am Ende ist sie die dritte Etage
export const buehneForm = (s) => (!hatAufzug(s) || !s.aufzug.buehne ? null : s.aufzug.abgebaut ? DRITTE : BUEHNEN.find((b) => b.y >= s.aufzug.buehne - 1e-6));

// So hoch liegt eine Haltestelle. null: Dorthin geht es noch nicht
export const haltHoehe = (s, id) => (id === 'boden' ? KABINE.boden : id === 'etage' ? ETAGE_Y : id === 'zwei' ? (etageFertig(s, 1) ? ZWEI_Y : null) : (id === 'drei') === !!s.aufzug.abgebaut ? s.aufzug.buehne || null : null);
// Die Knöpfe in der Kabine, von unten nach oben. Der für die zweite Etage kommt erst mit ihr dazu
const [OHNE_ZWEI, OHNE_DREI, OHNE_BUEHNE] = [['zwei', 'drei'], ['drei'], ['buehne']].map((weg) => HALTE.filter((h) => !weg.includes(h.id)));
export const haltestellen = (s) => (s.aufzug.abgebaut ? OHNE_BUEHNE : etageFertig(s, 1) ? OHNE_DREI : OHNE_ZWEI);
export const kabineSteht = (s) => Math.abs(s.aufzug.y - (haltHoehe(s, s.aufzug.nach) ?? NaN)) < 1e-6;
// Steht die Kabine hier und ist offen?
export const istOffen = (s, id) => s.aufzug.nach === id && kabineSteht(s);

const inDerKabine = (s, x, z) => Math.abs(x - X) < KABINE.halb && z > Z + KABINE.hinten && z < Z + KABINE.vorn;
// Ist die Figur in der Kabine?
export const inKabine = (s) => hatAufzug(s) && inDerKabine(s, s.figur.x, s.figur.z) && s.figur.y > s.aufzug.y - 0.3 && s.figur.y < s.aufzug.y + KABINE.hoch;
// Vor welcher Tür steht die Figur?
export function vorDerTuer(s) {
  if (!hatAufzug(s) || inKabine(s)) return null;
  const { x, z, y } = s.figur;
  if (z < TUER.z - 0.6 || Math.hypot(x - TUER.x, z - TUER.z) > KABINE.ruf) return null;
  return HALTE.find(({ id }) => { const h = haltHoehe(s, id); return h !== null && Math.abs(h - y) < 0.4; })?.id ?? null;
}

// Fährt die Kabine von hier dorthin? Aussteigen kann man nur, wo sie hält, umentscheiden darf man sich immer
export const kannFahren = (s, id) => inKabine(s) && haltHoehe(s, id) !== null && s.aufzug.nach !== id;
export function fahre(s, id) {
  if (!kannFahren(s, id)) return false;
  s.aufzug.nach = id;
  s.ereignisse.push({ typ: 'kabine-los', nach: id });
  return true;
}

// ---------- Worauf man steht und woran man stößt ----------

const kasten = (f, y, hoch) => ({ x: (f.x1 + f.x2) / 2, z: (f.z1 + f.z2) / 2, b: f.x2 - f.x1, t: f.z2 - f.z1, y, hoch });
const NIEDRIG = 0.42; // wie die Seile an den Stegen
const wand = (x1, x2, z1, z2, y, hoch = 2.4) => kasten({ x1: X + x1, x2: X + x2, z1: Z + z1, z2: Z + z2 }, y, hoch);
const teil = (y, flaechen, stangen) => ({ y, flaechen, stangen, bretter: [], treppe: null });
const W = KABINE.halb + 0.05, S = SCHACHT;
// An den Sammelstationen auf der Bühne geht man außen herum
const steht = (b, y) => { const { b: breit, t: tief, h } = BAUARTEN[b.art], quer = b.dreh % 2; return { x: b.x, z: b.z, b: quer ? tief : breit, t: quer ? breit : tief, y, hoch: h }; };
// Alles, was sich bewegt oder erst mit dem Aufzug kommt, in derselben Form wie ein Steg (geruest.js). stangen: So hoch sperren sie
const gemerkt = new WeakMap();
export function aufzugTeile(s) {
  const da = hatAufzug(s), a = s.aufzug, bis = buehneForm(s), ruht = buehneRuht(s);
  const loecher = [ETAGE_Y, ZWEI_Y].filter((_, i) => etageFertig(s, i)), id = da ? `${a.y}|${a.nach}|${a.buehne}|${loecher.length}|${s.umbau}|${stockBis(s)}` : loecher.join('|');
  let alt = gemerkt.get(s);
  if (alt?.id === id) return alt.teile;
  const teile = [];
  if (!da) for (const y of loecher) teile.push(teil(y, [], UM_DEN_SCHACHT.map((f) => kasten(f, y, NIEDRIG))));
  if (da) {
    const offen = kabineSteht(s);
    teile.push(teil(a.y, [{ x1: X - W, x2: X + W, z1: Z, z2: Z + S + 0.02, y: a.y }], [wand(-W, -W, 0, S, a.y), wand(W, W, 0, S, a.y), wand(-W, W, 0, 0, a.y), ...(offen ? [] : [wand(-W, W, S, S, a.y)])]));
    const halte = haltestellen(s).map(({ id: halt }) => ({ halt, y: haltHoehe(s, halt) })).filter((h) => h.y !== null);
    for (const [i, { halt, y }] of halte.entries()) {
      // Die Wände reichen bis unter den nächsten Halt, ganz oben hoch hinauf: Auch wer von einem Steg herunterspringt, kommt nicht hinein
      const hoch = halt === 'drei' ? 3.2 : Math.max(2.4, (halte[i + 1]?.y ?? y + 9) - y - 0.31), zu = [wand(-S, -S, -S, S, y, hoch), wand(S, S, -S, S, y, hoch), wand(-S, S, -S, -S, y, hoch), ...(istOffen(s, halt) ? [] : [wand(-S, S, S, S, y, hoch)])];
      const ganzOben = halt === 'buehne' || halt === 'drei', flaechen = ganzOben ? bis.flaechen.map((f) => ({ ...f, y })) : [];
      teile.push(teil(y, flaechen, [...zu, ...(ganzOben ? [...(ruht ? bis.seile : bis.rand).map((f) => kasten(f, y, NIEDRIG)), ...s.bauten.filter((b) => b.boden).map((b) => steht(b, y))] : [])]));
    }
  }
  const rund = da && rundgang(s);
  if (da && a.abgebaut) teile.push(...galerien(s));
  if (rund) teile.push(teil(rund.y, rund.form.flaechen.map((f) => ({ ...f, y: rund.y })), rund.form.seile.map((f) => kasten(f, rund.y, NIEDRIG))));
  gemerkt.set(s, { id, teile });
  return teile;
}

// ---------- Fahren ----------

// Was sich hebt oder senkt, nimmt mit, wer darauf steht
function nimmMit(f, alt, neu) {
  if (f.y < alt - 0.35 || f.y > Math.max(alt, neu) + 0.03 || f.luft?.vy > 0) return;
  f.y = neu;
  delete f.luft;
}
const darauf = (form, f, rand = 0.1) => form.flaechen.some((q) => f.x > q.x1 - rand && f.x < q.x2 + rand && f.z > q.z1 - rand && f.z < q.z2 + rand);
// Steht man so dicht am Ende eines Arms, dass das Seil dort einen hinausschieben würde?
const amEnde = (form, f) => Math.max(Math.abs(f.x - X), Math.abs(f.z - Z)) > form.lang - 0.27;
// Die Bühne wird beim Steigen schmaler. Wer ganz am Rand steht, rückt mit nach innen
function rueckeHerein(f, form) {
  const k = (v, a, b) => Math.min(b - 0.3, Math.max(a + 0.3, v));
  const orte = form.flaechen.map((q) => [k(f.x, q.x1, q.x2), k(f.z, q.z1, q.z2)]).map(([x, z]) => ({ x, z, d: Math.hypot(x - f.x, z - f.z) })).sort((p, q) => p.d - q.d);
  Object.assign(f, { x: orte[0].x, z: orte[0].z });
}
export function laufeAufzug(s, dt) {
  if (!hatAufzug(s)) return;
  baueBuehneAb(s);
  const a = s.aufzug, stand = kabineSteht(s), bis = buehneBis(s), f = s.figur;
  a.wartet = buehneWill(s) && unterwegs(s) ? a.wartet + dt : 0;
  if (bis && Math.abs(a.buehne - bis.y) > 1e-6 && !a.wartet) {
    // Sonst fährt sie von der ersten Etage aus. Wer den Aufzug erst kauft, wenn die Pfeiler ganz stehen, sieht sie an der zweiten starten
    const alt = a.buehne || (jePfeiler(s).every((n) => n >= SCHRITTE[3].davor) ? ZWEI_Y : ETAGE_Y), ziel = buehneRuht(s) || !a.buehne; // gerade geht es los
    if (ziel) s.ereignisse.push({ typ: 'buehne-steigt', stufe: bis.stufe, zuerst: !a.buehne });
    const vorher = buehneForm(s), steht = !inKabine(s) && Math.abs(f.y - alt) < 0.05, unten = rundgang(s)?.y ?? ZWEI_Y;
    a.buehne = Math.min(bis.y, alt + BUEHNE_TEMPO * dt);
    // Wer auf dem Rundgang steht, fährt genauso mit. Ganz am Rand rückt er dabei nach innen
    const rund = rundgang(s);
    if (rund && !inKabine(s) && Math.abs(f.y - unten) < 0.05 && Math.max(Math.abs(f.x - X), Math.abs(f.z - Z)) < rund.form.aussen + 0.3 && !darauf(rund.form, f, -0.2) && Math.max(Math.abs(f.x - X), Math.abs(f.z - Z)) > rund.form.innen - 0.3) rueckeHerein(f, rund.form);
    if (rund && !inKabine(s) && darauf(rund.form, f)) nimmMit(f, unten, rund.y);
    const form = buehneForm(s), amSteg = { flaechen: GERUEST[ebeneNr(pfeilerBei(f.x, f.z), vorher?.stufe ?? EBENEN)].flaechen };
    if (steht && vorher && vorher !== form && darauf(vorher, f) && (!darauf(form, f, 0) || amEnde(form, f)) && !darauf(amSteg, f, 0)) rueckeHerein(f, form);
    if (!inKabine(s) && darauf(form, f)) nimmMit(f, alt, a.buehne);
    if (a.buehne === bis.y) s.ereignisse.push({ typ: 'buehne-da', stufe: bis.stufe });
  }
  const drin = inKabine(s), hier = vorDerTuer(s);
  // Wer vor der Tür wartet, bekommt die Kabine von selbst
  if (!drin && hier && a.nach !== hier) a.nach = hier;
  const y = haltHoehe(s, a.nach), alt = a.y;
  if (stand && Math.abs(y - alt) < BUEHNE_TEMPO * dt * 1.5) a.y = y; // steht sie an der Bühne, steigt sie mit ihr
  else if (alt !== y) {
    const weit = Math.abs(y - alt);
    a.v = Math.min(KABINE.tempo, (a.v ?? 0) + KABINE.anzug * dt, Math.sqrt(2 * KABINE.anzug * weit) + 0.05);
    a.y = weit <= a.v * dt ? y : alt + Math.sign(y - alt) * a.v * dt;
    if (a.y === y) { s.ereignisse.push({ typ: 'kabine-da', halt: a.nach, drin }); a.v = 0; }
  }
  if (drin && a.y !== alt) nimmMit(f, alt, a.y);
}

// Wird die Figur gerade gefahren? Dann geht auch der Blick genau mit
export const faehrtMit = (s) => hatAufzug(s) && (inKabine(s) ? !kabineSteht(s) || (s.aufzug.nach === 'buehne' && !buehneRuht(s)) : !!s.aufzug.buehne && !buehneRuht(s) && Math.abs(s.figur.y - s.aufzug.buehne) < 1e-6);

// ---------- Was man anschauen und bedienen kann ----------

// In der Kabine die Knöpfe an der Rückwand, oben der für die Bühne. Vor der Tür die Tür selbst. y: der i-te von n, Platz ist für vier
export const KNOPF = { b: 0.38, h: 0.13, vor: 0.05, y: (i, n) => 0.51 + (i + (4 - n) / 2) * 0.152 };
export function aufzugStationen(s) {
  const halte = haltestellen(s);
  if (inKabine(s)) return halte.map(({ id }, i) => ({ schluessel: `knopf-${id}`, art: 'knopf', name: L('Aufzug'), halt: id, x: X, z: Z + KNOPF.vor, b: KNOPF.b, t: 0.06, y: s.aufzug.y + KNOPF.y(i, halte.length), h: KNOPF.h }));
  const hier = vorDerTuer(s);
  return hier ? [{ schluessel: 'aufzug', art: 'aufzug', name: L('Aufzug'), halt: hier, x: X, z: Z + S, b: 1.8, t: 0.1, y: haltHoehe(s, hier), h: 2 }] : [];
}
// Was am Boden im Weg steht, für alle, die daran vorbeigehen
export const aufzugAmBoden = (s) => (hatAufzug(s) ? [{ ...AUFZUG_PLATZ, z: Z, b: 2 * S, t: 2 * S }] : []);
