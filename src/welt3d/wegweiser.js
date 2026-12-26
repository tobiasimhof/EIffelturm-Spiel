// Pfeile am Boden mit kleinen Schildern: wo etwas hineingeht (grün) und wo es herauskommt (orange).
// Dazu Schilder an Bändern, denen noch etwas fehlt, und Holztafeln vor den Eingängen, die immer da liegen.

import * as THREE from 'three';
import { anschluesse, tafeln } from '../regeln/anschluss.js';
import { kranHinweise } from '../regeln/kran.js';
import { bodenHier, bodenHoehe } from '../regeln/oben.js';
import { bandHinweise } from '../regeln/transport.js';
import { kasten, modell } from './formen.js';

const FARBE = { rein: '#5cb338', raus: '#f08a24', fehlt: '#d5452c' };

function pfeilForm() {
  const f = new THREE.Shape();
  for (const [i, [x, y]] of [[-0.1, -0.3], [0.1, -0.3], [0.1, 0.02], [0.24, 0.02], [0, 0.3], [-0.24, 0.02], [-0.1, 0.02]].entries()) f[i ? 'lineTo' : 'moveTo'](x, y);
  return new THREE.ShapeGeometry(f).rotateX(-Math.PI / 2); // liegt am Boden und zeigt nach hinten (-z)
}

// Papierschild mit Text, dreht sich immer zur Kamera. Die Bilder werden wiederverwendet
const bilder = new Map();
function schildBild(text, farbe) {
  const id = `${farbe}|${text}`;
  if (bilder.has(id)) return bilder.get(id);
  const b = document.createElement('canvas'), c = b.getContext('2d'), schrift = '600 44px "Zilla Slab", Rockwell, Georgia, serif';
  c.font = schrift;
  b.width = Math.ceil(c.measureText(text).width) + 56; b.height = 84;
  c.font = schrift; c.textBaseline = 'middle'; c.textAlign = 'center';
  c.fillStyle = '#43352e'; c.beginPath(); c.roundRect(0, 0, b.width, b.height, 18); c.fill();
  c.fillStyle = '#f7ecd8'; c.beginPath(); c.roundRect(5, 5, b.width - 10, b.height - 10, 14); c.fill();
  c.fillStyle = farbe; c.beginPath(); c.roundRect(5, b.height - 17, b.width - 10, 12, [0, 0, 14, 14]); c.fill();
  c.fillStyle = '#33261f'; c.fillText(text, b.width / 2, b.height / 2 - 4);
  const t = new THREE.CanvasTexture(b);
  t.colorSpace = THREE.SRGBColorSpace;
  const e = { t, seite: b.width / b.height };
  bilder.set(id, e);
  return e;
}

