// Macht Bilder von allen Arbeitsschritten zum Ansehen (test-output/).
// Aufruf: node tests/browser/bilder.cjs [name …]. Mit DICHTE=2 davor werden sie doppelt so scharf. Prüft nichts selbst, außer dass keine Fehler gemeldet werden.

const { starte } = require('./hilfe.cjs');

const f = (id, x, z, zustand = 'leer', rest = 0, dreh = 0) => ({ id, art: 'form', x, z, dreh, zustand, rest, dauer: 5 });
// Ein gerades Band von a nach b, dazu die Waren darauf
const band = (id, [ax, az], [bx, bz], ware = []) => { const n = Math.round(Math.hypot(bx - ax, bz - az) / 0.5); return { id, zellen: Array.from({ length: n + 1 }, (_, i) => [ax + ((bx - ax) * i) / n, az + ((bz - az) * i) / n]), ware: ware.map(([art, ort, guete]) => ({ art, ort, ...(guete ? { guete } : {}) })) }; };
const arm = (id, x, z) => ({ id, art: 'greifarm', x, z, dreh: 0, rest: 0, hand: null });
const sammel = (id, x, z, traeger = 0, dreh = 0) => ({ id, art: 'sammel', x, z, dreh, traeger });
// Ab diesem Teil sind neun von zehn poliert, immer gleich verteilt. jedes: Jeder wievielte davon ist ein Glanzstück?
const gemischt = (ab, jedes = 0) => Array.from({ length: 18038 }, (_, i) => (i < ab || (i * 7919) % 10 === 0 ? 0 : jedes && (i * 104729) % jedes === 0 ? 2 : 1)).join('');
// k Ebenen des Schafts sind fertig, die Bühne steht darüber. dazu: so viele Teile sitzen an jeder Ecke schon von der nächsten
const schaft = (k, dazu) => { const davor = 2852 + (k <= 10 ? k * 90 : 900 + (k - 10) * 50), je = dazu.map((n) => davor + n); return { platziert: je.reduce((a, b) => a + b), jePfeiler: je, gekauft: AUFZUG_DA, aufzug: { y: 18.432, nach: 'etage', buehne: 37.024 + (k + 1) * 2.324 }, bauten: VIELE, zahlen: true, guete: gemischt(5000, 3), hand: { art: 'traeger', menge: 6 }, staerke: { stufe: 6, xp: 0 } }; };
// k Abschnitte der Spitze sind fertig. Ab dem ersten ist die Hebebühne weg
const spitze = (k, dazu) => { const davor = 4352 + [0, 70, 100, 125, 150][k], je = dazu.map((n) => davor + n); return { ...schaft(21, [0, 0, 0, 0]), platziert: je.reduce((a, b) => a + b), jePfeiler: je, aufzug: { y: k ? 88.152 : 18.432, nach: k ? 'drei' : 'etage', buehne: 88.152, oben: { traeger: 40 }, ...(k ? { abgebaut: true } : {}) } }; };
const AUFZUG_DA = ['transport-1', 'plan-kran', 'plan-aufzug', 'aufzug'];
const VIELE = [f(1, -0.9, -1.2, 'kuehlt', 4.5), f(2, -0.9, -2.2, 'fertig'), f(3, -0.9, -3.2, 'kuehlt', 1.5), f(4, -0.8, 0.4, 'leer', 0, 1),
  { id: 5, art: 'ruehrmaschine', x: -4.51, z: -0.75, dreh: 0, nr: 0 }, { id: 6, art: 'walzmotor', x: 3.41, z: -1.9, dreh: 0, nr: 0 }];
const bis = (name, n) => Array.from({ length: n - 1 }, (_, i) => `${name}-${i + 2}`);
const HAND = [...bis('schlag', 5), ...bis('trag', 4), ...bis('ofen', 5), ...bis('walze', 5)]; // alles aus der Anfangsphase
const ALLES = [...HAND, 'plan-ruehren', 'plan-walzen', 'transport-1'];
const NEUES = [...ALLES, 'rinne'];
const RINNE = { ...band(20, [-3, 0], [-2, 0]), rinne: true }; RINNE.zellen.push(...[0.5, 1, 1.5, 2, 2.5].map((d) => [-2, -d])); RINNE.ware = [{ art: 'eisen', ort: 5.4, ziel: 3 }, { art: 'eisen', ort: 2.6, ziel: 1 }];
const rinne = (id, ...zellen) => ({ id, zellen, ware: [], rinne: true });
const zeile = (z, von, bisX) => Array.from({ length: Math.round(Math.abs(bisX - von) * 2) + 1 }, (_, i) => [von + Math.sign(bisX - von) * i / 2, z]);
// Der Stamm läuft vom Ofen nach vorn, ein Ast nach rechts, einer nach links
const AESTE = [{ ...rinne(20, [-3, 0], [-3, 0.5], [-3, 1], [-3, 1.5], [-3, 2], [-3, 2.5], [-3, 3]), ware: [{ art: 'eisen', ort: 2.2, ziel: 3 }] }, { ...rinne(21, ...zeile(1.5, -2.5, 0.5)), ware: [{ art: 'eisen', ort: 4.6, ziel: 2 }] }, { ...rinne(22, ...zeile(3, -3.5, -5.5)), ware: [{ art: 'eisen', ort: 1.4, ziel: 4 }] }];
const AN_AESTEN = [f(1, -1.4, 0.65), f(2, 0.2, 0.65), f(3, -1.4, 2.35), f(4, -5, 3.85)];
const KRAN = [...ALLES, 'plan-kran', 'platz-1'];
const leut = (id, beruf, platz, selten = 'standard', stufe = 1, name = 'Luc', bart = true, mehr = {}) => ({ id, beruf, platz, selten, stufe, name, bart, lernt: null, zurueck: null, ...mehr });
// Der erste Pfeiler steht, und an fast jeder Maschine arbeitet jemand
const LEUTE = {
  platziert: 1530, automatik: true, kenntArbeiter: true, geld: 900, gekauft: [...ALLES, 'plan-kran', 'platz-1'],
  bauten: [f(1, -0.9, -1.2, 'kuehlt', 4), f(2, -0.9, -2.2, 'kuehlt', 3), f(3, -0.9, -3.2, 'kuehlt', 4.5), f(4, -0.8, 0.4), arm(8, 3.96, -1.5), { id: 6, art: 'walzmotor', x: 3.41, z: -1.9, dreh: 0, nr: 0 },
    { ...sammel(9, 2, -3.75, 23) }, { id: 10, art: 'kran', x: 2.85, z: -4.95, dreh: 0, wartet: 0, hand: 'traeger', menge: 10, hub: { zurueck: false, nach: 12, t: 0.5 } }, { ...sammel(12, 2, -5.74, 4), ebene: 1 }, sammel(13, 32.5, -4.5, 18)],
  arbeiter: [leut(100, 'ofen', 'ofen', 'premium', 3, 'Gaston'), leut(101, 'kuehlen', 'baute-1', 'standard', 2, 'Pierre'), leut(102, 'kuehlen', 'baute-2', 'super', 4, 'Colette', false), leut(103, 'walzwerk', 'walzwerk', 'standard', 1, 'Marcel'),
    leut(104, 'greifarm', 'baute-8', 'premium', 2, 'Odette', false), leut(105, 'kran', 'baute-10', 'mythisch', 5, 'Achille'), leut(106, 'monteur', 'baute-13', 'standard', 1, 'Henri'), leut(107, 'monteur', 'baute-13', 'super', 1, 'Yvette', false),
    leut(108, 'greifarm', null, 'standard', 1, 'Louis', true, { lernt: 40 }), leut(109, 'kuehlen', null, 'premium', 2, 'Marie', false, { lernt: 100 }), leut(110, 'kuehlen', null, 'standard', 1, 'Hugo'), leut(111, 'walzwerk', null, 'mythisch', 1, 'Simone', false), leut(112, 'kuehlen', null, 'super', 1, 'Basile')],
  markt: { rest: 131, leute: [{ beruf: 'monteur', selten: 'standard', name: 'Émile', bart: true }, { beruf: 'kuehlen', selten: 'mythisch', name: 'Margot', bart: false }, { beruf: 'ofen', selten: 'premium', name: 'Bernard', bart: true }] },
};
// Diese Arbeiter streiken gerade
const streik = (wer, mehr = {}) => ({ streik: { an: true, anteil: 1, wahl: 0, naechster: 15 }, arbeiter: LEUTE.arbeiter.map((a) => (wer.includes(a.id) ? { ...a, streik: 'an' } : a)), ...mehr });
const AUSSEN = [0, -6.22, -7.38, -8.52, -9.63, -10.71, -11.77, -12.8, -13.8]; // Vorderkante der Stege
const oben = (id, ebene, x, traeger = 0) => ({ ...sammel(id, x, AUSSEN[ebene] + 0.48, traeger), ebene });
const kran = (id, x, z, hub = null) => ({ id, art: 'kran', x, z, dreh: 0, wartet: 0, hand: hub ? 'traeger' : null, menge: hub ? 10 : 0, hub: hub && { zurueck: false, ...hub } });
const reihe = (n, zustand = 'fertig') => Array.from({ length: n }, (_, i) => f(i + 1, i < 3 ? -0.9 : 0.5, -1.2 - (i % 3), zustand, zustand === 'kuehlt' ? 3 : 0));
// Am Erzhaufen, von vorn gesehen. taste: so lange klicken, bis das Bild gemacht ist
const amErz = (schlag, trag, menge) => ({ figur: { x: -5.6, z: 1.7 }, los: { erz: 0.4, kohle: 0 }, hand: menge ? { art: 'erz', menge } : null, gekauft: [...bis('schlag', schlag), ...bis('trag', trag)], klopfe: true, hin: [-6.9, 0.45, 1.3] });

// Ein Band vom Walzwerk, das sich in drei Richtungen teilt. menge: so viele Träger auf jedem Stück Weg
const lang = (id, ecken, mehr = {}) => { const zellen = [ecken[0]]; for (const [x, z] of ecken.slice(1)) while (zellen.at(-1)[0] !== x || zellen.at(-1)[1] !== z) { const [a, b] = zellen.at(-1); zellen.push([a + Math.sign(x - a) / 2, b + Math.sign(z - b) / 2]); } return { id, zellen, ware: Array.from({ length: Math.floor(zellen.length / 2.4) }, (_, i) => ({ art: 'traeger', ort: zellen.length - 1.3 - i * 2.4 })).filter((w) => w.ort >= 0), ...mehr }; };
const ABZWEIG = { gekauft: ALLES, platziert: 1500, anlagen: { arbeiter: { x: 17.3, z: -1, dreh: 0 }, schule: { x: 20.9, z: -1.1, dreh: 0 } }, geld: 60, walzwerk: { traeger: 20 }, bauten: [f(1, -0.9, -1.2), arm(8, 3.96, -1.5), sammel(9, 15, -2.25, 6), sammel(11, 12, 1.75, 5), sammel(12, 12, -6.25, 6)],
  baender: [lang(20, [[4.5, -1.5], [4.5, -2.5], [14, -2.5]]), lang(21, [[12, -2], [12, 1]], { ab: [12, -2.5] }), lang(22, [[12, -3], [12, -5.5]], { ab: [12, -2.5] })] };

// Zwei Öfen und zwei Walzwerke, jeder Ofen mit eigener Gießrinne. Schafft rund 50 Träger je Minute
const werkOfen = (id, x, z, dreh, mehr = {}) => ({ id, art: 'ofen', x, z, dreh, erz: 14, kohle: 12, fluessig: 0, schmilzt: 0, rest: 0, dauer: 13.3, ...mehr });
const werkWalze = (id, x, z, dreh, mehr = {}) => ({ id, art: 'walzwerk', x, z, dreh, bloecke: 0, traeger: 0, lauf: 0, ...mehr });
const guss = (id, ecken, ware) => lang(id, ecken, { rinne: true, ware: ware.map(([ort, ziel]) => ({ art: 'eisen', ort, ziel })) });
const viel = (zahl, art, ab, abstand = 1.5) => ({ ware: Array.from({ length: zahl }, (_, i) => ({ art, ort: ab + (zahl - 1 - i) * abstand })) });
// Vier Öfen an einem Band, auf dem Erz und Kohle zusammen fahren
const VIERER = { platziert: 3000, automatik: true, kenntArbeiter: true, gekauft: [...KRAN, 'rinne', 'ofen-6', 'lager-2', 'band-1'], geld: 900, ofen: { erz: 20, kohle: 20, schmilzt: 8, rest: 6, dauer: 13.3 }, anlagen: { ofen: { x: -3.75, z: -1.25, dreh: 0 }, erz: { x: -7.75, z: -9.5, dreh: 0 }, kohle: { x: -7.75, z: -6.25, dreh: 0 } }, bauten: [
  { id: 5, art: 'ruehrmaschine', x: -5.01, z: -0.75, dreh: 0, nr: 0 }, ...[-3.75, 1.25, 3.75].map((z, i) => werkOfen(10 + i, -3.75, z, 0, { schmilzt: 8, rest: 3 + i * 3 })), arm(20, -6.05, -10), arm(21, -6.05, -9), arm(22, -6.05, -7), arm(23, -6.05, -6)],
  baender: [lang(40, [[-5.5, -10], [-5.5, 3.5], [-5, 3.5]], { ware: Array.from({ length: 14 }, (_, i) => ({ art: i % 2 ? 'erz' : 'kohle', ort: 27 - i * 1.9 })) }), ...[-4, -1.5, 1].map((z, i) => ({ id: 41 + i, zellen: [[-5, z]], ware: [], ab: [-5.5, z] }))] };
