import assert from 'node:assert/strict';
import { test } from 'node:test';
import { goModuleVersion } from './doctor.js';

test('reads the larakit-go version from go list', () => {
  assert.equal(goModuleVersion({ Path: 'github.com/larakitdev/larakit-go', Version: 'v0.5.1' }), '0.5.1');
  assert.equal(goModuleVersion({ Version: 'v0.5.0', Replace: { Version: 'v0.5.1' } }), '0.5.1');
});

test('a checkout through a go.work or a replace is local', () => {
  assert.equal(goModuleVersion({ Path: 'github.com/larakitdev/larakit-go', Main: true, Dir: '/src/larakit/go' }), 'local');
  assert.equal(goModuleVersion({ Version: 'v0.5.1', Replace: { Path: '../larakit/go' } }), 'local');
});

test('packages on another version than the server say to upgrade', async () => {
  const { mkdtempSync, mkdirSync, writeFileSync, rmSync } = await import('node:fs');
  const { join } = await import('node:path');
  const { tmpdir } = await import('node:os');
  const { frontendFindings } = await import('./doctor.js');
  const dir = mkdtempSync(join(tmpdir(), 'larakit-doctor-'));
  try {
    writeFileSync(join(dir, 'package.json'), JSON.stringify({ dependencies: { '@larakit/core': '^0.5.1', '@larakit/react': '^0.5.1' } }));
    for (const p of ['core', 'react']) {
      mkdirSync(join(dir, 'node_modules/@larakit', p), { recursive: true });
      writeFileSync(join(dir, 'node_modules/@larakit', p, 'package.json'), '{"version":"0.5.1"}');
    }
    const problems = frontendFindings(dir, { lang: 'rust', version: '0.5.0' }).filter(([level]) => level === 2).map(([, t]) => t);
    assert.deepEqual(problems.filter((t) => t.includes('@larakit/')), ['@larakit/core and @larakit/react are 0.5.1, the larakit crate is 0.5.0: they must be the same version. Run npx larakit@latest upgrade.']);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