export function baueWegweiser() {
  const gruppe = new THREE.Group(), form = pfeilForm(), liste = [];
  const stoff = Object.fromEntries(Object.entries(FARBE).map(([art, color]) => [art, new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.92, depthWrite: false, fog: false })]));
  const rand = new THREE.MeshBasicMaterial({ color: '#fff6e0', transparent: true, opacity: 0.9, depthWrite: false, fog: false });
  function neu() {
    const g = new THREE.Group(), dreht = new THREE.Group(), p = new THREE.Mesh(form, stoff.rein), r = new THREE.Mesh(form, rand);
    r.scale.set(1.28, 1, 1.2); r.position.y = -0.004;
    r.renderOrder = 1; p.renderOrder = 2;
    dreht.add(r, p);
    const schild = new THREE.Sprite(new THREE.SpriteMaterial({ transparent: true, depthWrite: false, fog: false }));
    schild.renderOrder = 3;
    g.add(dreht, schild);
    gruppe.add(g);
    return { g, dreht, p, schild };
  }
  // Tafeln: ein Brett mit aufgemaltem Pfeil, grün hinein und orange heraus
  const brett = modell([{ g: kasten(0.44, 0.025, 0.46), f: '#a9764c', p: [0, 0.03, 0] }, ...[-0.2, 0.2].map((z) => ({ g: kasten(0.4, 0.02, 0.05), f: '#8a5d3b', p: [0, 0.012, z] }))]);
  const gemalt = Object.fromEntries(['rein', 'raus'].map((art) => [art, new THREE.MeshLambertMaterial({ color: FARBE[art], polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })]));
  const bretter = [];
  function legeTafeln(liste) {
    while (bretter.length < liste.length) {
      const g = new THREE.Group(), p = new THREE.Mesh(form, gemalt.rein);
      p.scale.setScalar(0.68); p.position.y = 0.044; p.receiveShadow = true;
      g.add(brett.clone(), p); g.userData.p = p;
      bretter.push(g); gruppe.add(g);
    }
    bretter.forEach((g, i) => {
      const t = liste[i];
      g.visible = !!t;
      if (!t) return;
      g.position.set(t.x, 0, t.z); g.rotation.y = Math.atan2(-t.dx, -t.dz);
      g.userData.p.material = gemalt[t.rein ? 'rein' : 'raus'];
    });
  }
  let id = '', zeit = 0, zeigt = [], stand = null;
  return {
    gruppe,
    // ort: wohin man gerade etwas stellt
    zeige(s, dt, kamera, ort) {
      zeit += dt;
      const jetzt = `${s.umbau}|${(s.bandbau && bodenHier(s)) ?? ''}|${s.bandbau?.von ?? !!s.bandbau}|${s.bandbau?.rinne}|${s.bau?.baute.id ?? ''}|${s.bau && ort && (s.bau.baute.anlage || s.bau.baute.art === 'sammel') ? `${ort.x},${ort.z},${s.bau.dreh}` : ''}|${s.bauten.length}|${s.gekauft.length}|${s.platziert}`;
      if (jetzt !== id || stand !== s) {
        id = jetzt; stand = s;
        zeigt = [...anschluesse(s, ort), ...[...bandHinweise(s), ...kranHinweise(s)].map((h) => ({ ...h, fehlt: true }))];
        legeTafeln(tafeln(s));
        while (liste.length < zeigt.length) liste.push(neu());
        liste.forEach((o, i) => {
          const a = zeigt[i];
          o.g.visible = !!a;
          if (!a) return;
          const art = a.fehlt ? 'fehlt' : a.rein ? 'rein' : 'raus', b = schildBild(a.text, FARBE[art]);
          o.g.position.set(a.x, a.y ?? 0, a.z);
          o.dreht.visible = !a.fehlt;
          if (!a.fehlt) o.dreht.rotation.y = Math.atan2(-a.dx, -a.dz);
          o.p.material = stoff[art];
          o.schild.material.depthTest = !a.y && !a.vorn; // vor dem Mast des Krans und vor der Ofenwand
          o.schild.material.map = b.t; o.schild.material.needsUpdate = true;
          o.schild.userData.seite = b.seite;
        });
      }
      // Die Pfeile wandern leicht in ihre Richtung. Schilder bleiben aus jeder Entfernung lesbar, ohne riesig zu werden
      const schub = (Math.sin(zeit * 4) + 1) * 0.05 - 0.05;
      zeigt.forEach((a, i) => {
        if (a.boden) liste[i].g.position.y = bodenHoehe(s, a.boden); // fährt mit der Hebebühne mit
        const y = a.boden ? bodenHoehe(s, a.boden) : a.y;
        const o = liste[i], weit = Math.hypot(a.x - kamera.position.x, y || kamera.position.y > 6 ? (y ?? 0) - kamera.position.y : 0, a.z - kamera.position.z), h = 0.052 * Math.min(9, Math.max(1.6, weit));
        if (!a.fehlt) o.dreht.position.set(a.dx * schub, 0.135, a.dz * schub);
        o.schild.position.set(0, (a.fehlt ? 0.42 : 0.34) + h / 2, 0);
        o.schild.scale.set(h * o.schild.userData.seite, h, 1);
        o.schild.visible = !!a.text && weit < (a.fehlt ? 7 : 12);
      });
    },
  };
}
