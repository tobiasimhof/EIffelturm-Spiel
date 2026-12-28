// Weiche Schatten: Je weiter weg das ist, was den Schatten wirft, desto breiter wird sein Rand. So wie bei der echten Sonne, die ja kein Punkt ist.
//
// Zuerst wird für jeden Bildpunkt gesucht, was ihm in der Nähe die Sonne nimmt und wie weit das weg ist. Daraus folgt, wie breit der Rand hier ist,
// und so weit im Umkreis wird dann nachgesehen, wie viel von der Sonne noch frei ist.
//
// Es gibt zwei Schattenkarten. Die feine liegt um die Figur (welt.js) und wird ständig neu gezeichnet. Die weite reicht über Turm, Seine und die Häuser
// ringsum. Darin ist nur, was stehen bleibt, deshalb wird sie nur neu gezeichnet, wenn etwas dazukommt.
// Abgeschaltet ist es wie früher: eine Karte, überall derselbe Rand.

import * as THREE from 'three';
import { TURM_MITTE } from '../daten/baustelle.js';

const BREIT = 0.024; // So breit wird der Rand je Einheit Abstand. Bei der echten Sonne wären es 0,009, dann sähe man es kaum
export const NAH = { links: -17, rechts: 17, oben: 24, unten: -14, von: -70, bis: 75 }; // die feine Karte, von der Figur aus
const WEIT = { b: 124, h: 104, weg: 210, tief: 430 }; // die weite: halbe Breite und Höhe, so weit ist sie weg, so tief reicht sie
const PAUSE = 2.5; // Sekunden: So lange wartet sie mindestens bis zum nächsten Mal

