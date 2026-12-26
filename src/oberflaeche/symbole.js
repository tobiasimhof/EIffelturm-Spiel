// Kleine Bilder für die Händler, selbst gezeichnet. Alle passen in ein Feld von 48 × 48.

const E = '#565467', E2 = '#3d3b4a', H = '#a9764c', H2 = '#7f5536', M = '#d9a441', G = '#ff8a1f', G2 = '#ffc861', R = '#8a5a48', Z = '#b9694d', W = '#8fb4cc';
const o = (d, f, mehr = '') => `<path d="${d}" fill="${f}" ${mehr}/>`;
const l = (d, f, b = 3) => `<path d="${d}" fill="none" stroke="${f}" stroke-width="${b}" stroke-linecap="round" stroke-linejoin="round"/>`;
const k = (x, y, r, f) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}"/>`;
const plus = `<circle cx="38" cy="38" r="9" fill="#fff6e0" stroke="${E2}" stroke-width="2"/>${l('M34 38h8M38 34v8', E2, 2.5)}`; // noch eins davon
const zahl = (n) => `<circle cx="38" cy="38" r="9" fill="#fff6e0" stroke="${E2}" stroke-width="2"/><text x="38" y="42.5" text-anchor="middle" font-size="13" font-weight="700" fill="${E2}">${n}</text>`;

const traeger = (y) => o(`M6 ${y}h36v4H6zM6 ${y + 9}h36v4H6z`, R) + o(`M6 ${y + 4}h36v5H6z`, '#6f4638');
const kelle = l('M22 24 41 7', E, 4) + o('M6 21h24l-3 17a5 5 0 0 1-5 4h-8a5 5 0 0 1-5-4z', E2) + `<ellipse cx="18" cy="21" rx="12" ry="4" fill="${G}"/><ellipse cx="18" cy="21" rx="7" ry="2" fill="${G2}"/>`;
const bandstueck = o('M3 27h42v9H3z', '#4a3a31') + o('M3 24h42v3H3zM3 36h42v3H3z', E) + k(8, 31.5, 3, M) + k(24, 31.5, 3, M) + k(40, 31.5, 3, M) + l('M30 6h9m0 0-4-4m4 4-4 4', G, 3);
const kran = o('M8 40h20v5H8z', H2) + o('M15 12h6v28h-6z', H) + l('M18 13 41 7', H2, 5) + l('M20 25 34 10', E, 3) + l('M40 8v14', '#5a4636', 2) + o('M34 22h12v8H34z', '#c2492a');
const ofen = o('M10 20h28v24H10z', Z) + o('M14 20 18 6h12l4 14z', '#a0573e') + o('M17 44V34a7 7 0 0 1 14 0v10z', E2) + o('M20 44c-1-6 3-6 3-11 4 3 6 6 5 11z', G) + o('M23 44c0-3 1-3 2-6 2 2 2 4 1 6z', G2);
const form = o('M4 20h40v18H4z', H2) + o('M9 24h30v10H9z', '#c9a873') + o('M12 25h24v8H12z', G) + o('M12 25h24v3H12z', G2);
const walzen = k(24, 14, 10, E) + k(24, 14, 3, M) + k(24, 38, 9, E) + k(24, 38, 3, M) + o('M2 24h20v4H2z', '#c2492a') + o('M26 24h20v4H26z', R);
const kessel = (f) => o('M6 38h36v5H6z', H2) + `<rect x="8" y="18" width="30" height="17" rx="8" fill="${f}"/>` + o('M15 18h4v17h-4zM28 18h4v17h-4z', M) + o('M10 6h7v13h-7z', E) + o('M8 4h11v4H8z', E2) + k(35, 34, 8, E2) + k(35, 34, 3, M);

const hacke = (kopf, glanz) => l('M13 43 29 15', H, 5) + o('M5 21C12 8 30 3 45 14c-10-3-17-2-22 1C17 18 11 20 5 21z', kopf) + l('M12 15c7-6 17-7 25-4', glanz, 2) + o('M23 9l9 4-4 8-9-4z', M);
const plan = (was) => o('M4 6h40v36H4z', '#3f6f93') + o('M4 6h40v4H4zM4 38h40v4H4z', '#2f5674') + l('M10 15h28M10 24h28M10 33h28M17 12v24M31 12v24', '#6d9abb', 1) + `<g transform="translate(9.5 9.5) scale(.6)">${was}</g>`;
const schwungrad = (x, y) => `<circle cx="${x}" cy="${y}" r="10" fill="none" stroke="#b5532f" stroke-width="4"/>` + l(`M${x - 9} ${y}h18M${x} ${y - 9}v18`, '#b5532f', 2.4) + k(x, y, 3, M);

