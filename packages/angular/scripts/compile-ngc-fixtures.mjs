import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  NEGATIVE_DIAGNOSTICS,
  NEGATIVE_PATTERNS,
  assertUnrelatedCannotSatisfyOutputNegatives,
  matchNegativeDiagnostics,
} from './negativeDiagnostics.mjs';

export {
  NEGATIVE_DIAGNOSTICS,
  NEGATIVE_PATTERNS,
  assertUnrelatedCannotSatisfyOutputNegatives,
  matchNegativeDiagnostics,
};

const packageRoot = join(dirname(fileURLToPath(import.meta.url)), '..');

function parseArgs(argv) {
  const options = { mode: 'source', kind: 'positive', id: null };
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === '--mode') {
      options.mode = argv[index + 1];
      index += 1;
    } else if (arg === '--kind') {
      options.kind = argv[index + 1];
      index += 1;
    } else if (arg === '--id') {
      options.id = argv[index + 1];
      index += 1;
    }
  }
  return options;
}

function fixtureFile(kind, id) {
  if (kind === 'positive') {
    return 'positive.ts';
  }
  return `negative-${id}.ts`;
}

function resolveNgc() {
  const candidates = [
    join(packageRoot, 'node_modules/.bin/ngc'),
    join(packageRoot, '../../node_modules/.bin/ngc'),
  ];
  const found = candidates.find((candidate) => existsSync(candidate));
  if (!found) {
    throw new Error(
      'Angular compiler ngc was not found in package or workspace node_modules',
    );
  }
  return found;
}

function writeTsconfig(mode, file) {
  const outDir = join(packageRoot, '.ngc', mode, file.replace(/\.ts$/, ''));
  mkdirSync(outDir, { recursive: true });
  const config = {
    compilerOptions: {
      experimentalDecorators: true,
      lib: ['ES2020', 'DOM'],
      module: 'ES2022',
      moduleResolution: 'bundler',
      skipLibCheck: true,
      strict: true,
      target: 'ES2022',
      useDefineForClassFields: false,
      noEmit: true,
      baseUrl: packageRoot,
    },
    angularCompilerOptions: {
      compilationMode: 'full',
      strictInjectionParameters: true,
      strictInputAccessModifiers: true,
      strictTemplates: true,
    },
    files: [join(packageRoot, 'compiler-fixtures', file)],
  };
  if (mode === 'source') {
    config.compilerOptions.paths = {
      '@lightfastgrid/angular': [join(packageRoot, 'src/index.ts')],
      '@lightfastgrid/core': [join(packageRoot, '../core/src/index.ts')],
    };
  }
  const tsconfigPath = join(outDir, 'tsconfig.json');
  writeFileSync(tsconfigPath, `${JSON.stringify(config, null, 2)}\n`);
  return tsconfigPath;
}

export function compileNgcFixture(options) {
  const file = fixtureFile(options.kind, options.id);
  const tsconfigPath = writeTsconfig(options.mode, file);
  const ngc = resolveNgc();
  const result = spawnSync(ngc, ['-p', tsconfigPath], {
    cwd: packageRoot,
    encoding: 'utf8',
  });
  return {
    status: result.status ?? 1,
    stdout: result.stdout ?? '',
    stderr: result.stderr ?? '',
    output: `${result.stdout ?? ''}\n${result.stderr ?? ''}`,
  };
}

function main() {
  assertUnrelatedCannotSatisfyOutputNegatives();

  const options = parseArgs(process.argv.slice(2));
  if (options.kind === 'positive') {
    const compiled = compileNgcFixture(options);
    if (compiled.status !== 0) {
      process.stderr.write(compiled.output);
      throw new Error(
        `Positive Angular ${options.mode} template compilation failed`,
      );
    }
    return;
  }
  const id = options.id;
  if (!id || !(id in NEGATIVE_DIAGNOSTICS)) {
    throw new Error(`Unknown negative fixture id: ${String(id)}`);
  }
  const compiled = compileNgcFixture({ ...options, kind: 'negative', id });
  const matched = matchNegativeDiagnostics(id, compiled.output);
  if (compiled.status === 0 || !matched.ok) {
    process.stderr.write(compiled.output);
    throw new Error(
      `Negative Angular fixture ${id} did not fail as required (status=${compiled.status}; ${matched.ok ? '' : matched.reason})`,
    );
  }
}

if (process.argv[1]?.endsWith('compile-ngc-fixtures.mjs')) {
  main();
}