// Vier Öfen, Erz und Kohle auf eigenen Bändern: Die Kohle führt vor jedem Ofen mit einer Brücke über das Erz
const BRUECKEN = { ...VIERER, anlagen: { ...VIERER.anlagen, kohle: { x: -9.25, z: -6.25, dreh: 0 } }, bauten: [VIERER.bauten[0], ...[-4.25, 1.75, 4.75].map((z, i) => werkOfen(10 + i, -3.75, z, 0, { schmilzt: 8, rest: 3 + i * 3 })), arm(20, -6.05, -10), arm(21, -6.05, -9), arm(22, -7.55, -7), arm(23, -7.55, -6)],
  baender: [lang(40, [[-5.5, -10], [-5.5, 4.5], [-5, 4.5]], viel(14, 'erz', 1, 2.1)), ...[-4.5, -1.5, 1.5].map((z, i) => ({ id: 41 + i, zellen: [[-5, z]], ware: [], ab: [-5.5, z] })),
    lang(44, [[-7, -7], [-7, 3.5], [-3.5, 3.5]], { ...viel(16, 'kohle', 0.6, 1.7), hoch: [24] }), ...[-5.5, -2.5, 0.5].map((z, i) => lang(45 + i, [[-6.5, z], [-3.5, z]], { ...viel(3, 'kohle', 0.9, 1.6), hoch: [2], ab: [-7, z] }))] };
const HALLE = { platziert: 3000, gekauft: KRAN, geld: 800, ofen: { erz: 20, kohle: 20, schmilzt: 8, rest: 6, dauer: 13.3 }, walzwerk: { bloecke: 1, traeger: 1, lauf: 0.6 }, bauten: [
  { id: 5, art: 'ruehrmaschine', x: -4.51, z: -0.75, dreh: 0, nr: 0 }, { id: 6, art: 'walzmotor', x: 3.41, z: -1.9, dreh: 0, nr: 0 },
  werkOfen(10, -3.25, 3.25, 1, { schmilzt: 8, rest: 5 }), werkWalze(11, 5.25, 3, 0, { bloecke: 2, traeger: 1, lauf: 0.5 }),
  arm(12, -5.5, 0.5), arm(13, -5.4, 2.2), arm(14, -5.4, -3.4), arm(15, -8.4, -3.4), arm(16, 0.4, -2.5), arm(17, 0, 0.6), arm(18, 0.5, 5.4), arm(19, 4, -2.4), arm(20, 6.9, 3),
  f(21, -0.9, -1.5, 'kuehlt', 4), f(22, -0.9, -2.5, 'kuehlt', 2), f(23, -0.9, -3.5, 'fertig'), ...[-0.5, 0.5, 1.5].flatMap((x, i) => [f(24 + 2 * i, x, 1.9, 'kuehlt', 1.5 + i, 1), f(25 + 2 * i, x, 4.1, i ? 'kuehlt' : 'leer', 3, 1)]), sammel(30, 4.2, -3.5, 12), sammel(31, 8.5, 3.75, 22)],
  baender: [lang(40, [[-5, 0], [-5, -1.5], [-4.5, -1.5]], viel(2, 'erz', 0.5)), lang(41, [[-5, 3], [-4.5, 3]]), lang(42, [[-5, -3], [-5, -2.5], [-3, -2.5]], viel(3, 'kohle', 0.5)), lang(43, [[-9, -3], [-9, 5], [-3.5, 5], [-3.5, 4.5]], viel(12, 'kohle', 1, 2)),
    guss(44, [[-3, 0], [-2, 0], [-2, -4]], [[7, 23]]), guss(45, [[-2, 3], [2, 3]], [[4.4, 28], [1.6, 25]]), lang(46, [[1, -2.5], [1, -1.5], [1.5, -1.5]], viel(2, 'block', 0.6)),
    lang(47, [[0.5, 0.5], [3, 0.5], [3, 3], [4, 3]], viel(5, 'block', 1, 2)), lang(48, [[1, 5], [3, 5], [3, 3.5]], viel(3, 'block', 1, 2))] };

