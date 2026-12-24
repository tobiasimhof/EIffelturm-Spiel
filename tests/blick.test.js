// Zielen in der Ich-Perspektive: Was meint man, wenn man irgendwohin schaut?

import test from 'node:test';
import assert from 'node:assert/strict';
import { FIGUR } from '../src/daten/werte.js';
import { alleHindernisse, alleStationen } from '../src/regeln/bauen.js';
import { bodenpunkt, daneben, imBlick, trifft } from '../src/regeln/blick.js';
import { bewege } from '../src/regeln/bewegung.js';
import { aktionAn, neuesSpiel, stationHier } from '../src/regeln/spiel.js';

// Blick von der Figur zu einem Punkt in der Welt
function zu(figur, x, y, z) {
  const v = [x - figur.x, y - FIGUR.auge, z - figur.z], l = Math.hypot(...v);
  return { x: figur.x, y: FIGUR.auge, z: figur.z, rx: v[0] / l, ry: v[1] / l, rz: v[2] / l };
}

test('Blick: treffen, knapp vorbei und Rücken zugedreht', () => {
  const auge = { x: 0, z: 0 }, kiste = { x: 0, z: -2, b: 1, t: 1, h: 1 };
  assert.ok(Math.abs(trifft(zu(auge, 0, FIGUR.auge, -2), kiste) - 1.5) < 1e-9);
  assert.equal(trifft(zu(auge, 2, FIGUR.auge, -2), kiste), Infinity);
  assert.equal(trifft(zu(auge, 0, FIGUR.auge, 2), kiste), Infinity, 'hinter einem zählt nicht');
  assert.equal(daneben(zu(auge, 0.3, 0.5, -2), kiste), 0);
  const knapp = daneben(zu(auge, 1, FIGUR.auge, -1.5), kiste);
  assert.ok(Math.abs(knapp - (Math.atan2(1, 1.5) - Math.atan2(0.5, 1.5))) < 0.02, `${knapp}`);
  assert.ok(daneben(zu(auge, 0, FIGUR.auge, 2), kiste) > 2);
});

test('bedient wird die Station, auf die man schaut, auch wenn eine andere näher ist', () => {
  const s = neuesSpiel(), form = s.bauten[0], ofen = alleStationen(s).find((x) => x.art === 'ofen');
  Object.assign(s.figur, { x: -1.9, z: -0.7 });
  Object.assign(form, { zustand: 'fertig' });
  Object.assign(s.ofen, { erz: 1, kohle: 1 });
  assert.equal(stationHier(s, zu(s.figur, ofen.x, 0.8, ofen.z)).art, 'ofen');
  assert.equal(stationHier(s, zu(s.figur, form.x, 0.1, form.z)).art, 'form');
  assert.equal(stationHier(s, zu(s.figur, 4, 0.8, 5)), null, 'wer wegschaut, bedient nichts');
  // Nur ungefähr hingeschaut: Es zählt, wo man etwas tun kann
  Object.assign(form, { zustand: 'leer' });
  const mitte = zu(s.figur, -2.05, 0.75, -2.4);
  assert.ok(imBlick(s.figur, alleStationen(s), mitte).length >= 1);
  assert.equal(stationHier(s, mitte).art, 'ofen');
});

test('an jeder Station genügt es, davorzustehen und sie anzusehen', () => {
  const s = neuesSpiel();
  Object.assign(s, { warBeimHaendler: true });
  for (const st of alleStationen(s)) for (let w = 0; w < 16; w++) {
    // Von allen Seiten herangehen, bis es nicht weitergeht
    const f = { x: st.x + Math.cos((w * Math.PI) / 8) * 1.9, z: st.z + Math.sin((w * Math.PI) / 8) * 1.9 };
    if (alleHindernisse(s).some((o) => Math.hypot(o.x - f.x, o.z - f.z) < 1.6 && o !== st && o.schluessel !== st.schluessel)) continue;
    s.figur = f;
    for (let i = 0; i < 60; i++) bewege(f, st.x - f.x, st.z - f.z, 0.03, alleHindernisse(s));
    // Leicht nach unten, so wie man einfach geradeaus läuft
    const l = Math.hypot(st.x - f.x, st.z - f.z), geradeaus = zu(f, f.x + (st.x - f.x) / l, FIGUR.auge - 0.14, f.z + (st.z - f.z) / l);
    assert.equal(stationHier(s, geradeaus)?.schluessel, st.schluessel, `${st.name} aus Richtung ${w}`);
  }
  s.hand = { art: 'erz', menge: 1 };
  Object.assign(s.figur, { x: -3.4, z: -0.3 });
  assert.ok(aktionAn(s, stationHier(s, zu(s.figur, -3.4, 0.75, -1.4))));
});

test('Bodenpunkt: wohin man schaut, höchstens so weit wie erlaubt und nie durch etwas hindurch', () => {
  const f = { x: 0, z: 0 };
  const [x, z] = bodenpunkt(zu(f, 1, 0, -2), 9);
  assert.ok(Math.hypot(x - 1, z + 2) < 1e-9);
  assert.ok(Math.abs(Math.hypot(...bodenpunkt(zu(f, 0, 3, -2), 3.4)) - 3.4) < 1e-6, 'Blick nach oben: so weit es geht');
  const vor = bodenpunkt(zu(f, 0, 0, -6), 9, [{ x: 0, z: -3, b: 2, t: 1, h: 2 }]);
  assert.ok(vor[1] > -2.5 && vor[1] < -2.2, `bleibt vor der Kiste (${vor})`);
});
