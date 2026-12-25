// Stellt die großen Anlagen dorthin, wo sie im Spielstand stehen, und zeigt beim Umstellen, wohin sie kommen.
// Was zum Platz gehört, wandert mit: Ruß und Erde am Boden, lose Steine und die Bohlenwege.

import * as THREE from 'three';
import { STATIONEN, VOR_DEM_TURM, gedreht } from '../daten/baustelle.js';
import { anlagen, gibtEs, unterTurm } from '../regeln/anlagen.js';
import { abstandZu } from '../regeln/bewegung.js';
import { alsStation } from '../regeln/bauen.js';
import { bauplatz } from '../regeln/turmbau.js';
import { brocken, kasten, modell, zufallsquelle } from './formen.js';
import { FARBE_ERZ, FARBE_KOHLE } from './stationen.js';

// Bis so weit um die Mitte, Farbe, Deckkraft, dazu Sprenkel und lose Steine
const BODEN = {
  erz: { r: 2.3, farbe: '126,62,36', wie: 0.62, sprenkel: ['rgba(140,68,40,.5)', 'rgba(110,52,34,.45)', 'rgba(190,110,70,.4)'], n: 700, steine: [1.15, 2.3, 70, FARBE_ERZ, 0.055] },
  kohle: { r: 2.3, farbe: '34,30,34', wie: 0.72, sprenkel: ['rgba(30,28,34,.5)', 'rgba(56,52,60,.4)'], n: 700, steine: [1.15, 2.3, 70, FARBE_KOHLE, 0.055] },
  ofen: { r: 2.5, farbe: '58,44,36', wie: 0.66, sprenkel: ['rgba(48,40,38,.4)', 'rgba(120,104,92,.35)', 'rgba(196,184,170,.3)'], n: 700, steine: [1.05, 2.0, 50, ['#8a7f76', '#6d625b', '#b8664b', ...FARBE_KOHLE], 0.04] },
  walzwerk: { r: 1.9, farbe: '84,58,38', wie: 0.36, sprenkel: ['rgba(70,48,40,.4)', 'rgba(120,64,40,.35)'], n: 260 },
};

function bodenFleck({ r, farbe, wie, sprenkel, n }, saat) {
  const px = 512, b = document.createElement('canvas'), c = b.getContext('2d'), z = zufallsquelle(saat);
  b.width = b.height = px;
  c.setTransform(px / 2 / r, 0, 0, px / 2 / r, px / 2, px / 2); // ab hier in Metern
  const g = c.createRadialGradient(0, 0, 0, 0, 0, r);
  g.addColorStop(0, `rgba(${farbe},${wie})`); g.addColorStop(0.55, `rgba(${farbe},${wie * 0.7})`); g.addColorStop(1, `rgba(${farbe},0)`);
  c.fillStyle = g; c.fillRect(-r, -r, 2 * r, 2 * r);
  for (let i = 0; i < n; i++) {
    const w = z() * 7, a = Math.sqrt(z()) * r * 0.94, k = 0.01 + z() * 0.03;
    c.fillStyle = sprenkel[Math.floor(z() * sprenkel.length)];
    c.beginPath(); c.ellipse(Math.cos(w) * a, Math.sin(w) * a, k, k * (0.6 + z() * 0.4), z() * 3, 0, 7); c.fill();
  }
  const bild = new THREE.CanvasTexture(b);
  bild.colorSpace = THREE.SRGBColorSpace; bild.anisotropy = 4;
  const o = new THREE.Mesh(new THREE.PlaneGeometry(2 * r, 2 * r).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ map: bild, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }));
  o.position.y = 0.004;
  o.receiveShadow = true;
  return o;
}
function loseSteine([innen, aussen, n, farben, gross], saat) {
  const z = zufallsquelle(saat);
  return modell(Array.from({ length: n }, () => {
    const w = z() * 7, a = innen + (aussen - innen) * z() ** 1.7, r = gross * (0.35 + z() * z());
    return { g: brocken(r), f: farben[Math.floor(z() * farben.length)], m: 'stein', p: [Math.cos(w) * a, r * 0.45, Math.sin(w) * a], r: [z() * 3, z() * 3, 0] };
  }));
}

// Der Boden unter einer Anlage oder einem gekauften Ofen oder Walzwerk. Gleiche teilen sich ihr Bild
const boeden = {};
export function bodenUnter(id) {
  if (!BODEN[id]) return [];
  const saat = 60 + 2 * Object.keys(BODEN).indexOf(id);
  boeden[id] ??= [bodenFleck(BODEN[id], saat), ...(BODEN[id].steine ? [loseSteine(BODEN[id].steine, saat + 1)] : [])];
  return boeden[id].map((o) => o.clone());
}

