import { createHash } from 'node:crypto';
import {
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  renameSync,
  rmSync,
} from 'node:fs';
import { join } from 'node:path';

import { captureCommand, runCommandOrThrow } from './lib/run-command.mjs';
import {
  ANGULAR_DIST_DIR,
  ANGULAR_PACKAGE_DIR,
  ANGULAR_TARBALL,
  ARTIFACTS_DIR,
  CORE_PACKAGE_DIR,
  CORE_TARBALL,
  REPO_ROOT,
} from './lib/paths.mjs';

function fail(message) {
  console.error(message);
  process.exit(1);
}

function sha256File(path) {
  return createHash('sha256').update(readFileSync(path)).digest('hex');
}

function packWithPnpm(packageDir, stableName) {
  const before = new Set(
    existsSync(ARTIFACTS_DIR) ? readdirSync(ARTIFACTS_DIR) : [],
  );
  runCommandOrThrow(
    'pnpm',
    ['pack', '--pack-destination', ARTIFACTS_DIR],
    packageDir,
  );
  const after = readdirSync(ARTIFACTS_DIR);
  const created = after.filter(
    (name) => name.endsWith('.tgz') && !before.has(name),
  );
  if (created.length !== 1) {
    fail(
      `pnpm pack in ${packageDir} did not produce exactly one tarball (found: ${created.join(', ') || 'none'})`,
    );
  }
  const packedPath = join(ARTIFACTS_DIR, created[0]);
  const targetPath = join(ARTIFACTS_DIR, stableName);
  if (packedPath !== targetPath) {
    if (existsSync(targetPath)) {
      rmSync(targetPath);
    }
    renameSync(packedPath, targetPath);
  }
  return targetPath;
}

function packAngularFromDist(stableName) {
  const before = new Set(
    existsSync(ARTIFACTS_DIR) ? readdirSync(ARTIFACTS_DIR) : [],
  );
  // APF pack-from-dist: npm pack the finalized dist/, not the workspace package root.
  runCommandOrThrow(
    'npm',
    ['pack', '--pack-destination', ARTIFACTS_DIR],
    ANGULAR_DIST_DIR,
  );
  const after = readdirSync(ARTIFACTS_DIR);
  const created = after.filter(
    (name) => name.endsWith('.tgz') && !before.has(name),
  );
  if (created.length !== 1) {
    fail(
      `npm pack in ${ANGULAR_DIST_DIR} did not produce exactly one tarball (found: ${created.join(', ') || 'none'})`,
    );
  }
  const packedPath = join(ARTIFACTS_DIR, created[0]);
  const targetPath = join(ARTIFACTS_DIR, stableName);
  if (packedPath !== targetPath) {
    if (existsSync(targetPath)) {
      rmSync(targetPath);
    }
    renameSync(packedPath, targetPath);
  }
  return targetPath;
}

function readTarballPackageJson(tarballPath) {
  const raw = captureCommand(
    'tar',
    ['-xOf', tarballPath, 'package/package.json'],
    REPO_ROOT,
  );
  return JSON.parse(raw);
}

function listTarballEntries(tarballPath) {
  const raw = captureCommand('tar', ['-tzf', tarballPath], REPO_ROOT);
  return raw.split('\n').filter(Boolean);
}