// hin: welche Station oder Stelle [x, Höhe, z] man anschaut. taste: gedrückt halten. warte: Millisekunden bis zum Bild
const BILDER = {
  anfang: {},
  schmelzen: { hin: 'ofen', figur: { x: -2.6, z: 0.1 }, ofen: { schmilzt: 1, rest: 3 } },
  giessen: { hin: [-0.9, 0.17, -1.2], figur: { x: -0.9, z: -0.4 }, hand: { art: 'kelle', menge: 2 } },
  schlag1: amErz(1, 1, 0), schlag2: amErz(2, 2, 1), schlag3: amErz(3, 2, 1), schlag4: amErz(4, 3, 2), schlag5: amErz(5, 4, 3),
  korb: { ...amErz(3, 2, 2), klopfe: false, figur: { x: -4.4, z: 1.4 }, hin: 'ofen' },
  eimer: { ...amErz(4, 3, 3), klopfe: false, figur: { x: -4.4, z: 1.4 }, hin: 'ofen' },
  karre: { ...amErz(5, 4, 5), klopfe: false, figur: { x: -4.4, z: 1.4 }, hin: 'ofen' },
  auflegen: { hin: 'walzwerk', figur: { x: 2.4, z: -0.5 }, hand: { art: 'block', menge: 5 }, walzwerk: { bloecke: 2 }, gekauft: HAND, bauten: reihe(5, 'leer') },
  walzen: { hin: [2.5, 0.7, -1.5], figur: { x: 2.4, z: -0.5 }, gekauft: bis('walze', 3), walzwerk: { bloecke: 5 }, taste: 'e' },
  walzen5: { hin: [2.5, 0.7, -1.5], figur: { x: 2.4, z: -0.5 }, gekauft: HAND, walzwerk: { bloecke: 5 }, taste: 'e' },
  'traeger-tragen': { hin: [0.7, 0.6, -4.9], figur: { x: 1.4, z: -2.8 }, gekauft: HAND, bauten: reihe(5, 'kuehlt'), hand: { art: 'traeger', menge: 5 } },
  ofen5: { hin: [-3.25, 1.1, -1.25], figur: { x: -2.45, z: 0.75 }, gekauft: HAND, bauten: reihe(5), ofen: { schmilzt: 5, rest: 3 } },
  ofen3: { hin: [-3.25, 1.1, -1.25], figur: { x: -2.45, z: 0.75 }, gekauft: [...bis('ofen', 3), ...bis('walze', 3)], ofen: { schmilzt: 3, rest: 3 } },
  // Sammelstation: die vier Größen, mit Band, beim Hinstellen, im Techbaum und beim Händler
  sammel: { hin: [0.5, 0.35, -4.75], figur: { x: 1.9, z: -3.1 }, gekauft: ALLES, platziert: 380, walzwerk: { traeger: 9 }, bauten: [f(1, -0.9, -1.2), arm(2, 3.96, -1.5), sammel(9, 0.5, -4.75, 7)], baender: [{ id: 3, zellen: [[4, -2], [4, -2.5], [4, -3], [4, -3.5], [4, -4], [4, -4.5], [4, -5], [3.5, -5], [3, -5], [2.5, -5], [2, -5], [1.5, -5]], ware: [{ art: 'traeger', ort: 10.8 }, { art: 'traeger', ort: 9.2 }, { art: 'traeger', ort: 6 }] }] },
  'sammel-25': { hin: [0.5, 0.35, -4.75], figur: { x: 1.4, z: -3.2 }, gekauft: [...ALLES, 'platz-1'], platziert: 380, bauten: [f(1, -0.9, -1.2), sammel(9, 0.5, -4.75, 25)], hand: { art: 'traeger', menge: 3 } },
  'sammel-50': { hin: [0.5, 0.45, -4.75], figur: { x: 1.7, z: -3.1 }, gekauft: [...ALLES, 'platz-1', 'platz-2'], platziert: 380, bauten: [f(1, -0.9, -1.2), sammel(9, 0.5, -4.75, 41, 1)] },
  'sammel-100': { hin: [0.5, 0.6, -4.75], figur: { x: 2.1, z: -2.6 }, gekauft: [...ALLES, 'platz-1', 'platz-2', 'platz-3'], platziert: 380, bauten: [f(1, -0.9, -1.2), sammel(9, 0.5, -4.75, 100), sammel(10, 3, -4.75, 63)] },
  'sammel-stellen': { hin: [1.4, 0, -4.2], figur: { x: 1.6, z: -2.2 }, gekauft: ALLES, platziert: 380, bauten: [f(1, -0.9, -1.2)], lager: [{ id: 9, art: 'sammel', traeger: 6 }], bau: true },
  'techbaum-baustelle': { hin: 'upgrades', figur: { x: 9.2, z: 0.5 }, geld: 90, automatik: true, gekauft: ALLES, taste: 'e', seite: 'turm', ware: 'platz-1' },
  'sammel-kaufen': { hin: 'werkzeuge', figur: { x: 6.4, z: 0.5 }, geld: 90, automatik: true, gekauft: ALLES, taste: 'e', ware: 'sammel' },
  maschinen: { hin: [0.3, 0.5, -1.5], figur: { x: 0.6, z: 1.6 }, bauten: VIELE, gekauft: ALLES, ofen: { schmilzt: 3, rest: 3 }, walzwerk: { bloecke: 3, traeger: 2 }, hand: { art: 'traeger', menge: 3 }, platziert: 700 },
  // Arbeiter: der Stand, das Fenster, die Ausbildung und alle sechs Berufe bei der Arbeit
  werber: { hin: [18.6, 1, -1], figur: { x: 18.4, z: 2.6 }, ...LEUTE, zahlen: true },
  'leute-neu': { hin: 'arbeiter', figur: { x: 12, z: 0.4 }, ...LEUTE, geld: 640, taste: 'e', klickt: '[data-neu="1"]' },
  'leute-erster': { hin: 'arbeiter', figur: { x: 12, z: 0.4 }, platziert: 500, automatik: true, kenntArbeiter: true, geld: 60, gekauft: ALLES, bauten: VIELE, markt: { rest: 120, leute: [{ beruf: 'ofen', selten: 'super', name: 'Gaston', bart: true }, { beruf: 'greifarm', selten: 'standard', name: 'Odette', bart: false }, { beruf: 'walzwerk', selten: 'premium', name: 'Henri', bart: true }] }, taste: 'e', klickt: '[data-neu="0"]' },
  'leute-mannschaft': { hin: 'schule', figur: { x: 12.1, z: -3.1 }, ...LEUTE, hand: null, taste: 'e', klickt: '[data-wer="102"]' },
  // Streik: der Löschwagen am Eingang, wer nicht mehr arbeitet, und der Wasserstrahl
  'streik-eingang': { hin: [0, 0.75, 7.8], figur: { x: -0.4, z: 4.1 }, ...LEUTE, ...streik([101, 102]), hand: null, laeuftWeiter: 3 },
  'streik-weit': { hin: [0, 1, 7.8], figur: { x: 4.5, z: -0.5 }, ...LEUTE, ...streik([101, 102]), hand: null, laeuftWeiter: 3 },
  'streik-spritzen': { hin: [-0.6, 0.35, -2.1], figur: { x: 1.4, z: -0.6 }, ...LEUTE, ...streik([100, 101, 102, 103, 104]), hand: { art: 'schlauch', menge: 1 }, taste: 'e', laeuftWeiter: 0.5 },
  'streik-schlauch': { hin: [-0.8, 0.35, -2.2], figur: { x: 0.8, z: 0.6 }, ...LEUTE, ...streik([100, 101, 102, 103, 104]), hand: { art: 'schlauch', menge: 1 } },
  'streik-schild': { hin: [-0.42, 0.35, -1.2], figur: { x: 0.35, z: -0.6 }, ...LEUTE, ...streik([100, 101, 102, 103, 104]), hand: { art: 'erz', menge: 1 } },
  'streik-karte': { hin: 'schule', figur: { x: 12.1, z: -3.1 }, ...LEUTE, ...streik([101, 104, 107]), hand: null, taste: 'e', klickt: '[data-wer="101"]' },
  kantine: { hin: [21.5, 0.8, -1.4], figur: { x: 21.2, z: 0.5 }, ...LEUTE, gekauft: [...KRAN, 'lehre-2', 'lehre-3', 'kantine'] },
  'techbaum-anzeige': { hin: 'upgrades', figur: { x: 9.2, z: 0.5 }, ...LEUTE, geld: 9000, taste: 'e', seite: 'leute', ware: 'anzeige-1' },
  'techbaum-anzeige-2': { hin: 'upgrades', figur: { x: 9.2, z: 0.5 }, ...LEUTE, gekauft: [...KRAN, 'anzeige-1'], taste: 'e', seite: 'leute', ware: 'anzeige-2' },
  'techbaum-kantine': { hin: 'upgrades', figur: { x: 9.2, z: 0.5 }, ...LEUTE, taste: 'e', seite: 'leute', ware: 'kantine' },
  schule: { hin: [12.4, 0.5, -4.3], figur: { x: 12.4, z: -2.2 }, ...LEUTE, gekauft: [...KRAN, 'lehre-2'] },
  'techbaum-leute': { hin: 'upgrades', figur: { x: 9.2, z: 0.5 }, ...LEUTE, taste: 'e', seite: 'leute', ware: 'lehre-2' },
  'leute-ofen': { hin: [-3.1, 1.45, -1], figur: { x: -2.2, z: 0.7 }, ...LEUTE, ofen: { schmilzt: 5, rest: 4, dauer: 5 } },
  'leute-formen': { hin: [-0.9, 0.3, -2], figur: { x: 0.5, z: -1.3 }, ...LEUTE },
  'leute-walze': { hin: [2.75, 0.5, -1.1], figur: { x: 3.6, z: 0.6 }, ...LEUTE, walzwerk: { bloecke: 5 } },
  'leute-greifarm': { hin: [3.96, 0.3, -1.4], figur: { x: 5.2, z: -0.5 }, ...LEUTE },
  'leute-kran': { hin: [2.85, 0.4, -4.8], figur: { x: 3.9, z: -3.4 }, ...LEUTE },
  'leute-monteur': { hin: [32.5, 0.4, -5.2], figur: { x: 32, z: -2.6 }, ...LEUTE, laeuftWeiter: 2.4 },
  'leute-steg': { hin: [5.8, 2, -5.9], figur: { x: 5.2, z: -3 }, ...LEUTE, platziert: 1100, gesetzt: [], bauten: [f(1, -0.9, -1.2), sammel(9, 2, -3.75, 25), { ...sammel(12, 3, -5.74, 20), ebene: 1 }], arbeiter: [leut(106, 'monteur', 'baute-9', 'standard', 1, 'Henri'), leut(107, 'monteur', 'baute-12', 'super', 1, 'Yvette', false)], laeuftWeiter: 3.4 },
  'leute-tragen': { hin: [-0.9, 0.2, -2.2], figur: { x: 0.6, z: -0.6 }, ...LEUTE, hand: { art: 'arbeiter', menge: 3, wer: [110, 111, 112] } },
  // Am Turm: Träger selbst einsetzen, Treppe, Stege, Abkürzungen
  fuesse: { hin: [-0.9, 0.7, -7], figur: { x: -0.3, z: -4.2 }, platziert: 3, hand: { art: 'traeger', menge: 1 } },
  einsetzen: { hin: [6.35, 2.27, -7.5], figur: { x: 5.2, z: -5.5 }, platziert: 75, hand: { art: 'traeger', menge: 3 }, staerke: { stufe: 3, xp: 0 } },
  eingesetzt: { hin: [6.35, 2.27, -7.5], figur: { x: 5.2, z: -5.5 }, platziert: 75, hand: { art: 'traeger', menge: 3 }, staerke: { stufe: 3, xp: 0 }, setzt: true },
  treppe: { hin: [4.4, 1.7, -7.4], figur: { x: 1.4, z: -2.6 }, platziert: 118 },
  bretter: { hin: [0, 1.7, -6.6], figur: { x: 2.2, z: -4 }, platziert: 118 },
  steg: { hin: [7.2, 3.6, -7.6], figur: { x: 2.6, y: 2.83, z: -6.9 }, platziert: 170, hand: { art: 'traeger', menge: 2 } },
  treppe2: { hin: [10.6, 5, -14], figur: { x: 9.6, y: 2.83, z: -8.2 }, platziert: 300 },
  hinunter: { hin: [5, 0, -1], figur: { x: 4.5, y: 7.3, z: -9.1 }, platziert: 610 },
  steg3: { hin: [2.6, 8.6, -14], figur: { x: 1.6, y: 7.3, z: -9.2 }, platziert: 610, hand: { art: 'traeger', menge: 2 } },
  oben: { hin: [2, 0, 2], figur: { x: 7, y: 18.44, z: -14.7 }, platziert: 1400 },
  heu: { hin: [-3.9, 0.3, -8.6], figur: { x: -4.4, z: -5.6 }, platziert: 118 },
  sturz: { hin: [2, 3, -8], figur: { x: 2.6, z: -4 }, platziert: 230, faellt: 7 },
  geruest: { hin: [5, 6, -12], figur: { x: -5, z: 3 }, platziert: 1000, zahlen: true },
  seite: { hin: [8, 7, -14], figur: { x: 14.6, z: -4 }, platziert: 1400 },
  // Ein Bauabschnitt wird fertig, vorher und in dem Moment
  abschnitt: { hin: [0.4, 0.9, -8], figur: { x: -2.2, z: -4.6 }, platziert: 12, hand: { art: 'traeger', menge: 1 } },
  abschnitt2: { hin: [2.4, 1.6, -9], figur: { x: 2.6, z: -4.4 }, platziert: 70 },
  praemie: { hin: [-0.77, 1.71, -14.56], figur: { x: 1.1, z: -13 }, platziert: 63, hand: { art: 'traeger', menge: 1 }, abgeben: true },
  hinstellen: { hin: [0.2, 0, -0.4], figur: { x: -0.3, z: 1.6 }, lager: [f(9, 0, 0)], bau: true },
  'passt-nicht': { hin: [-1.2, 0, -1], figur: { x: -1.6, z: 0.6 }, lager: [f(9, 0, 0)], bau: true },
  'formen-linie': { hin: [1.1, 0, 0.75], figur: { x: 0.4, z: 3 }, bauten: [f(1, -0.9, -1.2), f(2, -0.9, -0.1), f(3, -0.9, 1), f(4, 1.1, -0.1)], lager: [f(9, 0, 0)], bau: true },
  einrasten: { hin: [-4.3, 0.2, -0.6], figur: { x: -4.2, z: 1.6 }, lager: [{ id: 9, art: 'ruehrmaschine' }], bau: true },
  haendler: { hin: [7.8, 0.9, -0.6], figur: { x: 7.6, z: 2.2 }, geld: 30 },
  werkzeuge: { hin: 'werkzeuge', figur: { x: 6.4, z: 0.5 }, geld: 20, gekauft: ['schlag-2', 'schlag-3', 'trag-2'], taste: 'e', ware: 'schlag-4' },
  techbaum: { hin: 'upgrades', figur: { x: 9.2, z: 0.5 }, geld: 24, gekauft: ['ofen-2', 'walze-2', 'walze-3'], taste: 'e', ware: 'ofen-3' },
  'techbaum-spaeter': { hin: 'upgrades', figur: { x: 9.2, z: 0.5 }, geld: 60, gekauft: HAND, taste: 'e', ware: 'plan-ruehren' },
  meldung: { hin: 'werkzeuge', figur: { x: 6.4, z: 0.5 }, geld: 20, gekauft: ['schlag-2', 'schlag-3'], taste: 'e', ware: 'schlag-4', kauf: true },
  meilenstein: { hin: 'walzwerk', figur: { x: 2.4, z: -0.5 }, gekauft: HAND, bauten: reihe(5, 'leer'), walzwerk: { bloecke: 5 }, platziert: 260, walze: true },
  'arm-hinstellen': { hin: [-0.9, 0, -0.5], figur: { x: 0.6, z: 1.6 }, gekauft: ALLES, lager: [{ id: 9, art: 'greifarm' }], bau: true },
  'arm-ofen': { hin: [-2.9, 0, 0], figur: { x: -2.4, z: 2 }, gekauft: ALLES, lager: [{ id: 9, art: 'greifarm' }], bau: true },
  // Zwei angesetzte Bänder und ein seitlich mündendes, dem der Greifarm fehlt
  'band-ansetzen': { hin: [3.2, 0, -4], figur: { x: 5.4, z: -2.2 }, gekauft: ALLES, bauten: [f(1, -0.9, -1.2), arm(2, 3.96, -1.5)], baender: [band(3, [4, -2], [4, -4], [['traeger', 1.2]]), { id: 4, zellen: [[3.5, -4], [3, -4], [2.5, -4], [2, -4], [2, -4.5], [2, -5], [1.5, -5]], ware: [{ art: 'traeger', ort: 0.4 }] }, band(5, [6, -3.5], [4.5, -3.5])], walzwerk: { traeger: 4 } },
  'band-anfang': { hin: [4, 0, -2.2], figur: { x: 5.6, z: -3.6 }, gekauft: ALLES, geld: 20, bauten: [f(1, -0.9, -1.2), arm(2, 3.96, -1.5)], walzwerk: { traeger: 4 }, taste: 'b' },
  // Eingänge: Rampe am Walzwerk, Klappen am Ofen, die kleinen Maschinen
  einlauf: { hin: [2, 0.4, -1.5], figur: { x: 0.9, z: 0.6 }, gekauft: ALLES, bauten: [f(1, -0.9, -1.2), arm(2, 0.21, -1.8), arm(4, 3.96, -1.5), { id: 6, art: 'walzmotor', x: 3.41, z: -1.9, dreh: 0, nr: 0 }], baender: [{ id: 3, zellen: [[1, -3], [1, -2.5], [1, -2], [1, -1.5], [1.5, -1.5]], ware: [{ art: 'block', ort: 4.35 }, { art: 'block', ort: 2.6 }, { art: 'block', ort: 1 }] }], walzwerk: { bloecke: 2, traeger: 1 } },
  klappen: { hin: [-3.6, 0.5, -1.6], figur: { x: -5.4, z: -3.6 }, gekauft: ALLES, bauten: [f(1, -0.9, -1.2)], baender: [{ id: 3, zellen: [[-5, 0.5], [-5, 0], [-5, -0.5], [-5, -1], [-5, -1.5], [-4.5, -1.5]], ware: [{ art: 'erz', ort: 5.3 }, { art: 'erz', ort: 3 }] }, { id: 4, zellen: [[-4, -3], [-3.5, -3], [-3, -3], [-3, -2.5]], ware: [{ art: 'kohle', ort: 3.2 }, { art: 'kohle', ort: 1 }] }], ofen: { schmilzt: 3, rest: 3 } },
  ruehrt: { hin: [-3.6, 0.5, -0.6], figur: { x: -3.7, z: 1.3 }, bauten: VIELE, gekauft: ALLES, ofen: { schmilzt: 3, rest: 3 } },
  walzmotor: { hin: [3, 0.7, -1.7], figur: { x: 4.6, z: -3.1 }, bauten: VIELE, gekauft: ALLES, walzwerk: { bloecke: 3, traeger: 1 } },
  walzmotor2: { hin: [2.9, 0.7, -1.6], figur: { x: 3.1, z: 0.6 }, bauten: VIELE, gekauft: ALLES, walzwerk: { bloecke: 3, traeger: 1 } },
  tafeln: { hin: [0.2, 0.2, -1.4], figur: { x: 0.2, z: 3.4 }, gekauft: ALLES },
  // Anlagen umstellen und eine ganz anders aufgestellte Fabrik
  'ofen-umstellen': { hin: 'ofen', figur: { x: -3, z: 0.1 }, bauten: VIELE, gekauft: ALLES, bau: true, dann: [-1.4, 0, 1.6], dreht: 1 },
  'ofen-passt-nicht': { hin: 'ofen', figur: { x: -3, z: 0.1 }, bauten: VIELE, gekauft: ALLES, bau: true, dann: [-1.2, 0, -1.4] },
  umgebaut: { hin: [1, 0.3, -0.5], figur: { x: 1.2, z: 5 }, gekauft: ALLES, anlagen: { ofen: { x: -3.25, z: 2.75, dreh: 1 }, walzwerk: { x: 4, z: 1.75, dreh: 3 }, upgrades: { x: -4, z: -4.4, dreh: 0 }, erz: { x: -7, z: 4.6, dreh: 1 } }, bauten: [f(1, 0.2, 0.4)] },
  'band-fehlt': { hin: [3, 0, 1.4], figur: { x: 3.2, z: 3.6 }, gekauft: ALLES, baender: [band(3, [4.5, 1.5], [2, 1.5])] },
  'tisch-voll': { hin: 'walzwerk', figur: { x: 2.4, z: -0.5 }, walzwerk: { bloecke: 1, traeger: 1 } },
  'noch-ein-block': { hin: [-0.9, 0.17, -1.2], figur: { x: -0.9, z: -0.3 }, bauten: [f(1, -0.9, -1.2, 'fertig')], hand: { art: 'block', menge: 1 } },
  park: { hin: [8.2, 0.7, 5.2], figur: { x: 7.7, z: 2.6 }, staerke: { stufe: 2, xp: 0 } },
  'park-ganz': { hin: [10.6, 0.9, 5.2], figur: { x: 9.6, z: 0.9 } },
  laufband: { hin: [10.7, 0.62, 5.2], figur: { x: 10.7, z: 3.95 }, tempo: { stufe: 2, xp: 40 }, uebt: { ort: 7.05, nr: 7, serie: 6, sperre: 0, takt: 0.53 } },
  'laufband-treffer': { hin: [10.7, 0.62, 5.2], figur: { x: 10.7, z: 3.95 }, tempo: { stufe: 1, xp: 12 }, uebt: { ort: 7.95, nr: 8, serie: 6, sperre: 0, takt: 0.53 }, drueckt: true },
  glocke: { hin: [12.9, 1, 5.2], figur: { x: 12.9, z: 4.1 }, sprung: { stufe: 2, xp: 40 }, uebt: { kraft: 0.42, mitte: 0.7, breit: 0.2, serie: 3, sperre: 0 }, haelt: true },
  'glocke-sprung': { hin: [12.9, 1, 5.2], figur: { x: 12.9, z: 4.1 }, sprung: { stufe: 2, xp: 40 }, uebt: { kraft: 0.7, mitte: 0.7, breit: 0.2, serie: 3, sperre: 0 }, haelt: true, springt: true },
  'glocke-hoch': { hin: [12.9, 1, 5.2], figur: { x: 12.9, z: 4.1 }, sprung: { stufe: 5, xp: 0 } },
  trainieren: { hin: [8.2, 0.55, 5.2], figur: { x: 8.2, z: 4.3 }, staerke: { stufe: 2, xp: 18 } },
  stemmen: { hin: [8.2, 0.55, 5.2], figur: { x: 8.2, z: 4.3 }, staerke: { stufe: 4, xp: 40 }, stemmt: 'treffer' },
  daneben: { hin: [8.2, 0.55, 5.2], figur: { x: 8.2, z: 4.3 }, staerke: { stufe: 1, xp: 4 }, stemmt: 'daneben' },
  staerker: { hin: [8.2, 0.55, 5.2], figur: { x: 8.2, z: 4.3 }, staerke: { stufe: 2, xp: 104 }, stemmt: 'treffer' },
  'zu-schwer': { hin: [2.75, 0.6, -1.5], figur: { x: 2.4, z: -0.5 }, gekauft: ['walze-2', 'walze-3'], walzwerk: { bloecke: 0, traeger: 3 }, taste: 'e' },
  band: { hin: [3.4, 0.2, -3.2], figur: { x: 5.6, z: -3.4 }, bauten: [f(1, -0.9, -1.2), arm(2, 3.96, -1.5)], baender: [band(3, [4, -2], [4, -4.5], [['traeger', 4.4], ['traeger', 0.9]])], walzwerk: { traeger: 4 } },
  'band-ecke': { hin: [-4.6, 0, 0.2], figur: { x: -5.6, z: 2.6 }, bauten: [f(1, -0.9, -1.2), arm(2, -5.65, 0.62)], baender: [{ id: 3, zellen: [[-5, 0.5], [-5, 0], [-5, -0.5], [-5, -1], [-5, -1.5], [-4.5, -1.5]], ware: [{ art: 'erz', ort: 5.2 }, { art: 'erz', ort: 2.5 }, { art: 'erz', ort: 1 }] }, band(4, [-1, 3], [-4, 3], [['kohle', 5], ['kohle', 4], ['block', 2.5], ['traeger', 1]])] },
  // Bänder abzweigen: in drei Richtungen, von Nahem, beim Legen, und ein Greifarm mit zwei Bändern
  abzweig: { ...ABZWEIG, hin: [11.6, 0.1, -2.9], figur: { x: 14.6, z: 1.6 } },
  'abzweig-nah': { ...ABZWEIG, hin: [12, 0.1, -2.5], figur: { x: 11.2, z: -1.2 } },
  'abzweig-ziehen': { ...ABZWEIG, baender: ABZWEIG.baender.slice(0, 1), hin: [12, 0.13, -2.5], figur: { x: 13.6, z: 1.2 }, zieh: [-190, 150] },
  'abzweig-klick': { ...ABZWEIG, hin: [11, 0.13, -2.5], figur: { x: 10.4, z: -0.6 }, baut: true },
  // Abzweig an einer Ecke und am Ende vor einer Station, dazu ein Band, das von der Seite einmündet
  'abzweig-ecke': { ...ABZWEIG, hin: [13, 0.1, -2.6], figur: { x: 15.2, z: 0.6 }, bauten: [f(1, -0.9, -1.2), arm(8, 3.96, -1.5), sammel(9, 15, -4.25, 6), sammel(11, 14, 1.75, 5), sammel(12, 12, -6.25, 6)],
    baender: [lang(20, [[4.5, -1.5], [4.5, -2.5], [13, -2.5], [13, -4.5], [14, -4.5]]), lang(21, [[13.5, -2.5], [14, -2.5], [14, 1]], { ab: [13, -2.5] }), lang(22, [[14, -5], [14, -6.5], [13, -6.5]], { ab: [14, -4.5] }), lang(23, [[10.5, 0.5], [10.5, -2]])] },
  'arm-zwei-baender': { ...ABZWEIG, hin: [4.2, 0.3, -1.4], figur: { x: 6.3, z: -4.2 }, bauten: [f(1, -0.9, -1.2), arm(8, 3.96, -1.5), sammel(9, 9, -2.25, 6), sammel(11, 4.5, 3.75, 5)], baender: [lang(20, [[4.5, -1.5], [4.5, -2.5], [8, -2.5]]), lang(21, [[4.5, -1], [4.5, 3]])] },
  'arm-zuviel': { ...ABZWEIG, hin: [3.7, 0.4, -2.2], figur: { x: 5.9, z: -4.9 }, bauten: [f(1, -0.9, -1.2), arm(8, 3.96, -1.5), arm(10, 3.25, -2.55), sammel(9, 9, -2.25, 6)], baender: [lang(20, [[4.5, -1.5], [4.5, -2.5], [8, -2.5]]), lang(21, [[3.5, -3], [3.5, -4], [8, -4]])] },
  'band-ziehen': { hin: [0.6, 0, 0.8], figur: { x: 0.4, z: 3 }, geld: 20, gekauft: ALLES, zieh: [-330, -110] },
  'band-zu-lang': { hin: [0.6, 0, 0.8], figur: { x: 0.4, z: 3 }, geld: 5, gekauft: ALLES, zieh: [-330, -110] },
  // Mehrere Öfen an einem Band: im Betrieb und ohne Kohle
  'oefen-vier': { ...VIERER, hin: [-4.6, 0.3, -3], figur: { x: -8.8, z: 5.8 } },
  'oefen-fehlt': { ...VIERER, bauten: VIERER.bauten.filter((b) => b.id !== 22 && b.id !== 23), hin: [-4.6, 0.5, -1.5], figur: { x: -8, z: 1.5 } },
  bruecken: { ...BRUECKEN, hin: [-5, 0.3, -2], figur: { x: -9.6, z: 6 } },
  'bruecke-nah': { ...BRUECKEN, hin: [-5.4, 0.3, 0.3], figur: { x: -8.2, z: 2.2 } },
  'bruecke-durch': { ...BRUECKEN, baender: BRUECKEN.baender.map((b, i) => (i ? b : { ...b, ware: [21, 20, 15, 14, 9, 8].map((ort) => ({ art: 'erz', ort })) })), hin: [-5.5, 0.3, 0.5], figur: { x: -6.6, z: 2 } },
  'bruecke-ziehen': { ...BRUECKEN, gekauft: BRUECKEN.gekauft.filter((g) => g !== 'rinne'), baender: BRUECKEN.baender.slice(0, 5), hin: [-7, 0.13, -2.5], figur: { x: -8.6, z: 0.3 }, zieh: [330, -25] },
  'bruecke-rinne': { hin: [-2.4, 0.25, 0.1], figur: { x: -0.3, z: 0.2 }, gekauft: NEUES, bauten: [f(1, -0.9, -1.2), f(2, -0.9, 1.2), f(3, -0.9, -2.2)], baender: [RINNE, lang(30, [[-2.5, 3], [-2.5, -3]], { ...viel(6, 'erz', 0.8, 1.9), hoch: [6] })], ofen: { fluessig: 3, schmilzt: 3, rest: 2, erz: 14, kohle: 9 } },
  'laden-dampf': { hin: 'upgrades', figur: { x: 9.2, z: 0.5 }, geld: 520, platziert: 1500, automatik: true, gekauft: [...ALLES, 'band-1'], taste: 'e', ware: 'band-2' },
  // Gießrinne: beim Verlegen, im Betrieb und ohne Form
  'rinne-anfang': { hin: [-3.1, 0, 0.1], figur: { x: -1.6, z: 2.4 }, gekauft: NEUES, geld: 80, taste: 'b' },
  'rinne-ziehen': { hin: [-3.1, 0, 0.1], figur: { x: -1.2, z: 2 }, gekauft: NEUES, geld: 80, zieh: [330, 40] },
  rinne: { hin: [-2, 0.2, -0.6], figur: { x: -1.2, z: 2 }, gekauft: NEUES, bauten: [f(1, -0.9, -1.2), f(2, -0.9, 1.2), f(3, -0.9, -2.2), f(4, -3.1, 1.2)], baender: [RINNE], ofen: { fluessig: 3, schmilzt: 3, rest: 2, erz: 14, kohle: 9 } },
  'rinne-nah': { hin: [-2.6, 0.2, 0], figur: { x: -1.7, z: 1 }, gekauft: NEUES, bauten: [f(1, -0.9, -1.2), f(2, -0.9, 1.6), f(3, -0.9, -2.2)], baender: [RINNE], ofen: { fluessig: 3, schmilzt: 3, rest: 2, erz: 14, kohle: 9 } },
  'rinne-aeste': { hin: [-2.6, 0, 1.7], figur: { x: -1.4, z: 4.9 }, gekauft: NEUES, bauten: AN_AESTEN, baender: AESTE, ofen: { fluessig: 3, schmilzt: 3, rest: 2, erz: 14, kohle: 9 } },
  'rinne-aeste-nah': { hin: [-3, 0.2, 1.5], figur: { x: -2.1, z: 3 }, gekauft: NEUES, bauten: AN_AESTEN, baender: AESTE, ofen: { fluessig: 3, schmilzt: 3, rest: 2, erz: 14, kohle: 9 } },
  'rinne-abzweigen': { hin: [-3, 0.1, 1.5], figur: { x: -1.6, z: 3.6 }, gekauft: NEUES, geld: 80, bauten: AN_AESTEN, baender: [{ ...AESTE[0], ware: [] }], taste: 'b' },
  // Greifarm: der Kreis beim Hinstellen, und einer für drei Formen
  'arm-stellen': { hin: [0.4, 0, 1.9], figur: { x: 1.9, z: 4.4 }, gekauft: ALLES, bauten: [f(1, -0.9, 1, 'fertig'), f(2, -0.9, 2, 'fertig'), f(3, -0.9, 3, 'fertig')], lager: [{ id: 9, art: 'greifarm' }], bau: true },
  'arm-drei': { hin: [0, 0.4, 1.9], figur: { x: 2.2, z: 3.9 }, gekauft: ALLES, bauten: [f(1, -0.9, 1, 'fertig'), f(2, -0.9, 2, 'kuehlt', 2), f(3, -0.9, 3, 'fertig'), { ...arm(9, 0.4, 2), hand: 'block', weg: 2, rest: 0.8, dauer: 1 }], baender: [{ id: 21, zellen: [[1, 2], [1, 1.5], [1, 1], [1, 0.5], [1, 0], [1, -0.5], [1, -1], [1, -1.5]], ware: [{ art: 'block', ort: 3 }] }] },
  'auf-form': { hin: [-1, 0, -3], figur: { x: 0.6, y: 0.3, z: 1 }, gekauft: ALLES, bauten: [f(1, 0.6, 1), f(2, -0.9, 1), f(3, -0.9, -1.2, 'fertig')] },
  hochofen: { hin: [-3.5, 2.3, -1.4], figur: { x: -5.2, z: 1.6 }, gekauft: [...NEUES, 'ofen-6', 'lager-1', 'lager-2'], ofen: { erz: 70, kohle: 40, schmilzt: 8, rest: 2 } },
  'ofen-lager': { hin: [-3.05, 1.3, -1.25], figur: { x: -1.6, z: 0.6 }, gekauft: [...NEUES, 'lager-1'], ofen: { erz: 25, kohle: 12, schmilzt: 3, rest: 2 } },
  'techbaum-fabrik': { hin: 'upgrades', figur: { x: 9.2, z: 0.5 }, geld: 308, automatik: true, gekauft: ALLES, taste: 'e', ware: 'rinne' },
  // Kran: am Boden, oben am Steg, über vier Ebenen, als Kette, beim Hinstellen und bei den Händlern
  kran: { hin: [2.4, 4.2, -6], figur: { x: 0.2, z: 3.6 }, gekauft: KRAN, platziert: 420, bauten: [sammel(9, 2, -3.75, 23), kran(10, 2.85, -4.95, { nach: 12, t: 5.6 }), oben(11, 1, 2.1, 4), oben(12, 2, 3, 7)] },
  'kran-oben': { hin: [2.8, 6, -7], figur: { x: 5, y: 5.06, z: -8.2 }, gekauft: KRAN, platziert: 420, bauten: [sammel(9, 2, -3.75, 23), kran(10, 2.85, -4.95, { nach: 12, t: 6.7 }), oben(11, 1, 2.1, 4), oben(12, 2, 3, 7)] },
  'kran-nah': { hin: [2.6, 0.7, -4.6], figur: { x: 0.9, z: -2 }, gekauft: [...KRAN, 'winde'], platziert: 420, bauten: [sammel(9, 2, -3.75, 23), kran(10, 2.85, -4.95, { nach: 12, t: 0.5 }), oben(12, 2, 3, 7)] },
  'kran-vier': { hin: [4, 5.6, -8], figur: { x: -4, z: 4 }, gekauft: [...KRAN, 'kran-2', 'kran-3', 'winde'], platziert: 700, zahlen: true, bauten: [sammel(9, 2, -3.75, 23), kran(10, 2.85, -4.95, { nach: 14, t: 7 }), oben(11, 1, 2.1, 10), oben(12, 2, 3, 9), oben(13, 3, 4, 8), oben(14, 4, 5.2, 4)] },
  'kran-kette': { hin: [5, 8, -9], figur: { x: -5.4, z: 4.5 }, gekauft: [...KRAN, 'kran-2', 'kran-3', 'winde'], platziert: 1400, zahlen: true, bauten: [sammel(9, 2, -3.75, 23), kran(10, 2.85, -4.95, { nach: 14, t: 7 }), oben(14, 4, 5.2, 24), { ...kran(15, 7.4, -9.15, { nach: 18, t: 6 }), ebene: 4 }, oben(18, 8, 9.8, 6)] },
  'kran-stellen': { hin: [3, 0, -4.9], figur: { x: 5.4, z: -2.2 }, gekauft: KRAN, platziert: 420, bauten: [sammel(9, 2, -3.75, 23), oben(12, 2, 3, 7)], lager: [{ id: 10, art: 'kran' }], bau: true },
  'kran-haengen': { hin: [3, 5.3, -6.9], figur: { x: 4.4, y: 5.06, z: -7.9 }, gekauft: KRAN, platziert: 420, bauten: [sammel(9, 2, -3.75, 23), kran(10, 2.85, -4.95)], lager: [{ id: 12, art: 'sammel' }], bau: true },
  'kran-fehlt': { hin: [2.85, 1.2, -4.95], figur: { x: 1.6, z: -1.6 }, gekauft: KRAN, platziert: 420, bauten: [sammel(9, 2, -3.75, 23), kran(10, 2.85, -4.95)] },
  'techbaum-band': { hin: 'upgrades', figur: { x: 9.2, z: 0.5 }, geld: 190, automatik: true, gekauft: HAND, taste: 'e', seite: 'fabrik', ware: 'transport-1' },
  'laden-greifarm': { hin: 'werkzeuge', figur: { x: 6.4, z: 0.5 }, geld: 190, automatik: true, gekauft: ALLES, taste: 'e', ware: 'greifarm' },
  'techbaum-kran': { hin: 'upgrades', figur: { x: 9.2, z: 0.5 }, geld: 190, automatik: true, gekauft: KRAN, taste: 'e', seite: 'turm', ware: 'kran-2' },
  'kran-kaufen': { hin: 'werkzeuge', figur: { x: 6.4, z: 0.5 }, geld: 190, automatik: true, gekauft: KRAN, taste: 'e', ware: 'kran' },
  // Stärke 8: acht Träger auf der Schulter, acht Blöcke vor dem Bauch, die Hantel dazu
  'sechzehn-traeger': { hin: [6.35, 2.27, -7.5], figur: { x: 5.2, z: -5.5 }, platziert: 75, gekauft: ALLES, staerke: { stufe: 16, xp: 0 }, hand: { art: 'traeger', menge: 16 } },
  'sechzehn-tragen': { hin: [0.7, 0.6, -4.9], figur: { x: 1.4, z: -2.8 }, gekauft: ALLES, staerke: { stufe: 16, xp: 0 }, hand: { art: 'traeger', menge: 16, poliert: 6 } },
  'zwoelf-tragen': { hin: [0.7, 0.6, -4.9], figur: { x: 1.4, z: -2.8 }, gekauft: ALLES, staerke: { stufe: 16, xp: 0 }, hand: { art: 'traeger', menge: 12 } },
  'sechzehn-bloecke': { hin: 'walzwerk', figur: { x: 2.4, z: -0.5 }, gekauft: ALLES, staerke: { stufe: 16, xp: 0 }, hand: { art: 'block', menge: 16 } },
  'hantel-serie': { hin: [8.2, 0.55, 5.2], figur: { x: 8.2, z: 4.3 }, staerke: { stufe: 15, xp: 340 }, uebt: { serie: 15, breit: 0.15, mitte: 0.62, phase: 0.6, sperre: 0 } },
  'park-sechzehn': { hin: [10.4, 1.2, 5.2], figur: { x: 10.2, z: 1.2 }, staerke: { stufe: 16, xp: 0 }, tempo: { stufe: 10, xp: 0 }, sprung: { stufe: 10, xp: 0 } },
  'acht-traeger': { hin: [0.7, 0.6, -4.9], figur: { x: 1.4, z: -2.8 }, gekauft: ALLES, staerke: { stufe: 8, xp: 0 }, hand: { art: 'traeger', menge: 8 } },
  'acht-bloecke': { hin: 'walzwerk', figur: { x: 2.4, z: -0.5 }, gekauft: ALLES, staerke: { stufe: 8, xp: 0 }, hand: { art: 'block', menge: 8 } },
  'hantel-sieben': { hin: [8.2, 0.55, 5.2], figur: { x: 8.2, z: 4.3 }, staerke: { stufe: 7, xp: 140 }, stemmt: 'treffer' },
  'park-acht': { hin: [8.2, 0.7, 5.2], figur: { x: 7.7, z: 2.6 }, staerke: { stufe: 8, xp: 0 } },
  // Einrasten am Förderband: gegenüber einer Reihe, und ein Greifarm dazwischen. Einlagern und verkaufen
  'am-band': { hin: [0.4, 0, 3.4], figur: { x: 2.8, z: 5.4 }, gekauft: ALLES, geld: 80, bauten: [f(1, -1.5, 0.8, 'fertig'), f(2, 0.3, 0.8, 'fertig'), f(3, 2.1, 0.8)], baender: [band(20, [-3, 2], [4, 2])], lager: [f(9, 0, 0)], bau: true },
  'arm-am-band': { hin: [0.35, 0, 2.6], figur: { x: 2.4, z: 5 }, gekauft: ALLES, geld: 80, bauten: [f(1, -1.5, 0.8, 'fertig'), f(2, 0.3, 0.8, 'fertig'), f(3, -1.5, 3.2), f(4, 0.3, 3.2, 'fertig'), arm(5, 0.3, 1.5)], baender: [band(20, [-3, 2], [4, 2])], lager: [{ id: 9, art: 'greifarm' }, { id: 10, art: 'sammel', traeger: 0 }], bau: true },
  weggeben: { hin: [0.3, 0.17, 0.8], figur: { x: 0.6, z: 1.9 }, gekauft: ALLES, geld: 80, bauten: [f(1, -1.5, 0.8, 'fertig'), f(2, 0.3, 0.8, 'fertig'), f(3, 2.1, 0.8)], baender: [band(20, [-3, -0.5], [1, -0.5])], bau: true },
  'aus-dem-lager': { hin: [0.3, 0, 3.4], figur: { x: 0.9, z: 5.2 }, gekauft: ALLES, geld: 80, lager: [{ ...f(9, 0, 0), x: undefined, z: undefined, weg: true }, { id: 10, art: 'greifarm', weg: true }] },
  fabrik: { hin: [-1.4, 0.4, -1.5], bot: true, figur: { x: 0.6, z: 2.9 }, zahlen: true },
  halb: { hin: [2.6, 5, -10.6], figur: { x: -4, z: 5 }, platziert: 800 },
  fertig: { hin: [2.6, 6.5, -10.6], figur: { x: -7, z: 5.5 }, platziert: 1500, geld: 640, gekauft: ALLES, bauten: VIELE, zahlen: true },
  // Der zweite Bauplatz: vorher, der Weg hinüber, der Pfeiler, Kran und Sammelstationen rechts am Steg und der Blick zurück
  'zaun-zu': { hin: [30, 2.6, -7], figur: { x: 9.5, z: 2.6 }, platziert: 1430, bauten: VIELE },
  hinueber: { hin: [32, 2.6, -8], figur: { x: 9.5, z: 2.6 }, platziert: 1500, bauten: VIELE, zahlen: true },
  zweiter: { hin: [33.6, 4.6, -10.6], figur: { x: 28, z: 4 }, platziert: 2300, bauten: VIELE, zahlen: true },
  'zweiter-steg': { hin: [27.5, 5.5, -8], figur: { x: 33, y: 5.06, z: -8.2 }, platziert: 1930, gekauft: KRAN, bauten: [sammel(9, 35, -3.75, 23), kran(10, 34.35, -4.95, { nach: 12, t: 6.7 }), oben(11, 9, 35.1, 4), oben(12, 10, 34.2, 7)], hand: { art: 'traeger', menge: 3 } },
  'zweiter-kran': { hin: [34.6, 4.2, -6], figur: { x: 37.6, z: 2.6 }, platziert: 1930, gekauft: KRAN, bauten: [sammel(9, 35, -3.75, 23), kran(10, 34.35, -4.95, { nach: 12, t: 5.6 }), oben(11, 9, 35.1, 4), oben(12, 10, 34.2, 7)] },
  zurueck: { hin: [4, 6, -12], figur: { x: 40, z: 3 }, platziert: 2900, bauten: VIELE, zahlen: true },
  // Die letzten zwei Pfeiler: der Zaun hinten, der freie Platz, beide im Bau, aufgehängt zur Seine hin, und alle vier von hinten
  'hinten-zu': { hin: [18.6, 1.5, -40], figur: { x: 18.6, z: -14 }, platziert: 2990, bauten: VIELE },
  'hinten-frei': { hin: [18.6, 1.5, -40], figur: { x: 18.6, z: -17 }, platziert: 3000, bauten: VIELE },
  hinten: { hin: [19.5, 4, -42], figur: { x: 18.6, z: -21 }, platziert: 4500, jePfeiler: [1500, 1500, 1100, 400], bauten: VIELE, zahlen: true, hand: { art: 'traeger', menge: 3 } },
  'hinten-steg': { hin: [34.4, 4.9, -47.2], figur: { x: 31.2, y: 5.06, z: -45.2 }, platziert: 3430, jePfeiler: [1500, 1500, 0, 430], gekauft: KRAN, bauten: [sammel(9, 35.2, -49.45, 23), kran(10, 34.35, -48.25, { nach: 12, t: 6.7 }), { ...sammel(12, 34.2, -46.72, 7), dreh: 2, ebene: 26 }] },
  // Arbeiter ab 500 Trägern: die Stände auf dem ersten Bauplatz, mit der Meldung
  'frueh-arbeiter': { hin: [10.2, 0.6, -1.5], figur: { x: 9.6, z: 3.4 }, platziert: 500, mitArbeitern: false, automatik: true, geld: 320, gekauft: ALLES, bauten: VIELE },
  'frueh-schule': { hin: 'schule', figur: { x: 10.4, z: -1.9 }, platziert: 620, automatik: true, geld: 320, gekauft: ALLES, bauten: VIELE, arbeiter: [leut(100, 'ofen', null, 'premium', 2, 'Gaston'), leut(101, 'kuehlen', null, 'standard', 1, 'Colette', false, { lernt: 40 })] },
  'frueh-weit': { hin: [6, 1.2, -4], figur: { x: 2, z: 5.6 }, platziert: 700, automatik: true, geld: 320, gekauft: ALLES, bauten: VIELE, zahlen: true },
  // Weitere Öfen und Walzwerke: im Betrieb, von nah, beim Hinstellen und beim Händler
  'polier-nah': { hin: [3.7, 0.75, -1.5], figur: { x: 4.1, z: 0.4 }, polierer: 1, walzwerk: { traeger: 4, bloecke: 3 }, automatik: true, gekauft: ALLES, bauten: [{ id: 6, art: 'walzmotor', x: 3.41, z: -1.9, dreh: 0, nr: 0 }], platziert: 640 },
  'polier-lager': { hin: [2, 0.4, -3.75], figur: { x: 2, z: -1.6 }, automatik: true, gekauft: [...ALLES, 'platz-1'], bauten: [{ ...sammel(9, 2, -3.75, 23), poliert: 14 }, sammel(10, 4.4, -3.75, 18)], hand: { art: 'traeger', menge: 3, poliert: 2 }, platziert: 640, baender: [band(20, [-1, -3], [-1, 1], [['traeger', 1], ['traeger', 3]])] },
  'polier-kaufen': { hin: 'werkzeuge', figur: { x: 6.4, z: 0.5 }, automatik: true, geld: 4200, gekauft: ALLES, taste: 'e', ware: 'poliermaschine', platziert: 700 },
  halle: { hin: [0, 0.2, -0.6], figur: { x: 1.6, z: 7.6 }, zahlen: true, ...HALLE },
  'halle-ofen': { hin: [-3.25, 0.7, 3.25], figur: { x: -0.9, z: 5.2 }, ...HALLE },
  'halle-ofen-2': { hin: [-3.25, 0.7, 3.25], figur: { x: -5.9, z: 6.2 }, ...HALLE },
  'halle-walze': { hin: [5.25, 0.5, 3], figur: { x: 4.4, z: 5.4 }, ...HALLE },
  'halle-ofen-stellen': { hin: [2.4, 0, 1.6], figur: { x: 2.4, z: 5 }, platziert: 1500, gekauft: KRAN, geld: 300, bauten: VIELE, bau: true, dann: [2.4, 0, 1.6], lager: [werkOfen(50, 0, 0, 0, { erz: 0, kohle: 0 })] },
  'halle-walze-stellen': { hin: [2.4, 0, 1.6], figur: { x: 2.4, z: 5 }, platziert: 1500, gekauft: KRAN, geld: 300, bauten: VIELE, bau: true, dann: [2.4, 0, 1.6], lager: [werkWalze(50, 0, 0, 0)] },
  'halle-ruehrwerk': { hin: [3, 0.6, 3.2], figur: { x: 5, z: 5.2 }, ...HALLE, baender: [], bauten: [werkOfen(10, 2.25, 3.25, 0, { schmilzt: 8, rest: 5 })] },
  // Alles, was man haben darf: vier Öfen, vier Walzwerke, 24 Formen, 30 Greifarme, acht Kräne, alle Pfeiler
  'halle-voll': { hin: [8, 0.6, -4], figur: { x: -8.6, z: 6 }, zahlen: true, ...HALLE, platziert: 6000, bauten: [...HALLE.bauten,
    werkOfen(50, -7.25, 5.25, 1, { schmilzt: 8, rest: 5 }), werkOfen(51, 9.25, 2.25, 0, { schmilzt: 8, rest: 7 }), werkWalze(52, 19.75, -9.5, 0, { bloecke: 2, lauf: 0.5 }), werkWalze(53, 19.75, -13.5, 0, { bloecke: 2, lauf: 0.2 }),
    ...Array.from({ length: 15 }, (_, i) => f(60 + i, 5 + (i % 5) * 1.6, 5.2 + Math.floor(i / 5) * 0.75, i % 2 ? 'kuehlt' : 'fertig', 3)), ...Array.from({ length: 21 }, (_, i) => arm(80 + i, 16 + (i % 7), -4 - Math.floor(i / 7) * 1.5)), ...Array.from({ length: 8 }, (_, i) => kran(110 + i, 24 + (i % 4) * 2.5, -6 - Math.floor(i / 4) * 4, { nach: 31, t: i }))] },
  'halle-kaufen': { hin: 'werkzeuge', figur: { x: 7, z: 0.4 }, platziert: 1500, automatik: true, gekauft: KRAN, geld: 900, bauten: VIELE, taste: 'e', ware: 'noch-ein-ofen' },
  'etage-anfang': { hin: [16, 18.2, -17], figur: { x: 9.4, y: 18.43, z: -14.4 }, platziert: 6000, jePfeiler: [1500, 1500, 1500, 1500], bauten: VIELE, hand: { art: 'traeger', menge: 4 }, zahlen: true },
  'etage-feld': { hin: [16.5, 17.6, -17], figur: { x: 13.6, y: 18.43, z: -14.6 }, platziert: 6321, jePfeiler: [1616, 1505, 1650, 1550], bauten: VIELE, hand: { art: 'traeger', menge: 4 }, zahlen: true },
  'etage-bohlen': { hin: [24, 18.5, -18], figur: { x: 14, y: 18.43, z: -17 }, platziert: 6500, jePfeiler: [1750, 1610, 1640, 1500], bauten: VIELE },
  'etage-fertig': { hin: [27, 18, -34], figur: { x: 8, y: 18.43, z: -15 }, platziert: 7000, jePfeiler: [1750, 1750, 1750, 1750], bauten: VIELE, zahlen: true },
  'etage-unten': { hin: [18.6, 16, -26], figur: { x: 18.6, z: -4 }, platziert: 7000, jePfeiler: [1750, 1750, 1750, 1750], bauten: VIELE, zahlen: true },
  'etage-weit': { hin: [18.6, 9, -26], figur: { x: 20, z: 6 }, platziert: 7000, jePfeiler: [1750, 1750, 1750, 1750], bauten: VIELE, zahlen: true },
  'zwei-anfang': { hin: [13.5, 20, -17.5], figur: { x: 8, y: 18.43, z: -14.9 }, platziert: 7040, jePfeiler: [1790, 1750, 1750, 1750], bauten: VIELE, hand: { art: 'traeger', menge: 4 }, zahlen: true },
  'zwei-treppe': { hin: [14.7, 19.6, -21], figur: { x: 13, y: 18.43, z: -16 }, platziert: 9000, jePfeiler: [2250, 2250, 2250, 2250], bauten: VIELE, zahlen: true },
  'zwei-oben': { hin: [18.6, 26, -26], figur: { x: 11, y: 27.73, z: -17.1 }, platziert: 9400, jePfeiler: [2350, 2350, 2350, 2350], bauten: VIELE, hand: { art: 'traeger', menge: 4 }, zahlen: true },
  'zwei-spitze': { hin: [24, 32, -34], figur: { x: 13, y: 37.02, z: -18.8 }, platziert: 11000, jePfeiler: [2750, 2750, 2750, 2750], bauten: VIELE, zahlen: true },
  'zwei-weit': { hin: [18.6, 17, -26], figur: { x: 12, z: 9 }, platziert: 11000, jePfeiler: [2750, 2750, 2750, 2750], bauten: VIELE, zahlen: true },
  // Der Aufzug: markierter Platz, unten, Boden der Etage ohne und mit Aufzug, in der Kabine, die Bühne von oben, von der Seite und beim Steigen
  'rad-etage': { hin: [18.6, 19.2, -27], figur: { x: 14.6, y: 18.43, z: -32 }, zahlen: true },
  'rad-hinten': { hin: [18.6, 19.6, -27], figur: { x: 18.9, y: 18.43, z: -30.6 }, zahlen: true },
  'rad-lager': { hin: [11.4, 18.7, -13.4], figur: { x: 14.6, y: 18.43, z: -15.2 }, zahlen: true },
  'rad-buehne': { hin: [18.6, 23.8, -27], figur: { x: 16.6, y: 23.08, z: -31 }, zahlen: true },
  'rad-oben': { hin: [18.6, 23.2, -19.6], figur: { x: 18.2, y: 23.08, z: -23.6 }, zahlen: true },
  'rad-ganzoben': { stufe: 16, hin: [18.6, 37.4, -19.6], figur: { x: 18.2, y: 37.02, z: -23.6 }, zahlen: true },
  'rad-band': { hin: [20.6, 23.08, -31], figur: { x: 18.9, y: 23.08, z: -29.6 }, baut: true, zahlen: true },
  'rad-stellt': { hin: [21, 23.08, -26], figur: { x: 20.5, y: 23.08, z: -23.4 }, lager: [{ id: 990, art: 'sammel', traeger: 0 }], bau: true, dann: [23.4, 23.08, -26], zahlen: true },
  'rad-monteurkarte': { hin: 'schule', figur: { x: 12.1, y: 0, z: -3.1 }, taste: 'e', klickt: '[data-wer="502"]' },
  'rad-vier-monteure': { hin: 'arbeiter', figur: { x: 12, y: 0, z: 0.4 }, taste: 'e', markt: { rest: 120, leute: [{ beruf: 'monteur', selten: 'super', name: 'Gaston', bart: true }, { beruf: 'ofen', selten: 'premium', name: 'Louise', bart: false }, { beruf: 'kuehlen', selten: 'standard', name: 'Jules', bart: true }] }, klickt: '[data-neu="0"]' },
  'rad-monteure': { hin: [18.6, 23.4, -19.4], figur: { x: 18.6, y: 23.08, z: -22.4 }, zahlen: true },
  'rad-techbaum': { hin: 'upgrades', figur: { x: 9.2, y: 0, z: 0.6 }, taste: 'e', seite: 'turm', ware: 'rad-3' },
  'rad-weit': { hin: [18.6, 21, -26], figur: { x: 27, y: 18.43, z: -16 }, zahlen: true },
  'aufzug-platz': { hin: [18.6, 0, -26.6], figur: { x: 18.6, z: -21 }, platziert: 7000, jePfeiler: [1750, 1750, 1750, 1750], gekauft: ['transport-1', 'plan-kran', 'plan-aufzug'], bauten: VIELE, zahlen: true },
  'aufzug-loch': { hin: [18.6, 18.4, -26.6], figur: { x: 14.6, y: 18.43, z: -20 }, platziert: 7000, jePfeiler: [1750, 1750, 1750, 1750], bauten: VIELE, zahlen: true },
  'aufzug-boden': { hin: [18.6, 1.2, -26.6], figur: { x: 17.4, z: -20.6 }, platziert: 7000, jePfeiler: [1750, 1750, 1750, 1750], gekauft: ['transport-1', 'plan-kran', 'plan-aufzug', 'aufzug'], bauten: VIELE, zahlen: true },
  'aufzug-schild': { hin: [19.95, 0.9, -25.4], figur: { x: 19.75, z: -24.2 }, platziert: 7000, jePfeiler: [1750, 1750, 1750, 1750], gekauft: AUFZUG_DA, bauten: VIELE },
  // Die 72 Namen außen unter der ersten Etage, vom Boden aus, von dicht davor und mit allem, was am Steg hängt. Nach dem Ende steht darunter die 73
  'namen-boden': { hin: [18.6, 17.6, -13.8], figur: { x: 18.6, z: -3 }, platziert: 9000, jePfeiler: [2250, 2250, 2250, 2250], ende: true, bauten: VIELE, zahlen: true },
  'namen-weit': { hin: [18.6, 17, -13.8], figur: { x: 27, z: 5 }, platziert: 9000, jePfeiler: [2250, 2250, 2250, 2250], bauten: VIELE, zahlen: true },
  'namen-kran': { hin: [7.6, 17.6, -13.4], figur: { x: 3.4, z: 2 }, platziert: 9000, jePfeiler: [2250, 2250, 2250, 2250], gekauft: AUFZUG_DA, bauten: [...VIELE, oben(12, 8, 8, 9), { ...kran(13, 10.4, AUSSEN[8] + 0.5), ebene: 8 }] },
  'namen-steg': { hin: [11, 17.9, -13.6], figur: { x: 8.6, y: 18.43, z: -13.95 }, platziert: 9000, jePfeiler: [2250, 2250, 2250, 2250], gekauft: AUFZUG_DA, bauten: [...VIELE, oben(12, 8, 8, 9), { ...kran(13, 10.4, AUSSEN[8] + 0.5), ebene: 8 }] },
  'aufzug-kabine': { hin: [18.6, 0.85, -26.6], figur: { x: 18.6, y: 0.1, z: -25.95 }, platziert: 9000, jePfeiler: [2250, 2250, 2250, 2250], gekauft: ['transport-1', 'plan-kran', 'plan-aufzug', 'aufzug'], hand: { art: 'traeger', menge: 3 }, bauten: VIELE, zahlen: true },
  'aufzug-etage': { hin: [18.6, 19.4, -26.6], figur: { x: 16.4, y: 18.43, z: -19.6 }, platziert: 7000, jePfeiler: [1750, 1750, 1750, 1750], gekauft: ['transport-1', 'plan-kran', 'plan-aufzug', 'aufzug'], aufzug: { y: 18.432, nach: 'etage', buehne: 0 }, bauten: VIELE, zahlen: true },
  'aufzug-ohne': { hin: [21, 12.5, -20], figur: { x: 18.6, y: 18.43, z: -25 }, platziert: 9000, jePfeiler: [2250, 2250, 2250, 2250], bauten: VIELE, zahlen: true },
  'aufzug-faehrt': { hin: [21, 12.5, -20], figur: { x: 18.6, y: 12, z: -26.1 }, platziert: 9000, jePfeiler: [2250, 2250, 2250, 2250], gekauft: ['transport-1', 'plan-kran', 'plan-aufzug', 'aufzug'], aufzug: { y: 12, nach: 'etage', buehne: 27.728 }, bauten: VIELE, zahlen: true },
  'aufzug-buehne': { hin: [18.6, 23.9, -26.6], figur: { x: 15.4, y: 23.08, z: -17 }, platziert: 7800, jePfeiler: [1950, 1950, 1950, 1950], gekauft: ['transport-1', 'plan-kran', 'plan-aufzug', 'aufzug'], aufzug: { y: 23.080000000000002, nach: 'buehne', buehne: 23.080000000000002 }, bauten: VIELE, zahlen: true },
  'aufzug-steg': { hin: [18.6, 23.5, -26.6], figur: { x: 8.8, y: 23.08, z: -21.6 }, platziert: 7800, jePfeiler: [1950, 1950, 1950, 1950], gekauft: ['transport-1', 'plan-kran', 'plan-aufzug', 'aufzug'], aufzug: { y: 18.432, nach: 'etage', buehne: 23.080000000000002 }, bauten: VIELE, zahlen: true },
  'aufzug-unter': { hin: [18.6, 23, -27], figur: { x: 13.6, y: 18.43, z: -19 }, platziert: 7800, jePfeiler: [1950, 1950, 1950, 1950], gekauft: ['transport-1', 'plan-kran', 'plan-aufzug', 'aufzug'], aufzug: { y: 18.432, nach: 'etage', buehne: 23.080000000000002 }, bauten: VIELE, zahlen: true },
  'aufzug-weit': { hin: [18.6, 18, -26], figur: { x: 24, z: 2 }, platziert: 10800, jePfeiler: [2700, 2700, 2700, 2700], gekauft: ['transport-1', 'plan-kran', 'plan-aufzug', 'aufzug'], aufzug: { y: 0.1, nach: 'boden', buehne: 37.02 }, bauten: VIELE, zahlen: true },
  'leiter-unten': { hin: [15.4, 24.6, -22.5], figur: { x: 18.2, y: 23.08, z: -20.4 }, platziert: 8310, jePfeiler: [2100, 2070, 2070, 2070], gekauft: ['transport-1', 'plan-kran', 'plan-aufzug', 'aufzug'], aufzug: { y: 18.432, nach: 'etage', buehne: 23.080000000000002 }, bauten: VIELE, hand: { art: 'traeger', menge: 3 }, zahlen: true },
  'buehne-13': { hin: [16.2, 30, -21.6], figur: { x: 19.2, y: 30.052, z: -18.6 }, platziert: 9400, jePfeiler: [2350, 2350, 2350, 2350], gekauft: ['transport-1', 'plan-kran', 'plan-aufzug', 'aufzug'], aufzug: { y: 18.432, nach: 'etage', buehne: 30.052 }, bauten: VIELE, zahlen: true },
  'buehne-13-hoch': { hin: [16.3, 30.6, -23.4], figur: { x: 16.3, y: 28.6, z: -20.9 }, platziert: 9400, jePfeiler: [2350, 2350, 2350, 2350], gekauft: ['transport-1', 'plan-kran', 'plan-aufzug', 'aufzug'], aufzug: { y: 18.432, nach: 'etage', buehne: 30.052 }, bauten: VIELE },
  'buehne-15': { hin: [16.4, 35.6, -24], figur: { x: 18.7, y: 34.7, z: -21.6 }, platziert: 10500, jePfeiler: [2700, 2600, 2600, 2600], gekauft: ['transport-1', 'plan-kran', 'plan-aufzug', 'aufzug'], aufzug: { y: 18.432, nach: 'etage', buehne: 34.7 }, bauten: VIELE, zahlen: true },
  'zwei-etage': { hin: [20, 26, -30], figur: { x: 8, y: 18.43, z: -15 }, platziert: 11000, jePfeiler: [2750, 2750, 2750, 2750], bauten: VIELE, zahlen: true },
  // Die zweite Etage: Darüber schwebt die Hebebühne
  'zweite-anfang': { hin: [18.6, 36.2, -21.5], figur: { x: 13.8, y: 37.02, z: -20.2 }, platziert: 11000, jePfeiler: [2750, 2750, 2750, 2750], gekauft: AUFZUG_DA, aufzug: { y: 18.432, nach: 'etage', buehne: 39.348 }, bauten: VIELE, zahlen: true, guete: gemischt(5000, 3), hand: { art: 'traeger', menge: 3 }, staerke: { stufe: 6, xp: 0 } },
  'zweite-feld': { hin: [20, 36.4, -21], figur: { x: 15.6, y: 37.02, z: -19.4 }, platziert: 11210, jePfeiler: [2800, 2810, 2800, 2800], gekauft: AUFZUG_DA, aufzug: { y: 18.432, nach: 'etage', buehne: 39.348 }, bauten: VIELE, zahlen: true, guete: gemischt(5000, 3), hand: { art: 'traeger', menge: 3 }, staerke: { stufe: 6, xp: 0 } },
  'zweite-buehne': { hin: [18.6, 38, -26.6], figur: { x: 18.6, y: 39.348, z: -25.75 }, platziert: 11000, jePfeiler: [2750, 2750, 2750, 2750], gekauft: AUFZUG_DA, aufzug: { y: 39.348, nach: 'buehne', buehne: 39.348 }, bauten: VIELE, zahlen: true, guete: gemischt(5000, 3) },
  'zweite-fertig': { hin: [20.5, 37.6, -28], figur: { x: 12.4, y: 37.02, z: -19.6 }, platziert: 11408, jePfeiler: [2852, 2852, 2852, 2852], gekauft: AUFZUG_DA, aufzug: { y: 18.432, nach: 'etage', buehne: 39.348 }, bauten: VIELE, zahlen: true, guete: gemischt(5000, 3) },
  'zweite-tuer': { hin: [18.6, 38, -26], figur: { x: 18.9, y: 37.02, z: -21.2 }, platziert: 11408, jePfeiler: [2852, 2852, 2852, 2852], gekauft: AUFZUG_DA, aufzug: { y: 37.024, nach: 'zwei', buehne: 39.348 }, bauten: VIELE, zahlen: true, guete: gemischt(5000, 3) },
  // Der Schaft: auf der zweiten Etage, auf dem Rundgang, auf der Hebebühne, oben und von unten
  'schaft-anfang': { ...schaft(0, [40, 25, 0, 60]), hin: [22.4, 38, -22.6], figur: { x: 19.6, y: 37.02, z: -23.4 } },
  'schaft-rundgang': { ...schaft(4, [30, 45, 0, 0]), hin: [14.2, 47.6, -22.4], figur: { x: 15.4, y: 46.32, z: -21.6 } },
  'schaft-leiter': { ...schaft(4, [30, 45, 0, 0]), hin: [16.4, 47.6, -21.4], figur: { x: 13.6, y: 46.32, z: -21.6 } },
  'schaft-buehne': { ...schaft(4, [30, 45, 0, 0]), hin: [15.6, 47.5, -21.6], figur: { x: 18.4, y: 48.644, z: -20.4 } },
  'schaft-wand': { ...schaft(4, [90, 45, 85, 60]), hin: [16.2, 47.2, -22.6], figur: { x: 21.4, y: 46.32, z: -21.5 }, hand: null },
  'schaft-ecke': { ...schaft(12, [30, 45, 45, 50]), hin: [15.4, 65.6, -23.6], figur: { x: 18.9, y: 64.912, z: -22.6 }, hand: null },
  'schaft-monteure': { ...schaft(6, [30, 45, 45, 50]), hin: [16.8, 52.4, -21], figur: { x: 20.3, y: 50.968, z: -21.6 }, hand: null, bauten: [...VIELE, ...[[17.4, -19.4], [19.8, -19.4], [17.4, -33.8], [19.8, -33.8]].map(([x, z], i) => ({ ...sammel(40 + i, x, z, 25), boden: 'buehne' }))], umbau: 5,
    arbeiter: ['Henri', 'Yvette', 'Luc', 'Marie'].map((name, i) => leut(200 + i, 'monteur', `baute-${40 + i}`, 'super', 3, name, i % 2 === 0)), laeuftWeiter: 4.2 },
  'schaft-aussicht': { ...schaft(14, [20, 0, 30, 0]), hin: [60, 62, 40], figur: { x: 21.9, y: 69.56, z: -23.2 }, hand: null },
  'schaft-oben': { ...schaft(21, [25, 0, 30, 10]), hin: [17.6, 86.8, -25], figur: { x: 15.9, y: 85.828, z: -24.4 } },
  'schaft-fertig': { ...schaft(21, [50, 50, 50, 50]), hin: [18.6, 89, -26.6], figur: { x: 18.6, y: 88.152, z: -20.4 }, hand: null },
  'schaft-von-unten': { ...schaft(11, [20, 0, 30, 0]), hin: [18.6, 38, -26.6], figur: { x: -8, z: 5 }, hand: null },
  'schaft-ganz-von-unten': { ...schaft(21, [50, 50, 50, 50]), hin: [18.6, 46, -26.6], figur: { x: -8, z: 5 }, hand: null },
  // Die Spitze: die dritte Etage, jedes Stockwerk der Kuppel, der Mast und die Fahne, auch von unten
  'spitze-konsolen': { ...spitze(0, [40, 45, 50, 35]), hin: [16.6, 87.4, -22.8], figur: { x: 20.2, y: 85.828, z: -23.9 } },
  'spitze-etage': { ...spitze(1, [15, 10, 5, 20]), hin: [16.2, 89.6, -24.2], figur: { x: 21.2, y: 88.152, z: -23.8 } },
  'spitze-treppe': { ...spitze(2, [10, 15, 5, 20]), hin: [16.4, 89.8, -27.4], figur: { x: 16.6, y: 88.152, z: -23.7 }, hand: null },
  'spitze-galerie': { ...spitze(2, [10, 15, 5, 20]), hin: [17.8, 92, -26.4], figur: { x: 20.6, y: 90.552, z: -24.2 } },
  'spitze-laterne': { ...spitze(3, [10, 15, 5, 20]), hin: [18.2, 94, -26.2], figur: { x: 20.1, y: 92.952, z: -25.3 } },
  'spitze-mast': { ...spitze(4, [15, 0, 0, 0]), hin: [18.6, 97.6, -26.6], figur: { x: 17.9, y: 95.152, z: -25.4 } },
  'spitze-fertig': { ...spitze(4, [30, 0, 0, 0]), hin: [18.8, 99, -26.6], figur: { x: 17.7, y: 95.152, z: -25.4 }, hand: null },
  'spitze-hinab': { ...spitze(4, [30, 0, 0, 0]), hin: [30, 60, -6], figur: { x: 19.7, y: 95.152, z: -25.6 }, hand: null },
  'spitze-von-unten': { ...spitze(4, [30, 0, 0, 0]), hin: [18.6, 52, -26.6], figur: { x: -8, z: 5 }, hand: null },
  'spitze-trog': { ...spitze(2, [10, 15, 5, 20]), hin: [18.6, 88.5, -27.1], figur: { x: 16.7, y: 88.152, z: -27.3 }, hand: null },
  'zweite-von-unten': { hin: [18.6, 36, -26], figur: { x: 17, y: 18.43, z: -17.6 }, platziert: 11280, jePfeiler: [2820, 2820, 2820, 2820], gekauft: AUFZUG_DA, aufzug: { y: 18.432, nach: 'etage', buehne: 39.348 }, bauten: VIELE, zahlen: true, guete: gemischt(5000, 3) },
  // Der Turm mit polierten Trägern: über der ersten Etage, oben auf der Bühne, von der Etage aus und an einem Fuß
  'glanz-buehne': { hin: [16.6, 32.9, -21.4], figur: { x: 20.6, y: 30.052, z: -19.2 }, platziert: 9800, jePfeiler: [2600, 2400, 2400, 2400], gekauft: AUFZUG_DA, aufzug: { y: 18.432, nach: 'etage', buehne: 30.052 }, bauten: VIELE, zahlen: true, guete: gemischt(7000) },
  'glanz-etage': { hin: [19, 27, -30], figur: { x: 8, y: 18.43, z: -15 }, platziert: 10800, jePfeiler: [2700, 2700, 2700, 2700], gekauft: AUFZUG_DA, aufzug: { y: 18.432, nach: 'etage', buehne: 34.7 }, bauten: VIELE, zahlen: true, guete: gemischt(7000) },
  'glanz-fuss': { hin: [2.4, 2.6, -8], figur: { x: 6.4, z: -3.4 }, platziert: 700, bauten: VIELE, zahlen: true, guete: gemischt(200) },
  // Glück: Glanzstücke am Turm (ein Drittel, dann alle), im Lager, auf dem Band und in der Hand, dazu die Seite beim Händler
  'gold-buehne': { hin: [16.6, 32.9, -21.4], figur: { x: 20.6, y: 30.052, z: -19.2 }, platziert: 9800, jePfeiler: [2600, 2400, 2400, 2400], gekauft: AUFZUG_DA, aufzug: { y: 18.432, nach: 'etage', buehne: 30.052 }, bauten: VIELE, hand: { art: 'traeger', menge: 5, poliert: 3, glanz: 2 }, staerke: { stufe: 6, xp: 0 }, zahlen: true, guete: gemischt(7000, 3) },
  'gold-ganz': { hin: [19, 27, -30], figur: { x: 8, y: 18.43, z: -15 }, platziert: 10800, jePfeiler: [2700, 2700, 2700, 2700], gekauft: AUFZUG_DA, aufzug: { y: 18.432, nach: 'etage', buehne: 34.7 }, bauten: VIELE, zahlen: true, guete: gemischt(7000, 1) },
  'gold-weit': { hin: [18.6, 14, -26], figur: { x: 30, z: 14 }, platziert: 7000, jePfeiler: [1750, 1750, 1750, 1750], bauten: VIELE, zahlen: true, guete: gemischt(0, 1) },
  'gold-lager': { hin: [2, 0.4, -3.75], figur: { x: 2, z: -1.6 }, automatik: true, gekauft: [...ALLES, 'platz-1'], bauten: [{ ...sammel(9, 2, -3.75, 23), poliert: 14, glanz: 5 }, { ...sammel(10, 4.4, -3.75, 18), glanz: 18 }], hand: { art: 'traeger', menge: 4, poliert: 1, glanz: 2 }, staerke: { stufe: 5, xp: 0 }, platziert: 640, baender: [band(20, [-1, -3], [-1, 1], [['traeger', 6, 2], ['traeger', 4, 1], ['traeger', 2]])] },
  'glueck-seite': { hin: 'upgrades', figur: { x: 9.2, z: 0.4 }, automatik: true, geld: 6200, polierer: 1, gekauft: [...ALLES, 'glueck-1', 'glueck-2'], taste: 'e', seite: 'glueck', ware: 'glueck-3', platziert: 700 },
  // Paris: ringsum von der zweiten Etage, dann von der Hebebühne im Schaft und ganz oben
  ...Object.fromEntries(Object.entries({ hinten: [18.6, -34.2, 18.6, -136], rechts: [26.2, -30, 152, -128], links: [11, -30, -40, -62], vorn: [18.6, -19, 18.6, 90] }).map(([name, [x, z, hx, hz]]) => [`paris-${name}`, { hin: [hx, name === 'links' ? 8 : 16, hz], figur: { x, y: 37.02, z }, platziert: 11408, jePfeiler: [2852, 2852, 2852, 2852], gekauft: AUFZUG_DA, aufzug: { y: 18.432, nach: 'etage', buehne: 39.348 }, bauten: VIELE, zahlen: true }])),
  'paris-schaft': { ...schaft(14, [20, 0, 30, 0]), hin: [60, 40, 60], figur: { x: 21.9, y: 69.56, z: -23.2 }, hand: null },
  'paris-spitze': { ...spitze(4, [30, 0, 0, 0]), hin: [18.6, 40, -136], figur: { x: 19.7, y: 88.152, z: -29.6 }, hand: null },
  'paris-spitze-rechts': { ...spitze(4, [30, 0, 0, 0]), hin: [152, 50, -128], figur: { x: 21.4, y: 88.152, z: -28 }, hand: null },
  'paris-spitze-vorn': { ...spitze(4, [30, 0, 0, 0]), hin: [18.6, 40, 90], figur: { x: 19.7, y: 88.152, z: -23.6 }, hand: null },
  vier: { hin: [18.6, 7, -20], figur: { x: 18.6, z: -51 }, platziert: 6000, bauten: VIELE, zahlen: true },
};

