// Baut die ganze 3D-Welt auf und zeigt darin den Spielstand

import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { STATIONEN, gedreht } from '../daten/baustelle.js';
import { lohntBesuch } from '../regeln/spiel.js';
import { anlage } from '../regeln/anlagen.js';
import { abstandZu } from '../regeln/bewegung.js';
import { arbeiterNr, ortVon } from '../regeln/arbeiter.js';
import { alleOffen, zweiterOffen } from '../regeln/turmbau.js';
import { baueLeuchten } from './leuchten.js';
import { baueUmgebung, DUNST, SONNE_VON } from './umgebung.js';
import { dunstBis } from './paris.js';
import { baueAnlagen } from './anlagen.js';
import { baueStationen, FARBE_ERZ, FARBE_KOHLE } from './stationen.js';
import { baueBauten, weltBalken } from './bauten.js';
import { baueHaendler } from './haendler.js';
import { baueArbeiter, baueSchule } from './arbeiter.js';
import { baueLoeschwagen } from './loeschwagen.js';
import { baueTrainingspark } from './park.js';
import { bodenHier, bodenHoehe } from '../regeln/oben.js';
import { baueBaender } from './baender.js';
import { baueWegweiser } from './wegweiser.js';
import { baueWaren, trageDinge } from './dinge.js';
import { baueTurm } from './turm.js';
import { baueGeruest } from './geruest.js';
import { baueAufzug } from './aufzug.js';
import { baueSpitze } from './spitze.js';
import { baueNamen } from './namen.js';
import { baueFilm } from './film.js';
import { baueFernrohre, baueFunde, schaueHindurch } from './funde.js';
import { baueFigur } from './figur.js';
import { baueHaende } from './haende.js';
import { baueEffekte } from './effekte.js';
import { traegerForm } from './traeger.js';
import { baueSchatten, NAH } from './schatten.js';
import { stelleFein, stelleGlut } from './stoffe.js';
import { baueStrahlen } from './strahlen.js';
import { baueSpiegel } from './spiegel.js';
import { rolle, kasten, stoffEisen, verschmelze } from './formen.js';

// Alle Modelle von Kenney, die das Spiel lädt (siehe assets/README.md)
export const MODELLE = {
  fence_planks: 'nature-kit/fence_planks',
  log_stack: 'nature-kit/log_stack',
};

