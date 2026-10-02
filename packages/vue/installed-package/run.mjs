import {
  cpSync,
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  realpathSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

import { captureCommand, runCommand } from './lib/run-command.mjs';
import {
  ARTIFACTS_DIR,
  CORE_TARBALL,
  INSTALLED_PACKAGE_DIR,
  REPO_ROOT,
  RUNS_DIR,
  TEMPLATE_DIR,
  VUE_PACKAGE_DIR,
  VUE_TARBALL,
} from './lib/paths.mjs';
import { prepareInstalledPackageArtifacts } from './prepare.mjs';

function fail(message) {
  console.error(message);
  process.exit(1);
}

function resolveVueFromRegistry(spec) {
  const version = captureCommand('npm', ['view', spec, 'version'], REPO_ROOT);
  const trimmed = version.trim();
  if (!/^\d+\.\d+\.\d+$/.test(trimmed)) {
    fail(`npm view ${spec} version returned ${version}`);
  }
  return trimmed;
}

function resolveLatestSupportedVue3() {
  const raw = captureCommand('npm', ['view', 'vue', 'versions', '--json'], REPO_ROOT);
  const versions = JSON.parse(raw);
  if (!Array.isArray(versions)) {
    fail(`npm view vue versions --json did not return an array`);
  }
  const eligible = versions.filter((value) => {
    if (typeof value !== 'string' || !/^\d+\.\d+\.\d+$/.test(value)) {
      return false;
    }
    const [major, minor] = value.split('.').map(Number);
    return major === 3 && minor >= 5;
  });
  const latest = eligible[eligible.length - 1];
  if (latest === undefined) {
    fail('No Vue 3.5+ release found on the npm registry');
  }
  const verified = resolveVueFromRegistry(`vue@${latest}`);
  if (verified !== latest) {
    fail(`Registry latest Vue 3.x ${latest} did not verify as ${verified}`);
  }
  return verified;
}

function copyTemplate(runDir) {
  rmSync(runDir, { recursive: true, force: true });
  mkdirSync(runDir, { recursive: true });
  cpSync(TEMPLATE_DIR, runDir, { recursive: true });
  cpSync(join(VUE_PACKAGE_DIR, 'package-output-typecheck'), join(runDir, 'package-output-typecheck'), {
    recursive: true,
  });
}

function writeConsumerManifest(runDir, vueVersion) {
  const coreTarball = `file:${CORE_TARBALL}`;
  const vueTarball = `file:${VUE_TARBALL}`;
  const manifest = {
    name: 'lfg-vue-installed-consumer',
    private: true,
    type: 'module',
    scripts: {
      build: 'vite build',
      preview: 'vite preview --host 127.0.0.1 --port 4179 --strictPort',
      typecheck: 'vue-tsc --noEmit -p tsconfig.json',
      'typecheck:nodenext': 'vue-tsc --noEmit -p tsconfig.nodenext.json',
      'typecheck:node16': 'vue-tsc --noEmit -p tsconfig.node16.json',
    },
    dependencies: {
      '@lightfastgrid/core': coreTarball,
      '@lightfastgrid/vue': vueTarball,
      vue: vueVersion,
    },
    devDependencies: {
      '@types/node': '^22.10.0',
      '@vitejs/plugin-vue': '^6.0.1',
      typescript: '~5.9.3',
      vite: '^8.0.10',
      'vue-tsc': '^2.2.0',
    },
    pnpm: {
      overrides: {
        '@lightfastgrid/core': coreTarball,
      },
    },
  };
  writeFileSync(join(runDir, 'package.json'), `${JSON.stringify(manifest, null, 2)}\n`);
}

function assertInstalledPackageShape(runDir) {
  const vueReal = realpathSync(join(runDir, 'node_modules/@lightfastgrid/vue'));
  const coreReal = realpathSync(join(runDir, 'node_modules/@lightfastgrid/core'));
  if (vueReal.includes(`${join('packages', 'vue')}`) && !vueReal.includes('installed-package')) {
    fail(`Vue resolved to workspace source: ${vueReal}`);
  }
  if (coreReal.includes(`${join('packages', 'core')}`) && !coreReal.includes('node_modules')) {
    fail(`Core resolved to workspace source: ${coreReal}`);
  }
  if (existsSync(join(vueReal, 'src/LightFastGrid.ts'))) {
    fail(`Installed Vue package still has private source at ${vueReal}`);
  }
  if (!existsSync(join(vueReal, 'dist/index.mjs')) || !existsSync(join(vueReal, 'dist/index.cjs'))) {
    fail(`Installed Vue package is missing dist ESM/CJS at ${vueReal}`);
  }
  if (!existsSync(join(vueReal, 'dist/index.d.ts'))) {
    fail(`Installed Vue package is missing dist/index.d.ts at ${vueReal}`);
  }
  const assetsDir = join(coreReal, 'dist/assets');
  for (const prefix of ['csvExportWorker', 'filterWorker', 'quickSearchWorker', 'sortWorker']) {
    const found = existsSync(assetsDir)
      ? readdirSync(assetsDir).some(
          (name) => name.startsWith(`${prefix}-`) && name.endsWith('.js'),
        )
      : false;
    if (!found) {
      fail(`Installed Core is missing ${prefix} worker assets`);
    }
  }
  return { vueReal, coreReal };
}

function assertSingleVueRuntime(runDir, vueVersion) {
  const pnpmDir = join(runDir, 'node_modules/.pnpm');
  const vueStores = existsSync(pnpmDir)
    ? readdirSync(pnpmDir).filter((name) => name.startsWith('vue@'))
    : [];
  if (vueStores.length !== 1) {
    fail(`Expected one vue@ store, found ${vueStores.join(', ') || 'none'}`);
  }
  if (!vueStores[0].startsWith(`vue@${vueVersion}`)) {
    fail(`Installed vue store ${vueStores[0]} does not match ${vueVersion}`);
  }
}

function installPackedReadmeQuickStart(runDir, vueReal) {
  const readme = readFileSync(join(vueReal, 'README.md'), 'utf8');
  const snippet = readme.match(/## Quick start[\s\S]*?```vue\n([\s\S]*?)\n```/);
  if (!snippet?.[1]) fail('Packed Vue README has no Vue SFC quick start');
  writeFileSync(join(runDir, 'src/ReadmeQuickStart.vue'), `${snippet[1]}\n`);
}

async function withPreview(runDir, fn) {
  const { spawn } = await import('node:child_process');
  const viteBin = join(runDir, 'node_modules/vite/bin/vite.js');
  const child = spawn(
    process.execPath,
    [viteBin, 'preview', '--host', '127.0.0.1', '--port', '4179', '--strictPort'],
    { cwd: runDir, stdio: 'inherit' },
  );
  const url = 'http://127.0.0.1:4179';
  const started = Date.now();
  let ready = false;
  while (Date.now() - started < 30_000) {
    try {
      const response = await fetch(url);
      if (response.ok) {
        ready = true;
        break;
      }
    } catch {
      // preview not ready
    }
    await new Promise((resolve) => setTimeout(resolve, 200));
  }
  if (!ready) {
    child.kill('SIGKILL');
    fail(`Vite preview did not start at ${url}`);
  }
  try {
    await fn(url);
  } finally {
    child.kill('SIGTERM');
    await new Promise((resolve) => {
      const timer = setTimeout(() => {
        child.kill('SIGKILL');
        resolve();
      }, 5_000);
      child.once('exit', () => {
        clearTimeout(timer);
        resolve();
      });
    });
    await new Promise((resolve) => setTimeout(resolve, 300));
  }
}

function runMatrixSlot(label, vueVersion) {
  const runDir = join(RUNS_DIR, label);
  console.log(`\n=== Installed-package slot ${label} (vue@${vueVersion}) ===`);
  copyTemplate(runDir);
  writeConsumerManifest(runDir, vueVersion);
  runCommand('pnpm', ['install', '--ignore-workspace'], runDir);

  const resolved = assertInstalledPackageShape(runDir);
  assertSingleVueRuntime(runDir, vueVersion);
  installPackedReadmeQuickStart(runDir, resolved.vueReal);

  const cssRegister = pathToFileURL(join(INSTALLED_PACKAGE_DIR, 'css-register.mjs')).href;
  runCommand(
    'node',
    ['--import', cssRegister, join(runDir, 'scripts/module-smoke.mjs')],
    runDir,
  );

  runCommand('pnpm', ['exec', 'vue-tsc', '--noEmit', '-p', 'tsconfig.json'], runDir);
  runCommand('pnpm', ['exec', 'vue-tsc', '--noEmit', '-p', 'tsconfig.nodenext.json'], runDir);
  runCommand('pnpm', ['exec', 'vue-tsc', '--noEmit', '-p', 'tsconfig.node16.json'], runDir);
  runCommand('pnpm', ['exec', 'vite', 'build'], runDir);
  runCommand('node', [join(runDir, 'scripts/ssr-check.mjs')], runDir);

  return { runDir, resolved, vueVersion };
}

const packed = prepareInstalledPackageArtifacts();
mkdirSync(RUNS_DIR, { recursive: true });

const minVue = resolveVueFromRegistry('vue@3.5.0');
const latestVue = resolveLatestSupportedVue3();
console.log(`Registry vue@3.5.0 -> ${minVue}`);
console.log(`Registry vue@3 (latest 3.x) -> ${latestVue}`);

const slots = [{ label: `vue-${minVue}`, version: minVue }];
if (latestVue !== minVue) {
  slots.push({ label: `vue-${latestVue}`, version: latestVue });
} else {
  console.log('Minimum and latest Vue 3.x resolved to the same version; running one slot.');
}

const reports = [];
for (const slot of slots) {
  const report = runMatrixSlot(slot.label, slot.version);
  reports.push(report);
}

for (const report of reports) {
  await withPreview(report.runDir, async (url) => {
    runCommand(
      'node',
      [join(INSTALLED_PACKAGE_DIR, 'browser-check.mjs'), url],
      VUE_PACKAGE_DIR,
    );
  });
}

writeFileSync(
  join(RUNS_DIR, 'report.json'),
  `${JSON.stringify(
    {
      packed,
      registry: { minVue, latestVue },
      artifactsDir: ARTIFACTS_DIR,
      slots: reports.map((report) => ({
        label: report.runDir,
        vueVersion: report.vueVersion,
        vueReal: report.resolved.vueReal,
        coreReal: report.resolved.coreReal,
      })),
    },
    null,
    2,
  )}\n`,
);

console.log('\nInstalled-package matrix passed.');
console.log(`Vue ${minVue} (min) and ${latestVue} (latest 3.x) from the npm registry.`);
console.log(`Tarballs: ${CORE_TARBALL} ${VUE_TARBALL}`);
