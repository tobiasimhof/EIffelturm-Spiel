// Wer ist mit wem verbunden? Förderbänder und ihre Abzweige, Greifarme und Stationen. Dazu die Hinweise, was noch fehlt
//
// Ein Band führt an seinem Ende in eine Station oder auf ein anderes Band. Von jedem Stück kann man in jede freie Richtung abzweigen.
// Der Ast ist ein eigenes Band und merkt sich, von welchem Stück er abgeht (ab: [x, z]). Liegt dort gerade keins, ist er lose.
// Oben im Turm fängt ein Band ohne Greifarm an, direkt an einer Sammelstation oder am Wasserrad (oben.js).
// An so einer Weiche verteilt transport.js die Waren. „zu“ sind alle Stationen, zu denen es auf einem Weg geht.

import { L } from '../daten/sprache.js';
import { BAND, GREIFARM } from '../daten/werte.js';
import { EIN_ARM, GIBT, alleStationen, quellenBei } from './bauen.js';
import { teil } from './bruecke.js';
import { quellenOben, quelleAn, zieleOben } from './oben.js';
import { RICHTUNGEN, bodenVon, gleich, neben, nr, weit } from './raster.js';
import { verbinde } from './rinne.js';

export const NIMMT = { ofen: ['erz', 'kohle'], walzwerk: ['block'], sammel: ['traeger'], radunten: ['traeger'] };
export const ZUM = { ofen: L('zum Ofen'), walzwerk: L('zum Walzwerk'), sammel: L('zur Sammelstation'), radunten: L('zum Wasserrad') };
export const zumZiel = (art) => ZUM[Object.keys(NIMMT).find((st) => NIMMT[st].includes(art))];

// Alle Stationen, zu denen ein Band führen kann, unten und oben
export const bandZiele = (s) => [...alleStationen(s), ...zieleOben(s)];
// Der Eingang einer Station, vor dem dieses Bandstück liegt
export function eingangBei(stationen, c, arten = null) {
  for (const st of stationen) {
    if (!NIMMT[st.art] || (arten && !NIMMT[st.art].some((art) => arten.includes(art)))) continue;
    const rein = st.rein.find((e) => gleich(e.zelle, c));
    if (rein) return { st, ...rein };
  }
  return null;
}

