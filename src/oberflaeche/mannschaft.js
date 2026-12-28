// Das Fenster des dritten Händlers: links wer sich anwerben lässt oder die eigene Mannschaft, rechts die Karte zu dem, den man angetippt hat.
// Antippen tut noch nichts. Was man tun kann, steht als Knopf unter der Karte.

import { L, LAND, PROZENT } from '../daten/sprache.js';
import { BERUFE, MARKT, MONTEUR, SELTEN } from '../daten/arbeiter.js';
import { HOECHSTE, arbeiterNr, besetzung, chanceFuer, freiePlaetze, genugDavon, inLehre, kannMitnehmen, lageVon, lehrplaetze, lehrzeit, plaetzeFuer, preisFuer, prozent, schubVon, streikt, vollerPreis, warumNichtLernen } from '../regeln/arbeiter.js';
import { koennen } from '../regeln/ausbau.js';
import { ZUM } from '../regeln/einsetzen.js';
import { schaftDran } from '../regeln/turmbau.js';
import { jeMinute, kommtNichtHin } from '../regeln/monteur.js';
import { HAKEN, kopf } from './symbole.js';

const geld = (n) => n.toLocaleString(LAND);
const uhr = (sek) => `${Math.floor(Math.ceil(sek) / 60)}:${String(Math.ceil(sek) % 60).padStart(2, '0')}`;
const mal = (n, einer, viele) => (n === 1 ? `1 ${einer}` : `${n} ${viele}`);
const punkte = (stufe) => L`<span class="stufen" aria-label="Stufe ${stufe}">${Array.from({ length: HOECHSTE }, (_, i) => `<i${i < stufe ? ' class="an"' : ''}></i>`).join('')}</span>`;
const bild = (l) => `<span class="bild">${kopf(SELTEN[l.selten].farbe, BERUFE[l.beruf].hemd, l.bart)}</span>`;
const seltenheit = (l) => `<span class="selten" style="--farbe:${SELTEN[l.selten].farbe}">${SELTEN[l.selten].name}</span>`;

