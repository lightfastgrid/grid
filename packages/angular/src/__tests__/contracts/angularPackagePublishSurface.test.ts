import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const here = dirname(fileURLToPath(import.meta.url));
const pkgRoot = join(here, '../../..');
const repoRoot = join(pkgRoot, '../..');

function readJson(path: string): Record<string, unknown> {
  return JSON.parse(readFileSync(path, 'utf8')) as Record<string, unknown>;
}

describe('Angular package publish surface', () => {
  const manifest = readJson(join(pkgRoot, 'package.json'));
  const entry = readFileSync(join(pkgRoot, 'src/index.ts'), 'utf8');
  const ngPackage = readFileSync(join(pkgRoot, 'ng-package.json'), 'utf8');

  it('publishes @lightfastgrid/angular with APF metadata and no zone.js peer', () => {
    expect(manifest.name).toBe('@lightfastgrid/angular');
    expect(manifest.version).toBe('0.1.0');
    expect(manifest.license).toBe('MIT');
    expect(manifest.publishConfig).toEqual({ access: 'public' });
    expect(manifest.sideEffects).toBe(false);
    expect(manifest.dependencies).toEqual({
      '@lightfastgrid/core': 'workspace:*',
      tslib: '^2.3.0',
    });
    expect(manifest.peerDependencies).toEqual({
      '@angular/common': '^20.3.0 || ^21.0.0 || ^22.0.0',
      '@angular/core': '^20.3.0 || ^21.0.0 || ^22.0.0',
    });
    expect(manifest.peerDependencies).not.toHaveProperty('zone.js');
    expect(manifest.files).toEqual([
      'dist',
      '!dist/**/*.gz',
      '!dist/**/*.br',
      'README.md',
      'LICENSE',
      'CHANGELOG.md',
    ]);
    const exportsMap = manifest.exports as {
      '.': Record<string, string>;
      './package.json': Record<string, string>;
    };
    expect(exportsMap['.']).toEqual({
      types: './dist/index.d.ts',
      default: './dist/fesm2022/lightfastgrid-angular.mjs',
    });
    expect(manifest.module).toBe('./dist/fesm2022/lightfastgrid-angular.mjs');
    expect(manifest.typings).toBe('./dist/index.d.ts');
    expect(manifest.main).toBeUndefined();
  });

  it('builds with ng-packagr partial compilation and keeps Core external', () => {
    expect(ngPackage).toContain('"entryFile": "src/index.ts"');
    expect(ngPackage).toContain('@lightfastgrid/core');
    expect(ngPackage).toContain('CHANGELOG.md');
    const libTsconfig = readFileSync(join(pkgRoot, 'tsconfig.lib.json'), 'utf8');
    expect(libTsconfig).toContain('"compilationMode": "partial"');
    expect(libTsconfig).toContain('"strictTemplates": true');
    expect(libTsconfig).toContain('"src/index.ts"');
  });

  it('exports the component, directives, events, and handle types without wildcards', () => {
    expect(entry).toContain('export { LightFastGridComponent }');
    expect(entry).toContain('LightFastGridRowActionDirective');
    expect(entry).toContain('LightFastGridHeaderActionDirective');
    expect(entry).toContain('LightFastGridOverlayDirective');
    expect(entry).toContain('LightFastGridCellShellOverlayDirective');
    expect(entry).toContain('ANGULAR_GRID_NOT_READY');
    expect(entry).not.toContain('ANGULAR_RENDERERS_NOT_IMPLEMENTED');
    expect(entry).toContain('AngularLightFastGridHandle');
    expect(entry).toContain('AngularLightFastGridInputs');
    expect(entry).toContain('AngularLightFastGridEvents');
    expect(entry).not.toMatch(/export \*/);
  });

  it('wires Angular into the root package build and package-output typecheck scripts', () => {
    const rootManifest = readFileSync(join(repoRoot, 'package.json'), 'utf8');
    expect(rootManifest).toContain('@lightfastgrid/angular');
    expect(rootManifest).toMatch(
      /typecheck:package-output": ".*@lightfastgrid\/angular run typecheck:package-output/,
    );
    expect(rootManifest).toMatch(
      /build:packages": ".*@lightfastgrid\/angular run build/,
    );
  });

  it('exposes Stage 4a installed-package acceptance script', () => {
    const scripts = manifest.scripts as Record<string, string>;
    expect(scripts['test:installed-package']).toBe(
      'node ./installed-package/run.mjs',
    );
    expect(
      existsSync(join(pkgRoot, 'installed-package/run.mjs')),
    ).toBe(true);
    expect(
      existsSync(join(pkgRoot, 'installed-package/prepare.mjs')),
    ).toBe(true);
    expect(
      existsSync(join(pkgRoot, 'installed-package/README.md')),
    ).toBe(true);
  });
});

describe('Angular package built declarations', () => {
  const dtsPath = join(pkgRoot, 'dist/index.d.ts');
  const fesmPath = join(pkgRoot, 'dist/fesm2022/lightfastgrid-angular.mjs');
  const built = existsSync(dtsPath);

  it.skipIf(!built)('emits APF types and FESM without CommonJS', () => {
    const dts = readFileSync(dtsPath, 'utf8');
    expect(dts).toContain('LightFastGridComponent');
    expect(dts).toContain('ANGULAR_GRID_NOT_READY');
    expect(dts).not.toContain('ANGULAR_RENDERERS_NOT_IMPLEMENTED');
    expect(dts).toContain('readonly gridReady: _angular_core.OutputEmitterRef<undefined>');
    expect(dts).toContain('OutputEmitterRef<undefined>');
    expect(dts).not.toMatch(/OutputEmitterRef<never>/);
    expect(existsSync(fesmPath)).toBe(true);
    const fesm = readFileSync(fesmPath, 'utf8');
    expect(fesm).toContain('ɵɵngDeclareComponent');
    expect(fesm).not.toContain('@lightfastgrid/core/themes/default.css');
    const distFiles = readdirSync(join(pkgRoot, 'dist'));
    expect(distFiles.some((name) => name.endsWith('.cjs'))).toBe(false);
    const distPkg = JSON.parse(
      readFileSync(join(pkgRoot, 'dist/package.json'), 'utf8'),
    ) as {
      dependencies?: Record<string, string>;
      main?: string;
      files?: string[];
    };
    expect(distPkg.dependencies?.['@lightfastgrid/core']).toBe('0.1.0');
    expect(distPkg.main).toBeUndefined();
    expect(distPkg.files).toBeUndefined();
    expect(existsSync(join(pkgRoot, 'dist/README.md'))).toBe(true);
    expect(existsSync(join(pkgRoot, 'dist/LICENSE'))).toBe(true);
    expect(existsSync(join(pkgRoot, 'dist/CHANGELOG.md'))).toBe(true);
  });
});
