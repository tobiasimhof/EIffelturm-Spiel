// Startet alle Browser-Tests, höchstens drei gleichzeitig (mehr macht sie nur langsamer). Aufruf: npm run test:browser
const { spawn } = require('node:child_process');
const path = require('node:path');
const offen = [['durchlauf', 'anfang'], ['durchlauf', 'ende'], ['film', 'anfang'], ['musik'], ['fernrohr'], ['film', 'ende'], ['steuerung'], ['stift'], ['handel'], ['band'], ['umbau'], ['park'], ['rinne'], ['geraete'], ['kran'], ['abgeben'], ['zweiter'], ['vier'], ['etage'], ['hinauf'], ['zweite'], ['schaft'], ['spitze'], ['paris'], ['grafik'], ['aufzug'], ['rad'], ['akkord'], ['mitnehmen'], ['rahmen'], ['rahmen', 'gesperrt'], ['englisch', 'laeden'], ['englisch', 'wechsel'], ['polieren'], ['glueck'], ['werke'], ['arbeiter'], ['streik'], ['abzweig'], ['bruecke']];
function naechster() {
  if (!offen.length) return;
  const [name, ...mehr] = offen.shift();
  spawn(process.execPath, [path.join(__dirname, `${name}.cjs`), ...mehr], { stdio: 'inherit' }).on('exit', (code) => { if (code) process.exitCode = 1; naechster(); });
}
for (let i = 0; i < 3; i++) naechster();
