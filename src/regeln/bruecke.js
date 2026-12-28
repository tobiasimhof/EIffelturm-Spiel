// Bandbrücken: Ein Förderband führt über andere Bänder und Gießrinnen hinweg
//
// band.hoch sind die Stücke, die oben liegen (das wievielte), zum Beispiel [4, 5]. Das Stück davor steigt hinauf, das danach führt hinunter.
// Hinauf, darüber und hinunter geht es immer geradeaus. Darunter läuft alles weiter wie bisher, auch das nur geradeaus.
// Schon das erste Stück eines Bands darf die Auffahrt sein.
// Auf einer Brücke zweigt nichts ab, und von der Seite kommt nichts dazu. Rinnen führen nie hinüber, nur darunter durch:
// Liegt dort schon ein Band am Boden, wird es über der Rinne angehoben.

import { L } from '../daten/sprache.js';
import { BAND, BRUECKE } from '../daten/werte.js';
import { neben, nr } from './raster.js';

// Was ist dieses Stück? 'oben', 'hinauf', 'hinunter' oder null, wenn es ganz normal am Boden liegt
export const teil = (band, i) => (!band.hoch?.length ? null : band.hoch.includes(i) ? 'oben' : band.hoch.includes(i + 1) ? 'hinauf' : band.hoch.includes(i - 1) ? 'hinunter' : null);
// Ab hier nimmt man ein Band auf, damit nie eine halbe Brücke stehen bleibt
export const ohneHalbe = (band, i) => { let ab = i; while (ab > 0 && teil(band, ab - 1) === 'oben') ab--; return ab; };
// Das nächste Stück davor oder danach, das normal am Boden liegt. -1, wenn es keins gibt
export function nebenBruecke(band, i) {
  for (let k = i; k >= 0; k--) if (!teil(band, k)) return k;
  return band.zellen.findIndex((_, k) => k > i && !teil(band, k));
}

// Was liegt wo? Map: Stelle → { unten: { band, i }, oben: { band, i } }
export function lagen(s) {
  const aus = new Map();
  for (const band of s.baender) band.zellen.forEach((c, i) => {
    const hier = aus.get(nr(c)) ?? aus.set(nr(c), {}).get(nr(c));
    hier[teil(band, i) === 'oben' ? 'oben' : 'unten'] = { band, i };
  });
  return aus;
}

const gerade = (a, b, c) => Math.abs(a[0] + c[0] - 2 * b[0]) < 1e-6 && Math.abs(a[1] + c[1] - 2 * b[1]) < 1e-6;
// Läuft dieses Stück geradeaus, und zwar quer zu dieser Richtung?
const laeuftQuer = (zellen, i, [dx, dz]) => i > 0 && i < zellen.length - 1 && gerade(zellen[i - 1], zellen[i], zellen[i + 1])
  && Math.abs((zellen[i + 1][0] - zellen[i][0]) * dx + (zellen[i + 1][1] - zellen[i][1]) * dz) < 1e-6;