// Sammelstation: Holzrost, Rungen und so viele Lagen Träger
const lager = (lagen) => o('M3 41h42v4H3z', H2) + Array.from({ length: lagen }, (_, i) => o(`M9 ${35 - i * 8}h30v2H9zM9 ${39 - i * 8}h30v2H9z`, R) + o(`M9 ${37 - i * 8}h30v2H9z`, '#6f4638')).join('') + l(`M7 41V${33 - lagen * 7}M41 41V${33 - lagen * 7}`, lagen > 2 ? E : H, 4);
// Kran: Gittermast, Ausleger, Haken mit Trägern
const mast = o('M6 42h22v4H6z', H2) + l('M13 42V9M21 42V9', H, 3) + l('M13 40l8-8-8-8 8-8-8-7', H2, 2) + l('M3 9h42', H, 4) + l('M17 2v6M17 3 43 9M17 3 4 9', E, 2) + o('M2 9h7v8H2z', '#bfb199');
const hebt = mast + l('M38 10v14', '#5a4636', 2) + o('M35 22h6v5h-6z', '#c2492a') + o('M30 30h16v2H30zM30 34h16v2H30z', R) + o('M30 32h16v2H30z', '#6f4638');
// Aufzug: Gitterschacht, Seil und Kabine
const lift = l('M9 46V4M39 46V4', E2, 3.4) + l('M9 6h30M9 46h30', E2, 3) + l('M9 6l30 12M39 6 9 18M9 34l30 12M39 34 9 46', E, 1.4) + l('M24 5v10', '#5a4636', 2) + o('M13 15h22v5H13z', '#5f7f6a') + o('M14 20h20v18H14z', '#b5532f') + o('M17 22h6v9h-6zM25 22h6v9h-6z', '#f4ead5') + o('M14 33h20v2H14z', M);
// Wasserrad: Reifen, Speichen und Schaufeln, dazu so viele Träger je Minute
const wasserrad = k(21, 21, 18, H2) + k(21, 21, 13, '#fff6e0') + l('M21 5v32M5 21h32M10 10l22 22M32 10 10 32', H, 3) + l('M21 1v5M21 36v5M1 21h5M36 21h5M7 7l3.5 3.5M31.500 31.500 35 35M35 7l-3.500 3.500M10.500 31.500 7 35', '#b5532f', 3.4) + k(21, 21, 4, M);
const schild = (n) => o('M20 30h28v17H20z', '#fff6e0') + `<text x="34" y="43" text-anchor="middle" font-size="12" font-weight="700" fill="${E2}">${n}</text>`;
const kasten = (f, glut) => o('M8 12h32l-3 24H11z', f) + o('M7 9h34v5H7z', H2) + o('M12 7l5-4 5 4zM20 8l6-5 6 5z', '#b5603c') + o('M27 8l5-4 6 4z', '#2c2b33') + o(`M9.500 ${glut}h29l-.4 3h-28.200z`, E);

// Lehrplatz: ein Amboss und so viele Hämmer
const amboss = o('M6 20h30c0 6-5 8-10 8v6h6v6H12v-6h5v-6c-6 0-11-3-11-8z', E) + o('M6 20h30v3H7z', '#7d7b90') + l('M22 14 40 6', H, 3.4) + o('M14 9l9-3 3 8-9 3z', E2);

// Zeitung: gefaltet, mit Titel und Spalten. was: ein kleines Bild darauf
const zeitung = (was) => o('M9 5h33v36H9z', '#d8cbb3') + o('M5 8h33v36H5z', '#fff6e0') + o('M9 12h25v5H9z', E2) + was;
const spalte = (x, y, zeilen) => l(Array.from({ length: zeilen }, (_, i) => `M${x} ${y + i * 4}h9`).join(''), '#b9ab90', 2);
const turm = o('M21.500 20h2l1 9 5 12h-5l-2-5-2 5h-5l5-12z', '#b5532f');

