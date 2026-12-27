// Die Güte eines Trägers: 0 normal, 1 poliert, 2 Glanzstück. An einem einzelnen Träger steht sie als „guete“ (fehlt bei 0).
//
// Wo mehrere liegen, zählt „traeger“ (in der Hand und am Haken „menge“) alle zusammen. „poliert“ und „glanz“ sagen, wie viele
// davon poliert sind und wie viele Glanzstücke. Fehlen sie, gibt es keine. Genommen wird immer erst das Beste.
//
// Am Turm merkt sich s.guete zu jedem Teil, was für ein Träger dort sitzt: eine Ziffer je Teil, in der Reihenfolge
// der Nummern. Was hinten fehlt, ist normal. Als Text passt das so in den Spielstand.

export const gueteVon = (s, teil) => Number(s.guete[teil] ?? 0);
export function merkeGuete(s, teil, guete) {
  if (gueteVon(s, teil) === guete) return;
  const davor = s.guete.slice(0, teil).padEnd(teil, '0');
  s.guete = davor + guete + s.guete.slice(teil + 1);
}
// Aus einem Spielstand. sitzt(teil): Sitzt es überhaupt schon?
export const lesGuete = (roh, anzahl, sitzt) => (typeof roh === 'string' ? roh.slice(0, anzahl).replace(/./gs, (z, teil) => (/[12]/.test(z) && sitzt(teil) ? z : '0')).replace(/0+$/, '') : '');

const setze = (o, was, n) => { if (n > 0) o[was] = n; else delete o[was]; };
export const mitGuete = (guete) => (guete ? { guete } : {});
// Nimmt n heraus und gibt zurück, was darunter war: { poliert, glanz }
export function nimmVon(o, n = 1, was = 'traeger') {
  const glanz = Math.min(n, o.glanz ?? 0), poliert = Math.min(n - glanz, o.poliert ?? 0), aus = {};
  o[was] -= n;
  setze(o, 'glanz', (o.glanz ?? 0) - glanz); setze(o, 'poliert', (o.poliert ?? 0) - poliert);
  setze(aus, 'glanz', glanz); setze(aus, 'poliert', poliert);
  return aus;
}
// Legt n dazu. darunter: { poliert, glanz }
export function legeZu(o, n = 1, { poliert = 0, glanz = 0 } = {}, was = 'traeger') {
  o[was] = (o[was] ?? 0) + n;
  setze(o, 'poliert', (o.poliert ?? 0) + poliert); setze(o, 'glanz', (o.glanz ?? 0) + glanz);
}
// Dasselbe mit einem einzelnen und seiner Güte
export const besteGuete = (o) => (o?.glanz ? 2 : o?.poliert ? 1 : 0);
export function nimmEinen(o, was) { const guete = besteGuete(o); nimmVon(o, 1, was); return guete; }
export const legeEinen = (o, guete = 0, was = undefined) => legeZu(o, 1, guete === 2 ? { glanz: 1 } : guete === 1 ? { poliert: 1 } : {}, was);
// Was ein Monteur trägt (a.gang): ein Träger mit „guete“, im Schaft ein Stück aus mehreren
export const legeLast = (o, { guete, stueck }) => { for (const g of stueck ?? [guete]) legeEinen(o, g); };
// Zum Zeichnen: Welche Güte hat der i-te von n? Die besten liegen oben
export const gueteBei = (o, i, n = o?.traeger ?? 0) => { const glanz = o?.glanz ?? 0; return i >= n - glanz ? 2 : i >= n - glanz - (o?.poliert ?? 0) ? 1 : 0; };