const gemerkt = new WeakMap(); // ändert sich nur beim Umbauen
export function netz(s) {
  const alt = gemerkt.get(s);
  if (alt && alt.bauten === s.bauten && alt.n === s.bauten.length && alt.baender === s.baender && alt.m === s.baender.length && alt.umbau === s.umbau) return alt;
  const stationen = alleStationen(s), ziele = bandZiele(s), baender = s.baender.filter((b) => !b.rinne);
  const n = { bauten: s.bauten, n: s.bauten.length, baender: s.baender, m: s.baender.length, umbau: s.umbau, enden: new Map(), rinnen: verbinde(s), arme: [], vor: new Map(), weichen: new Map(), faehrt: new Map() };
  // Auf einer Brücke und ihren Auffahrten zweigt nichts ab, und nichts kommt dazu (bruecke.js)
  // Fängt ein Band gleich mit der Auffahrt an, schließt eins davor nur geradeaus an (nur: diese Richtung)
  const nurSo = (band, i) => (!i && teil(band, 0) === 'hinauf' ? [band.zellen[1][0] - band.zellen[0][0], band.zellen[1][1] - band.zellen[0][1]] : null);
  const stellen = new Map(baender.flatMap((band, reihe) => band.zellen.map((c, i) => [nr(c), { band, i, reihe, nur: nurSo(band, i) }]).filter(([, o]) => o.nur || !teil(band, o.i)))), bedeckt = new Set(baender.flatMap((b) => (b.hoch ?? []).map((i) => nr(b.zellen[i]))));

  // Abzweige: { i: bei welchem Stück, aeste }. vor: das Stück vor dem Anfang eines Bands
  for (const ast of baender) {
    const an = ast.ab && stellen.get(nr(ast.ab));
    if (!an || an.nur || an.band === ast) continue;
    n.vor.set(ast, { band: an.band, i: an.i });
    const alle = n.weichen.get(an.band) ?? n.weichen.set(an.band, []).get(an.band), hier = alle.find((w) => w.i === an.i);
    if (hier) hier.aeste.push(ast); else alle.push({ i: an.i, aeste: [ast] });
  }
  for (const alle of n.weichen.values()) alle.sort((a, b) => a.i - b.i);

  for (const b of s.baender) {
    if (b.rinne) { n.enden.set(b, { dort: [], rein: null, weiter: null }); continue; }
    const ende = b.zellen.at(-1), rein = eingangBei(ziele, ende);
    // Kein Eingang: Führt ein anderes Band weiter? Die eigenen Äste zählen hier nicht, und zurück auf die Weiche geht es auch nicht
    // Vom Ende einer Brücke geht es nur geradeaus weiter
    const vorn = teil(b, b.zellen.length - 1) && b.zellen.at(-2), nurVorn = ([dx, dz]) => !vorn || gleich(neben(ende, -dx, -dz), vorn);
    const daneben = rein ? [] : RICHTUNGEN.filter(nurVorn).map(([dx, dz]) => { const o = stellen.get(nr(neben(ende, dx, dz))); return o?.nur && !gleich(o.nur, [dx * BAND.zelle, dz * BAND.zelle]) ? null : o; })
      .filter((o) => o && o.band !== b && !(o.band.ab && gleich(o.band.ab, ende)) && !(b.ab && gleich(b.ab, o.band.zellen[o.i]))).sort((x, y) => x.i - y.i || x.reihe - y.reihe);
    n.enden.set(b, { dort: rein ? [rein.st] : [], rein, weiter: daneben.length ? { band: daneben[0].band, i: daneben[0].i } : null });
  }
  // Setzt ein Band genau am Anfang eines anderen an, fahren die Waren dort ohne Sprung weiter
  for (const [b, { weiter }] of n.enden) if (weiter?.i === 0 && !n.vor.has(weiter.band)) n.vor.set(weiter.band, { band: b, i: b.zellen.length - 1 });

  // Alle Stationen, zu denen man ab diesem Stück kommt. ohne: Über diese Weiche geht es nicht noch einmal
  const wegAb = (band, i, ohne = null) => {
    const aus = new Set(), gesehen = new Set([ohne]);
    const geh = (b, von) => {
      for (const w of n.weichen.get(b) ?? []) {
        if (w.i < von) continue;
        if (gesehen.has(w)) return;
        gesehen.add(w);
        for (const ast of w.aeste) geh(ast, 0);
      }
      if (gesehen.has(b)) return;
      gesehen.add(b);
      const { dort, weiter } = n.enden.get(b);
      for (const st of dort) aus.add(st);
      if (weiter) geh(weiter.band, weiter.i);
    };
    geh(band, i);
    return [...aus];
  };
  n.wegAb = wegAb;
  // An einer Weiche geht es geradeaus oder auf einen Ast. stand: wer bei jeder Ware als Nächstes dran ist (reihum in transport.js)
  for (const [band, alle] of n.weichen) for (const w of alle) {
    const { rein, weiter } = n.enden.get(band);
    w.wege = [...(w.i < band.zellen.length - 1 || rein || weiter ? [{ ast: null, zu: wegAb(band, w.i + 1, w), stand: {} }] : []), ...w.aeste.map((ast) => ({ ast, zu: wegAb(ast, 0, w), stand: {} }))];
  }

  // Jeder Greifarm: { baute, wege: [{ von, art, ziele }] }. ziele: { station } oder { band, i: auf welches Stück }, nach: wohin er schwenkt
  const eingaenge = (x, z) => stationen.filter((st) => NIMMT[st.art]).flatMap((st) => st.rein.map((e) => ({ st, ort: e.ort, d: weit(e.ort, [x, z]) }))).filter((e) => e.d <= GREIFARM.weit).sort((a, b) => a.d - b.d);
  const versorgt = new Set(), belegt = new Set();
  for (const b of s.bauten) {
    if (b.art !== 'greifarm') continue;
    const wege = [], ziele = new Map(), ziel = (id, neu) => ziele.get(id) ?? ziele.set(id, { stand: {}, ...neu() }).get(id);
    let zuviel = false;
    const aufBand = (band, i) => ziel(`${band.id}|${i}`, () => ({ band, i, nach: band.zellen[i], zu: wegAb(band, i) }));
    for (const von of quellenBei(s, b.x, b.z)) {
      const art = GIBT[von.art], brauchbar = (st) => st.schluessel !== von.schluessel && NIMMT[st.art].includes(art);
      if (belegt.has(von.schluessel)) { zuviel = true; continue; }
      // Nie im Kreis: nicht dorthin zurück, wo es herkommt, und zwischen zwei Sammelstationen nur in eine Richtung
      const direkt = eingaenge(b.x, b.z).find(({ st }) => brauchbar(st) && !wege.some((w) => w.von.schluessel === st.schluessel && w.ziele[0].station?.schluessel === von.schluessel));
      const nah = direkt ? [] : baender.flatMap((band) => band.zellen.map((c, i) => ({ band, i, d: weit(c, [b.x, b.z]), frei: !teil(band, i) && !bedeckt.has(nr(c)) }))).filter((c) => c.d <= GREIFARM.weit && wegAb(c.band, c.i).some(brauchbar)).sort((x, y) => y.frei - x.frei || x.d - y.d); // auf eine Brücke oder darunter nur, wenn es nicht anders geht
      if (!direkt && !nah.length) continue;
      const erstes = direkt ? ziel(direkt.st.schluessel, () => ({ station: direkt.st, nach: direkt.ort, zu: [direkt.st] })) : vorDerWeiche(n, nah);
      wege.push({ von, art, ziele: [direkt ? erstes : aufBand(erstes.band, erstes.i)] });
      if (!direkt) versorgt.add(erstes.band);
      if (von.art === 'walzwerk') belegt.add(von.schluessel); // aus jedem Walzwerk nimmt nur einer
    }
    n.arme.push({ baute: b, wege, zuviel, aufBand });
  }
  // Fangen bei ihm noch mehr Bänder an, bedient er sie abwechselnd
  for (const { baute: b, wege, aufBand } of n.arme) for (const band of baender) {
    if (versorgt.has(band) || n.vor.has(band) || weit(band.zellen[0], [b.x, b.z]) > GREIFARM.weit) continue;
    for (const w of wege) if (wegAb(band, 0).some((st) => st.schluessel !== w.von.schluessel && NIMMT[st.art].includes(w.art))) { w.ziele.push(aufBand(band, 0)); versorgt.add(band); }
  }

  // Oben: { st: die Station, wege: [{ band, her: von hier rutscht es aufs Band, zu, stand }] }. Fangen dort mehrere Bänder an, geht es reihum
  const quellen = quellenOben(s);
  n.quellen = quellen.map(({ st }) => ({ st, wege: [] }));
  for (const band of baender) {
    const q = bodenVon(band) && !n.vor.has(band) ? quelleAn(s, band.zellen[0], quellen) : null;
    if (q) n.quellen.find((o) => o.st === q.st).wege.push({ band, her: [q.zelle[0] - q.n[0] * 0.7, q.zelle[1] - q.n[1] * 0.7], zu: wegAb(band, 0), stand: {} });
  }

  // Alle Stationen, zu denen ein Greifarm etwas auf einem seiner Wege bringt
  const wege = n.arme.flatMap((a) => a.wege);
  for (const w of wege) w.zu = [...new Map(w.ziele.flatMap((z) => z.zu).filter((st) => st.schluessel !== w.von.schluessel && NIMMT[st.art].includes(w.art)).map((st) => [st.schluessel, st])).values()];
  // Öfen oder Walzwerke, die sich ihren Nachschub teilen, gehören zu einem Kreis: Dann zählt, was dort allen zusammen fehlt (transport.js).
  // n.kreise: „Ware|Station“ → { stationen }
  n.kreise = new Map();
  for (const { art, zu } of wege) {
    if (art === 'traeger') continue;
    const alle = new Set(zu.flatMap((st) => n.kreise.get(`${art}|${st.schluessel}`)?.stationen ?? [st])), kreis = { stationen: [...new Map([...alle].map((st) => [st.schluessel, st])).values()] };
    for (const st of kreis.stationen) n.kreise.set(`${art}|${st.schluessel}`, kreis);
  }
  n.kreisVon = (art, zu) => { for (const st of zu) { const kreis = n.kreise.get(`${art}|${st.schluessel}`); if (kreis) return kreis; } return null; };
  n.zuBand = new Map(baender.map((b) => [b, wegAb(b, 0)]));

  // Was der Spieler nicht mehr selbst machen muss. formen: leert ein Greifarm. giessen: füllt eine Gießrinne. rinneAm: Öfen, an denen eine beginnt.
  // geholt: Walzwerke, von denen ein Greifarm die Träger nimmt. versorgt: „Ware|Station“, wenn dort etwas ankommt
  const amOfen = n.rinnen.filter((r) => r.am && r.wege.length);
  n.allein = { formen: new Set(), giessen: new Set(amOfen.flatMap((r) => r.wege.map((f) => f.baute))), rinneAm: new Set(amOfen.map((r) => r.am.schluessel)), geholt: new Set(), versorgt: new Set(n.kreise.keys()) };
  for (const w of wege) if (w.art === 'block') n.allein.formen.add(w.von.baute); else if (w.von.art !== 'sammel') { n.allein[w.art] = true; if (w.von.art === 'walzwerk') n.allein.geholt.add(w.von.schluessel); }
  n.hinweise = [...hinweiseFuer(s, n), ...ofenHinweise(stationen, n)];
  gemerkt.set(s, n);
  return n;
}
// Liegt das nächste Stück hinter einer Weiche, legt der Greifarm lieber davor ab. Sonst bekämen die anderen Äste nichts
function vorDerWeiche(n, nah) {
  let c = nah[0];
  const schon = new Set();
  for (;;) {
    for (const { i } of n.weichen.get(c.band) ?? []) if (i < c.i) c = nah.find((o) => o.band === c.band && o.i <= i) ?? c;
    const vor = n.vor.get(c.band), davor = vor && !schon.has(c.band) && nah.find((o) => o.band === vor.band && o.i <= vor.i);
    if (!davor) return c;
    schon.add(c.band);
    c = davor;
  }
}