// Glück: ein Bild und darunter, wie viele von hundert
const vonHundert = (n) => o('M19 31h29v16H19z', '#fff6e0') + `<text x="33.5" y="43.5" text-anchor="middle" font-size="${n > 99 ? 10.5 : 12.5}" font-weight="700" fill="${E2}">${n} %</text>`;
const GRUEN = '#4f8a4a', GOLD = '#e8b23a';
const blatt = (w) => `<path transform="rotate(${w} 22 20)" d="M22 20C13 15 13 5 18 5c3 0 4 3 4 3s1-3 4-3c5 0 5 10-4 15z" fill="${GRUEN}"/>` + `<path transform="rotate(${w} 22 20)" d="M22 18V10" stroke="#7fb56f" stroke-width="1.6" stroke-linecap="round"/>`;
const stern = (x, y, g) => o(`M${x} ${y - g}l${g * 0.28} ${g * 0.72} ${g * 0.72} ${g * 0.28}-${g * 0.72} ${g * 0.28}-${g * 0.28} ${g * 0.72}-${g * 0.28}-${g * 0.72}-${g * 0.72}-${g * 0.28} ${g * 0.72}-${g * 0.28}z`, '#ffe49a');

const SYMBOLE = {
  'glueck-1': l('M22 20c1 9-2 15-8 20', GRUEN, 3) + [45, 135, 225, 315].map(blatt).join('') + vonHundert(1),
  'glueck-2': l('M13 38C5 26 7 6 23 6s18 20 10 32', E, 8) + l('M13 38C5 26 7 6 23 6s18 20 10 32', '#8f8da0', 2) + [[10.5, 27], [10, 18], [15, 10], [31, 10], [36, 18], [35.5, 27]].map(([x, y]) => k(x, y, 1.6, E2)).join('') + vonHundert(5),
  'glueck-3': k(22, 21, 17, '#b8842a') + k(22, 21, 14, GOLD) + `<text x="22" y="29" text-anchor="middle" font-size="22" font-weight="700" fill="#8a5f16">F</text>` + stern(37, 8, 7) + vonHundert(15),
  'glueck-4': l('M8 12 14 18M36 12l-6 6M5 24h6M39 24h-6M9 36l6-5', E2, 2.4) + k(22, 11, 7, E2) + k(22, 24, 14, '#c8382a') + l('M22 11v27', E2, 2.4) + [[16, 19], [28, 19], [15, 28], [29, 28]].map(([x, y]) => k(x, y, 2.6, E2)).join('') + vonHundert(35),
  'glueck-5': o('M14 4h16v11H14z', E2) + o('M9 14h26v4H9z', E2) + k(22, 23, 7, '#eab98f') + o('M9 46c0-11 5-16 13-16s13 5 13 16z', '#33323c') + k(22, 36, 2, GOLD) + k(22, 42, 2, GOLD) + l('M40 28V6', H, 2.6) + l('M34 6h12M36 2l8 8M44 2l-8 8', E2, 2.2) + vonHundert(65),
  'glueck-6': o('M12 45V26l-5-6c-2-3 1-6 4-4l4 4V7c0-4 5-4 5 0V4c0-4 5-4 5 0v3c0-4 5-4 5 0v5c0-3 5-3 5 0v17c0 6-3 9-4 16z', GOLD) + l('M20 7v13M25 7v13M30 12v9', '#b8842a', 1.6) + stern(41, 10, 8) + stern(6, 8, 5) + vonHundert(100),
  'schlag-2': l('M12 43 27 21', H, 5) + o('M17 5 43 20l-7 12L10 17z', E) + l('M16 9 40 23', '#7d7b90', 2.4) + l('M15 20 21 10M32 30l6-10', M, 3),
  'schlag-3': hacke(E, '#8b899e'),
  'schlag-4': hacke('#aeb4c4', '#eef1f7') + o('M41 26l1.6 4.4L47 32l-4.4 1.600L41 38l-1.6-4.400L35 32l4.4-1.600z', '#ffe49a'),
  'schlag-5': l('M9 9h30', E2, 5) + o('M16 8h16v22H16z', '#b5532f') + o('M15 12h18v4H15zM15 24h18v4H15z', M) + o('M19 30h10v5H19z', E) + o('M21.5 35h5L24 47z', '#aeb4c4') + l('M7 32c3 1 5 3 6 6M41 32c-3 1-5 3-6 6', G, 2.6),
  'trag-2': l('M9 21C10 3 38 3 39 21', '#9a6a38', 3.4) + o('M6 20h36l-5 22H11z', '#c08a4e') + l('M8 27h32M10 34h28M16 21l2 20M24 21v20M32 21l-2 20', '#8f6233', 1.8) + o('M5 18h38v5H5z', '#9a6a38') + zahl(2),
  'trag-3': l('M10 17C12 2 36 2 38 17', E, 3) + o('M8 17h32l-4 25H12z', '#8f8da0') + o('M9 23h30l-1 4H10z', M) + `<ellipse cx="24" cy="17" rx="16" ry="4" fill="#2c2b33"/>` + zahl(3),
  'trag-4': o('M10 17c3-7 7-8 10-5 3-4 8-3 10 5z', '#a8543a') + o('M4 16h32l-6 15H12z', '#b8743f') + l('M4 16h32', '#8a5328', 3) + l('M30 28 45 20M13 31 9 41', H2, 3.4) + k(23, 36, 7, E2) + k(23, 36, 2.5, M) + zahl(5),
  'transport-1': o('M10 17h11v7H10z', '#c2492a') + bandstueck,
  greifarm: kran,
  form, ruehrmaschine: kessel('#c07a4f'), walzmotor: kessel('#5f7f6a'),
  poliermaschine: traeger(33).replaceAll(R, '#c3c8d6').replaceAll('#6f4638', '#9aa0b2') + o('M9 5h5v27H9zM34 5h5v27h-5z', '#b5532f') + o('M7 4h34v5H7z', '#b5532f') + `<rect x="17" y="11" width="14" height="20" rx="4" fill="#f0e2c4"/>` + l('M20 14v14M24 14v14M28 14v14', '#cdb68a', 1.6) + o('M21 7h6v5h-6z', M) + o('M42 24l1.2 3.200 3.300 1.200-3.300 1.200L42 33l-1.200-3.400-3.300-1.200 3.300-1.200z', '#ffe49a'),
  'noch-ein-ofen': ofen + plus, 'noch-ein-walzwerk': walzen + plus,
  'ofen-2': ofen + zahl(2), 'ofen-3': o('M33 4h7v20h-7z', '#a0573e') + o('M32 3h9v3h-9z', '#c9bda6') + ofen + zahl(3),
  'ofen-4': ofen + o('M1 27h11v3H1zM1 38h11v3H1z', H) + o('M2 30h9l-1.5 4 1.5 4H2l1.5-4z', '#83523a') + zahl(4), 'ofen-5': o('M33 2h7v22h-7zM8 2h7v22H8z', '#a0573e') + o('M32 1h9v3h-9zM7 1h9v3H7z', '#c9bda6') + ofen + zahl(5),
  'walze-2': walzen + zahl(2), 'walze-3': o('M7 4h5v40H7zM36 4h5v40h-5z', '#5f7f6a') + walzen + zahl(3), 'walze-4': walzen + schwungrad(12, 13) + zahl(4), 'walze-5': walzen + schwungrad(11, 13) + schwungrad(37, 13) + zahl(5),
  'lager-1': kasten(H, 24) + zahl(30), 'lager-2': kasten('#8f8da0', 20) + o('M10.500 29h27l-.4 3h-26.200z', E) + o('M28 29h20v18H28z', '#fff6e0') + `<text x="38" y="42" text-anchor="middle" font-size="12" font-weight="700" fill="${E2}">100</text>`,
  rinne: o('M3 6h17v18H3z', Z) + o('M6 24v-9a5.500 5.500 0 0 1 11 0v9z', E2) + o('M8 24c0-7 7-7 7 0z', G) + o('M9 22h34v13H9z', '#8d7b69') + o('M9 25h34v5H9z', G) + o('M9 26h34v2H9z', G2) + o('M31 34h13v11H31z', H2) + o('M33 36h9v7h-9z', G),
  'ofen-6': o('M12 44 17 12h14l5 32z', Z) + o('M15 8h18v5H15z', '#c9bda6') + o('M14.500 27h19l.5 3h-20z', E) + o('M18 44v-7a6 6 0 0 1 12 0v7z', E2) + o('M20 44c0-9 8-9 8 0z', G) + o('M18 8c0-4 3-4 4-8 3 3 6 4 6 8z', G) + zahl(8),
  sammel: lager(2), 'platz-1': lager(2) + zahl(25), 'platz-2': lager(3) + zahl(50), 'platz-3': lager(3) + o('M28 29h20v18H28z', '#fff6e0') + `<text x="38" y="42" text-anchor="middle" font-size="12" font-weight="700" fill="${E2}">100</text>`,
  aufzug: lift, 'plan-aufzug': plan(lift), 'rad-2': wasserrad + schild(60), 'rad-3': wasserrad + schild(120),
  kran: hebt, 'plan-kran': plan(hebt), 'kran-2': mast + l('M34 32V18m0 0-5 6m5-6 5 6', G, 4) + zahl(3), 'kran-3': mast + l('M34 32V18m0 0-5 6m5-6 5 6', G, 4) + zahl(4),
  winde: kessel('#5f7f6a') + o('M28 27h20v20H28z', '#fff6e0') + o('M30 31h16v2H30zM30 35h16v2H30zM30 40h16v2H30zM30 44h16v2H30z', R) + o('M30 33h16v2H30zM30 42h16v2H30z', '#6f4638'),
  'band-1': bandstueck + l('M5 8h7M3 14h9M5 20h7M17 14h15m0 0-5-5m5 5-5 5', G, 3),
  'band-2': bandstueck + o('M6 10h20v11H6z', '#5f7f6a') + o('M9 3h5v8H9z', E2) + k(35, 13, 8, E2) + k(35, 13, 5, '#f4ead5') + k(35, 13, 2, E2) + l('M24 16h11', E, 3) + l('M15 3c2-3 5 0 7-2', '#c9bda6', 3),
  // Drei Träger hintereinander an einem Stiel
  akkord: o('M6 4h6v40H6z', '#6f4638') + o('M4 4h2v40H4zM12 4h2v40h-2z', R) + [9, 21, 33].map((y) => l(`M20 ${y + 2}h12`, G, 3) + l(`M32 ${y + 2}l-4-4M32 ${y + 2}l-4 4`, G, 3) + o(`M35 ${y}h10v5H35z`, R)).join(''),
  'anzeige-1': zeitung(spalte(10, 22, 5) + spalte(24, 22, 5)), 'anzeige-2': zeitung(turm + spalte(8, 24, 4) + spalte(28, 24, 4)) + o('M40 3l2 5 5 .5-4 3.500 1.200 5L40 14.300 35.800 17 37 12l-4-3.500 5-.5z', M),
  'lehre-2': amboss + zahl(2), 'lehre-3': amboss + zahl(3),
  kantine: o('M4 38h40v5H4z', H2) + o('M9 20h26v14a5 5 0 0 1-5 5H14a5 5 0 0 1-5-5z', E) + `<ellipse cx="22" cy="20" rx="14" ry="4" fill="${E2}"/><ellipse cx="22" cy="20" rx="11" ry="2.6" fill="#d9853b"/>` + l('M25 19 38 5', M, 3) + l('M5 25h4M35 25h4', E2, 3) + l('M15 13c-2-3 2-4 0-8M22 12c-2-3 2-4 0-8', '#b9b3bf', 2.2),
  'plan-ruehren': plan(kessel('#e0a583')), 'plan-walzen': plan(kessel('#9cc2a8')),
};
export const symbol = (id) => `<svg viewBox="0 0 48 48" aria-hidden="true">${SYMBOLE[id] ?? ''}</svg>`;
export const hatSymbol = (id) => id in SYMBOLE;
// Kopf eines Arbeiters: Helm in der Farbe der Seltenheit, Hemd in der Farbe des Berufs
export const kopf = (helm, hemd, bart) => `<svg viewBox="0 0 48 48" aria-hidden="true">${o('M8 46c0-9 7-12 16-12s16 3 16 12z', hemd) + (bart ? '' : k(11, 27, 4.5, '#6b4327') + k(37, 27, 4.5, '#6b4327')) + k(24, 24, 12, '#eab98f') + (bart ? o('M12.500 25c4 3 7 1 11.500 1s7.500 2 11.500-1c1 9-5 15-11.500 15s-12.500-6-11.500-15z', '#8a5a34') + o('M20 30h8c0 4-8 4-8 0z', '#5a2f22') : o('M20 30c2 3 6 3 8 0z', '#b0543f')) + k(19.500, 23, 1.700, E2) + k(28.500, 23, 1.700, E2) + o('M10 19C10 1 38 1 38 19z', helm) + o('M6 18h36v4H6z', helm) + o('M6 20.500h36V22H6z', 'rgba(40,25,15,.28)') + o('M21.500 5h5v13h-5z', 'rgba(255,255,255,.35)')}</svg>`;
export const HAKEN = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 13l5 5L20 6" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
export const SCHLOSS = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 11V8a5 5 0 0 1 10 0v3" fill="none" stroke="currentColor" stroke-width="2.6"/><rect x="4" y="11" width="16" height="10" rx="2" fill="currentColor"/></svg>';
export const PFEIL = '<svg viewBox="0 0 24 24" aria-label="wird zu"><path d="M3 12h16M13 5l7 7-7 7" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
