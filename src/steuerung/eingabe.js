// Tastatur, Maus und Stift. Meldet nur, was gedrückt ist, entscheidet nichts.
//
// Maus: ins Bild klicken fängt den Zeiger, dann einfach umsehen. Linke Taste = E.
// Stift oder Finger (und Maus, wenn das Fangen nicht geht): ziehen, um sich umzusehen,
// antippen = E drücken, und zwar für das, was man antippt. Ruhig liegen lassen = E halten.
// Beim Verlegen eines Förderbands zeichnet der Stift direkt auf den Boden.

const TASTEN = {
  KeyW: 'vor', KeyS: 'zurueck', KeyA: 'links', KeyD: 'rechts', KeyE: 'tun', KeyQ: 'umstellen', KeyR: 'drehen', KeyF: 'frei', KeyB: 'band', KeyX: 'einlagern', KeyV: 'verkaufen', Space: 'springen',
  Enter: 'fertig', NumpadEnter: 'fertig', Digit1: 'halt1', Digit2: 'halt2', Digit3: 'halt3', Digit4: 'halt4', Numpad1: 'halt1', Numpad2: 'halt2', Numpad3: 'halt3', Numpad4: 'halt4',
  ArrowUp: 'blickHoch', ArrowDown: 'blickRunter', ArrowLeft: 'blickLinks', ArrowRight: 'blickRechts',
};
const BUCHSTABEN = { w: 'vor', s: 'zurueck', a: 'links', d: 'rechts', e: 'tun', q: 'umstellen', r: 'drehen', f: 'frei', b: 'band', x: 'einlagern', v: 'verkaufen', ' ': 'springen' };
const wofuer = (e) => TASTEN[e.code] ?? BUCHSTABEN[e.key?.toLowerCase()];
const TIPP_WEG = 9, TIPP_ZEIT = 350, HALTEN_AB = 230; // Pixel und Millisekunden

