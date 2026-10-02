import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

import { GRID_INPUT_NAMES, GRID_OUTPUT_NAMES } from '../gridRuntimeContract';

const here = dirname(fileURLToPath(import.meta.url));
const pkgRoot = join(here, '../..');
const readme = readFileSync(join(pkgRoot, 'README.md'), 'utf8');

describe('Angular README', () => {
  it('documents the complete package contract and every input/output', () => {
    expect(readme).toContain('api.setOverlays');
    expect(readme).not.toContain('LFG_ANGULAR_RENDERERS_NOT_IMPLEMENTED');
    expect(readme).toContain('afterNextRender');
    expect(readme).toContain('^20.3.0 || ^21.0.0 || ^22.0.0');
    expect(readme).toContain('@lightfastgrid/core/themes/default.css');
    expect(readme).toContain('not JS-imported');
    expect(readme).toContain('Bindings are shallow');
    expect(readme).toContain('initial-only');
    expect(readme).toContain('Core owns row identity');
    expect(readme).toContain('LFG_ANGULAR_GRID_NOT_READY');
    expect(readme).toContain('SSR and hydration');
    expect(readme).toContain('constructor throws');
    expect(readme).toContain('DestroyRef');
    for (const name of GRID_INPUT_NAMES) {
      expect(readme).toContain(`\`${name}\``);
    }
    expect(GRID_OUTPUT_NAMES).toHaveLength(23);
    for (const name of GRID_OUTPUT_NAMES) {
      expect(readme).toContain(`\`${name}\``);
    }
    expect(existsSync(join(pkgRoot, 'readme-examples'))).toBe(false);
  });
});
