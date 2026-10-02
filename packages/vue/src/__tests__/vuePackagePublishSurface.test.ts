import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const here = dirname(fileURLToPath(import.meta.url));
const pkgRoot = join(here, '../..');
const repoRoot = join(pkgRoot, '../..');

function readJson(path: string): Record<string, unknown> {
  return JSON.parse(readFileSync(path, 'utf8')) as Record<string, unknown>;
}

describe('Vue package publish surface', () => {
  const manifest = readJson(join(pkgRoot, 'package.json'));
  const viteConfig = readFileSync(join(pkgRoot, 'vite.config.ts'), 'utf8');
  const entry = readFileSync(join(pkgRoot, 'src/index.ts'), 'utf8');

  it('publishes @lightfastgrid/vue with Core as a workspace runtime dependency', () => {
    expect(manifest.name).toBe('@lightfastgrid/vue');
    expect(manifest.version).toBe('0.1.0');
    expect(manifest.license).toBe('MIT');
    expect(manifest.publishConfig).toEqual({ access: 'public' });
    expect(manifest.dependencies).toEqual({
      '@lightfastgrid/core': 'workspace:*',
    });
    expect(manifest.peerDependencies).toEqual({
      vue: '^3.5.0',
    });
    expect(manifest.sideEffects).toEqual(['**/*.css']);
    expect(manifest.files).toEqual([
      'dist',
      '!dist/**/*.gz',
      '!dist/**/*.br',
      'README.md',
      'LICENSE',
      'CHANGELOG.md',
    ]);

    const exportsMap = manifest.exports as { '.': Record<string, string> };
    expect(exportsMap['.']).toEqual({
      types: './dist/index.d.ts',
      import: './dist/index.mjs',
      require: './dist/index.cjs',
    });
  });

  it('keeps Vue, Core, and Core theme CSS external', () => {
    for (const external of [
      "'vue'",
      "'@lightfastgrid/core'",
      "'@lightfastgrid/core/themes/default.css'",
    ]) {
      expect(viteConfig).toContain(external);
    }
  });

  it('exports the public Vue component, events, and handle types from source', () => {
    expect(entry).toContain("export { LightFastGrid }");
    expect(entry).toContain('VueLightFastGridHandle');
    expect(entry).toContain('VueLightFastGridProps');
    expect(entry).toContain('VueLightFastGridEvents');
    expect(entry).not.toMatch(/export \*/);
  });

  it('wires Vue into the root package build and package-output typecheck scripts', () => {
    const rootManifest = readFileSync(join(repoRoot, 'package.json'), 'utf8');
    expect(rootManifest).toContain('@lightfastgrid/vue');
    expect(rootManifest).toMatch(
      /typecheck:package-output": ".*@lightfastgrid\/vue run typecheck:package-output/,
    );
    expect(rootManifest).toMatch(
      /build:packages": ".*@lightfastgrid\/vue run build/,
    );
  });
});

describe('Vue package built declarations', () => {
  const dtsPath = join(pkgRoot, 'dist/index.d.ts');
  const esmPath = join(pkgRoot, 'dist/index.mjs');
  const cjsPath = join(pkgRoot, 'dist/index.cjs');
  const built = existsSync(dtsPath);

  it.skipIf(!built)('emits usable JavaScript and TypeScript entry points', () => {
    const dts = readFileSync(dtsPath, 'utf8').trim();
    expect(dts.length).toBeGreaterThan(50);
    expect(dts).not.toBe('export {};');
    expect(dts).toContain('LightFastGrid');
    expect(dts).toContain('VueLightFastGridHandle');
    expect(dts).toContain('VueLightFastGridEvents');
    expect(dts).not.toMatch(
      /onSelectionChanged\?:\s*\(\(\.\.\.args:\s*any\[\]\)\s*=>\s*any\)/,
    );
    expect(dts).not.toMatch(
      /onGridReady\?:\s*\(\(\.\.\.args:\s*any\[\]\)\s*=>\s*any\)/,
    );
    expect(dts).toMatch(
      /onSelectionChanged\?:\s*\(\(event:\s*LightFastGridSelectionChangedEvent\)/,
    );
    expect(dts).toMatch(/onGridReady\?:\s*\(\(\)\s*=>/);
    expect(readFileSync(esmPath, 'utf8')).toMatch(/export\s*\{/);
    expect(readFileSync(cjsPath, 'utf8')).toMatch(/exports|module\.exports/);
    expect(dts).not.toContain(', {}, any>;');
    expect(dts).toContain('ComponentProvideOptions, true, {}>;');
    const builtJs = readdirSync(join(pkgRoot, 'dist'))
      .filter((name) => /\.(mjs|cjs)$/.test(name))
      .map((name) => readFileSync(join(pkgRoot, 'dist', name), 'utf8'))
      .join('\n');
    expect(builtJs).toContain('@lightfastgrid/core');
    expect(builtJs).toContain('vue');
  });
});
