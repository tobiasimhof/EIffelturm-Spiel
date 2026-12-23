// Der Turm: Sockel, eingebaute Träger, der leuchtende Umriss des nächsten Teils

import * as THREE from 'three';
import { TURMTEILE, SOCKEL_ECKEN, SOCKEL_HOEHE } from '../daten/turm.js';
import { STATIONEN } from '../daten/baustelle.js';
import { kasten, modell, stoffEisen } from './formen.js';
import { teilLage } from './traeger.js';

export function baueTurm(traegerGeo) {
  const gruppe = new THREE.Group(), st = STATIONEN.turm;
  const steine = [{ g: kasten(3.2, 0.1, 3.2), f: '#bfae90', p: [st.x, 0.05, st.z] }];
  for (const [x, , z] of SOCKEL_ECKEN) {
    steine.push({ g: kasten(0.78, SOCKEL_HOEHE - 0.12, 0.78), f: '#d8cbb3', p: [x, (SOCKEL_HOEHE - 0.12) / 2, z] });
    steine.push({ g: kasten(0.6, 0.14, 0.6), f: '#e8dec9', p: [x, SOCKEL_HOEHE - 0.07, z] });
  }
  gruppe.add(modell(steine));

  const alle = new THREE.InstancedMesh(traegerGeo, stoffEisen, TURMTEILE.length);
  alle.castShadow = alle.receiveShadow = true;
  alle.frustumCulled = false;
  const m = new THREE.Matrix4();
  TURMTEILE.forEach((t, i) => alle.setMatrixAt(i, teilLage(t, m)));
  gruppe.add(alle);

  const umrissStoff = new THREE.MeshBasicMaterial({ color: '#ff9b2f', transparent: true, opacity: 0.5, depthWrite: false });
  const umriss = new THREE.Mesh(traegerGeo, umrissStoff);
  const inArbeit = new THREE.Mesh(traegerGeo, stoffEisen);
  inArbeit.castShadow = true;
  umriss.matrixAutoUpdate = inArbeit.matrixAutoUpdate = false;
  gruppe.add(umriss, inArbeit);
  let zeit = 0;
  const neben = new THREE.Vector3();
  return {
    gruppe,
    // Wo gerade genietet wird
    stelle(nr) {
      const t = TURMTEILE[Math.min(nr, TURMTEILE.length - 1)];
      return new THREE.Vector3(...t.von).lerp(neben.set(...t.bis), 0.5);
    },
    zeige(s, dt) {
      zeit += dt;
      alle.count = s.platziert;
      const teil = TURMTEILE[s.platziert];
      umriss.visible = !!teil;
      const w = s.arbeit?.id === 'platzieren' ? s.arbeit.fortschritt : 0;
      inArbeit.visible = !!teil && w > 0;
      if (!teil) return;
      const dran = s.hand?.art === 'traeger';
      umrissStoff.opacity = (dran ? 0.55 : 0.28) + Math.sin(zeit * 4) * (dran ? 0.2 : 0.08);
      teilLage(teil, umriss.matrix, 1.12);
      umriss.matrixWorldNeedsUpdate = true;
      if (w > 0) {
        // Der Träger rutscht erst an seine Stelle, dann wird genietet
        teilLage(teil, inArbeit.matrix);
        const rest = Math.max(0, 1 - w * 4);
        inArbeit.matrix.elements[12] += rest * 0.5; inArbeit.matrix.elements[14] += rest * 0.9; inArbeit.matrix.elements[13] += rest * 0.15;
        inArbeit.matrixWorldNeedsUpdate = true;
      }
    },
  };
}
