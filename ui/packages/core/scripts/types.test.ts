// @vitest-environment node
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { generate, output, readSchemas } from './types';

describe('the protocol types', () => {
  it('are the ones protocol/*.schema.json describe', () => {
    // When this fails, run `bun packages/core/scripts/types.ts` from ui/ and look at what changed.
    expect(readFileSync(output, 'utf8')).toBe(generate(readSchemas()));
  });

  it('name every definition once', () => {
    const types = [...generate(readSchemas()).matchAll(/^export type (\w+)/gm)].map((m) => m[1]);
    expect(new Set(types).size).toBe(types.length);
    for (const name of ['Page', 'IndexProps', 'Panel', 'MenuItem', 'Screen', 'Table', 'Modal', 'Uploaded', 'Options', 'SearchResults']) {
      expect(types).toContain(name);
    }
  });
});
