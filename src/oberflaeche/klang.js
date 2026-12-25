// Geräusche von Kenney, dazu ein leises Ofenfeuer aus Rauschen.
//
// kurz: Nach so vielen Sekunden ist Schluss, das Ende wird weich ausgeblendet. Die Schritte von Kenney rauschen bis zu
// 0,8 Sekunden nach. Beim Laufen kommt alle 0,3 Sekunden ein neuer dazu, das ergäbe ein Dauerrauschen.

const ORDNER = 'assets/klang/';
const reihe = (name, n) => Array.from({ length: n }, (_, i) => `impact-sounds/${name}_00${i}`);
export const GERAEUSCHE = {
  schritt: { dateien: reihe('footstep_grass', 5), laut: 0.28, kurz: 0.12 },
  schrittHolz: { dateien: reihe('footstep_wood', 5), laut: 0.2, kurz: 0.14 },
  schlag: { dateien: reihe('impactMining', 5), laut: 0.6 },
  werfen: { dateien: reihe('impactSoft_heavy', 3), laut: 0.7 },
  hammer: { dateien: reihe('impactMetal_heavy', 5), laut: 0.6 },
  blech: { dateien: reihe('impactPlate_medium', 5), laut: 0.4 },
  glocke: { dateien: ['impact-sounds/impactBell_heavy_000'], laut: 0.5 },
  geld: { dateien: ['interface-sounds/confirmation_001'], laut: 0.5 },
  klick: { dateien: ['interface-sounds/click_001'], laut: 0.5 },
  auf: { dateien: ['interface-sounds/open_001'], laut: 0.45 },
  zu: { dateien: ['interface-sounds/close_001'], laut: 0.45 },
  kauf: { dateien: ['interface-sounds/confirmation_002'], laut: 0.55 },
  nein: { dateien: ['interface-sounds/error_004'], laut: 0.4 },
  hinstellen: { dateien: ['interface-sounds/drop_001'], laut: 0.8 },
};

export function baueKlang(laut) {
  let ctx = null, haupt = null, feuer = null, wasser = null;
  const puffer = {}, zuletzt = {};
  const api = {
    // Browser erlauben Ton erst nach einem Klick oder Tastendruck
    async starte() {
      if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
      const Ton = globalThis.AudioContext ?? globalThis.webkitAudioContext;
      if (!Ton) return;
      ctx = new Ton();
      haupt = ctx.createGain();
      haupt.gain.value = laut;
      haupt.connect(ctx.destination);
      const n = ctx.sampleRate * 3, rausch = ctx.createBuffer(1, n, ctx.sampleRate), d = rausch.getChannelData(0);
      let b = 0;
      for (let i = 0; i < n; i++) { b = b * 0.985 + (Math.random() * 2 - 1) * 0.06; d[i] = b * (i < 4000 ? i / 4000 : i > n - 4000 ? (n - i) / 4000 : 1) + (Math.random() < 0.0004 ? Math.random() * 0.5 : 0); }
      const q = ctx.createBufferSource();
      q.buffer = rausch; q.loop = true;
      // Nur das tiefe Grollen, die Höhen wären ein Zischen
      const tief = ctx.createBiquadFilter();
      tief.type = 'lowpass'; tief.frequency.value = 420;
      feuer = ctx.createGain(); feuer.gain.value = 0;
      q.connect(tief).connect(feuer).connect(haupt); q.start();
      // Wasser aus dem Schlauch: dasselbe Rauschen schneller abgespielt, davon die Mitten
      const w = ctx.createBufferSource(), band = ctx.createBiquadFilter();
      w.buffer = rausch; w.loop = true; w.playbackRate.value = 4;
      band.type = 'bandpass'; band.frequency.value = 1500; band.Q.value = 0.6;
      wasser = ctx.createGain(); wasser.gain.value = 0;
      w.connect(band).connect(wasser).connect(haupt); w.start();
      await Promise.all(Object.values(GERAEUSCHE).flatMap((g) => g.dateien).map(async (f) => {
        try { puffer[f] = await ctx.decodeAudioData(await (await fetch(`${ORDNER}${f}.ogg`)).arrayBuffer()); } catch (e) { console.warn('Geräusch fehlt:', f, e); }
      }));
    },
    spiele(name, { leiser = 1, hoehe = 1 } = {}) {
      if (!ctx) return;
      const g = GERAEUSCHE[name];
      let i = Math.floor(Math.random() * g.dateien.length);
      if (g.dateien.length > 1 && i === zuletzt[name]) i = (i + 1) % g.dateien.length;
      zuletzt[name] = i;
      const p = puffer[g.dateien[i]];
      if (!p) return;
      const q = ctx.createBufferSource(), v = ctx.createGain();
      q.buffer = p; q.playbackRate.value = hoehe * (0.94 + Math.random() * 0.12);
      v.gain.value = g.laut * leiser;
      q.connect(v).connect(haupt); q.start();
      if (g.kurz) {
        const t = ctx.currentTime;
        v.gain.setValueAtTime(g.laut * leiser, t + g.kurz * 0.3);
        v.gain.linearRampToValueAtTime(0, t + g.kurz);
        q.stop(t + g.kurz + 0.01);
      }
    },
    // naehe: 1 direkt davor, 0 außer Hörweite. Zum Rand hin wird es schnell leiser
    feuer(naehe) { if (feuer) feuer.gain.value += (naehe * naehe * 0.55 - feuer.gain.value) * 0.1; },
    // Das Wasser läuft, solange man spritzt
    wasser(an) { if (wasser) wasser.gain.value += ((an ? 0.9 : 0) - wasser.gain.value) * (an ? 0.25 : 0.35); },
    lautstaerke(w) { laut = w; if (haupt) haupt.gain.value = w; },
    pause(an) { if (ctx) an ? ctx.suspend() : ctx.resume(); },
    geladen: () => Object.keys(puffer).length,
  };
  return api;
}
