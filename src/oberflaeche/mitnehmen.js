// Fenster „Spielstand mitnehmen“: als Datei verschicken oder speichern, am anderen Gerät laden, den vorherigen Stand zurückholen

import { L, LAND } from '../daten/sprache.js';
import { liesDatei } from '../regeln/speichern.js';
import { ersetzeStand, fuerDatei, sicherung } from './ablage.js';
import { dauer } from './menue.js';

const el = (id) => document.getElementById(id);
const ZU_GROSS = 5e6; // Zeichen. Ein großer Spielstand hat etwa 60.000
const FEHLER = {
  fremd: L('Das ist kein Spielstand aus diesem Spiel. Such nach einer Datei, die mit „french-tower“ anfängt und auf „.txt“ endet.'),
  alt: L('Dieser Spielstand ist zu alt, er passt nicht mehr zum Spiel.'),
  neu: L('Dieser Spielstand kommt aus einer neueren Version. Lade die Seite hier neu und versuch es dann noch einmal.'),
};
const zwei = (n) => String(n).padStart(2, '0');
// Der Tag und die Uhrzeit, wie sie am Gerät stehen
const wann = (d) => d.toLocaleString(LAND, { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
const dateiname = (d) => `french-tower-${d.getFullYear()}-${zwei(d.getMonth() + 1)}-${zwei(d.getDate())}-${zwei(d.getHours())}${zwei(d.getMinutes())}.txt`;
export const kurz = (s) => L`${s.platziert.toLocaleString(LAND)} Träger, ${s.geld.toLocaleString(LAND)} Geld, ${dauer(s.spielzeit)} gespielt`;

// stand: der Spielstand von jetzt. neuLaden: Er wurde ersetzt, das Spiel fängt damit neu an
export function baueMitnehmen({ stand, klick, neuLaden }) {
  let wahl = null; // was geladen werden soll: { text, stand, am }
  // Verschicken gibt es nur, wo das Gerät Dateien an andere Apps weitergibt. „.txt“, weil Browser „.json“ dabei ablehnen
  const kannSchicken = () => { try { return !!navigator.canShare?.({ files: [new File(['{}'], 'a.txt', { type: 'text/plain' })] }); } catch { return false; } };
  const datei = () => { const am = new Date(); return new File([fuerDatei(stand(), am)], dateiname(am), { type: 'text/plain' }); };
  const melde = (id, text) => { el(id).textContent = text; el(id).hidden = !text; };

  function speichereDatei(d = datei()) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(d); a.download = d.name;
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 60000);
    melde('mitnehmen-meldung', L`Gespeichert als „${d.name}“ im Ordner „Downloads“.`);
  }
  async function verschicke() {
    const d = datei();
    try { await navigator.share({ files: [d], title: L('Spielstand: Build a French Tower') }); melde('mitnehmen-meldung', L('Verschickt. Öffne jetzt das Spiel am anderen Gerät und lade dort die Datei.')); }
    catch (e) { if (e.name !== 'AbortError') speichereDatei(d); } // AbortError: Man hat es sich anders überlegt
  }
  function zeige() {
    const s = stand(), alt = sicherung(), leer = !(s.spielzeit > 0);
    el('umzug-wahl').hidden = !!wahl; el('umzug-frage').hidden = !wahl;
    el('mitnehmen').hidden = leer;
    el('stand-hier').textContent = kurz(s);
    el('verschicken').hidden = !kannSchicken();
    el('als-datei').classList.toggle('haupt', !kannSchicken());
    el('sicherung').hidden = !alt;
    if (alt) el('sicherung-was').textContent = `${kurz(alt.stand)}${alt.am ? L`, ersetzt am ${wann(alt.am)}` : ''}`;
    if (!wahl) return;
    const zeilen = [[L('Träger am Turm'), (x) => x.platziert.toLocaleString(LAND)], [L('Geld'), (x) => x.geld.toLocaleString(LAND)], [L('Gespielt'), (x) => dauer(x.spielzeit)]];
    el('frage-neu').textContent = wahl.zurueck ? L('Sicherung') : L('Aus der Datei');
    el('frage-zeilen').replaceChildren(...zeilen.map(([name, wert]) => { const r = document.createElement('tr'); r.append(...[name, wert(wahl.stand), leer ? '–' : wert(s)].map((t, i) => { const c = document.createElement(i ? 'td' : 'th'); c.textContent = t; return c; })); return r; }));
    melde('frage-wann', wahl.am ? L`${wahl.zurueck ? L('Ersetzt') : L('Mitgenommen')} am ${wann(wahl.am)}.` : '');
    melde('frage-warnung', !leer && wahl.stand.spielzeit < s.spielzeit ? L('Achtung: Auf diesem Gerät hast du schon länger gespielt als in dem Stand, den du laden willst.') : '');
    melde('frage-bleibt', leer ? '' : L('Der Stand von diesem Gerät bleibt als Sicherung liegen. Du kannst ihn hier wieder zurückholen.'));
  }
  async function lies(d) {
    if (!d) return;
    const text = d.size > ZU_GROSS ? '' : await d.text().catch(() => ''), gelesen = liesDatei(text);
    melde('laden-meldung', gelesen.fehler ? FEHLER[gelesen.fehler] : '');
    wahl = gelesen.fehler ? null : { text, ...gelesen };
    zeige();
    if (wahl) el('stand-laden').focus();
  }

  el('verschicken').addEventListener('click', () => { klick(); verschicke(); });
  el('als-datei').addEventListener('click', () => { klick(); speichereDatei(); });
  el('datei-waehlen').addEventListener('click', () => { klick(); el('datei').click(); });
  el('datei').addEventListener('change', async () => { await lies(el('datei').files[0]); el('datei').value = ''; }); // leer, damit dieselbe Datei noch einmal geht
  el('zurueckholen').addEventListener('click', () => { klick(); const alt = sicherung(); wahl = alt && { ...alt, zurueck: true }; zeige(); });
  el('doch-nicht').addEventListener('click', () => { klick(); wahl = null; zeige(); });
  el('stand-laden').addEventListener('click', () => {
    klick();
    if (ersetzeStand(wahl.text, stand())) neuLaden(); else melde('frage-warnung', L('Speichern ist in diesem Browser nicht möglich. Es hat sich nichts geändert.'));
  });
  const api = {
    get offen() { return !el('umzug').hidden; },
    oeffne() { wahl = null; for (const id of ['mitnehmen-meldung', 'laden-meldung']) melde(id, ''); zeige(); el('umzug').hidden = false; el('umzug-zu').focus({ preventScroll: true }); },
    schliesse() { wahl = null; el('umzug').hidden = true; },
  };
  el('umzug-zu').addEventListener('click', () => { klick(); api.schliesse(); });
  return api;
}