export function prepareInstalledPackageArtifacts() {
  mkdirSync(ARTIFACTS_DIR, { recursive: true });

  console.log('Building @lightfastgrid/core...');
  runCommandOrThrow(
    'pnpm',
    ['--filter', '@lightfastgrid/core', 'run', 'build'],
    REPO_ROOT,
  );

  console.log('Building @lightfastgrid/angular...');
  runCommandOrThrow(
    'pnpm',
    ['--filter', '@lightfastgrid/angular', 'run', 'build'],
    REPO_ROOT,
  );

  if (!existsSync(join(ANGULAR_DIST_DIR, 'package.json'))) {
    fail(`Angular APF dist package.json missing at ${ANGULAR_DIST_DIR}`);
  }
  if (
    !existsSync(
      join(ANGULAR_DIST_DIR, 'fesm2022/lightfastgrid-angular.mjs'),
    )
  ) {
    fail('Angular APF dist is missing fesm2022/lightfastgrid-angular.mjs');
  }
  if (!existsSync(join(ANGULAR_DIST_DIR, 'index.d.ts'))) {
    fail('Angular APF dist is missing index.d.ts');
  }
  for (const file of ['README.md', 'LICENSE', 'CHANGELOG.md']) {
    if (!existsSync(join(ANGULAR_DIST_DIR, file))) {
      fail(`Angular APF dist is missing ${file}`);
    }
  }

  const distPkg = JSON.parse(
    readFileSync(join(ANGULAR_DIST_DIR, 'package.json'), 'utf8'),
  );
  const coreSource = JSON.parse(
    readFileSync(join(CORE_PACKAGE_DIR, 'package.json'), 'utf8'),
  );
  if (distPkg.dependencies?.['@lightfastgrid/core'] === 'workspace:*') {
    fail(
      'Angular dist/package.json still has workspace:* Core dependency; finalize-apf-package must rewrite before pack',
    );
  }
  if (distPkg.dependencies?.['@lightfastgrid/core'] !== coreSource.version) {
    fail(
      `Angular dist Core dependency was ${String(distPkg.dependencies?.['@lightfastgrid/core'])}, expected exact ${coreSource.version}`,
    );
  }

  console.log('Packing Core tarball...');
  packWithPnpm(CORE_PACKAGE_DIR, 'lightfastgrid-core.tgz');
  console.log('Packing Angular tarball from APF dist...');
  packAngularFromDist('lightfastgrid-angular.tgz');

  const hashes = {
    core: sha256File(CORE_TARBALL),
    angular: sha256File(ANGULAR_TARBALL),
  };

  const packedCore = readTarballPackageJson(CORE_TARBALL);
  if (
    packedCore.name !== '@lightfastgrid/core' ||
    packedCore.version !== coreSource.version
  ) {
    fail(
      `Packed Core identity mismatch: ${packedCore.name}@${packedCore.version} vs ${coreSource.version}`,
    );
  }

  const angularSource = JSON.parse(
    readFileSync(join(ANGULAR_PACKAGE_DIR, 'package.json'), 'utf8'),
  );
  const packedAngular = readTarballPackageJson(ANGULAR_TARBALL);
  const angularCoreDep = packedAngular.dependencies?.['@lightfastgrid/core'];
  if (
    packedAngular.name !== '@lightfastgrid/angular' ||
    packedAngular.version !== angularSource.version
  ) {
    fail(
      `Packed Angular identity mismatch: ${packedAngular.name}@${packedAngular.version} vs ${angularSource.version}`,
    );
  }
  if (typeof angularCoreDep !== 'string' || angularCoreDep.startsWith('workspace:')) {
    fail(
      `Pack-from-dist left a non-exact Core dependency (found ${angularCoreDep})`,
    );
  }
  if (angularCoreDep !== packedCore.version) {
    fail(
      `Packed Angular depends on @lightfastgrid/core@${angularCoreDep}, expected exact ${packedCore.version}`,
    );
  }

  const angularEntries = listTarballEntries(ANGULAR_TARBALL);
  const requiredEntries = [
    'package/package.json',
    'package/index.d.ts',
    'package/fesm2022/lightfastgrid-angular.mjs',
    'package/README.md',
    'package/LICENSE',
    'package/CHANGELOG.md',
  ];
  for (const entry of requiredEntries) {
    if (!angularEntries.includes(entry)) {
      fail(`Packed Angular tarball is missing ${entry}`);
    }
  }
  if (angularEntries.some((entry) => entry.includes('/src/'))) {
    fail('Packed Angular tarball must not include private src/');
  }

  const exportsMap = packedAngular.exports?.['.'];
  if (
    exportsMap?.types !== './index.d.ts' ||
    exportsMap?.default !== './fesm2022/lightfastgrid-angular.mjs'
  ) {
    fail(
      `Packed Angular exports were ${JSON.stringify(exportsMap)}, expected types ./index.d.ts and default ./fesm2022/lightfastgrid-angular.mjs`,
    );
  }
  if (packedAngular.main || packedAngular.require) {
    fail('Packed Angular must not declare a CommonJS entry');
  }

  if (
    sha256File(CORE_TARBALL) !== hashes.core ||
    sha256File(ANGULAR_TARBALL) !== hashes.angular
  ) {
    fail('Packed tarballs changed after identity checks');
  }

  return {
    coreVersion: packedCore.version,
    angularVersion: packedAngular.version,
    angularCoreDep,
    hashes,
    angularExports: packedAngular.exports,
  };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const result = prepareInstalledPackageArtifacts();
  console.log(`Packed Core ${CORE_TARBALL}`);
  console.log(`Packed Angular ${ANGULAR_TARBALL}`);
  console.log(
    `Packed Angular @${result.angularVersion} depends on @lightfastgrid/core@${result.angularCoreDep}`,
  );
}
