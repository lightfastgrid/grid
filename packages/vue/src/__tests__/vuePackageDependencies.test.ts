import { readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const here = dirname(fileURLToPath(import.meta.url));
const pkgRoot = join(here, '../..');
const repoRoot = join(pkgRoot, '../..');
const vueSrc = join(pkgRoot, 'src');
const coreSrc = join(repoRoot, 'packages/core/src');

const SKIP_DIRS = new Set([
  '.git',
  'dist',
  'node_modules',
  '__tests__',
  '__typechecks__',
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
    if (!/\.(ts|tsx|vue|js|mjs|cjs)$/.test(entry)) {
      continue;
    }
    files.push(absolute);
  }
  return files;
}

describe('Vue package dependency boundary', () => {
  it('does not import Core private source, React, or construct Grid outside the lifecycle owner', () => {
    const hits: string[] = [];
    for (const file of listSourceFiles(vueSrc)) {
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
      if (
        /\bnew Grid\b/.test(contents) &&
        !relativePath.endsWith('createMountedGrid.ts')
      ) {
        hits.push(`${relativePath}: new Grid`);
      }
      if (contents.includes('watch(props')) {
        hits.push(`${relativePath}: watch(props)`);
      }
      if (contents.includes('createApp(')) {
        hits.push(`${relativePath}: createApp`);
      }
      if (contents.includes('Teleport')) {
        hits.push(`${relativePath}: Teleport`);
      }
      if (contents.includes("flush: 'sync'") || contents.includes('flush: "sync"')) {
        hits.push(`${relativePath}: flush sync`);
      }
      if (contents.includes('deep: true')) {
        hits.push(`${relativePath}: deep watch`);
      }
    }
    expect(hits).toEqual([]);
    const lifecycleOwner = readFileSync(
      join(vueSrc, 'createMountedGrid.ts'),
      'utf8',
    );
    expect(lifecycleOwner).toContain('new Grid(');
  });

  it('does not leak Vue into Core source', () => {
    const hits: string[] = [];
    for (const file of listSourceFiles(coreSrc)) {
      const contents = readFileSync(file, 'utf8');
      if (
        /\bfrom ['"]vue['"]/.test(contents) ||
        contents.includes('@lightfastgrid/vue')
      ) {
        hits.push(relative(repoRoot, file));
      }
    }
    expect(hits).toEqual([]);
  });
});
