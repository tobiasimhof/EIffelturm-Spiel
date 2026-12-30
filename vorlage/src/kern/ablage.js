// Spielstand und Einstellungen im Browser ablegen. Was darin steht, entscheiden andere.
// kennung nie mehr ändern, sobald jemand spielt: Sonst sind alle Spielstände weg

export function baueAblage({ kennung, packe, entpacke, vorgabe }) {
  const STAND = `${kennung}-spielstand`, EINSTELLUNGEN = `${kennung}-einstellungen`;
  const lies = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
  const schreibe = (k, w) => { try { localStorage.setItem(k, w); return true; } catch { return false; } }; // voll oder verboten
  return {
    ladeStand: () => entpacke(lies(STAND)),
    speichereStand: (s) => schreibe(STAND, packe(s)),
    speichereEinstellungen: (e) => schreibe(EINSTELLUNGEN, JSON.stringify(e)),
    // Nur bekannte Einstellungen von der richtigen Art, sonst gilt die Vorgabe
    ladeEinstellungen() {
      let e = null;
      try { e = JSON.parse(lies(EINSTELLUNGEN)); } catch { /* unlesbar: Vorgabe */ }
      return Object.fromEntries(Object.entries(vorgabe).map(([k, w]) => [k, typeof e?.[k] === typeof w ? e[k] : w]));
    },
  };
}

// Einen Text als Datei herunterladen
export function alsDatei(name, text) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