// aufEsc: Esc beendet erst das Bauen und öffnet sonst das Menü. aufMenue: gleich ins Menü
export function baueEingabe(leinwand, { aufMenue, aufEsc, knoepfe = {} }) {
  const gedrueckt = new Set(), geklickt = new Set();
  let dx = 0, dy = 0, rad = 0, aktiv = false, zieht = null, zeigerArt = 'mouse', escSeit = -1e9, fehlversuche = 0, nochmal = 0;
  let malt = false, punkt = null, punktWeg = false, ansatz = null; // wohin der Stift zeigt und wo er aufgesetzt hat, in Pixeln
  let tipp = null; // was der Stift zuletzt angetippt hat, in Pixeln, und wann er aufgesetzt hat (seit)
  const gefangen = () => document.pointerLockElement === leinwand;
  const runter = (t) => { if (!gedrueckt.has(t)) geklickt.add(t); gedrueckt.add(t); };
  const hoch = (t) => gedrueckt.delete(t);

  addEventListener('keydown', (e) => {
    if (e.key === 'Escape' || (e.code === 'KeyP' && !e.repeat)) {
      // Esc löst den gefangenen Zeiger und kommt je nach Browser zusätzlich als Taste an
      if (e.key !== 'Escape') aufMenue();
      else { e.preventDefault(); if (!e.repeat && performance.now() - escSeit > 300) aufEsc(); }
      return;
    }
    if (!aktiv || e.ctrlKey || e.metaKey || e.altKey) return;
    const t = wofuer(e);
    if (!t) return;
    e.preventDefault();
    if (e.repeat) return;
    runter(t);
    if (api.brauchtKlick()) api.fange(); // nach Esc beim Bauen: Wer weiterläuft, hat auch die Maus gleich wieder
  });
  addEventListener('keyup', (e) => { const t = wofuer(e); if (t) hoch(t); });
  addEventListener('blur', () => gedrueckt.clear());

  leinwand.addEventListener('pointerdown', (e) => {
    zeigerArt = e.pointerType;
    if (!aktiv) return;
    if (gefangen()) { if (e.button === 0) runter('tun'); return; }
    if (e.pointerType === 'mouse') api.fange();
    if (zieht !== null) return;
    const kannFangen = e.pointerType === 'mouse' && api.brauchtKlick(); // dieser Klick fängt nur die Maus
    if (malt && !kannFangen) {
      if (e.button) return;
      zieht = { id: e.pointerId, malt: true };
      punkt = ansatz = { x: e.clientX, y: e.clientY }; punktWeg = false;
      runter('tun');
      try { leinwand.setPointerCapture(e.pointerId); } catch { /* Zeiger schon wieder weg */ }
      return;
    }
    zieht = { id: e.pointerId, x: e.clientX, y: e.clientY, weg: 0, seit: performance.now(), haelt: false, stumm: kannFangen };
    if (!kannFangen) {
      const meins = zieht;
      meins.warte = setTimeout(() => { if (zieht === meins && meins.weg < TIPP_WEG) { meins.haelt = true; tipp = { x: meins.x, y: meins.y, seit: meins.seit }; runter('tun'); } }, HALTEN_AB);
    }
    try { leinwand.setPointerCapture(e.pointerId); } catch { /* Zeiger schon wieder weg */ }
  });
  leinwand.addEventListener('pointermove', (e) => {
    if (!aktiv) return;
    if (gefangen()) {
      // Manche Browser melden ab und zu einen riesigen Sprung, den niemand gemacht hat
      if (Math.abs(e.movementX) + Math.abs(e.movementY) < 600) { dx += e.movementX; dy += e.movementY; }
      return;
    }
    if (malt && (!zieht || zieht.malt && zieht.id === e.pointerId) && !(e.pointerType === 'mouse' && api.brauchtKlick())) { punkt = { x: e.clientX, y: e.clientY }; punktWeg = false; }
    if (zieht?.id !== e.pointerId || zieht.malt) return;
    const mx = e.clientX - zieht.x, my = e.clientY - zieht.y;
    zieht.x = e.clientX; zieht.y = e.clientY; zieht.weg += Math.hypot(mx, my);
    // Eine ruhige Hand zittert auch: erst ab ein paar Pixeln dreht sich die Kamera
    if (zieht.haelt || zieht.weg < TIPP_WEG) return;
    dx += mx * 1.4; dy += my * 1.4;
  });
  const los = (e) => {
    // Ist die Maus gefangen, drückt auch der Stift sofort: dann muss er auch wieder loslassen
    if (e.button <= 0 && (e.pointerType === 'mouse' || gefangen())) hoch('tun');
    if (zieht?.id !== e.pointerId) return;
    if (zieht.malt) { hoch('tun'); zieht = null; punktWeg = e.pointerType !== 'mouse'; return; }
    clearTimeout(zieht.warte);
    if (zieht.haelt) hoch('tun');
    else if (e.type === 'pointerup' && aktiv && !zieht.stumm && zieht.weg < TIPP_WEG && performance.now() - zieht.seit < TIPP_ZEIT) { geklickt.add('tun'); tipp = { x: zieht.x, y: zieht.y, seit: zieht.seit }; }
    zieht = null;
  };
  leinwand.addEventListener('pointerup', los);
  leinwand.addEventListener('pointercancel', los);
  leinwand.addEventListener('pointerleave', () => { if (!zieht) punkt = null; });
  leinwand.addEventListener('contextmenu', (e) => e.preventDefault());
  leinwand.addEventListener('wheel', (e) => { e.preventDefault(); rad += Math.sign(e.deltaY); }, { passive: false });

  // Die Hinweise unten im Bild sind auch Knöpfe
  for (const [t, o] of Object.entries(knoepfe)) {
    o.addEventListener('pointerdown', (e) => { if (!aktiv) return; e.preventDefault(); e.stopPropagation(); try { o.setPointerCapture(e.pointerId); } catch { /* egal */ } runter(t); });
    for (const art of ['pointerup', 'pointercancel', 'lostpointercapture']) o.addEventListener(art, () => hoch(t));
    o.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  document.addEventListener('pointerlockchange', () => {
    if (gefangen()) fehlversuche = 0;
    else if (aktiv) { escSeit = performance.now(); if (document.hasFocus()) aufEsc(); else aufMenue(); }
  });
  // Direkt nach Esc verweigert der Browser das Fangen gut eine Sekunde lang. Dann klappt es kurz danach von allein
  document.addEventListener('pointerlockerror', () => {
    const warte = escSeit + 1500 - performance.now();
    if (warte <= 0) { fehlversuche++; return; }
    clearTimeout(nochmal);
    nochmal = setTimeout(() => { if (aktiv) api.fange(); }, warte);
  });

  const api = {
    merkeZeiger(art) { zeigerArt = art; },
    fange() {
      if (zeigerArt !== 'mouse' || gefangen() || !leinwand.requestPointerLock) return;
      try { leinwand.requestPointerLock()?.catch?.(() => {}); } catch { /* nicht erlaubt */ }
    },
    aktiv(an) {
      aktiv = an;
      gedrueckt.clear(); geklickt.clear();
      if (zieht) clearTimeout(zieht.warte);
      zieht = null; punkt = ansatz = tipp = null; dx = dy = rad = 0;
      if (!an && gefangen()) document.exitPointerLock();
    },
    // Kann der Browser den Zeiger nicht fangen (manche Tablets), bleibt das Ziehen
    brauchtKlick: () => aktiv && zeigerArt === 'mouse' && !gefangen() && !!leinwand.requestPointerLock && fehlversuche < 3,
    ist: (t) => gedrueckt.has(t),
    // Beim Verlegen eines Bandes zeichnen Stift und Finger, statt die Kamera zu drehen
    malen(an) { if (malt !== an) { malt = an; punkt = null; } },
    // Bewegung und Klicks seit dem letzten Bild. tipp: diese Stelle hat der Stift angetippt. halt: Hier drückt er gerade. ansatz: Hier hat er gerade aufgesetzt, um zu zeichnen
    hole() {
      const r = { dx, dy, rad, klicks: new Set(geklickt), punkt, tipp, halt: zieht?.haelt ? { x: zieht.x, y: zieht.y } : null, ansatz };
      dx = dy = rad = 0; tipp = ansatz = null; geklickt.clear();
      if (punktWeg) { punkt = null; punktWeg = false; }
      return r;
    },
  };
  return api;
}
