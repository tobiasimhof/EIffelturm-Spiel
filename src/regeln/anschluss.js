// Wo geht etwas hinein, wo kommt etwas heraus? Für die Pfeile am Boden, sobald man ein Band zieht oder etwas hinstellt.
// Die Pfeile sind nur ein Vorschlag: Bänder und Greifarme arbeiten rund um jede Station.

import { STATIONEN } from '../daten/baustelle.js';
import { darfBand } from './ausbau.js';
import { GIBT, alleStationen, quellenBei, zelleFrei } from './bauen.js';
import { NIMMT, armBei, bandZelle, wegeVonArm } from './transport.js';

export const NAME = { erz: 'Erz', kohle: 'Kohle', block: 'Blöcke', traeger: 'Träger' };
const ABSTAND = 0.42; // so weit neben der Station liegt der Pfeil

// Mögliche Seiten einer Station: Stelle davor und Richtung nach außen
function seiten(st) {
  if (st.r) return Array.from({ length: 8 }, (_, i) => { const dx = Math.sin(i * Math.PI / 4), dz = Math.cos(i * Math.PI / 4); return { x: st.x + dx * (st.r + ABSTAND), z: st.z + dz * (st.r + ABSTAND), dx, dz }; });
  return [[-1, 0], [1, 0], [0, 1], [0, -1]].map(([dx, dz]) => ({ x: st.x + dx * (st.b / 2 + ABSTAND), z: st.z + dz * (st.t / 2 + ABSTAND), dx, dz }));
}
// Die freie Seite, die dem Gegenüber am nächsten liegt
function besteSeite(s, st, gegenueber) {
  const weit = (p) => Math.min(...gegenueber.map((g) => Math.hypot(g.x - p.x, g.z - p.z)));
  return seiten(st).filter((p) => zelleFrei(s, p.x, p.z)).sort((a, b) => weit(a) - weit(b))[0] ?? null;
}

// Liste von { x, z, dx, dz (wohin der Pfeil zeigt), rein, text }
export function anschluesse(s) {
  if (!darfBand(s) || (!s.bau && !s.bandbau)) return [];
  const alle = alleStationen(s), aus = [];
  const eingaenge = (arten) => {
    for (const st of alle) {
      const nimmt = (NIMMT[st.art] ?? []).filter((art) => arten.includes(art));
      if (!nimmt.length) continue;
      const p = besteSeite(s, st, alle.filter((o) => nimmt.includes(GIBT[o.art])).concat(st.art === 'walzwerk' ? [STATIONEN.ofen] : []));
      if (p) aus.push({ x: p.x, z: p.z, dx: -p.dx, dz: -p.dz, rein: true, text: `${nimmt.map((art) => NAME[art]).join(' und ')} hinein` });
    }
  };
  const ausgaenge = () => {
    for (const st of alle) {
      const art = GIBT[st.art], p = art && besteSeite(s, st, alle.filter((o) => NIMMT[o.art]?.includes(art)));
      if (p) aus.push({ x: p.x, z: p.z, dx: p.dx, dz: p.dz, rein: false, text: `${NAME[art]} heraus` });
    }
  };
  if (s.bau) { if (s.bau.baute.art === 'greifarm') ausgaenge(); eingaenge(Object.keys(NAME)); return aus; }
  if (!s.bandbau.von) {
    // Ein Greifarm ohne Band: Genau dort geht es los
    for (const arm of s.bauten.filter((b) => b.art === 'greifarm' && !wegeVonArm(s, b).length)) {
      const art = GIBT[quellenBei(s, arm.x, arm.z)[0]?.art], ziel = art && alle.find((o) => NIMMT[o.art]?.includes(art));
      if (!ziel) continue;
      const w = Math.atan2(ziel.x - arm.x, ziel.z - arm.z), dx = Math.sin(w), dz = Math.cos(w), c = bandZelle(s, arm.x + dx * 0.6, arm.z + dz * 0.6);
      if (c && armBei(s, c)) aus.push({ x: c[0], z: c[1], dx, dz, rein: false, text: 'Band hier anfangen' });
    }
    if (!aus.length) ausgaenge();
    return aus;
  }
  // Beim Ziehen zählt nur noch, wo das ankommen kann, was der Greifarm am Anfang nimmt
  const arm = armBei(s, s.bandbau.von), arten = arm ? quellenBei(s, arm.x, arm.z).map((st) => GIBT[st.art]) : [];
  eingaenge(arten.length ? arten : Object.keys(NAME));
  return aus;
}