// tu: { stelleEin(nr), holeNeue(), bildeAus(id), nimmMit(id), entlasse(id) } geben zurück, ob es geklappt hat
export function baueMannschaft({ tu, angesehen, nein }) {
  const reiter = document.createElement('div'), inhalt = document.createElement('div'), karte = document.createElement('div');
  reiter.className = 'reiter'; inhalt.className = 'mannschaft'; karte.id = 'mann';
  let stand = null, seite = 'angebot', wahl = null, sicher = false, trotzdem = false, alt = '', allein = false;

  const SEITEN = { angebot: L('Neue Leute'), mannschaft: L('Meine Mannschaft') };
  for (const [id, name] of Object.entries(SEITEN)) {
    const k = document.createElement('button');
    k.textContent = name; k.dataset.seite = id;
    k.addEventListener('click', () => { angesehen(); seite = id; wahl = null; frisch(); });
    reiter.append(k);
  }
  const frisch = () => { alt = ''; sicher = trotzdem = false; api.zeige(); };
  // Steht noch jemand Mythisches da, fragt der Knopf erst nach
  const mythisch = () => stand.markt.leute.find((l) => l?.selten === 'mythisch');
  // Ein Zuhörer für alles: Die Karten werden beim Auffrischen neu gebaut
  inhalt.addEventListener('click', (e) => {
    if (e.target.closest('[data-wechsel]')) {
      if (stand.geld >= MARKT.sofort && mythisch() && !trotzdem) { trotzdem = true; alt = ''; angesehen(); api.zeige(); return; }
      if (!tu.holeNeue()) { nein(); return; }
      wahl = null; frisch();
      return;
    }
    const k = e.target.closest('[data-neu], [data-wer]');
    if (!k) return;
    wahl = k.dataset.neu ? { neu: +k.dataset.neu } : { wer: +k.dataset.wer };
    angesehen(); frisch();
  });
  karte.addEventListener('click', (e) => {
    const was = e.target.closest('button')?.dataset.tu;
    if (!was) return;
    if (was === 'entlassen') { sicher = true; angesehen(); alt = ''; api.zeige(); return; }
    if (was === 'behalten') { angesehen(); frisch(); return; }
    const ok = was === 'einstellen' ? tu.stelleEin(wahl.neu) : was === 'ausbilden' ? tu.bildeAus(wahl.wer) : was === 'mitnehmen' ? tu.nimmMit(wahl.wer) : tu.entlasse(wahl.wer);
    if (!ok) { nein(); return; }
    if (was === 'einstellen') { const neu = stand.arbeiter.at(-1); wahl = { wer: neu.id, eben: true }; } else if (was === 'weg') wahl = null;
    // Hat man jemanden an der Maschine angesprochen, geht es danach gleich weiter
    if (allein && was !== 'einstellen') tu.zu(); else frisch();
  });

  // ---------- Links ----------
  function angebot() {
    const frei = Object.fromEntries(besetzung(stand).map((b) => [b.beruf, b.frei])), alle = Object.fromEntries(besetzung(stand).map((b) => [b.beruf, b.alle]));
    const leute = stand.markt.leute.map((l, i) => (l
      ? `<button class="ware" data-neu="${i}" data-lage="${genugDavon(stand, l.beruf) ? 'gesperrt' : preisFuer(stand, l) <= stand.geld ? 'kaufbar' : 'teuer'}" aria-pressed="${wahl?.neu === i}">${bild(l)}<b>${l.name}</b><span>${BERUFE[l.beruf].name}</span>${seltenheit(l)}<span class="klein">${frei[l.beruf] ? L`${frei[l.beruf]} ${frei[l.beruf] === 1 ? L('Platz') : L('Plätze')} frei` : alle[l.beruf] ? L('alle Plätze besetzt') : L('noch kein Platz')}</span><span class="preis"><i class="muenze"></i><span>${geld(preisFuer(stand, l))}</span>${preisFuer(stand, l) < vollerPreis(l) ? `<s>${geld(vollerPreis(l))}</s>` : ''}</span></button>`
      : L`<div class="ware weg">${HAKEN}<b>Eingestellt</b></div>`)).join('');
    return L`<h3>Heute stehen hier</h3><div class="angebot">${leute}</div>
      <div class="wechsel"><span class="klein">${trotzdem && mythisch() ? L`${mythisch().name} ist mythisch und geht dann.` : L('Neue Leute kommen in <b data-uhr="markt"></b>.')}</span><button data-wechsel data-lage="${stand.geld >= MARKT.sofort ? 'kaufbar' : 'teuer'}">${trotzdem && mythisch() ? L('Trotzdem wechseln') : L('Neue Leute sofort')}<i class="muenze"></i>${MARKT.sofort}</button></div>
      <h3>So oft meldet sich wer</h3><div class="chancen">${Object.keys(SELTEN).map((id) => `<span>${seltenheit({ selten: id })}<b>${chanceFuer(stand, id)}${PROZENT}</b></span>`).join('')}</div>${koennen(stand).anzeige < SELTEN.mythisch.chance.length - 1 ? L('<p class="klein">Mit einer Zeitungsanzeige melden sich mehr seltene Leute. Die gibt es bei den Upgrades.</p>') : ''}
      <h3>Noch frei auf deiner Baustelle</h3><div class="frei">${plaetze()}</div>`;
  }
  const plaetze = () => besetzung(stand).filter((b) => b.alle).map((b) => `<span${b.frei ? '' : ' class="voll"'}><b>${b.frei ? L`${b.frei} von ${b.alle}` : HAKEN}</b> ${BERUFE[b.beruf].viele}</span>`).join('');
  const WO = { hand: L('in deiner Hand'), bank: L('auf der Bank'), streik: L('streikt') };
  function mannschaft() {
    if (!stand.arbeiter.length) return L('<p class="leer">Noch arbeitet niemand für dich. Unter „Neue Leute“ stellst du jemanden ein.</p>');
    return L`<p class="klein">Lehrplätze besetzt: ${inLehre(stand).length} von ${lehrplaetze(stand)}. Mehr davon gibt es bei der Ingenieurin.</p>${besetzung(stand).map(({ beruf, alle, frei }) => {
      const leute = stand.arbeiter.filter((a) => a.beruf === beruf).sort((a, b) => schubVon(b) - schubVon(a));
      if (!leute.length && !alle) return '';
      const karten = leute.map((a) => {
        const lage = streikt(a) ? 'streik' : lageVon(stand, a);
        return `<button class="mann" data-wer="${a.id}" data-lage="${lage}" aria-pressed="${wahl?.wer === a.id}">${bild(a)}<span><b>${a.name}</b>${punkte(a.stufe)}<small>${lage === 'lehre' ? L`lernt, <span data-uhr="${a.id}"></span>` : WO[lage] ?? prozent(schubVon(a))}</small></span></button>`;
      }).join('');
      return `<section><h3>${BERUFE[beruf].viele}<span class="klein">${alle ? (frei ? L`${frei} von ${alle} ohne Arbeiter` : L('alle besetzt')) : L('hast du nicht')}</span></h3><div class="leute">${karten}</div></section>`;
    }).join('')}`;
  }

  // ---------- Rechts ----------
  function erklaere() {
    const neu = wahl?.neu !== undefined, a = neu ? stand.markt.leute[wahl.neu] : wahl && arbeiterNr(stand, wahl.wer);
    if (!a) { karte.innerHTML = `<p class="leer">${seite === 'angebot' ? L('Tippe jemanden an. Jeder kann genau einen Beruf und arbeitet an einer einzigen Maschine.') : L('Tippe jemanden an, um ihn auszubilden, mitzunehmen oder zu entlassen.')}</p>`; return; }
    const b = BERUFE[a.beruf], stufe = a.stufe ?? 1, lage = neu ? 'neu' : streikt(a) ? 'streik' : lageVon(stand, a), frei = freiePlaetze(stand, a.beruf).length;
    const stufen = SELTEN[a.selten].schub.map((w, i) => L`<li${i + 1 === stufe ? ' class="an"' : i + 1 < stufe ? ' class="hat"' : ''}><small>Stufe ${i + 1}</small><b>${prozent(w)}</b></li>`).join('');
    const tut = { neu: genugDavon(stand, a.beruf) ? '' : frei ? L`Passt an: ${mal(frei, L('freier Platz'), L('freie Plätze'))}.` : plaetzeFuer(stand, a.beruf).length ? L('Zurzeit ist kein Platz frei. Du kannst tauschen oder jemanden auf die Bank setzen.') : L`Passt nur ${b.an}. So etwas steht noch nicht auf deiner Baustelle.`, arbeit: L`Arbeitet gerade für dich: ${b.bringt} geht ${prozent(schubVon(a)).slice(1)} schneller.`, lehre: L('Lernt gerade für die nächste Stufe. So lange läuft die Maschine ohne Schub.'), hand: L`Kommt mit dir. Setz ${a.name} ${b.an}: hinschauen und E drücken.`, bank: L('Wartet auf der Bank neben der Ausbildung.'), streik: L`Streikt gerade: ${b.bringt} geht nicht schneller als ohne Arbeiter. Hol den Schlauch am Löschwagen und spritz ${a.name} nass.` }[lage];
    const schafft = a.beruf === 'monteur' && lage === 'arbeit' ? Math.round(jeMinute(stand, a)) : 0;
    const beruf = a.beruf === 'monteur' ? L`<p>Holt Träger einzeln aus einer Sammelstation, läuft zum Turm und setzt sie ein. Je näher die Station, desto schneller.${schafft ? L` Zurzeit etwa <b>${schafft} Träger je Minute</b>.` : ''}</p>${lage === 'arbeit' && kommtNichtHin(stand, a) ? L('<p><b>Kommt von hier nicht mehr zur Baustelle.</b> Stell seine Sammelstation auf die Hebebühne oder setz ihn an eine, die dort steht.</p>') : ''}${lage === 'arbeit' && a.pfeiler !== undefined ? L`<p>Baut ${schaftDran(stand) ? L`an der <b>${ZUM[a.pfeiler]} Ecke</b> des Schafts` : L`am <b>${ZUM[a.pfeiler]} Pfeiler</b>`}.</p>` : ''}` : '';
    const grund = neu ? null : warumNichtLernen(stand, a), sek = neu ? 0 : lehrzeit(a);
    const knoepfe = neu ? (genugDavon(stand, a.beruf) ? L`<div class="geht-nicht">Du hast schon ${MONTEUR.hoechstens} Monteure, einen je Pfeiler. Mehr braucht es nicht.</div>` : preisFuer(stand, a) <= stand.geld ? L`<button class="haupt" data-tu="einstellen">Einstellen<i class="muenze"></i>${geld(preisFuer(stand, a))}</button>` : L`<div class="geht-nicht"><i class="muenze"></i>Kostet ${geld(preisFuer(stand, a))}. Dir fehlen noch ${geld(preisFuer(stand, a) - stand.geld)}.</div>`)
      : sicher ? L`<div class="geht-nicht">${a.name} wirklich entlassen? Das Geld kommt nicht zurück.</div><div class="paar"><button data-tu="weg">Entlassen</button><button class="haupt" data-tu="behalten">Behalten</button></div>`
        : L`${lage === 'lehre' ? L`<div class="geht-nicht">Fertig in <b data-uhr="${a.id}"></b></div>` : grund ? `<div class="geht-nicht">${stufe >= HOECHSTE ? HAKEN : ''}${grund}</div>` : L`<button class="haupt" data-tu="ausbilden">Ausbilden, ${uhr(sek)} min</button>`}<div class="paar">${kannMitnehmen(stand, a) ? L('<button data-tu="mitnehmen">Mitnehmen</button>') : ''}<button data-tu="entlassen">Entlassen</button></div>`;
    karte.innerHTML = L`<div class="kopf">${bild(a)}<div><h3>${a.name}</h3><span>${b.name}</span>${seltenheit(a)}</div></div>
      <ul class="schub">${stufen}</ul><p class="klein">So viel schneller geht: ${b.bringt}</p>${beruf}<p>${wahl.eben && lage !== 'neu' ? L`<b>Willkommen, ${a.name}!</b> ` : ''}${tut}</p>${neu && preisFuer(stand, a) < vollerPreis(a) ? L`<p><b>Dein erster ${b.name}:</b> nur ${geld(preisFuer(stand, a))} statt ${geld(vollerPreis(a))}, aber nur dieses eine Mal.</p>` : ''}<div class="knopfleiste">${knoepfe}</div>`;
  }

  const api = {
    reiter, inhalt, karte,
    // wer: Diesen Arbeiter hat man angesehen. eigene: gleich die eigene Mannschaft zeigen
    oeffne(s, { wer = null, eigene = false } = {}) {
      stand = s; seite = wer !== null || eigene ? 'mannschaft' : 'angebot'; wahl = wer !== null ? { wer } : null; allein = wer !== null;
      frisch();
    },
    zeige() {
      const neu = `${seite}|${JSON.stringify(wahl)}|${sicher}|${trotzdem}|${stand.geld}|${stand.umbau}|${stand.hand?.wer}|${stand.gekauft.length}|${JSON.stringify(stand.markt.leute)}|${stand.arbeiter.map((a) => `${a.id},${a.pfeiler},${a.stufe},${a.platz},${a.lernt === null},${a.streik}`)}`;
      if (neu !== alt) {
        alt = neu;
        for (const k of reiter.children) k.setAttribute('aria-pressed', k.dataset.seite === seite);
        reiter.children[0].classList.toggle('lohnt', stand.markt.leute.some((l) => l && !genugDavon(stand, l.beruf) && preisFuer(stand, l) <= stand.geld && freiePlaetze(stand, l.beruf).length));
        const { scrollTop } = inhalt.parentElement ?? {};
        inhalt.innerHTML = seite === 'angebot' ? angebot() : mannschaft();
        if (inhalt.parentElement) inhalt.parentElement.scrollTop = scrollTop;
        erklaere();
      }
      // Nur die Uhren laufen weiter
      for (const o of [...inhalt.querySelectorAll('[data-uhr]'), ...karte.querySelectorAll('[data-uhr]')]) {
        const text = uhr(Math.max(0, o.dataset.uhr === 'markt' ? stand.markt.rest : arbeiterNr(stand, +o.dataset.uhr)?.lernt ?? 0));
        if (o.textContent !== text) o.textContent = text;
      }
    },
  };
  return api;
}