// Prüft für einen Zug, wo es hinüber oder darunter durch geht. n: das Netz (netz.js). rinne: Man legt gerade eine Gießrinne
export function uebergaenge(s, n, rinne) {
  const alle = lagen(s);
  const abzweig = (band, i) => (band.rinne ? n.rinnen.find((r) => r.band === band)?.kinder.some((k) => k.i === i) : n.weichen.get(band)?.some((w) => w.i === i));
  // Kommt hier ein anderes Band von der Seite dazu?
  const muendet = (band, i) => [...n.enden].some(([b, e]) => b !== band && e.weiter?.band === band && e.weiter.i === i);
  const beladen = (band, i) => n.arme.some((a) => a.wege.some((w) => w.ziele.some((z) => z.band === band && z.i === i)));
  const amBoden = (hier, r) => hier?.unten && !hier.oben && !teil(hier.unten.band, hier.unten.i) && laeuftQuer(hier.unten.band.zellen, hier.unten.i, r) && !abzweig(hier.unten.band, hier.unten.i);
  const kannSteigen = (band, i) => !teil(band, i) && !alle.get(nr(band.zellen[i])).oben && !abzweig(band, i) && !muendet(band, i) && !beladen(band, i);
  return {
    liegt: (c) => alle.has(nr(c)), // Hier liegt schon etwas
    // Kann man dieses Stück mit einer Brücke überqueren? r: Richtung, in der man kommt
    drueber: (c, r) => !rinne && !!amBoden(alle.get(nr(c)), r),
    // Geht es hier unter einer Brücke durch? { heben: Das Band liegt noch am Boden und muss dafür hinauf } oder null
    drunter(c, r) {
      const hier = alle.get(nr(c));
      if (hier?.oben && !hier.unten) return laeuftQuer(hier.oben.band.zellen, hier.oben.i, r) ? { heben: null } : null;
      if (!rinne || !amBoden(hier, r) || hier.unten.band.rinne) return null;
      const { band, i } = hier.unten, z = band.zellen;
      return i >= 2 && i <= z.length - 3 && gerade(z[i - 2], z[i - 1], z[i]) && gerade(z[i], z[i + 1], z[i + 2]) && kannSteigen(band, i - 1) && kannSteigen(band, i + 1) && !beladen(band, i) ? { heben: { band, i } } : null;
    },
    // Darf das letzte Stück dieses Bands zur Auffahrt werden?
    auffahrt: (band) => kannSteigen(band, band.zellen.length - 1),
    lang: BRUECKE.lang,
    // Warum führt auf dem geraden Weg dorthin keine Brücke hinüber? Zum ersten Band im Weg, null: Es liegt keins da. frei(c): Ist dort Platz?
    warumNicht(von, bis, frei) {
      const dx = bis[0] - von[0], dz = bis[1] - von[1], x = [[Math.sign(dx), 0], Math.abs(dx)], z = [[0, Math.sign(dz)], Math.abs(dz)];
      let c = von, reihe = 0, amAnfang = false; // amAnfang: Es liegt gleich neben „von“
      for (const [r, lang] of Math.abs(dx) >= Math.abs(dz) ? [x, z] : [z, x]) for (let weg = BAND.zelle; weg <= lang + 1e-6; weg += BAND.zelle) {
        c = neben(c, ...r);
        const hier = alle.get(nr(c));
        if (!hier) { if (reihe) return amAnfang && !frei(von) ? L('davor fehlt ein freies Stück') : L('dahinter fehlt ein freies Stück'); continue; }
        const { band, i } = hier.oben ?? hier.unten;
        if (hier.oben || teil(band, i)) return L('über eine Brücke führt keine zweite');
        if (abzweig(band, i)) return L('über einen Abzweig führt keine Brücke');
        if (!i || i === band.zellen.length - 1) return L('über das Ende eines Bands führt keine Brücke');
        if (!gerade(band.zellen[i - 1], band.zellen[i], band.zellen[i + 1])) return L('über eine Kurve führt keine Brücke');
        if (!laeuftQuer(band.zellen, i, r)) return L('das andere Band läuft in dieselbe Richtung');
        if (!reihe && Math.abs(c[0] - von[0]) + Math.abs(c[1] - von[1]) < BAND.zelle + 1e-6) amAnfang = true;
        if (++reihe > BRUECKE.lang) return L`eine Brücke führt über höchstens ${BRUECKE.lang} Bänder`;
      }
      return reihe ? L('dahinter fehlt ein freies Stück') : null;
    },
  };
}

// Aus einem Spielstand: Stimmen die Brücken dieses Bands? Dann die Liste, sonst null
export function lesHoch(zellen, roh) {
  const hoch = [...new Set(roh)].sort((a, b) => a - b), probe = { zellen, hoch };
  const gut = hoch.every((i) => Number.isInteger(i) && i > 0 && i < zellen.length - 1)
    && zellen.every((_, i) => !teil(probe, i) || ((!i || i === zellen.length - 1 || gerade(zellen[i - 1], zellen[i], zellen[i + 1])) && (teil(probe, i) === 'oben' || !(hoch.includes(i - 1) && hoch.includes(i + 1)))));
  return gut ? hoch : null;
}
