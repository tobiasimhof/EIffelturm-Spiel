// Tastatur, Maus und Stift. Meldet nur, was gedrückt ist, entscheidet nichts.
//
// Maus: ins Bild klicken fängt den Zeiger, dann einfach umsehen. Linke Taste = 'tun'.
// Stift oder Finger (und Maus, wenn das Fangen nicht geht): ziehen, um sich umzusehen, antippen = 'tun'.
// tasten: { KeyW: 'vor', … } nach e.code. aufMenue: Esc oder P

const TIPP_WEG = 9, TIPP_ZEIT = 350; // Pixel und Millisekunden

export function baueEingabe(leinwand, { tasten, aufMenue }) {
  const gedrueckt = new Set(), geklickt = new Set();
  let dx = 0, dy = 0, rad = 0, aktiv = false, zieht = null, zeigerArt = 'mouse', escSeit = -1e9, fehlversuche = 0, nochmal = 0, tipp = null;
  const gefangen = () => document.pointerLockElement === leinwand;
  const runter = (t) => { if (!gedrueckt.has(t)) geklickt.add(t); gedrueckt.add(t); };

  addEventListener('keydown', (e) => {
    if (e.key === 'Escape' || (e.code === 'KeyP' && !e.repeat)) {
      // Esc löst den gefangenen Zeiger und kommt je nach Browser zusätzlich als Taste an
      if (!e.repeat && performance.now() - escSeit > 300) aufMenue();
      return;
    }
    const t = tasten[e.code];
    if (!aktiv || !t || e.ctrlKey || e.metaKey || e.altKey) return;
    e.preventDefault();
    if (!e.repeat) runter(t);
  });
  addEventListener('keyup', (e) => gedrueckt.delete(tasten[e.code]));
  addEventListener('blur', () => gedrueckt.clear());

  leinwand.addEventListener('pointerdown', (e) => {
    zeigerArt = e.pointerType;
    if (!aktiv) return;
    if (gefangen()) { if (e.button === 0) runter('tun'); return; }
    const faengtNur = e.pointerType === 'mouse' && api.brauchtKlick(); // dieser Klick fängt nur die Maus
    if (e.pointerType === 'mouse') api.fange();
    if (zieht) return;
    zieht = { id: e.pointerId, x: e.clientX, y: e.clientY, weg: 0, seit: performance.now(), stumm: faengtNur };
    try { leinwand.setPointerCapture(e.pointerId); } catch { /* Zeiger schon wieder weg */ }
  });
  leinwand.addEventListener('pointermove', (e) => {
    if (!aktiv) return;
    if (gefangen()) {
      // Manche Browser melden ab und zu einen riesigen Sprung, den niemand gemacht hat
      if (Math.abs(e.movementX) + Math.abs(e.movementY) < 600) { dx += e.movementX; dy += e.movementY; }
      return;
    }
    if (zieht?.id !== e.pointerId) return;
    const mx = e.clientX - zieht.x, my = e.clientY - zieht.y;
    Object.assign(zieht, { x: e.clientX, y: e.clientY, weg: zieht.weg + Math.hypot(mx, my) });
    // Eine ruhige Hand zittert auch: erst ab ein paar Pixeln dreht sich die Kamera
    if (zieht.weg >= TIPP_WEG) { dx += mx * 1.4; dy += my * 1.4; }
  });
  const los = (e) => {
    if (e.button <= 0 && (e.pointerType === 'mouse' || gefangen())) gedrueckt.delete('tun');
    if (zieht?.id !== e.pointerId) return;
    const kurz = zieht.weg < TIPP_WEG && performance.now() - zieht.seit < TIPP_ZEIT;
    if (e.type === 'pointerup' && aktiv && !zieht.stumm && kurz) { geklickt.add('tun'); tipp = { x: zieht.x, y: zieht.y }; }
    zieht = null;
  };
  leinwand.addEventListener('pointerup', los);
  leinwand.addEventListener('pointercancel', los);
  leinwand.addEventListener('contextmenu', (e) => e.preventDefault());
  leinwand.addEventListener('wheel', (e) => { e.preventDefault(); rad += Math.sign(e.deltaY); }, { passive: false });

  document.addEventListener('pointerlockchange', () => {
    if (gefangen()) fehlversuche = 0;
    else if (aktiv) { escSeit = performance.now(); aufMenue(); }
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
      zieht = tipp = null; dx = dy = rad = 0;
      if (!an && gefangen()) document.exitPointerLock();
    },
    // Kann der Browser den Zeiger nicht fangen (manche Tablets), bleibt das Ziehen
    brauchtKlick: () => aktiv && zeigerArt === 'mouse' && !gefangen() && !!leinwand.requestPointerLock && fehlversuche < 3,
    ist: (t) => gedrueckt.has(t),
    // Bewegung und Klicks seit dem letzten Bild. tipp: Diese Stelle hat der Stift angetippt, in Pixeln
    hole() {
      const r = { dx, dy, rad, klicks: new Set(geklickt), tipp };
      dx = dy = rad = 0; tipp = null; geklickt.clear();
      return r;
    },
  };
  return api;
}
