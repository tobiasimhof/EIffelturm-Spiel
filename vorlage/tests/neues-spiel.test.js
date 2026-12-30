// Legt wirklich ein neues Spiel an und lässt dessen eigene Tests laufen

import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { legeAn } from '../werkzeuge/neues-spiel.mjs';

test('Aus der Vorlage wird ein neues Spiel, das seine Tests besteht', () => {
  const oben = mkdtempSync(join(tmpdir(), 'vorlage-')), wo = join(oben, 'neu');
  try {
    legeAn(wo, 'Käse & Co'.replace('&', 'und'), 'kaese');
    for (const d of ['CLAUDE.md', 'docs/spiel/ueberblick.md', '.github/workflows/tests.yml', '.gitignore', '.nojekyll', 'vendor']) assert.ok(existsSync(join(wo, d)), d);
    for (const d of ['CLAUDE.vorlage.md', 'vorlage-anleitung.md', 'werkzeuge/neues-spiel.mjs']) assert.ok(!existsSync(join(wo, d)), d);
    assert.match(readFileSync(join(wo, 'index.html'), 'utf8'), /<title>Käse und Co<\/title>/);
    const { NODE_TEST_CONTEXT, ...env } = process.env, r = spawnSync('npm', ['test'], { cwd: wo, encoding: 'utf8', env });
    assert.equal(r.status, 0, r.stdout);
    assert.match(r.stdout, /# fail 0|ℹ fail 0/);
    assert.throws(() => legeAn(wo, 'Noch eins', 'noch-eins'), /nicht leer/);
    assert.throws(() => legeAn(join(oben, 'b'), 'Schön', 'Schön'), /kurze Name/);
  } finally { rmSync(oben, { recursive: true, force: true }); }
});
