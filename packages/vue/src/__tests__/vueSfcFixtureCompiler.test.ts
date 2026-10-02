import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { compileScript, compileTemplate, parse } from 'vue/compiler-sfc';

const here = dirname(fileURLToPath(import.meta.url));
const pkgRoot = join(here, '../..');

const FIXTURES = [
  join(pkgRoot, 'src/__typechecks__/consumer.vue'),
  join(pkgRoot, 'src/__typechecks__/invalidComponentUsage.vue'),
  join(pkgRoot, 'package-output-typecheck/consumer.vue'),
  join(pkgRoot, 'package-output-typecheck/invalidComponentUsage.vue'),
] as const;

function compileVueFixture(filename: string): void {
  const source = readFileSync(filename, 'utf8');
  const { descriptor, errors } = parse(source, { filename });
  expect(errors, filename).toEqual([]);
  expect(descriptor.scriptSetup, filename).not.toBeNull();
  expect(descriptor.template, filename).not.toBeNull();

  const id = 'lfg-vue-sfc-fixture';
  const script = compileScript(descriptor, { id });
  expect(script.content.length).toBeGreaterThan(0);

  const template = compileTemplate({
    source: descriptor.template?.content ?? '',
    filename,
    id,
    compilerOptions: {
      bindingMetadata: script.bindings,
      expressionPlugins: ['typescript'],
    },
  });
  expect(template.errors, filename).toEqual([]);
  expect(template.code).toContain('LightFastGrid');
}

describe('Vue SFC fixture compiler', () => {
  it('parses and compiles source and package-output consumer fixtures', () => {
    for (const filename of FIXTURES) {
      compileVueFixture(filename);
    }
  });
});
