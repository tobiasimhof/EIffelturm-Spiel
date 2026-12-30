// Zeigt den Spielstand in 3D. Liest ihn nur und ändert ihn nie.

import * as THREE from 'three';
import { KISTEN, PLATZ } from '../daten/werte.js';

export function baueWelt(leinwand) {
  const zeichner = new THREE.WebGLRenderer({ canvas: leinwand, antialias: true });
  zeichner.shadowMap.enabled = true;
  const szene = new THREE.Scene();
  szene.background = new THREE.Color('#a9cfe6');
  szene.fog = new THREE.Fog('#a9cfe6', 20, 60);
  const sonne = new THREE.DirectionalLight('#ffe9c4', 3);
  sonne.position.set(6, 12, 4); sonne.castShadow = true;
  Object.assign(sonne.shadow.camera, { left: -12, right: 12, top: 12, bottom: -12 });
  sonne.shadow.mapSize.set(2048, 2048); sonne.shadow.normalBias = 0.03;
  const boden = new THREE.Mesh(new THREE.PlaneGeometry(120, 120).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#7fa35c' }));
  const feld = new THREE.Mesh(new THREE.PlaneGeometry(PLATZ.halb * 2, PLATZ.halb * 2).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#c9b183' }));
  feld.position.y = 0.01;
  boden.receiveShadow = feld.receiveShadow = true;
  // Viele gleiche Dinge immer als InstancedMesh: ein Zeichenaufruf für alle zusammen
  const kisten = new THREE.InstancedMesh(new THREE.BoxGeometry(KISTEN.gross, KISTEN.gross, KISTEN.gross), new THREE.MeshStandardMaterial(), KISTEN.viele);
  kisten.castShadow = true; kisten.frustumCulled = false;
  szene.add(new THREE.HemisphereLight('#cfe2ff', '#b98f5e', 1.4), sonne, boden, feld, kisten);

  const m = new THREE.Matrix4(), normal = new THREE.Color('#a8713a'), hell = new THREE.Color('#ffb35c');
  return {
    zeichner,
    zeige(s, blick) {
      kisten.count = s.kisten.length;
      s.kisten.forEach((k, i) => { kisten.setMatrixAt(i, m.makeTranslation(k.x, KISTEN.gross / 2, k.z)); kisten.setColorAt(i, k === blick ? hell : normal); });
      kisten.instanceMatrix.needsUpdate = true;
      if (kisten.instanceColor) kisten.instanceColor.needsUpdate = true;
    },
    zeichne(kamera) { zeichner.render(szene, kamera); },
    groesse(b, h, schaerfe) { zeichner.setPixelRatio(schaerfe); zeichner.setSize(b, h, false); },
  };
}
