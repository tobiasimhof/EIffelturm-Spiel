// Spiegelung in der Seine: Die Welt wird dafür noch einmal gezeichnet, von unter dem Wasser aus gesehen, halb so groß und nur mit dem, was man darin erkennt.
//
// Vom Turm aus spiegeln sich das andere Ufer mit seinen Bäumen, die Brücken, die Freiheitsstatue und der Himmel. Den Turm selbst sähe man nur vom
// anderen Ufer aus darin, deshalb ist er auch nur dann dabei. Ist die Seine nicht im Blick, kostet das alles nichts.

import * as THREE from 'three';
import { UFER } from '../daten/baustelle.js';
import { FLUSS } from './wasser.js';

const HOCH = 0.02; // Höhe des Wassers
const AB = 1.15; // Vom Boden aus verdeckt die Ufermauer das Wasser

// Liegt das ganz auf unserer Seite des Flusses? Dann kann es sich nicht spiegeln. Was hier steht, bewegt sich nie zur Seite
const kiste = new THREE.Box3();
function diesseits(o) {
  o.updateWorldMatrix(true, false); // beim ersten Bild steht noch nicht fest, wo es ist
  if (o.isInstancedMesh) { if (!o.boundingBox) o.computeBoundingBox(); kiste.copy(o.boundingBox); } else { if (!o.geometry.boundingBox) o.geometry.computeBoundingBox(); kiste.copy(o.geometry.boundingBox); }
  return kiste.applyMatrix4(o.matrixWorld).min.z > UFER + 6;
}
// immer(), nurDrueben(): was sich spiegelt (Gruppen), das zweite nur, wenn man selbst auf der anderen Seite steht
export function baueSpiegel(zeichner, szene, wasser, immer, nurDrueben) {
  const bild = new THREE.WebGLRenderTarget(16, 16, { type: THREE.HalfFloatType }), unten = new THREE.PerspectiveCamera(), blickfeld = new THREE.Frustum(), m = new THREE.Matrix4();
  const weit = new THREE.Vector3(), hoch = new THREE.Vector3(), g = new THREE.Vector2(), ebene = new THREE.Plane(), schnitt = new THREE.Vector4(), q = new THREE.Vector4(), stueck = new THREE.Box3();
  let an = false;
  // Ist ein Stück vom Fluss im Bild? Er ist sehr lang, deshalb in Stücken
  function imBlick(kamera) {
    if (kamera.position.y < AB) return false;
    blickfeld.setFromProjectionMatrix(m.multiplyMatrices(kamera.projectionMatrix, kamera.matrixWorldInverse));
    for (let x = -620; x < 620; x += 40) { stueck.min.set(x, HOCH, UFER - 6.5); stueck.max.set(x + 40, HOCH, UFER + 6.5); if (blickfeld.intersectsBox(stueck)) return true; }
    return false;
  }
  return {
    an(w) { an = w; if (!w) { bild.setSize(16, 16); FLUSS.da.value = 0; } },
    // Vor dem eigentlichen Bild
    zeichne(kamera) {
      FLUSS.da.value = 0;
      kamera.updateMatrixWorld();
      if (!an || !imBlick(kamera)) return;
      zeichner.getDrawingBufferSize(g);
      const b = Math.max(16, g.x >> 1), h = Math.max(16, g.y >> 1);
      if (bild.width !== b || bild.height !== h) bild.setSize(b, h);
      // Die Kamera wandert unter das Wasser und schaut von dort nach oben
      const spiegle = (v) => { v.y = 2 * HOCH - v.y; return v; };
      weit.set(0, 0, -1).applyQuaternion(kamera.quaternion).add(kamera.position); hoch.set(0, 1, 0).applyQuaternion(kamera.quaternion);
      spiegle(unten.position.copy(kamera.position));
      unten.up.set(hoch.x, -hoch.y, hoch.z);
      unten.lookAt(spiegle(weit));
      unten.near = kamera.near; unten.far = kamera.far;
      unten.updateMatrixWorld(); unten.projectionMatrix.copy(kamera.projectionMatrix);
      FLUSS.lage.value.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(unten.projectionMatrix).multiply(unten.matrixWorldInverse);
      // Was unter dem Wasser liegt, wird genau an seiner Oberfläche abgeschnitten (nach Eric Lengyel, wie im Reflector von three.js)
      ebene.setComponents(0, 1, 0, -HOCH).applyMatrix4(unten.matrixWorldInverse);
      schnitt.set(ebene.normal.x, ebene.normal.y, ebene.normal.z, ebene.constant);
      const e = unten.projectionMatrix.elements;
      q.set((Math.sign(schnitt.x) + e[8]) / e[0], (Math.sign(schnitt.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]);
      schnitt.multiplyScalar(2 / schnitt.dot(q));
      e[2] = schnitt.x; e[6] = schnitt.y; e[10] = schnitt.z + 1 - 0.003; e[14] = schnitt.w;
      unten.projectionMatrixInverse.copy(unten.projectionMatrix).invert();

      const drueben = kamera.position.z < UFER, mit = new Set([...immer(), ...(drueben ? nurDrueben() : [])]), weg = [], verstecke = (o) => { o.visible = false; weg.push(o); };
      for (const o of [...szene.children, wasser]) if (o.visible && !o.isLight && !mit.has(o)) verstecke(o);
      // Wer vom Turm aus schaut, sieht im Wasser nur, was dahinter liegt. Die Stadt weiter hinten verdecken die ersten Häuser
      if (!drueben) for (const g of immer()) g.traverseVisible((o) => { if (o.name === 'ring-1' || o.name === 'ring-2' || (o.isMesh && (o.userData.diesseits ??= diesseits(o)))) weg.push(o); });
      for (const o of weg) o.visible = false;
      const ziel = zeichner.getRenderTarget();
      zeichner.setRenderTarget(bild);
      zeichner.render(szene, unten);
      zeichner.setRenderTarget(ziel);
      for (const o of weg) o.visible = true;
      FLUSS.bild.value = bild.texture; FLUSS.da.value = 1;
    },
  };
}
