// Die Spielregeln. Kennen weder 3D noch Oberfläche und laufen auch ohne Browser.
//
// Der ganze Zustand ist ein einfaches Objekt (s). Von außen ändert ihn nur zweierlei:
//   befehl(s, wer, {…})   jemand will etwas tun
//   schritt(s, dt)        die Zeit vergeht
// Was dabei passiert ist, steht danach in s.ereignisse, für Geräusche und Effekte.
// Spieler stehen in einer Liste, auch wenn es nur einer ist. So bleibt der Weg zu zweit offen.

import { FIGUR, KISTEN, PLATZ } from '../daten/werte.js';
import { zwischen } from '../kern/zufall.js';

export const FASSUNG = 1; // steigt, sobald sich der Aufbau des Spielstands ändert. Dann gehört ein Schritt in speichern.js

export const neuerSpieler = () => ({ x: 0, z: 4, will: [0, 0], kisten: 0 }); // will: in diese Richtung möchte er laufen

export function neuesSpiel(saat = 1) {
  const s = { fassung: FASSUNG, zeit: 0, zufall: saat | 0, naechsteId: 1, neuIn: KISTEN.neuNach, kisten: [], spieler: [neuerSpieler()], ereignisse: [] };
  while (s.kisten.length < KISTEN.viele) neueKiste(s);
  return s;
}

function neueKiste(s) {
  const k = { id: s.naechsteId++, x: zwischen(s, -PLATZ.halb + 1, PLATZ.halb - 1), z: zwischen(s, -PLATZ.halb + 1, PLATZ.halb - 1) };
  s.kisten.push(k);
  return k;
}

const abstand = (p, k) => Math.hypot(p.x - k.x, p.z - k.z);

// Die Kiste, auf die dieser Spieler schaut und die er erreicht, sonst null. strahl: { x, y, z, rx, ry, rz }, Richtung mit Länge 1
export function kisteImBlick(s, wer, strahl) {
  let beste = null, vorn = Infinity;
  for (const k of s.kisten) {
    if (abstand(s.spieler[wer], k) > FIGUR.greift) continue;
    const dx = k.x - strahl.x, dy = KISTEN.gross / 2 - strahl.y, dz = k.z - strahl.z, weit = dx * strahl.rx + dy * strahl.ry + dz * strahl.rz;
    const daneben = Math.hypot(dx - strahl.rx * weit, dy - strahl.ry * weit, dz - strahl.rz * weit);
    if (weit > 0 && weit < vorn && daneben < KISTEN.gross * 0.7) { beste = k; vorn = weit; }
  }
  return beste;
}

const BEFEHLE = {
  // richtung: [x, z], höchstens Länge 1
  laufe(s, p, { richtung: [x, z] }) { const l = Math.max(1, Math.hypot(x, z)); p.will = [x / l, z / l]; return true; },
  nimm(s, p, { kiste }) {
    const k = s.kisten.find((o) => o.id === kiste);
    if (!k || abstand(p, k) > FIGUR.greift) return false; // auch hier prüfen: Einem Befehl von außen glaubt man nicht
    s.kisten.splice(s.kisten.indexOf(k), 1);
    p.kisten++;
    s.ereignisse.push({ typ: 'aufgehoben', x: k.x, z: k.z });
    return true;
  },
};
// Gibt zurück, ob es geklappt hat
export function befehl(s, wer, b) {
  const p = s.spieler[wer];
  return !!p && Object.hasOwn(BEFEHLE, b.art) && BEFEHLE[b.art](s, p, b);
}

export function schritt(s, dt) {
  s.zeit += dt;
  const rand = (w) => Math.min(PLATZ.halb, Math.max(-PLATZ.halb, w));
  for (const p of s.spieler) { p.x = rand(p.x + p.will[0] * FIGUR.tempo * dt); p.z = rand(p.z + p.will[1] * FIGUR.tempo * dt); }
  if (s.kisten.length >= KISTEN.viele) { s.neuIn = KISTEN.neuNach; return; }
  if ((s.neuIn -= dt) > 0) return;
  s.neuIn = KISTEN.neuNach;
  s.ereignisse.push({ typ: 'neue-kiste', kiste: neueKiste(s).id });
}