// Was fehlt noch, damit überall etwas fährt?
function hinweiseFuer(s, n) {
  const aus = [], sage = ([x, z, boden], text) => aus.push({ x, z, text, ...(boden ? { boden } : {}) });
  for (const { band, am, vor, wege } of n.rinnen) {
    if (!am && !vor) sage(band.zellen[0], L('Diese Gießrinne ist nicht mit dem Ofen verbunden'));
    else if (!wege.length) sage(band.zellen.at(-1), L('Neben der Rinne steht noch keine Form'));
  }
  for (const { baute, wege, zuviel } of n.arme) if (zuviel && !wege.length) sage([baute.x, baute.z], L`${EIN_ARM}. Zweig sein Band ab`);
  // Wo überall etwas ankommt, und was. Hört dort ein Band im Freien auf, fährt auf diesen Ast noch nichts
  const { faehrt } = n, dran = n.arme.flatMap((a) => a.wege.flatMap((w) => w.ziele.filter((z) => z.band).map((z) => [z.band, w.art])));
  dran.push(...n.quellen.flatMap((q) => q.wege.map(({ band }) => [band, 'traeger'])));
  for (const [band, art] of dran) { // dran wächst dabei
    if (faehrt.has(band)) continue;
    faehrt.set(band, art);
    const { weiter } = n.enden.get(band);
    if (weiter) dran.push([weiter.band, art]);
    for (const w of n.weichen.get(band) ?? []) for (const ast of w.aeste) dran.push([ast, art]);
  }
  const muss = (band, art) => sage(band.zellen.at(-1), L`Das Band muss bis ${bodenVon(band) === 'etage' ? ZUM.radunten : zumZiel(art)} führen`);
  const lose = (band) => { const { rein, weiter } = n.enden.get(band); return !rein && !weiter && n.weichen.get(band)?.at(-1).i !== band.zellen.length - 1; };
  const gespeist = new Set([...n.vor.keys(), ...[...n.enden.values()].map((e) => e.weiter?.band)]);
  for (const b of s.baender) {
    if (b.rinne) continue;
    if (faehrt.has(b)) { if (lose(b)) muss(b, faehrt.get(b)); continue; }
    if (gespeist.has(b)) continue;
    if (bodenVon(b)) { sage(b.zellen[0], b.ab ? L('Hier fehlt das Band davor') : bodenVon(b) === 'buehne' ? L('Das Band muss am Wasserrad anfangen') : L('Das Band muss an einer Sammelstation am Steg anfangen')); continue; }
    const arm = n.arme.find((a) => !a.wege.length && b.zellen.some((c) => weit(c, [a.baute.x, a.baute.z]) <= GREIFARM.weit));
    if (arm?.zuviel) continue; // der sagt schon, was los ist
    const art = arm && GIBT[quellenBei(s, arm.baute.x, arm.baute.z)[0]?.art];
    if (!art) { sage(b.zellen[0], b.ab ? L('Hier fehlt das Band davor') : L('Hier fehlt ein Greifarm')); continue; }
    let ende = b;
    for (let i = 0; i < 12 && n.enden.get(ende).weiter; i++) ende = n.enden.get(ende).weiter.band;
    muss(ende, art);
  }
  return aus;
}

