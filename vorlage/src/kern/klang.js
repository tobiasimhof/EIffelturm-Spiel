// Spielt Geräusche. Welche es gibt, steht in daten/klang.js.

export function baueKlang(geraeusche, laut, ordner = 'assets/klang/') {
  let ctx = null, haupt = null;
  const puffer = {}, zuletzt = {};
  return {
    // Browser erlauben Ton erst nach einem Klick oder Tastendruck
    async starte() {
      if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
      const Ton = globalThis.AudioContext ?? globalThis.webkitAudioContext;
      if (!Ton) return;
      ctx = new Ton();
      haupt = ctx.createGain();
      haupt.gain.value = laut;
      haupt.connect(ctx.destination);
      await Promise.all(Object.values(geraeusche).flatMap((g) => g.dateien).map(async (f) => {
        try { puffer[f] = await ctx.decodeAudioData(await (await fetch(`${ordner}${f}.ogg`)).arrayBuffer()); } catch (e) { console.warn('Geräusch fehlt:', f, e); }
      }));
    },
    // Bei mehreren Dateien nie zweimal hintereinander dieselbe, dazu jedes Mal eine etwas andere Höhe
    spiele(name, { leiser = 1, hoehe = 1 } = {}) {
      if (!ctx) return;
      const g = geraeusche[name];
      let i = Math.floor(Math.random() * g.dateien.length);
      if (g.dateien.length > 1 && i === zuletzt[name]) i = (i + 1) % g.dateien.length;
      zuletzt[name] = i;
      const p = puffer[g.dateien[i]];
      if (!p) return;
      const q = ctx.createBufferSource(), v = ctx.createGain();
      q.buffer = p; q.playbackRate.value = hoehe * (0.94 + Math.random() * 0.12);
      v.gain.value = g.laut * leiser;
      q.connect(v).connect(haupt); q.start();
    },
    lautstaerke(w) { laut = w; if (haupt) haupt.gain.value = w; },
    pause(an) { if (ctx) an ? ctx.suspend() : ctx.resume(); },
    geladen: () => Object.keys(puffer).length,
  };
}
