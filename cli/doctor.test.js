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
