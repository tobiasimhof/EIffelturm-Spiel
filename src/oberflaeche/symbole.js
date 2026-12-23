// Kleine Bilder für die Händler, selbst gezeichnet. Alle passen in ein Feld von 48 × 48.

const E = '#565467', E2 = '#3d3b4a', H = '#a9764c', H2 = '#7f5536', M = '#d9a441', G = '#ff8a1f', G2 = '#ffc861', R = '#8a5a48', Z = '#b9694d', W = '#8fb4cc';
const o = (d, f, mehr = '') => `<path d="${d}" fill="${f}" ${mehr}/>`;
const l = (d, f, b = 3) => `<path d="${d}" fill="none" stroke="${f}" stroke-width="${b}" stroke-linecap="round" stroke-linejoin="round"/>`;
const k = (x, y, r, f) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}"/>`;
const zahl = (n) => `<circle cx="38" cy="38" r="9" fill="#fff6e0" stroke="${E2}" stroke-width="2"/><text x="38" y="42.5" text-anchor="middle" font-size="13" font-weight="700" fill="${E2}">${n}</text>`;

const traeger = (y) => o(`M6 ${y}h36v4H6zM6 ${y + 9}h36v4H6z`, R) + o(`M6 ${y + 4}h36v5H6z`, '#6f4638');
const kelle = l('M22 24 41 7', E, 4) + o('M6 21h24l-3 17a5 5 0 0 1-5 4h-8a5 5 0 0 1-5-4z', E2) + `<ellipse cx="18" cy="21" rx="12" ry="4" fill="${G}"/><ellipse cx="18" cy="21" rx="7" ry="2" fill="${G2}"/>`;
const bandstueck = o('M3 27h42v9H3z', '#4a3a31') + o('M3 24h42v3H3zM3 36h42v3H3z', E) + k(8, 31.5, 3, M) + k(24, 31.5, 3, M) + k(40, 31.5, 3, M) + l('M30 6h9m0 0-4-4m4 4-4 4', G, 3);
const kran = o('M8 40h20v5H8z', H2) + o('M15 12h6v28h-6z', H) + l('M18 13 41 7', H2, 5) + l('M20 25 34 10', E, 3) + l('M40 8v14', '#5a4636', 2) + o('M34 22h12v8H34z', '#c2492a');
const ofen = o('M10 20h28v24H10z', Z) + o('M14 20 18 6h12l4 14z', '#a0573e') + o('M17 44V34a7 7 0 0 1 14 0v10z', E2) + o('M20 44c-1-6 3-6 3-11 4 3 6 6 5 11z', G) + o('M23 44c0-3 1-3 2-6 2 2 2 4 1 6z', G2);
const form = o('M4 20h40v18H4z', H2) + o('M9 24h30v10H9z', '#c9a873') + o('M12 25h24v8H12z', G) + o('M12 25h24v3H12z', G2);
const walzen = k(24, 14, 10, E) + k(24, 14, 3, M) + k(24, 38, 9, E) + k(24, 38, 3, M) + o('M2 24h20v4H2z', '#c2492a') + o('M26 24h20v4H26z', R);
const kessel = (f) => o('M6 38h36v5H6z', H2) + `<rect x="8" y="18" width="30" height="17" rx="8" fill="${f}"/>` + o('M15 18h4v17h-4zM28 18h4v17h-4z', M) + o('M10 6h7v13h-7z', E) + o('M8 4h11v4H8z', E2) + k(35, 34, 8, E2) + k(35, 34, 3, M);

const SYMBOLE = {
  schaufel: l('M40 7 22 25', H, 4) + o('M25 18 30 23 19 38c-4 5-11 5-13 3s-1-9 3-12z', E),
  eimer: l('M10 17C12 2 36 2 38 17', E, 3) + o('M8 17h32l-4 25H12z', '#8f8da0') + o('M9 23h30l-1 4H10z', M) + `<ellipse cx="24" cy="17" rx="16" ry="4" fill="#2c2b33"/>`,
  band: o('M10 17h11v7H10zM26 17h11v7H26z', '#b5603c') + bandstueck, 'transport-1': o('M10 17h11v7H10z', '#c2492a') + bandstueck,
  greifarm: kran, 'transport-2': kran + l('M4 8h7M2 14h7M4 20h7', G, 3),
  form, 'formen-1': form,
  ruehrmaschine: kessel('#c07a4f'), 'ofen-3': kessel('#c07a4f'),
  walzmotor: kessel('#5f7f6a'), 'walzwerk-3': kessel('#5f7f6a'),
  'werkzeuge-1': traeger(9) + traeger(26) + l('M15 5v37M33 5v37', H, 4) + zahl(2),
  'werkzeuge-2': kelle + zahl(3),
  'ofen-1': ofen + zahl(2), 'ofen-2': ofen + zahl(3), 'ofen-4': ofen + zahl(5),
  'formen-2': form + o('M8 12c4-5 8 3 12-1s8 3 12-1 6 1 8 0v5c-3 2-5-1-8 1s-8-3-12 1-8-3-12 1z', '#c9a873'),
  'formen-3': form + o('M14 2c4 6 6 8 6 12a6 6 0 0 1-12 0c0-4 2-6 6-12zM33 4c3 4 5 7 5 10a5 5 0 0 1-10 0c0-3 2-6 5-10z', W),
  'walzwerk-1': walzen + o('M38 2c3 5 5 7 5 10a5 5 0 0 1-10 0c0-3 2-5 5-10z', M),
  'walzwerk-2': walzen + l('M24 14h14V4h7', H, 4),
};
export const symbol = (id) => `<svg viewBox="0 0 48 48" aria-hidden="true">${SYMBOLE[id] ?? ''}</svg>`;
export const hatSymbol = (id) => id in SYMBOLE;
export const HAKEN = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 13l5 5L20 6" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
export const SCHLOSS = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 11V8a5 5 0 0 1 10 0v3" fill="none" stroke="currentColor" stroke-width="2.6"/><rect x="4" y="11" width="16" height="10" rx="2" fill="currentColor"/></svg>';
export const PFEIL = '<svg viewBox="0 0 24 24" aria-label="wird zu"><path d="M3 12h16M13 5l7 7-7 7" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