// Bohlenwege: vor dem Ofen entlang zum Walzwerk, von dort zum Turm, dazu ein Stück vor jedem Stand.
// Nur zum Ansehen: Man läuft und baut darauf wie auf Sand. Liegt ein Förderband (ohneWeg), bleiben nur die Stücke vor den Ständen
const BOHLEN = ['#a08058', '#8f6f4c', '#ab8c64', '#99784f'];
function bohlen(alle, ohneWeg, g) {
  const z = zufallsquelle(31), teile = [], stehen = Object.values(alle);
  const vor = (st, weit) => { const [dx, dz] = gedreht(0, (st.dreh % 2 ? st.b : st.t) / 2 + weit, st.dreh); return [st.x + dx, st.z + dz]; };
  const reihe = (x1, z1, x2, z2, breit) => {
    const l = Math.hypot(x2 - x1, z2 - z1), w = Math.atan2(-(z2 - z1), x2 - x1);
    for (let d = 0.12; d < l; d += 0.255) {
      const t = d / l, x = x1 + (x2 - x1) * t, zz = z1 + (z2 - z1) * t, zufall = [z(), z(), z(), z(), z(), z()];
      if (zufall[0] < 0.05) continue; // hier fehlt eine
      if (x < g.x1 || x > g.x2 || zz > g.z2 || unterTurm({ x, z: zz, r: 0.2 }) || stehen.some((o) => abstandZu(o, x, zz).d < 0.2)) continue;
      teile.push({ g: kasten(0.235, 0.03, breit * (0.94 + zufall[1] * 0.1)), f: BOHLEN[Math.floor(zufall[2] * 4)], m: 'holz', p: [x, 0.006 + zufall[3] * 0.006, zz + (zufall[4] - 0.5) * 0.06], r: [(zufall[5] - 0.5) * 0.012, w + (zufall[1] - 0.5) * 0.07, (zufall[2] - 0.5) * 0.02] });
    }
  };
  if (!ohneWeg) {
    const [ox, oz] = vor(alle.ofen, 0.77), [wx, wz] = vor(alle.walzwerk, 0.77), [sx, sz] = [VOR_DEM_TURM.x, VOR_DEM_TURM.z - 0.6], nach = Math.sign(wx - ox) || 1;
    reihe(ox - nach * 1.15, oz, wx + nach * 0.5, oz, 0.86);
    if (Math.abs(wz - oz) > 0.8) reihe(wx, oz + Math.sign(wz - oz) * 0.5, wx, wz, 0.8);
    const ab = Math.min(Math.max(sx, Math.min(ox, wx)), Math.max(ox, wx));
    if (Math.abs(sz - oz) > 0.8) reihe(ab, oz + Math.sign(sz - oz) * 0.5, ab, sz, 0.8);
    if (Math.abs(sx - ab) > 0.8) reihe(ab, sz, sx, sz, 0.8);
  }
  for (const st of [alle.werkzeuge, alle.upgrades, alle.arbeiter, alle.schule].filter(Boolean)) { const [x, zz] = vor(st, 0.67), [dx, dz] = gedreht(1.3, 0, st.dreh); reihe(x - dx, zz - dz, x + dx, zz + dz, 0.8); }
  return modell(teile);
}

// gruppen: das Modell jeder Anlage, vorn ist +z
export function baueAnlagen(gruppen) {
  const gruppe = new THREE.Group();
  for (const id of Object.keys(BODEN)) gruppen[id].add(...bodenUnter(id));
  const kiste = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.3, depthWrite: false }));
  const kanten = new THREE.LineSegments(new THREE.EdgesGeometry(kiste.geometry), new THREE.LineBasicMaterial());
  kiste.add(kanten);
  kiste.renderOrder = 4;
  gruppe.add(kiste);
  let belegt = null, weg = null, gebaut = false, viele = 0; // gebaut: Es liegt schon ein Förderband oder eine Gießrinne
  return {
    gruppe,
    // ort: wohin die Anlage kommt, die man gerade umstellt
    zeige(s, ort) {
      const alle = Object.fromEntries(Object.entries(anlagen(s)).filter(([, st]) => gibtEs(s, st))), zahl = Object.keys(alle).length, nimmt = ort && s.bau?.baute.anlage;
      if (belegt !== s.anlagen || gebaut !== (s.baender.length > 0) || viele !== zahl) {
        belegt = s.anlagen; viele = zahl; gebaut = s.baender.length > 0;
        if (weg) { gruppe.remove(weg); weg.geometry.dispose(); }
        gruppe.add(weg = bohlen(alle, gebaut, bauplatz(s)));
        weg.name = 'bohlen';
      }
      for (const id of Object.keys(STATIONEN)) {
        gruppen[id].visible = !!alle[id];
        if (!alle[id]) continue; // gibt es erst später
        const { x, z, dreh } = id === nimmt ? { ...ort, dreh: s.bau.dreh } : alle[id];
        gruppen[id].position.set(x, 0, z);
        gruppen[id].rotation.y = dreh * Math.PI / 2;
        gruppen[id].updateMatrixWorld(); // von hier steigen Rauch und Funken auf
      }
      kiste.visible = !!nimmt;
      if (!nimmt) return;
      const st = alsStation({ ...s.bau.baute, x: ort.x, z: ort.z, dreh: s.bau.dreh });
      kiste.position.set(st.x, st.h / 2 + 0.02, st.z);
      kiste.scale.set((st.b ?? st.r * 2) + 0.08, st.h, (st.t ?? st.r * 2) + 0.08);
      kiste.material.color.set(ort.passt ? '#6fbf4a' : '#d5452c');
      kanten.material.color.set(ort.passt ? '#3f8a24' : '#a02a16');
    },
  };
}
