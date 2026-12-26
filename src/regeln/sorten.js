// Träger sind normal oder poliert. Wo mehrere liegen, zählt „traeger“ (in der Hand und am Haken „menge“) alle zusammen
// und „poliert“, wie viele davon poliert sind. Fehlt es, ist keiner poliert. Genommen wird immer erst das Beste.

//
// Am Turm merkt sich s.guete zu jedem Teil, was für ein Träger dort sitzt: eine Ziffer je Teil, in der Reihenfolge
// der Nummern. 0: normal, 1: poliert. Was hinten fehlt, ist normal. Als Text passt das so in den Spielstand.

export const gueteVon = (s, teil) => Number(s.guete[teil] ?? 0);
export function merkeGuete(s, teil, guete) {
  if (gueteVon(s, teil) === guete) return;
  const davor = s.guete.slice(0, teil).padEnd(teil, '0');
  s.guete = davor + guete + s.guete.slice(teil + 1);
}
// Aus einem Spielstand. sitzt(teil): Sitzt es überhaupt schon?
export const lesGuete = (roh, anzahl, sitzt) => (typeof roh === 'string' ? roh.slice(0, anzahl).replace(/./gs, (z, teil) => (z === '1' && sitzt(teil) ? z : '0')).replace(/0+$/, '') : '');

const setze = (o, p) => { if (p > 0) o.poliert = p; else delete o.poliert; };
// Nimmt n heraus und gibt zurück, wie viele davon poliert sind
export function nimmVon(o, n = 1, was = 'traeger') {
  const da = o.poliert ?? 0, p = Math.min(n, da);
  o[was] -= n;
  setze(o, da - p);
  return p;
}
// Legt n dazu, davon p polierte
export function legeZu(o, n = 1, p = 0, was = 'traeger') {
  o[was] = (o[was] ?? 0) + n;
  setze(o, (o.poliert ?? 0) + Number(p));
}
