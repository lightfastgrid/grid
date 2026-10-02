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

import { captureCommand, runCommand } from './lib/run-command.mjs';
import {
  ARTIFACTS_DIR,
  CORE_PACKAGE_DIR,
  CORE_TARBALL,
  REPO_ROOT,
  VUE_PACKAGE_DIR,
  VUE_TARBALL,
} from './lib/paths.mjs';

function fail(message) {
  console.error(message);
  process.exit(1);
}

function sha256File(path) {
  return createHash('sha256').update(readFileSync(path)).digest('hex');
}

function packPackage(packageDir, stableName) {
  const before = new Set(existsSync(ARTIFACTS_DIR) ? readdirSync(ARTIFACTS_DIR) : []);
  runCommand('pnpm', ['pack', '--pack-destination', ARTIFACTS_DIR], packageDir);
  const after = readdirSync(ARTIFACTS_DIR);
  const created = after.filter((name) => name.endsWith('.tgz') && !before.has(name));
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
  if (!existsSync(targetPath)) {
    fail(`Failed to pack ${packageDir}`);
  }
  return targetPath;
}

function readTarballPackageJson(tarballPath) {
  const raw = captureCommand('tar', ['-xOf', tarballPath, 'package/package.json'], REPO_ROOT);
  return JSON.parse(raw);
}

export function prepareInstalledPackageArtifacts() {
  mkdirSync(ARTIFACTS_DIR, { recursive: true });

  console.log('Building @lightfastgrid/core...');
  runCommand('pnpm', ['--filter', '@lightfastgrid/core', 'run', 'build'], REPO_ROOT);

  console.log('Building @lightfastgrid/vue...');
  runCommand('pnpm', ['--filter', '@lightfastgrid/vue', 'run', 'build'], REPO_ROOT);

  const coreAssets = join(CORE_PACKAGE_DIR, 'dist/assets');
  for (const prefix of ['csvExportWorker', 'filterWorker', 'quickSearchWorker', 'sortWorker']) {
    const found = existsSync(coreAssets)
      ? readdirSync(coreAssets).some(
          (name) => name.startsWith(`${prefix}-`) && name.endsWith('.js'),
        )
      : false;
    if (!found) {
      fail(`Core build did not emit dist/assets/${prefix}-*.js`);
    }
  }

  console.log('Packing Core tarball...');
  packPackage(CORE_PACKAGE_DIR, 'lightfastgrid-core.tgz');
  console.log('Packing Vue tarball...');
  packPackage(VUE_PACKAGE_DIR, 'lightfastgrid-vue.tgz');

  const hashes = {
    core: sha256File(CORE_TARBALL),
    vue: sha256File(VUE_TARBALL),
  };

  const coreSource = JSON.parse(readFileSync(join(CORE_PACKAGE_DIR, 'package.json'), 'utf8'));
  const packedCore = readTarballPackageJson(CORE_TARBALL);
  if (packedCore.name !== '@lightfastgrid/core' || packedCore.version !== coreSource.version) {
    fail(
      `Packed Core identity mismatch: ${packedCore.name}@${packedCore.version} vs ${coreSource.version}`,
    );
  }

  const vueSource = JSON.parse(readFileSync(join(VUE_PACKAGE_DIR, 'package.json'), 'utf8'));
  const packedVue = readTarballPackageJson(VUE_TARBALL);
  const vueCoreDep = packedVue.dependencies?.['@lightfastgrid/core'];
  if (packedVue.name !== '@lightfastgrid/vue' || packedVue.version !== vueSource.version) {
    fail(
      `Packed Vue identity mismatch: ${packedVue.name}@${packedVue.version} vs ${vueSource.version}`,
    );
  }
  if (typeof vueCoreDep !== 'string' || vueCoreDep.startsWith('workspace:')) {
    fail(`pnpm pack did not convert Vue's workspace Core dependency (found ${vueCoreDep})`);
  }
  if (vueCoreDep !== packedCore.version) {
    fail(
      `Packed Vue depends on @lightfastgrid/core@${vueCoreDep}, expected exact ${packedCore.version}`,
    );
  }

  const coreHashAfter = sha256File(CORE_TARBALL);
  const vueHashAfter = sha256File(VUE_TARBALL);
  if (coreHashAfter !== hashes.core || vueHashAfter !== hashes.vue) {
    fail('Packed tarballs changed after identity checks');
  }

  return {
    coreVersion: packedCore.version,
    vueVersion: packedVue.version,
    vueCoreDep,
    hashes,
  };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const result = prepareInstalledPackageArtifacts();
  console.log(`Packed Core ${CORE_TARBALL}`);
  console.log(`Packed Vue ${VUE_TARBALL}`);
  console.log(
    `Packed Vue @${result.vueVersion} depends on @lightfastgrid/core@${result.vueCoreDep}`,
  );
}