const zahl = (w) => w.toFixed(4), mass = (a, b, c) => `vec3(${zahl(a)}, ${zahl(b)}, ${zahl(c)})`;
const WEICH = `
  uniform highp sampler2D weiteKarte; uniform vec3 weitMal, weitPlus; uniform float weitDa;
  // Vier Bildpunkte, die nebeneinander liegen, teilen sich ihre Proben: So krisselt der Rand nicht
  float zuViert( float v ) {
    vec2 s = 0.5 - mod( floor( gl_FragCoord.xy ), 2.0 );
    v += s.x * dFdx( v );
    return v + s.y * dFdy( v );
  }
  float getShadow( sampler2D shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord ) {
    vec3 k = shadowCoord.xyz / shadowCoord.w, w = k * weitMal + weitPlus;
    float korn = fract( 52.9829189 * fract( dot( gl_FragCoord.xy, vec2( 0.06711056, 0.00583715 ) ) ) );
    float nah = k.z > 0.0 && k.z < 1.0 ? smoothstep( 0.004, 0.05, min( min( k.x, 1.0 - k.x ), min( k.y, 1.0 - k.y ) ) ) : 0.0;
    float weit = w.z > 0.0 && w.z < 1.0 ? weitDa * smoothstep( 0.0, 0.06, min( min( w.x, 1.0 - w.x ), min( w.y, 1.0 - w.y ) ) ) : 0.0;
    #ifdef EINE_KARTE
      bool fein = vFein > 0.5; // Eine Pflanze liegt ganz auf einer der beiden Karten (pflanzen.js), sonst wäre sie am Übergang gesprenkelt
    #else
      bool fein = nah > korn; // am Rand der feinen Karte geht es Punkt für Punkt in die weite über
    #endif
    // mass: so viele Einheiten ist die Karte breit, hoch und tief. punkt: ein Punkt darin, luft: So nah zählt nicht, groesster: Breiter wird der Rand nie
    vec3 mass = fein ? MASS_NAH : MASS_WEIT;
    float da = fein ? 1.0 : weit, punkt = fein ? 0.009 : 0.06, luft = fein ? 0.03 : 0.22, groesster = fein ? 0.8 : 1.4;
    if ( ! fein ) k = w;
    vec2 r = vec2( cos( korn * 6.2831853 ), sin( korn * 6.2831853 ) ), je = 1.0 / mass.xy;
    const mat2 WEITER = mat2( -0.7373688, 0.6754903, -0.6754903, -0.7373688 ); // der goldene Winkel: So verteilen sich die Proben gleichmäßig
    float summe = 0.0, n = 0.0, hell = 1.0;
    if ( da > 0.0 ) for ( int i = 0; i < 16; i ++ ) {
      float a = ( float( i ) + 0.5 ) / 16.0; a *= mix( a, 1.0, 0.5 ) * groesster;
      vec2 o = k.xy + r * a * je;
      float d = ( k.z - ( fein ? textureLod( shadowMap, o, 0.0 ).r : textureLod( weiteKarte, o, 0.0 ).r ) ) * mass.z;
      if ( d > luft + a * 2.0 && d * RAND + punkt * 1.5 > a ) { summe += d; n += 1.0; }
      r = WEITER * r;
    }
    // Hat nur einer von den vieren etwas gefunden, gilt es für alle. Manche Grafikkarten kennen vom vierten nur die Unterschiede zwischen den anderen
    vec2 fund = vec2( summe, n ), einer = fund + abs( dFdx( fund ) ) + abs( dFdy( fund ) ), alle = vec2( zuViert( summe ), zuViert( n ) );
    if ( da > 0.0 && einer.y > 0.01 ) {
      float breit = clamp( ( alle.y > 0.4 && alle.x > 0.0 ? alle.x / alle.y : einer.x / einer.y ) * RAND, punkt * 1.25, groesster );
      hell = 0.0;
      for ( int i = 0; i < 28; i ++ ) {
        float a = sqrt( ( float( i ) + 0.5 ) / 28.0 ) * breit;
        vec2 o = k.xy + r * a * je;
        hell += step( ( k.z - ( fein ? textureLod( shadowMap, o, 0.0 ).r : textureLod( weiteKarte, o, 0.0 ).r ) ) * mass.z, luft + a * 2.0 );
        r = WEITER * r;
      }
      hell /= 28.0;
    }
    return mix( 1.0, clamp( zuViert( hell ), 0.0, 1.0 ), da * shadowIntensity );
  }
`.replace('MASS_NAH', mass(NAH.rechts - NAH.links, NAH.oben - NAH.unten, NAH.bis - NAH.von)).replace('MASS_WEIT', mass(2 * WEIT.b, 2 * WEIT.h, WEIT.tief)).replaceAll('RAND', zahl(BREIT));
// three.js kennt drei Arten von Schatten. Die einfachste (BasicShadowMap) wird durch die weichen ersetzt, die gewöhnliche (PCFShadowMap) bleibt, wie sie ist
const alt = THREE.ShaderChunk.shadowmap_pars_fragment, ab = alt.lastIndexOf('float getShadow('), bis = alt.indexOf('#endif\n', alt.indexOf('return mix(', ab));
if (ab < 0 || bis < ab) throw new Error('Die Schatten von three.js haben sich geändert');
THREE.ShaderChunk.shadowmap_pars_fragment = alt.slice(0, ab) + WEICH + alt.slice(bis);

// Jedes Material braucht dafür die weite Karte. Wer ein eigenes onBeforeCompile hat, ruft das hier selbst auf
const leer = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1);
leer.needsUpdate = true;
const GETEILT = { weiteKarte: { value: leer }, weitMal: { value: new THREE.Vector3(1, 1, 1) }, weitPlus: { value: new THREE.Vector3() }, weitDa: { value: 0 } };
export const mitSchatten = (s) => { Object.assign(s.uniforms, GETEILT); };
THREE.Material.prototype.onBeforeCompile = mitSchatten;

