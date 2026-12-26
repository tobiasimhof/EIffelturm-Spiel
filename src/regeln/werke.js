// Öfen und Walzwerke. Das erste von jedem gehört zur Baustelle, sein Inhalt steht in s.ofen und s.walzwerk.
// Weitere kauft man. Das sind Bauten: Sie tragen ihren Inhalt selbst, und Rührmaschine oder Walzmotor sind schon eingebaut.

export const neuerOfen = () => ({ erz: 0, kohle: 0, fluessig: 0, schmilzt: 0, rest: 0, dauer: 5 });
export const neuesWalzwerk = () => ({ bloecke: 0, traeger: 0, lauf: 0 }); // lauf: Fortschritt des Walzmotors in Sekunden
export const NEUES_WERK = { ofen: neuerOfen, walzwerk: neuesWalzwerk };
const MASCHINE = { ofen: 'ruehrmaschine', walzwerk: 'walzmotor' };

// Was in diesem Ofen oder Walzwerk liegt. st: eine Station oder ein Eintrag aus werke()
export const inhaltVon = (s, st) => st.baute ?? st.inhalt ?? s[st.art];
// Arbeitet es ohne einen Handgriff?
export const laeuftSelbst = (s, st) => !!st.baute || s.bauten.some((b) => b.art === MASCHINE[st.art]);
// Alle dieser Art: { art, schluessel, baute (nur bei gekauften) }. Was man gerade umstellt, steht still
export const werke = (s, art) => [{ art, schluessel: art }, ...s.bauten.filter((b) => b.art === art).map((baute) => ({ art, schluessel: `baute-${baute.id}`, baute }))];
