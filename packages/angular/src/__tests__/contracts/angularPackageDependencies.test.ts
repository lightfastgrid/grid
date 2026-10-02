import { readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const here = dirname(fileURLToPath(import.meta.url));
const pkgRoot = join(here, '../../..');
const repoRoot = join(pkgRoot, '../..');
const angularSrc = join(pkgRoot, 'src');
const coreSrc = join(repoRoot, 'packages/core/src');

const SKIP_DIRS = new Set([
  '.git',
  'dist',
  'node_modules',
  '__tests__',
  '__typechecks__',
  '.ngc',
]);

function listSourceFiles(directory: string): string[] {
  const files: string[] = [];
  for (const entry of readdirSync(directory)) {
    if (SKIP_DIRS.has(entry)) {
      continue;
    }
    const absolute = join(directory, entry);
    const stats = statSync(absolute);
    if (stats.isDirectory()) {
      files.push(...listSourceFiles(absolute));
      continue;
    }
    if (!/\.(ts|tsx|js|mjs|cjs)$/.test(entry)) {
      continue;
    }
    files.push(absolute);
  }
  return files;
}

describe('Angular package dependency boundary', () => {
  it('does not import Core private source, React, Vue, or private Angular APIs', () => {
    const hits: string[] = [];
    for (const file of listSourceFiles(angularSrc)) {
      const contents = readFileSync(file, 'utf8');
      const relativePath = relative(repoRoot, file);
      if (contents.includes('packages/core/src')) {
        hits.push(`${relativePath}: packages/core/src`);
      }
      if (/\bfrom ['"]react(?:-dom)?['"]/.test(contents)) {
        hits.push(`${relativePath}: react import`);
      }
      if (contents.includes('@lightfastgrid/react')) {
        hits.push(`${relativePath}: @lightfastgrid/react`);
      }
      if (/\bfrom ['"]vue['"]/.test(contents) || contents.includes('@lightfastgrid/vue')) {
        hits.push(`${relativePath}: vue import`);
      }
      if (/\bnew Grid\b/.test(contents)) {
        if (!relativePath.endsWith('packages/angular/src/lifecycle/createMountedGrid.ts')) {
          hits.push(`${relativePath}: new Grid`);
        }
      }
      if (contents.includes('EventEmitter')) {
        hits.push(`${relativePath}: EventEmitter`);
      }
      if (contents.includes('ApplicationRef.tick')) {
        hits.push(`${relativePath}: ApplicationRef.tick`);
      }
      if (/ɵ[A-Za-z]/.test(contents)) {
        hits.push(`${relativePath}: private Angular ɵ API`);
      }
    }
    expect(hits).toEqual([]);
  });

  it('does not leak Angular into Core source', () => {
    const hits: string[] = [];
    for (const file of listSourceFiles(coreSrc)) {
      const contents = readFileSync(file, 'utf8');
      if (
        contents.includes('@angular/') ||
        contents.includes('@lightfastgrid/angular')
      ) {
        hits.push(relative(repoRoot, file));
      }
    }
    expect(hits).toEqual([]);
  });
});