// Bei mehreren Öfen verliert man leicht den Überblick: Jeder sagt an seinem Eingang, was mit dem Band noch nicht bei ihm ankommt
function ofenHinweise(stationen, n) {
  const oefen = stationen.filter((st) => st.art === 'ofen');
  return oefen.length < 2 ? [] : oefen.flatMap((st) => {
    const fehlt = NIMMT.ofen.filter((art) => !n.allein.versorgt.has(`${art}|${st.schluessel}`)), [x, z] = st.rein[0].zelle;
    return fehlt.length ? [{ x, z, vorn: true, text: fehlt.length > 1 ? L('Hier fehlen Erz und Kohle') : L`Hier fehlt noch ${fehlt[0] === 'erz' ? L('Erz') : L('Kohle')}` }] : [];
  });
}

export const bandHinweise = (s) => netz(s).hinweise;
// Die Nachbarn eines Bandes: das Bandstück davor und das danach, wenn dort ein anderes Band anschließt.
// rein: An seinem Ende geht es in eine Station, { st, zelle, n (nach außen) }. ast: Es zweigt von einem anderen ab
export function anschlussVon(s, band) {
  const n = netz(s), { rein, weiter } = n.enden.get(band), vor = n.vor.get(band);
  return { vor: vor ? vor.band.zellen[vor.i] : null, ast: !!vor && !!band.ab && gleich(band.ab, vor.band.zellen[vor.i]), nach: weiter ? weiter.band.zellen[weiter.i] : null, seitlich: weiter && !setztAn(n, band) ? weiter : null, rein };
}
// Geht es am Ende dieses Bands genau am Anfang des nächsten weiter?
export const setztAn = (n, band) => { const { weiter } = n.enden.get(band), vor = weiter && n.vor.get(weiter.band); return !!vor && weiter.i === 0 && vor.band === band && vor.i === band.zellen.length - 1; };
// Alle Bänder, über die etwas auf dieses hier kommt, bis zum ersten
export function herkunft(s, band) {
  const { vor } = netz(s), aus = [];
  for (let b = band; b && !aus.includes(b); b = vor.get(b)?.band) aus.push(b);
  return aus;
}
export const laeuftAllein = (s) => netz(s).allein;
export const rinneVon = (s, band) => netz(s).rinnen.find((r) => r.band === band);
export const wegeVonArm = (s, baute) => netz(s).arme.find((a) => a.baute === baute)?.wege ?? [];
export const armZuviel = (s, baute) => { const a = netz(s).arme.find((o) => o.baute === baute); return !!a?.zuviel && !a.wege.length; };
