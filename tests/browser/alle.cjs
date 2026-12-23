// Startet alle Browser-Tests gleichzeitig. Aufruf: npm run test:browser
const { spawn } = require('node:child_process');
const path = require('node:path');
for (const [name, ...mehr] of [['durchlauf', 'anfang'], ['durchlauf', 'ende'], ['steuerung'], ['stift']]) {
  spawn(process.execPath, [path.join(__dirname, `${name}.cjs`), ...mehr], { stdio: 'inherit' }).on('exit', (code) => { if (code) process.exitCode = 1; });
}