// sonne: das Licht. von: der Vektor vom Boden zu ihr. wirft(): was auf der weiten Karte ist (Gruppen). Die erste davon hat Teile, die nur dann
// auch auf der feinen sind, wenn die weichen Schatten an sind (userData.nurWeich)
export function baueSchatten(zeichner, sonne, von, wirft) {
  const fein = Math.min(4096, zeichner.capabilities.maxTextureSize), flach = new THREE.MeshBasicMaterial({ colorWrite: false, side: THREE.BackSide });
  const kamera = new THREE.OrthographicCamera(-WEIT.b, WEIT.b, WEIT.h, -WEIT.h, 0, WEIT.tief), buehne = new THREE.Scene();
  kamera.position.set(TURM_MITTE.x, 0, TURM_MITTE.z).addScaledVector(von.clone().normalize(), WEIT.weg);
  kamera.lookAt(TURM_MITTE.x, 0, TURM_MITTE.z);
  kamera.updateMatrixWorld(true);
  buehne.overrideMaterial = flach; buehne.matrixWorldAutoUpdate = false;
  const inKarte = new THREE.Matrix4().makeTranslation(0.5, 0.5, 0.5).scale(new THREE.Vector3(0.5, 0.5, 0.5)).multiply(kamera.projectionMatrix).multiply(kamera.matrixWorldInverse);
  let karte = null, zuletzt = '', seit = -1e9, an = false, da = true;
  // Beide Karten schauen aus derselben Richtung. Von einer Stelle in der feinen zu der in der weiten kommt man deshalb mit Malnehmen und Zusammenzählen.
  // Gefragt wird danach erst beim Zeichnen: Dann steht fest, wo die feine gerade liegt
  const m = new THREE.Matrix4(), rechne = (o, von1) => { m.copy(sonne.shadow.matrix).invert().premultiply(inKarte); const e = m.elements; return o.set(e[von1[0]], e[von1[1]], e[von1[2]]); }, mal = new THREE.Vector3(), plus = new THREE.Vector3();
  Object.defineProperty(GETEILT.weitMal, 'value', { get: () => rechne(mal, [0, 5, 10]), set() {}, configurable: true });
  Object.defineProperty(GETEILT.weitPlus, 'value', { get: () => rechne(plus, [12, 13, 14]), set() {}, configurable: true });

  function zeichneWeit() {
    if (!karte) {
      karte = new THREE.WebGLRenderTarget(fein, fein, { depthTexture: new THREE.DepthTexture(fein, fein, THREE.UnsignedShortType) });
      GETEILT.weiteKarte.value = karte.depthTexture;
    }
    const versteckt = [];
    buehne.children = wirft();
    // Beim ersten Mal weiß noch niemand, wo er steht, und alles läge in der Mitte der Welt
    for (const g of buehne.children) g.updateMatrixWorld(true);
    for (const g of buehne.children) g.traverse((o) => { if (o.isMesh && o.visible && !(o.castShadow || o.userData.wirftWeit)) { o.visible = false; versteckt.push(o); } });
    const ziel = zeichner.getRenderTarget(), auto = zeichner.autoClear;
    zeichner.autoClear = true;
    zeichner.setRenderTarget(karte);
    zeichner.render(buehne, kamera);
    zeichner.setRenderTarget(ziel);
    zeichner.autoClear = auto;
    for (const o of versteckt) o.visible = true;
    buehne.children = [];
  }
  // Auch, was erst später gebaut wurde
  function neues() { wirft()[0].traverse((o) => { if (o.userData.nurWeich) o.castShadow = an && da; }); zuletzt = ''; }
  function stelle() {
    const c = sonne.shadow.camera, weich = an && da;
    zeichner.shadowMap.type = weich ? THREE.BasicShadowMap : THREE.PCFShadowMap;
    sonne.shadow.mapSize.setScalar(weich ? fein : 2048);
    Object.assign(c, { left: NAH.links, right: NAH.rechts, top: NAH.oben, bottom: NAH.unten, near: weich ? NAH.von : 1, far: NAH.bis });
    c.updateProjectionMatrix();
    neues();
    zeichner.shadowMap.needsUpdate = true;
    zuletzt = '';
    if (!weich && karte) { GETEILT.weiteKarte.value = leer; karte.depthTexture.dispose(); karte.dispose(); karte = null; }
    GETEILT.weitDa.value = weich ? 1 : 0;
  }
  stelle();
  return {
    neues,
    // Beide Karten und wie man von der Welt hineinkommt. null: Es gibt sie gerade nicht
    get karten() { return an && da && karte && sonne.shadow.map ? { nah: sonne.shadow.map.depthTexture, inNah: sonne.shadow.matrix, weit: karte.depthTexture, inWeit: inKarte } : null; },
    // Vor dem Bild. stand: Ändert sich dieser Text, steht etwas Neues da
    vorher(stand) {
      if (!an || !da || stand === zuletzt) return;
      const jetzt = performance.now();
      if (zuletzt && jetzt - seit < PAUSE * 1000) return;
      zuletzt = stand; seit = jetzt;
      zeichneWeit();
    },
    weich(w) { if (w !== an) { an = w; stelle(); } },
    schatten(w) { da = w; sonne.castShadow = w; stelle(); },
  };
}
