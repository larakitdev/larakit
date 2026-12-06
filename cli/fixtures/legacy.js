// A plugin as `larakit plugin new` made it for the embedded UI of Larakit 0.4: a plain script in assets/. The tests
// of the script and browser harness use it until LA-317 removes the embedded UI and that harness.
import { cpSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

export function legacy(dir) {
  cpSync(join(import.meta.dirname, 'legacy-plugin'), dir, { recursive: true });
  for (const f of ['ui', 'package.json', 'tsconfig.json']) rmSync(join(dir, f), { recursive: true, force: true });
  const path = join(dir, 'larakit.json'), m = JSON.parse(readFileSync(path, 'utf8'));
  delete m.ui;
  writeFileSync(path, JSON.stringify({ ...m, script: 'plugin.js', style: 'plugin.css' }, null, 2));
}

/** What the harness prints for any script plugin, which isn't a problem of the plugin under test. */
export const embedded = /warn {2}plugin\.js is a plain script[^\n]*\n/g;
