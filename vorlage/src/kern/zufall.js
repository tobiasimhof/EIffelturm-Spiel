// Zufall, der im Spielstand steckt: Aus demselben Stand wird immer dasselbe. Damit lassen sich Fehler genau nachstellen.
// Nie Math.random() in den Regeln, sondern: wuerfle(s)

// Eine Zahl von 0 bis knapp unter 1. s.zufall ist eine ganze Zahl und ändert sich dabei (Verfahren: mulberry32)
export function wuerfle(s) {
  s.zufall = (s.zufall + 0x6d2b79f5) | 0;
  let t = s.zufall;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
export const zwischen = (s, von, bis) => von + (bis - von) * wuerfle(s);
