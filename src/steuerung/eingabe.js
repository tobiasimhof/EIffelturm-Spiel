// Tastatur, Maus und Stift. Meldet nur, was gedrückt ist, entscheidet nichts.
//
// Maus: ins Bild klicken fängt den Zeiger, dann einfach umsehen.
// Stift oder Finger (und Maus, wenn das Fangen nicht geht): ziehen, um sich umzusehen.

const TASTEN = {
  KeyW: 'vor', KeyS: 'zurueck', KeyA: 'links', KeyD: 'rechts', KeyE: 'tun',
  ArrowUp: 'blickHoch', ArrowDown: 'blickRunter', ArrowLeft: 'blickLinks', ArrowRight: 'blickRechts',
};
const BUCHSTABEN = { w: 'vor', s: 'zurueck', a: 'links', d: 'rechts', e: 'tun' };
const wofuer = (e) => TASTEN[e.code] ?? BUCHSTABEN[e.key?.toLowerCase()];

export function baueEingabe(leinwand, { aufMenue, aufErsteTaste = () => {} }) {
  const gedrueckt = new Set();
  let dx = 0, dy = 0, rad = 0, aktiv = false, ziehtMit = null, zeigerArt = 'mouse', menueSeit = -1e9, fehlversuche = 0;
  const gefangen = () => document.pointerLockElement === leinwand;

  addEventListener('keydown', (e) => {
    aufErsteTaste();
    if (e.key === 'Escape' || (e.code === 'KeyP' && !e.repeat)) {
      // Esc löst den gefangenen Zeiger und kommt je nach Browser zusätzlich als Taste an
      if (!e.repeat && performance.now() - menueSeit > 300) aufMenue();
      if (e.key === 'Escape') e.preventDefault();
      return;
    }
    if (!aktiv || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === '+' || e.key === '-') { rad += e.key === '+' ? -1 : 1; return; }
    const t = wofuer(e);
    if (t) { gedrueckt.add(t); e.preventDefault(); }
  });
  addEventListener('keyup', (e) => { const t = wofuer(e); if (t) gedrueckt.delete(t); });
  addEventListener('blur', () => gedrueckt.clear());

  leinwand.addEventListener('pointerdown', (e) => {
    zeigerArt = e.pointerType;
    if (!aktiv) return;
    if (e.pointerType === 'mouse') api.fange();
    if (gefangen() || ziehtMit !== null) return;
    ziehtMit = { id: e.pointerId, x: e.clientX, y: e.clientY };
    try { leinwand.setPointerCapture(e.pointerId); } catch { /* Zeiger schon wieder weg */ }
  });
  leinwand.addEventListener('pointermove', (e) => {
    if (!aktiv) return;
    if (gefangen()) {
      // Manche Browser melden ab und zu einen riesigen Sprung, den niemand gemacht hat
      if (Math.abs(e.movementX) + Math.abs(e.movementY) < 600) { dx += e.movementX; dy += e.movementY; }
      return;
    }
    if (ziehtMit?.id !== e.pointerId) return;
    dx += (e.clientX - ziehtMit.x) * 1.4; dy += (e.clientY - ziehtMit.y) * 1.4;
    ziehtMit.x = e.clientX; ziehtMit.y = e.clientY;
  });
  const los = (e) => { if (ziehtMit?.id === e.pointerId) ziehtMit = null; };
  leinwand.addEventListener('pointerup', los);
  leinwand.addEventListener('pointercancel', los);
  leinwand.addEventListener('contextmenu', (e) => e.preventDefault());
  leinwand.addEventListener('wheel', (e) => { if (aktiv) rad += Math.sign(e.deltaY) * Math.min(1.5, Math.abs(e.deltaY) / 80); e.preventDefault(); }, { passive: false });
  document.addEventListener('pointerlockchange', () => {
    if (gefangen()) fehlversuche = 0;
    else if (aktiv) { menueSeit = performance.now(); aufMenue(); }
  });
  document.addEventListener('pointerlockerror', () => { fehlversuche++; });

  const api = {
    merkeZeiger(art) { zeigerArt = art; },
    fange() {
      if (zeigerArt !== 'mouse' || gefangen() || !leinwand.requestPointerLock) return;
      // Direkt nach Esc verweigert der Browser das Fangen kurz, dann hilft ein Klick ins Bild
      try { leinwand.requestPointerLock()?.catch?.(() => {}); } catch { /* nicht erlaubt */ }
    },
    aktiv(an) {
      aktiv = an;
      if (an) return;
      gedrueckt.clear(); ziehtMit = null; dx = dy = rad = 0;
      if (gefangen()) document.exitPointerLock();
    },
    // Kann der Browser den Zeiger nicht fangen (manche Tablets), bleibt das Ziehen
    brauchtKlick: () => aktiv && zeigerArt === 'mouse' && !gefangen() && !!leinwand.requestPointerLock && fehlversuche < 3,
    ist: (t) => gedrueckt.has(t),
    // Bewegung seit dem letzten Bild
    hole() { const r = { dx, dy, rad }; dx = dy = rad = 0; return r; },
  };
  return api;
}