export async function baueWelt(leinwand, { fortschritt = () => {}, gelandet = () => {} } = {}) {
  const lader = new GLTFLoader(), geladen = {};
  let n = 0;
  await Promise.all(Object.entries(MODELLE).map(async ([name, pfad]) => {
    geladen[name] = await lader.loadAsync(`assets/modelle/${pfad}.glb`);
    fortschritt(++n / Object.keys(MODELLE).length);
  }));
  // Die Schilder werden mit dieser Schrift gemalt
  await document.fonts?.load('700 72px "Zilla Slab"').catch(() => {});
  const szenen = Object.fromEntries(Object.entries(geladen).map(([k, g]) => [k, g.scene]));

  const zeichner = new THREE.WebGLRenderer({ canvas: leinwand, antialias: true, powerPreference: 'high-performance' });
  zeichner.shadowMap.enabled = true;
  zeichner.shadowMap.autoUpdate = false; // siehe zeichne
  zeichner.info.autoReset = false; // zählt Welt und Hände zusammen
  const szene = new THREE.Scene();
  szene.fog = new THREE.Fog(DUNST, 70, dunstBis(0));
  const umlicht = new THREE.HemisphereLight('#cfe2ff', '#b98f5e', 1.35);
  szene.add(umlicht);
  const sonne = new THREE.DirectionalLight('#ffe3b4', 3.4);
  const sonneVon = SONNE_VON, sonneAuf = new THREE.Vector3(0.6, 0, -5); // Richtung, und die Mitte der Schatten
  sonne.target.position.copy(sonneAuf);
  sonne.position.copy(sonneAuf).add(sonneVon);
  sonne.castShadow = true;
  sonne.shadow.bias = -0.0006;
  sonne.shadow.normalBias = 0.03;
  szene.add(sonne, sonne.target);
  // Ist der zweite Bauplatz offen, wandern die Schatten mit. Immer um ganze Bildpunkte, sonst flimmern ihre Ränder
  const quer = new THREE.Vector3().crossVectors(sonneVon, new THREE.Vector3(0, 1, 0)).normalize(), hochkant = new THREE.Vector3().crossVectors(quer, sonneVon).normalize();
  const punktB = (NAH.rechts - NAH.links) / 2048, punktH = (NAH.oben - NAH.unten) / 2048;
  function schattenBei(s) {
    const w = zweiterOffen(s) ? THREE.MathUtils.clamp((s.figur.x - 8) / 21, 0, 1) : 0, h = alleOffen(s) ? THREE.MathUtils.clamp((-14 - s.figur.z) / 22, 0, 1) : 0, z = sonne.target.position.copy(sonneAuf);
    // Über der ersten Etage auch nach oben
    const hoch = Math.max(0, s.figur.y - 18);
    if (w || h || hoch) {
      z.x += w * 36; z.z -= h * 30; z.y += hoch;
      const a = z.dot(quer) - sonneAuf.dot(quer), b = z.dot(hochkant) - sonneAuf.dot(hochkant);
      z.addScaledVector(quer, Math.round(a / punktB) * punktB - a).addScaledVector(hochkant, Math.round(b / punktH) * punktH - b);
    }
    sonne.position.copy(z).add(sonneVon);
  }

  const traegerGeo = traegerForm();
  const umgebung = baueUmgebung(szene, szenen);
  const stationen = baueStationen(traegerGeo);
  const waren = baueWaren(traegerGeo);
  const baender = baueBaender(waren), baenderOben = { etage: baueBaender(waren, 'etage'), buehne: baueBaender(waren, 'buehne') }, wegweiser = baueWegweiser();
  const haendler = baueHaendler();
  const schule = baueSchule(), arbeiter = baueArbeiter(traegerGeo, stoffEisen);
  const loeschwagen = baueLoeschwagen();
  const park = baueTrainingspark();
  const turm = baueTurm(traegerGeo), geruest = baueGeruest(), aufzug = baueAufzug(waren.traeger.stoff), spitze = baueSpitze(), namen = baueNamen(), fernrohre = baueFernrohre(), funde = baueFunde(umgebung.gruppe.getObjectByName('fackel'));
  const gruppen = { ...Object.fromEntries(['erz', 'kohle', 'ofen', 'walzwerk'].map((id) => [id, stationen[id].gruppe])), ...haendler.staende, ...park.gruppen, schule: schule.gruppe };
  const anlagen = baueAnlagen(gruppen), bauten = baueBauten(waren, gruppen, traegerGeo);
  const figur = baueFigur(trageDinge(traegerGeo));
  const haende = baueHaende(traegerGeo);
  const licht = new THREE.DirectionalLight(sonne.color, sonne.intensity);
  licht.position.copy(sonne.position).sub(sonne.target.position);
  haende.licht(new THREE.HemisphereLight('#cfe2ff', '#b98f5e', 1.6), licht);
  const effekte = baueEffekte(SONNE_VON);
  const ofenBalken = weltBalken();
  szene.add(stationen.gruppe, anlagen.gruppe, bauten.gruppe, baender.gruppe, baenderOben.etage.gruppe, baenderOben.buehne.gruppe, wegweiser.gruppe, haendler.gruppe, park.gruppe, schule.gruppe, arbeiter.gruppe, loeschwagen.gruppe, turm.gruppe, geruest.gruppe, aufzug.gruppe, spitze.gruppe, namen.gruppe, fernrohre.gruppe, funde.gruppe, figur.gruppe, figur.boden, effekte.gruppe, ofenBalken.gruppe);

  // Pfeil über dem nächsten Ziel
  const pfeil = new THREE.Mesh(verschmelze([
    { g: rolle(0.17, 0.26, 4, 0), p: [0, 0.13, 0], r: [Math.PI, 0, 0] },
    { g: kasten(0.12, 0.22, 0.12), p: [0, 0.36, 0], r: [0, Math.PI / 4, 0] },
  ]), new THREE.MeshBasicMaterial({ color: '#ff8a1f' }));
  szene.add(pfeil);

  const FARBEN = Object.fromEntries([['erz', FARBE_ERZ], ['kohle', FARBE_KOHLE]].map(([k, f]) => [k, f.map((c) => new THREE.Color(c))]));
  const HEU = ['#e0bd5c', '#ecca70', '#c99f42'].map((f) => new THREE.Color(f));
  let zeit = 0, funkenZeit = 0, mitHaenden = false, richtung = [0, 0]; // richtung: vom Haufen zur Figur
  const geraet = (uebt) => Object.keys(STATIONEN).find((id) => STATIONEN[id].uebt === uebt);
  const punkt = new THREE.Vector3(), ziel2 = new THREE.Vector3();
  let stand = null;
  // Wo ein Ofen oder Walzwerk glüht, auch ein gekauftes. st: Station oder Eintrag aus werke()
  const modellVon = (st) => (st.baute && bauten.modell(st.baute)) || stationen[st.art];
  const arbeiterAnOrt = (id) => { const a = stand && arbeiterNr(stand, id); return a ? ortVon(stand, a) : null; };
  // Wo trifft der Blick den Haufen? Der ist ungefähr eine halbe Kugel. Schaut man vorbei: vorn in die Mitte
  function treffer(st, b, e) {
    const y = st.r / st.h, px = b.x - st.x, py = b.y * y, pz = b.z - st.z, dy = b.ry * y;
    const a2 = b.rx ** 2 + dy ** 2 + b.rz ** 2, h = px * b.rx + py * dy + pz * b.rz, d = h * h - a2 * (px * px + py * py + pz * pz - (st.r * 0.96) ** 2);
    const t = d > 0 ? (-h - Math.sqrt(d)) / a2 : -1;
    if (t > 0 && b.y + b.ry * t > 0.05) return punkt.set(b.x + b.rx * t, b.y + b.ry * t, b.z + b.rz * t);
    const l = Math.hypot(e.x - st.x, e.z - st.z) || 1;
    return punkt.set(st.x + ((e.x - st.x) / l) * st.r * 0.72, 0.42, st.z + ((e.z - st.z) / l) * st.r * 0.72);
  }
  // Auf der weiten Karte ist nur, was stehen bleibt
  const schatten = baueSchatten(zeichner, sonne, sonneVon, () => [umgebung.gruppe, turm.gruppe, geruest.gruppe, aufzug.gruppe, spitze.gruppe, stationen.gruppe, anlagen.gruppe, haendler.gruppe, park.gruppe, schule.gruppe]);
  let bilder = 0, schattenSeit = -1e9, leuchtet = false, strahlt = false;
  const spiegel = baueSpiegel(zeichner, szene, umgebung.wasser, () => [umgebung.gruppe, umgebung.himmel], () => [turm.gruppe, geruest.gruppe, aufzug.gruppe, spitze.gruppe]);
  const leuchten = baueLeuchten(zeichner), strahlen = baueStrahlen(sonneVon);
  // Anfang und Ende (film.js). Gebaut wird das alles erst, wenn ein Film läuft
  let film = null, dicht = true;
  const holeFilm = () => { if (!film) { film = baueFilm({ szene, himmel: umgebung.himmel, sonne, licht: umlicht, spitze, laub: () => dicht, schattenAuf(x, y, z) { sonne.target.position.set(x, y, z); sonne.position.copy(sonne.target.position).add(sonneVon); } }); szene.add(film.buehne); } return film; };
  // Erst die Welt, dann die Hände darüber
  const maleWelt = (kamera) => zeichner.render(szene, kamera);
  function maleHaende() {
    if (!mitHaenden) return;
    zeichner.autoClear = false;
    zeichner.clearDepth();
    zeichner.render(haende.szene, haende.kamera);
    zeichner.autoClear = true;
  }
  return {
    szene, zeichner,
    // Die Schatten neu zu berechnen kostet fast so viel wie das Bild selbst:
    // höchstens bei jedem zweiten Bild und höchstens vierzigmal in der Sekunde. Dazwischen bleiben sie stehen
    zeichne(kamera) {
      if (stand && !film?.reist) schatten.vorher(`${stand.platziert}|${stand.umbau}|${stand.bauten.length}|${stand.aufzug.buehne}|${umgebung.zaun}`);
      zeichner.info.reset();
      spiegel.zeichne(kamera); // noch bevor die Schatten neu gezeichnet werden: Hier fehlt vieles, was welche wirft
      const jetzt = performance.now();
      if (++bilder >= 2 && jetzt - schattenSeit > 24) { bilder = 0; schattenSeit = jetzt; zeichner.shadowMap.needsUpdate = true; }
      if (!leuchtet) { maleWelt(kamera); maleHaende(); return; }
      leuchten.zeichne(() => maleWelt(kamera), maleHaende, strahlt && ((ziel, fuelle) => { const k = schatten.karten; if (k) strahlen.zeichne(ziel, kamera, k, fuelle); }));
    },
    get feiert() { return turm.leuchtet; },
    // So hoch steht man hier: Am Boden läuft man auch über Bänder
    hoehe(s) {
      const { x, y, z } = s.figur, boden = y < 0.05 ? null : bodenHier(s);
      return y + (y < 0.05 ? baender.hoehe(s, x, z) : boden && Math.abs(y - bodenHoehe(s, boden)) < 0.05 ? baenderOben[boden].hoehe(s, x, z) : 0);
    },
    schatten: schatten.schatten,
    weich: schatten.weich,
    laub(an) { dicht = !!an; umgebung.laub(dicht); schatten.neues(); },
    fein: stelleFein,
    spiegel(an) { spiegel.an(!!an); },
    strahlen(an) { strahlt = !!an; if (!an) strahlen.raeumeAuf(); },
    leuchten(an) { leuchtet = an; stelleGlut(an); effekte.hell(an); if (!an) leuchten.raeumeAuf(); },
    // Ein Bild aus einem Film. s: der Spielstand, der dabei zu sehen ist. t: Sekunden seit Anfang des Bildes, dauer: so lang ist es, sichtfeld: aus dem Menü
    film(s, id, t, dauer, dt, kamera, sichtfeld) {
      const f = holeFilm();
      if (!f.buehne.visible || !stand) f.beginne();
      f.zeige(id, t, dauer, dt, kamera, sichtfeld);
      if (f.reist) { mitHaenden = false; return; }
      // Wie genau der Turm gezeichnet wird und wo die Schatten liegen, richtet sich nach der Kamera
      Object.assign(s.figur, { x: kamera.position.x, y: Math.max(0, kamera.position.y - 0.84), z: kamera.position.z });
      this.zeige(s, dt, { laeuft: false, arbeitet: false, ziel: null, ich: true, kamera, film: true, gang: { schwung: 0, takt: 0 } });
    },
    filmEnde() { film?.ende(); },
    // Durch ein Fernrohr. blick: { dreh, neig, feld }. bei: [x, y, z], dorthin schaut man ungefähr. Dort sind Schatten und Bäume dann fein
    fernrohr(s, dt, kamera, nr, blick, bei) {
      schaueHindurch(kamera, nr, blick);
      this.zeige(s, dt, { laeuft: false, arbeitet: false, ziel: null, ich: true, kamera, gang: { schwung: 0, takt: 0 }, rohr: { nr, bei } });
    },
    fundOrt: funde.wo,
    // Einmalige Effekte zu Ereignissen aus den Regeln. blick: wohin man schaut (siehe blick.js)
    ereignis(e, blick, kamera) {
      turm.ereignis(e, kamera);
      if (e.typ === 'pfeiler-fertig') for (const p of umgebung.zaunorte[e.pfeiler] ?? []) effekte.staubBei(p, 5);
      if (e.typ === 'geschlagen') {
        // Je besser das Werkzeug, desto mehr und größere Brocken
        const st = e.station, k = e.anteil, dx = e.x - st.x, dz = e.z - st.z, l = Math.hypot(dx, dz) || 1;
        figur.schlag(); haende.schlag();
        stationen[e.art].stoss(0.03 + k * 0.05);
        treffer(st, blick, e);
        richtung = [dx / l, dz / l];
        effekte.brockenBei(punkt, richtung, FARBEN[e.art], 5 + Math.round(k * 8), 0.035 + k * 0.035);
        effekte.staubBei(punkt, 1 + Math.round(k * 3));
      } else if (e.typ === 'losgebrochen') {
        // Das Kilo selbst: zwei dicke Brocken
        effekte.brockenBei(punkt, richtung, FARBEN[e.art], 2, 0.085);
      } else if (e.typ === 'geuebt') {
        if (e.uebt === 'staerke') haende.stemme(e.treffer);
        if (e.uebt === 'sprung' && e.treffer) park.laeute();
        // Daneben: Die Hantel setzt hart auf, oder man stolpert
        if (!e.treffer) effekte.staubBei(gruppen[geraet(e.uebt)].localToWorld(punkt.set(0, 0.15, -0.45)), 2);
      } else if (e.typ === 'gelernt') effekte.schnipselBei(gruppen[geraet(e.uebt)].localToWorld(punkt.set(0, 1.5, 0)), 60);
      else if (e.typ === 'erledigt') { figur.greif(); haende.greif(); }
      if (e.typ === 'gelandet' && (e.heu || e.tief > 1.2)) {
        punkt.set(e.x, e.y + 0.05, e.z);
        if (e.heu) effekte.brockenBei(punkt, [0, 0], HEU, 26, 0.03); else effekte.staubBei(punkt, 10);
      }
      if (['einwerfen', 'schmelzen', 'herauslassen'].includes(e.id) || e.typ === 'geschmolzen' || e.typ === 'ruehrt') effekte.funkenBei(modellVon(e.werk ?? e.station).maul, 10);
      if (e.typ === 'angekommen' && e.station.art === 'ofen') effekte.funkenBei(modellVon(e.station).maul, 3, 0.7);
      if (e.typ === 'glanzstueck' && e.funkelt) effekte.funkelnBei(modellVon(e.werk).ausgang);
      if (e.typ === 'nass') { const o = arbeiterAnOrt(e.wer); if (o) effekte.tropfenBei(punkt.set(o.x, o.y + 0.4, o.z), 14); }
      if (e.typ === 'eingeteilt') effekte.staubBei(punkt.copy(e.ort), 8);
      const form = e.id === 'giessen' ? e.station : e.typ === 'abgekuehlt' || e.typ === 'gegossen' ? e.baute : null;
      if (form) effekte.dampfBei(punkt.set(form.x, 0.4, form.z), 7);
    },
    // ort: wohin man gerade eine Baute stellen will. zug: das Band, das man gerade zieht. ziel: Station mit dem Pfeil
    // haufen: 'erz' oder 'kohle', wenn man dort gerade losschlägt. ich: Man sieht durch die Augen der Figur.
    // spritzt: Aus dem Schlauch kommt gerade Wasser. station: was man gerade anschaut. gang: wie der Kopf wippt. am: die nächste freie Stelle am Turm (zielAmTurm)
    zeige(s, dt, { laeuft, arbeitet, ziel, am = null, ort = null, zug = null, haufen = null, station = null, ich = true, gang, wackeln = true, kamera, spritzt = false, film: imFilm = false, rohr = null }) {
      zeit += dt; stand = s;
      mitHaenden = ich && !s.bau && !s.bandbau && !imFilm && !rohr;
      umgebung.zeige(dt, s, kamera.position, rohr ? { x: rohr.bei[0], y: rohr.bei[1] + 2, z: rohr.bei[2] } : undefined);
      szene.fog.far = dunstBis(kamera.position.y);
      schattenBei(s);
      if (rohr) { sonne.target.position.set(rohr.bei[0], 0, rohr.bei[2]); sonne.position.copy(sonne.target.position).add(sonneVon); }
      fernrohre.zeige(s, rohr?.nr); funde.zeige(!!rohr, dt);
      anlagen.zeige(s, ort);
      stationen.zeige(s, dt, arbeitet);
      bauten.zeige(s, dt, {
        ort, kamera, laeuft: { ruehrmaschine: s.ofen.schmilzt > 0, walzmotor: s.walzwerk.bloecke > 0 },
        rauch: (p, id, stark = false) => effekte.schornstein(p, dt, stark, id),
      });
      baender.zeige(s, dt, zug);
      for (const [boden, o] of Object.entries(baenderOben)) { o.zeige(s, dt, zug); o.gruppe.position.y = bodenHoehe(s, boden); }
      wegweiser.zeige(s, dt, kamera, ort);
      haendler.zeige(dt, s.figur, lohntBesuch(s), kamera);
      park.zeige(s, dt);
      schule.zeige(s);
      arbeiter.zeige(s, dt, { pusten: (p, blick) => effekte.hauchBei(p, blick), tropfen: (p) => effekte.tropfenBei(p), auge: kamera.position });
      loeschwagen.zeige(s, dt, { staub: (p) => effekte.staubBei(p, 2), auge: kamera.position });
      if (spritzt) {
        const { strahl: r, weit } = station;
        effekte.strahlBei(kamera.localToWorld(punkt.set(0.2, -0.105, -0.66)), ziel2.set(r.x + r.rx * weit, r.y + r.ry * weit, r.z + r.rz * weit), dt);
      }
      geruest.zeige(s, dt);
      aufzug.zeige(s, dt, station);
      spitze.zeige(s, dt);
      namen.zeige(s, imFilm ? film.kreide ?? undefined : undefined);
      turm.zeige(s, dt, {
        stelle: station?.art === 'turm' ? station.teil : null, am: am?.teil ?? null,
        gelandet: (p, von, geld) => { effekte.funkenBei(p, von ? 6 : 18, 0.9); gelandet(p, von, geld); },
        geschafft: (orte) => {
          for (const p of orte) effekte.schnipselBei(p, 13);
          // Auch direkt vor einem
          const [dx, dz] = [-Math.sin(kamera.rotation.y), -Math.cos(kamera.rotation.y)];
          effekte.schnipselBei(new THREE.Vector3(s.figur.x + dx * 1.6, s.figur.y + 1.2, s.figur.z + dz * 1.6), 100);
        },
      });
      figur.zeige(s, dt, { ich, laeuft, arbeitet, hoehe: this.hoehe(s), haufen: haufen && anlage(s, haufen) });
      figur.gruppe.visible = figur.boden.visible = !imFilm && !rohr;
      if (ich && !imFilm && !rohr) haende.zeige(s, dt, { auge: kamera, arbeitet, haufen, gang, wackeln, spritzt });
      gruppen.ofen.localToWorld(ofenBalken.gruppe.position.set(0, 1.15, 0.95));
      ofenBalken.zeige(s.ofen.schmilzt ? 1 - s.ofen.rest / s.ofen.dauer + 0.001 : 0, kamera, 2.9);
      const was = arbeitet ? s.arbeit?.id : null;
      effekte.schornstein(stationen.ofen.schornstein, dt, s.ofen.schmilzt || s.ofen.fluessig);
      funkenZeit -= dt;
      if (funkenZeit <= 0) {
        funkenZeit = 0.12;
        if (s.ofen.schmilzt) effekte.funkenBei(stationen.ofen.maul, 1, 0.8);
        if (was === 'walzen' || (s.walzwerk.lauf > 0)) effekte.funkenBei(stationen.walzwerk.spalt, 2, 0.8);
        for (const { baute: b, modell } of bauten.werke) if (b.schmilzt) effekte.funkenBei(modell.maul, 1, 0.8); else if (b.lauf > 0) effekte.funkenBei(modell.spalt, 2, 0.8);
      }
      effekte.zeige(dt);
      // Der Pfeil steht über dem Ziel. Kommt man näher, rückt er davor auf Augenhöhe. Schaut man es an, ist er weg
      pfeil.visible = am ? !(am.teil === null ? station?.schluessel === ziel?.schluessel : station?.art === 'turm' && station.teil !== null) : !!ziel && !(ich && station?.schluessel === ziel.schluessel);
      if (am) {
        const { x, y, z } = am.punkt;
        pfeil.position.set(x, y + Math.sin(zeit * 4) * 0.06, z);
        pfeil.scale.setScalar(THREE.MathUtils.clamp(Math.hypot(x - s.figur.x, y - s.figur.y - 0.8, z - s.figur.z) / 6, 0.5, 1.9));
        pfeil.rotation.y = zeit * 1.5;
      } else if (ziel) {
        const hoch = { form: 0.85, sammel: 1.75, haendler: 2.85 }[ziel.art] ?? ziel.h + 0.45, { x, z } = s.figur, a = abstandZu(ziel, x, z);
        const [vx, vz] = gedreht(ziel.art === 'ofen' ? 0.5 : 0, ziel.art === 'haendler' ? 0.2 : 0, ziel.dreh ?? 0);
        const nah = ich && s.figur.y < 1 ? THREE.MathUtils.smoothstep(4.2 - a.d, 0, 2.7) : 0, mix = THREE.MathUtils.lerp;
        pfeil.position.set(
          mix(ziel.x + vx, x - a.nx * (a.d - 0.1), nah),
          mix(hoch, Math.min(hoch, 0.92), nah) + Math.sin(zeit * 4) * 0.06,
          mix(ziel.z + vz, z - a.nz * (a.d - 0.1), nah),
        );
        pfeil.scale.setScalar(ich ? THREE.MathUtils.clamp(a.d / 6, 0.42, 1.7) : 1);
        pfeil.rotation.y = zeit * 1.5;
      }
    },
    // Wo das nächste Ziel im Bild liegt: -1 bis 1, hinten = hinter der Kamera
    zielImBild(kamera) {
      if (!pfeil.visible) return null;
      punkt.copy(pfeil.position).applyMatrix4(kamera.matrixWorldInverse);
      const hinten = punkt.z > 0;
      const seite = punkt.x, hoch = punkt.y;
      punkt.applyMatrix4(kamera.projectionMatrix);
      return { x: punkt.x, y: punkt.y, hinten, seite, hoch };
    },
  };
}
