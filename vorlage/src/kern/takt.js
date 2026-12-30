// Fester Takt: Die Regeln rechnen immer in gleich großen Schritten, egal wie schnell der Bildschirm ist.
// So kommt auf jedem Gerät dasselbe heraus, und Tests und Spiel rechnen gleich.

export function baueTakt(schritt = 1 / 60, hoechstens = 0.25) {
  let rest = 0;
  return {
    // Ruft tu(schritt) so oft auf, wie es zur vergangenen Zeit passt. Gibt zurück, wie weit es zum nächsten Schritt ist (0 bis 1)
    laufe(dt, tu) {
      rest += Math.min(hoechstens, Math.max(0, dt));
      while (rest >= schritt - 1e-9) { tu(schritt); rest -= schritt; }
      rest = Math.max(0, rest);
      return rest / schritt;
    },
  };
}
