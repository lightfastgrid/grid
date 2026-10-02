import { existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

import {
  assertUnrelatedCannotSatisfyOutputNegatives,
  compileNgcFixture,
  matchNegativeDiagnostics,
  NEGATIVE_DIAGNOSTICS,
} from '../../scripts/compile-ngc-fixtures.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const pkgRoot = join(here, '../..');
const distExists = existsSync(join(pkgRoot, 'dist/index.d.ts'));
const MODES = ['source', 'package-output'] as const;
const NEGATIVE_IDS = Object.keys(
  NEGATIVE_DIAGNOSTICS,
) as Array<keyof typeof NEGATIVE_DIAGNOSTICS>;

describe('Angular template compiler fixtures', () => {
  it('rejects unrelated diagnostics for output-negative expectations', () => {
    expect(() => assertUnrelatedCannotSatisfyOutputNegatives()).not.toThrow();
    const poison = matchNegativeDiagnostics(
      'wrong-output',
      `compiler-fixtures/negative-wrong-output.ts:1:1 - error TS2322: Type 'number' is not assignable to type 'string'.`,
    );
    expect(poison.ok).toBe(false);
  });

  it('compiles the positive source fixture', () => {
    const compiled = compileNgcFixture({ kind: 'positive', mode: 'source' });
    expect(compiled.status, compiled.output).toBe(0);
  });

  it.skipIf(!distExists)('compiles the positive built-package fixture', () => {
    const compiled = compileNgcFixture({
      kind: 'positive',
      mode: 'package-output',
    });
    expect(compiled.status, compiled.output).toBe(0);
  });

  for (const mode of MODES) {
    for (const id of NEGATIVE_IDS) {
      it.skipIf(mode === 'package-output' && !distExists)(
        `fails ${id} against ${mode} metadata with exact diagnostics`,
        () => {
          const compiled = compileNgcFixture({
            kind: 'negative',
            mode,
            id,
          });
          const matched = matchNegativeDiagnostics(id, compiled.output);
          expect(compiled.status, compiled.output).not.toBe(0);
          expect(matched.ok, matched.ok ? '' : matched.reason).toBe(true);
          expect(matched.diagnostics.length).toBe(
            NEGATIVE_DIAGNOSTICS[id].diagnostics.length,
          );
        },
      );
    }
  }
});