(async () => {
  // „bot“: ein fertig ausgebautes Spiel, so wie der Test-Bot es baut
  if (!process.argv[2] || process.argv.includes('fabrik')) {
    const { neuesSpiel, laufenLassen } = await import('../../src/regeln/spiel.js'), { kaufe } = await import('../../src/regeln/ausbau.js'), { spieleBis, stelleAllesAuf } = await import('../bot.js');
    const s = Object.assign(neuesSpiel(), { geld: 1e5, automatik: true, warBeimHaendler: true, platziert: 640 });
    for (const id of [...ALLES, ...Array(6).fill('greifarm'), 'sammel', 'form', 'form', 'form', 'form', 'ruehrmaschine', 'walzmotor']) kaufe(s, id);
    stelleAllesAuf(s);
    spieleBis((x) => x.platziert >= 700, { s, dt: 1 / 20 });
    for (let i = 0; i < 40; i++) laufenLassen(s, 0.05);
    const { ereignisse, figur, planNr, ...rest } = s;
    Object.assign(BILDER.fabrik, rest, { geld: 86, hand: null });
  }
  // „rad“: das Wasserrad mit allen Bändern oben im Turm
  if (!process.argv[2] || process.argv.some((n) => n.startsWith('rad-'))) {
    const { ganzeAnlage } = await import('../oben.js'), fertig = Object.fromEntries([10, 16].map((n) => { const { ereignisse, figur, ...rest } = ganzeAnlage(n, 40); return [n, rest]; }));
    for (const [name, b] of Object.entries(BILDER)) if (name.startsWith('rad-')) BILDER[name] = { ...JSON.parse(JSON.stringify(fertig[b.stufe ?? 10])), hand: null, ...b };
    const ruht = BILDER['rad-monteure']; ruht.arbeiter.forEach((a) => { delete a.gang; }); ruht.bauten.forEach((b) => { if (b.boden) b.traeger = 0; }); ruht.baender = ruht.baender.map((b) => ({ ...b, ware: [] })); ruht.aufzug.oben.traeger = 0;
  }
  const namen = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(BILDER);
  // Hält „+1“ oder einen Ausruf an, damit sie auf dem Bild zu sehen sind
  const halteAn = (seite, wahl) => seite.waitForFunction((w) => { const o = document.querySelector(w); if (!o) return false; o.remove = () => {}; o.style.animation = 'none'; return true; }, wahl, { polling: 20, timeout: 9000 });
  // Zwei Browser teilen sich die Arbeit, mehr macht ein Rechner ohne Grafikkarte nicht schneller
  await Promise.all([0, 1].map(async (nr) => {
    const meine = namen.filter((_, i) => i % 2 === nr);
    if (!meine.length) return;
    const t = await starte({ breite: 1120, hoehe: 630, frisch: true, dichte: Number(process.env.DICHTE ?? 1) }), { seite } = t;
    for (const name of meine) {
      try {
        await t.oeffne();
        await seite.click('#spielen');
        await seite.evaluate(({ hin, taste, bau, plus, zahlen, ware, zieh, bot, klopfe, kauf, abgeben, baut, stemmt, uebt, drueckt, haelt, springt, walze, setzt, faellt, dann, dreht, seite, ...b }) => {
          const s = window.__spiel;
          s.tempo = 0.05;
          s.stand.mitArbeitern = b.platziert >= 500; // sonst steht die Meldung zu den Arbeitern im Bild
          for (const [k, v] of Object.entries(b)) s.stand[k] = typeof v === 'object' && !Array.isArray(v) && s.stand[k] ? { ...s.stand[k], ...v } : v;
          s.stand.umbau = 99; // Bänder neu zeichnen
        }, BILDER[name]);
        if (BILDER[name].hin) await t.blicke(BILDER[name].hin);
        const { taste, bau, plus, ware, zieh, klopfe, kauf, abgeben } = BILDER[name];
        await seite.waitForTimeout(300);
        // Bis der Zaun ganz weg ist
        if (BILDER[name].platziert >= 1500) { await seite.evaluate(() => { window.__spiel.tempo = 4; }); await seite.waitForTimeout(1500); await seite.evaluate(() => { window.__spiel.tempo = 0.05; }); }
        if (bau) await seite.keyboard.press('q');
        if (BILDER[name].dann) { await seite.waitForFunction(() => !!window.__spiel.stand.bau); await t.blicke(BILDER[name].dann); for (let i = 0; i < (BILDER[name].dreht ?? 0); i++) await seite.keyboard.press('r', { delay: 60 }); }
        if (BILDER[name].baut) { await seite.keyboard.press('b', { delay: 60 }); await seite.waitForTimeout(300); }
        if (taste) { await seite.keyboard.down(taste); await seite.waitForTimeout(300); }
        if (BILDER[name].seite) await seite.click(`[data-seite="${BILDER[name].seite}"]`);
        if (ware) await seite.click(`[data-ware="${ware}"]`);
        if (BILDER[name].klickt) await seite.click(BILDER[name].klickt);
        if (BILDER[name].laeuftWeiter) { await seite.evaluate(() => { window.__spiel.tempo = 1; }); await seite.waitForTimeout(BILDER[name].laeuftWeiter * 1000); await seite.evaluate(() => { window.__spiel.tempo = 0.05; }); }
        if (kauf) { await seite.keyboard.up(taste); await seite.click('#kaufen'); await seite.click('#handel-zu'); }
        // Beim Losschlagen läuft es fast normal schnell, sonst sieht man weder Schwung noch Brocken
        if (klopfe) await seite.evaluate(() => { const s = window.__spiel; s.tempo = 0.4; const hand = s.stand.hand && { ...s.stand.hand }; s.uhr = setInterval(() => { s.stand.los.erz = 0.4; s.stand.hand = hand && { ...hand }; for (const a of ['keydown', 'keyup']) window.dispatchEvent(new KeyboardEvent(a, { code: 'KeyE', key: 'e' })); }, 120); });
        if (zieh) {
          await seite.keyboard.press('b', { delay: 60 }); await seite.waitForTimeout(300);
          await seite.keyboard.down('e'); await seite.waitForTimeout(300);
          await seite.evaluate(([x, y]) => { for (let i = 0; i < 10; i++) document.getElementById('bild').dispatchEvent(new PointerEvent('pointermove', { movementX: x / 10, movementY: y / 10, pointerType: 'mouse' })); }, zieh);
        }
        if (BILDER[name].walze) { await seite.evaluate(() => { window.__spiel.tempo = 1; }); await seite.keyboard.down('e'); await seite.waitForFunction(() => window.__spiel.stand.automatik); await seite.keyboard.up('e'); }
        // Den Zeiger genau in den grünen Bereich setzen oder daneben, dann klicken und in Zeitlupe ansehen
        const { stemmt } = BILDER[name];
        if (stemmt) {
          await seite.waitForFunction(() => !!window.__spiel.stand.uebung);
          await seite.evaluate((w) => { const u = window.__spiel.stand.uebung; window.__spiel.tempo = 0.001; u.serie = 5; u.breit = 0.16; u.sperre = 0; u.phase = w === 'treffer' ? u.mitte : u.mitte > 0.5 ? 0.1 : 0.9; }, stemmt);
          await seite.keyboard.press('e', { delay: 60 });
          await seite.waitForFunction(() => window.__spiel.stand.uebung?.erfolg !== null);
          await seite.evaluate(() => { window.__spiel.tempo = 0.02; });
        }
        const { uebt, drueckt, haelt, springt } = BILDER[name];
        if (uebt) {
          await seite.waitForFunction(() => !!window.__spiel.stand.uebung);
          if (haelt) await seite.keyboard.down('e');
          await seite.waitForTimeout(100);
          await seite.evaluate((w) => { window.__spiel.tempo = 0.001; Object.assign(window.__spiel.stand.uebung, w); }, uebt);
          if (drueckt) { await seite.keyboard.press('e', { delay: 60 }); await seite.evaluate(() => { window.__spiel.tempo = 0.02; }); }
          if (springt) { await seite.keyboard.up('e'); await seite.waitForFunction(() => !!window.__spiel.stand.figur.luft); await seite.evaluate(() => { window.__spiel.tempo = 0.25; }); await seite.waitForFunction(() => window.__spiel.stand.figur.y > 0.7); await seite.evaluate(() => { window.__spiel.tempo = 0.01; }); }
        }
        // Normal schnell, bis der Träger oben ankommt
        if (abgeben) { await seite.evaluate(() => { const s = window.__spiel; s.zeichnen = true; s.tempo = 1; }); await seite.keyboard.press('e', { delay: 60 }); await seite.waitForFunction(() => window.__spiel.feiert(), null, { timeout: 9000 }); await seite.waitForTimeout(100); }
        if (BILDER[name].setzt) { await seite.keyboard.press('e', { delay: 60 }); await seite.evaluate(() => { window.__spiel.tempo = 1; }); await halteAn(seite, '.turm-plus'); await seite.evaluate(() => { window.__spiel.tempo = 0.05; }); }
        if (BILDER[name].faellt) { await seite.evaluate((h) => { const s = window.__spiel; s.tempo = 1; Object.assign(s.stand.figur, { y: h, luft: { vy: 0, ab: h } }); }, BILDER[name].faellt); await halteAn(seite, '.ruf'); await seite.evaluate(() => { window.__spiel.tempo = 0.05; }); }
        await seite.waitForTimeout(abgeben ? 0 : 900);
        if (plus) await seite.evaluate((n) => { window.__spiel.stand.platziert += n; }, plus);
        await t.foto(`szene-${name}`);
        if (BILDER[name].zahlen) console.log(`${name}:`, await seite.evaluate(() => { const z = window.__spiel.zahlen; return `${z.calls} Zeichenaufrufe, ${z.triangles} Dreiecke`; }));
        if (haelt) await seite.keyboard.up('e');
        if (taste || zieh) await seite.keyboard.up(taste ?? 'e');
      } catch (e) { process.exitCode = 1; console.error(`Bild ${name}:`, e.message); }
    }
    if (t.fehler.length) { process.exitCode = 1; console.error(t.fehler.join('\n')); }
    await t.zu();
  }));
})();
