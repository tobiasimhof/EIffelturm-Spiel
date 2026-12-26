// Träger sind normal oder poliert. Wo mehrere liegen, zählt „traeger“ (in der Hand und am Haken „menge“) alle zusammen
// und „poliert“, wie viele davon poliert sind. Fehlt es, ist keiner poliert. Genommen wird immer erst das Beste.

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
