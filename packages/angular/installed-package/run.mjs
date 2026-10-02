import {
  cpSync,
  existsSync,
  mkdirSync,
  readFileSync,
  realpathSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { createRequire } from 'node:module';
import { join, relative, sep } from 'node:path';

import {
  runInstalledBrowserAcceptance,
  runInstalledHydrationAcceptance,
} from './browser-check.mjs';
import { buildInstalledBrowserApp } from './lib/build-browser-app.mjs';
import { bundleLinkedAngularApp } from './lib/bundle-linked-angular-app.mjs';
import {
  ANGULAR_PACKAGE_DIR,
  ANGULAR_TARBALL,
  ARTIFACTS_DIR,
  CONSUMER_TEMPLATE_DIR,
  CORE_TARBALL,
  FLOOR,
  INSTALLED_PACKAGE_DIR,
  REPO_ROOT,
  RUNS_DIR,
  SCRATCH_ROOT,
  VERSION_MATRIX,
} from './lib/paths.mjs';
import { runCommand, runCommandOrThrow } from './lib/run-command.mjs';
import { serveDirectory } from './lib/serve-directory.mjs';
import {
  matchesMutationFailure,
  MISSING_SORT_WORKER_ERROR_CODE,
} from './lib/worker-mutation-guard.mjs';
import { prepareInstalledPackageArtifacts } from './prepare.mjs';
import {
  assertUnrelatedCannotSatisfyOutputNegatives,
  matchNegativeDiagnostics,
} from '../scripts/negativeDiagnostics.mjs';

function fail(message) {
  console.error(message);
  process.exit(1);
}

function writeJson(path, value) {
  writeFileSync(path, `${JSON.stringify(value, null, 2)}\n`);
}

function angularPackages(version) {
  return {
    '@angular/common': version,
    '@angular/compiler': version,
    '@angular/compiler-cli': version,
    '@angular/core': version,
    '@angular/platform-browser': version,
    '@angular/platform-server': version,
  };
}

function compilerTsconfig(files) {
  return {
    compilerOptions: {
      experimentalDecorators: true,
      lib: ['ES2022', 'DOM'],
      module: 'ES2022',
      moduleResolution: 'bundler',
      skipLibCheck: true,
      strict: true,
      target: 'ES2022',
      useDefineForClassFields: false,
      noEmit: true,
    },
    angularCompilerOptions: {
      compilationMode: 'full',
      strictInjectionParameters: true,
      strictInputAccessModifiers: true,
      strictTemplates: true,
    },
    files,
  };
}

function isPathInside(parent, child) {
  const relativePath = relative(parent, child);
  return (
    relativePath === '' ||
    (!relativePath.startsWith(`..${sep}`) &&
      relativePath !== '..' &&
      !relativePath.startsWith('../'))
  );
}

function assertInsideConsumerNodeModules(runDir, absolutePath, label) {
  const nodeModulesRoot = realpathSync(join(runDir, 'node_modules'));
  const resolved = realpathSync(absolutePath);
  if (!isPathInside(nodeModulesRoot, resolved)) {
    fail(
      `${label} resolved outside isolated consumer node_modules: ${resolved} (expected under ${nodeModulesRoot})`,
    );
  }
  if (
    resolved.includes(`${sep}packages${sep}angular${sep}src${sep}`) ||
    resolved.includes(`${sep}packages${sep}core${sep}src${sep}`)
  ) {
    fail(`${label} resolved to workspace source: ${resolved}`);
  }
}

function assertInstalledPackageShape(runDir, expectedCoreVersion) {
  const angularReal = realpathSync(
    join(runDir, 'node_modules/@lightfastgrid/angular'),
  );
  const coreReal = realpathSync(
    join(runDir, 'node_modules/@lightfastgrid/core'),
  );
  assertInsideConsumerNodeModules(runDir, angularReal, 'Angular package');
  assertInsideConsumerNodeModules(runDir, coreReal, 'Core package');

  if (existsSync(join(angularReal, 'src'))) {
    fail(`Installed Angular package still has private source at ${angularReal}`);
  }
  if (!existsSync(join(angularReal, 'fesm2022/lightfastgrid-angular.mjs'))) {
    fail(`Installed Angular missing FESM at ${angularReal}`);
  }
  if (!existsSync(join(angularReal, 'index.d.ts'))) {
    fail(`Installed Angular missing index.d.ts at ${angularReal}`);
  }
  for (const file of ['README.md', 'LICENSE', 'CHANGELOG.md']) {
    if (!existsSync(join(angularReal, file))) {
      fail(`Installed Angular missing ${file}`);
    }
  }

  const installedPkg = JSON.parse(
    readFileSync(join(angularReal, 'package.json'), 'utf8'),
  );
  if (installedPkg.dependencies?.['@lightfastgrid/core'] !== expectedCoreVersion) {
    fail(
      `Installed Angular Core dep was ${String(installedPkg.dependencies?.['@lightfastgrid/core'])}, expected ${expectedCoreVersion}`,
    );
  }
  const exportsMap = installedPkg.exports?.['.'];
  if (
    exportsMap?.types !== './index.d.ts' ||
    exportsMap?.default !== './fesm2022/lightfastgrid-angular.mjs'
  ) {
    fail(`Installed Angular exports were ${JSON.stringify(exportsMap)}`);
  }

  if (!existsSync(join(coreReal, 'dist/index.mjs'))) {
    fail(`Installed Core missing dist/index.mjs at ${coreReal}`);
  }

  const requireFromConsumer = createRequire(join(runDir, 'package.json'));
  const angularEntry = requireFromConsumer.resolve('@lightfastgrid/angular');
  const coreEntry = requireFromConsumer.resolve('@lightfastgrid/core');
  assertInsideConsumerNodeModules(runDir, angularEntry, 'Angular entry');
  assertInsideConsumerNodeModules(runDir, coreEntry, 'Core entry');

  return { angularReal, coreReal, angularEntry, coreEntry };
}

function assertBundledInputsIsolated(runDir, inputs) {
  const nodeModulesRoot = realpathSync(join(runDir, 'node_modules'));
  const leaks = [];
  for (const input of inputs) {
    const absolute = input.startsWith('/')
      ? input
      : join(runDir, input);
    if (!existsSync(absolute)) {
      continue;
    }
    const resolved = realpathSync(absolute);
    const isConsumerOwned =
      isPathInside(runDir, resolved) &&
      !resolved.includes(`${sep}packages${sep}angular${sep}src${sep}`) &&
      !resolved.includes(`${sep}packages${sep}core${sep}src${sep}`);
    const isLightfastPackage =
      resolved.includes(`${sep}@lightfastgrid${sep}`) ||
      resolved.includes(`${sep}node_modules${sep}@lightfastgrid${sep}`);
    if (isLightfastPackage) {
      if (!isPathInside(nodeModulesRoot, resolved)) {
        leaks.push(resolved);
      }
      continue;
    }
    if (!isConsumerOwned && resolved.includes(`${sep}packages${sep}`)) {
      leaks.push(resolved);
    }
  }
  if (leaks.length > 0) {
    fail(
      `Bundled inputs leaked workspace packages:\n${leaks.slice(0, 20).join('\n')}`,
    );
  }
}

function assertNoSourceAliases(tsconfigPath) {
  const config = JSON.parse(readFileSync(tsconfigPath, 'utf8'));
  if (config.compilerOptions?.paths) {
    fail(
      `Consumer tsconfig must not use source path aliases: ${tsconfigPath}`,
    );
  }
}

function writePackedReadmeExamples(runDir, angularReal) {
  const readme = readFileSync(join(angularReal, 'README.md'), 'utf8');
  const snippets = [...readme.matchAll(/```ts\n([\s\S]*?)\n```/g)];
  if (snippets.length < 2) {
    fail('Packed Angular README must contain quick-start and template examples');
  }
  const examples = [
    { id: 'quick-start', code: snippets[0][1] },
    { id: 'templates', code: snippets[1][1] },
  ];
  for (const example of examples) {
    writeFileSync(join(runDir, `fixtures/readme-${example.id}.ts`), `${example.code}\n`);
  }
  return examples;
}

function prepareConsumer(runDir) {
  rmSync(runDir, { recursive: true, force: true });
  mkdirSync(runDir, { recursive: true });
  cpSync(CONSUMER_TEMPLATE_DIR, runDir, { recursive: true });
  cpSync(
    join(ANGULAR_PACKAGE_DIR, 'compiler-fixtures'),
    join(runDir, 'fixtures'),
    { recursive: true },
  );

  writeJson(join(runDir, 'package.json'), {
    name: 'lfg-angular-installed-consumer',
    private: true,
    type: 'module',
    dependencies: {
      ...angularPackages(FLOOR.angular),
      '@babel/core': FLOOR.babelCore,
      '@lightfastgrid/angular': `file:${ANGULAR_TARBALL}`,
      '@lightfastgrid/core': `file:${CORE_TARBALL}`,
      '@types/node': FLOOR.typesNode,
      esbuild: FLOOR.esbuild,
      jsdom: FLOOR.jsdom,
      playwright: FLOOR.playwright,
      rxjs: FLOOR.rxjs,
      tslib: FLOOR.tslib,
      typescript: FLOOR.typescript,
      vite: FLOOR.vite,
      'zone.js': FLOOR.zone,
    },
  });
}

async function runFloorConsumer(packed) {
  const runDir = join(RUNS_DIR, `angular-${FLOOR.angular}`);
  console.log(
    `\n=== Installed-package floor consumer Angular ${FLOOR.angular} / TS ${FLOOR.typescript} ===`,
  );
  prepareConsumer(runDir);

  console.log('Installing packed Core + Angular (npm, isolated)...');
  runCommandOrThrow('npm', ['install', '--ignore-scripts'], runDir);

  const resolved = assertInstalledPackageShape(runDir, packed.coreVersion);
  const angularVersion = JSON.parse(
    readFileSync(join(runDir, 'node_modules/@angular/core/package.json'), 'utf8'),
  ).version;
  const typescriptVersion = JSON.parse(
    readFileSync(join(runDir, 'node_modules/typescript/package.json'), 'utf8'),
  ).version;
  if (angularVersion !== FLOOR.angular) {
    fail(`Expected Angular ${FLOOR.angular}, resolved ${angularVersion}`);
  }
  if (typescriptVersion !== FLOOR.typescript) {
    fail(`Expected TypeScript ${FLOOR.typescript}, resolved ${typescriptVersion}`);
  }

  const ngc = join(runDir, 'node_modules/.bin/ngc');
  const positiveTsconfig = join(runDir, 'tsconfig.positive.json');
  writeJson(positiveTsconfig, compilerTsconfig(['fixtures/positive.ts']));
  assertNoSourceAliases(positiveTsconfig);
  console.log('Compiling positive consumer template fixtures...');
  const positive = runCommand(ngc, ['-p', positiveTsconfig], runDir);
  if (positive.status !== 0) {
    fail(
      `Positive template compilation failed\n${positive.stdout}\n${positive.stderr}`,
    );
  }

  const readmeExamples = writePackedReadmeExamples(runDir, resolved.angularReal);
  for (const example of readmeExamples) {
    const outputDir = `dist-readme-${example.id}`;
    const config = compilerTsconfig([`fixtures/readme-${example.id}.ts`]);
    config.compilerOptions.noEmit = false;
    config.compilerOptions.outDir = outputDir;
    config.compilerOptions.rootDir = '.';
    const tsconfig = join(runDir, `tsconfig.readme-${example.id}.json`);
    writeJson(tsconfig, config);
    assertNoSourceAliases(tsconfig);
    const compiled = runCommand(ngc, ['-p', tsconfig], runDir);
    if (compiled.status !== 0) {
      fail(`Packed README ${example.id} template compilation failed\n${compiled.stdout}\n${compiled.stderr}`);
    }
    const linked = await bundleLinkedAngularApp({
      cwd: runDir,
      entry: join(runDir, outputDir, 'fixtures', `readme-${example.id}.js`),
      outfile: join(runDir, outputDir, 'linked.mjs'),
      platform: 'browser',
      format: 'esm',
    });
    assertBundledInputsIsolated(runDir, linked.inputs);
    if (linked.linkedFiles.length === 0) {
      fail(`Packed README ${example.id} did not Angular-link the installed package`);
    }
    for (const file of linked.linkedFiles) {
      assertInsideConsumerNodeModules(runDir, file, `Packed README ${example.id} linked FESM`);
    }
  }

  assertUnrelatedCannotSatisfyOutputNegatives();

  const negatives = [
    { id: 'invalid-rows', file: 'negative-invalid-rows.ts' },
    { id: 'wrong-output', file: 'negative-wrong-output.ts' },
    { id: 'ready-payload', file: 'negative-ready-payload.ts' },
    { id: 'invalid-context', file: 'negative-invalid-context.ts' },
  ];
  const negativeResults = [];
  for (const negative of negatives) {
    const tsconfig = join(runDir, `tsconfig.${negative.id}.json`);
    writeJson(
      tsconfig,
      compilerTsconfig([`fixtures/${negative.file}`]),
    );
    assertNoSourceAliases(tsconfig);
    const compiled = runCommand(ngc, ['-p', tsconfig], runDir);
    const output = `${compiled.stdout}\n${compiled.stderr}`;
    const matched = matchNegativeDiagnostics(negative.id, output);
    const ok = compiled.status !== 0 && matched.ok;
    negativeResults.push({
      id: negative.id,
      status: compiled.status,
      diagnostics: matched.diagnostics,
      reason: matched.ok ? null : matched.reason,
      ok,
    });
    console.log(
      `negative ${negative.id}: status=${compiled.status} ok=${ok}`,
    );
    if (!ok) {
      fail(
        `Negative fixture ${negative.id} did not fail as required (${matched.ok ? '' : matched.reason})\n${output.slice(0, 6000)}`,
      );
    }
  }

  const aotTsconfig = join(runDir, 'tsconfig.aot-app.json');
  writeJson(aotTsconfig, {
    compilerOptions: {
      experimentalDecorators: true,
      importHelpers: true,
      lib: ['ES2022', 'DOM'],
      module: 'ES2022',
      moduleResolution: 'bundler',
      skipLibCheck: true,
      strict: true,
      target: 'ES2022',
      useDefineForClassFields: false,
      types: ['node'],
      outDir: 'dist-aot',
      rootDir: '.',
    },
    angularCompilerOptions: {
      compilationMode: 'full',
      strictInjectionParameters: true,
      strictInputAccessModifiers: true,
      strictTemplates: true,
    },
    files: ['aot-app/main.ts'],
  });
  assertNoSourceAliases(aotTsconfig);
  console.log('Emitting packed AOT app with ngc (linker input)...');
  const emit = runCommand(ngc, ['-p', aotTsconfig], runDir);
  if (emit.status !== 0) {
    fail(`AOT app emit failed\n${emit.stdout}\n${emit.stderr}`);
  }

  const outfile = join(runDir, 'dist-aot/app.mjs');
  console.log('Linking packed @lightfastgrid/angular with Angular linker...');
  const bundled = await bundleLinkedAngularApp({
    cwd: runDir,
    entry: join(runDir, 'dist-aot/aot-app/main.js'),
    outfile,
    platform: 'node',
    format: 'esm',
    external: ['jsdom', 'node:fs', 'node:path', 'node:url', 'node:module'],
  });
  assertBundledInputsIsolated(runDir, bundled.inputs);
  for (const linked of bundled.linkedFiles) {
    assertInsideConsumerNodeModules(runDir, linked, 'Linked Angular FESM');
  }

  console.log('Running linked packed AOT app in zone + zoneless modes...');
  const modeRuns = [];
  for (const mode of ['zone', 'zoneless']) {
    const args = mode === 'zoneless' ? [outfile, '--zoneless'] : [outfile];
    const run = runCommand(process.execPath, args, runDir);
    if (run.status !== 0) {
      fail(`Linked packed app (${mode}) failed\n${run.stdout}\n${run.stderr}`);
    }
    if (!run.stdout.includes(`ok packed-aot-app-ran mode=${mode}`)) {
      fail(
        `Linked packed app (${mode}) missing ok marker\n${run.stdout}\n${run.stderr}`,
      );
    }
    modeRuns.push({ mode, stdout: run.stdout.trim() });
  }
  if (bundled.linkedFiles.length === 0) {
    fail('Angular linker did not process packed @lightfastgrid/angular');
  }

  console.log('Emitting Stage 4b browser acceptance app with ngc...');
  const browserTsconfig = join(runDir, 'tsconfig.browser-app.json');
  writeJson(browserTsconfig, {
    compilerOptions: {
      experimentalDecorators: true,
      importHelpers: true,
      lib: ['ES2022', 'DOM'],
      module: 'ES2022',
      moduleResolution: 'bundler',
      skipLibCheck: true,
      strict: true,
      target: 'ES2022',
      useDefineForClassFields: false,
      outDir: 'dist-browser-src',
      rootDir: '.',
    },
    angularCompilerOptions: {
      compilationMode: 'full',
      strictInjectionParameters: true,
      strictInputAccessModifiers: true,
      strictTemplates: true,
    },
    files: ['browser-app/main.ts'],
  });
  assertNoSourceAliases(browserTsconfig);
  const browserEmit = runCommand(ngc, ['-p', browserTsconfig], runDir);
  if (browserEmit.status !== 0) {
    fail(
      `Browser acceptance emit failed\n${browserEmit.stdout}\n${browserEmit.stderr}`,
    );
  }

  const browserOutDir = join(runDir, 'dist-browser');
  console.log('Building production browser bundle (Vite + Angular linker)...');
  const browserBuild = await buildInstalledBrowserApp({
    cwd: runDir,
    entry: join(runDir, 'dist-browser-src/browser-app/main.js'),
    outDir: browserOutDir,
  });

  console.log('Installing Playwright Chromium for Stage 4b...');
  runCommandOrThrow(
    join(runDir, 'node_modules/.bin/playwright'),
    ['install', 'chromium'],
    runDir,
  );

  console.log('Running Stage 4b Chromium acceptance (zone + zoneless)...');
  const served = await serveDirectory(browserOutDir);
  const browserResults = [];
  const mutationResults = [];
  try {
    for (const probe of [
      { id: 'acceptance-zone', zoneless: false },
      { id: 'acceptance-zoneless', zoneless: true },
    ]) {
      const result = await runInstalledBrowserAcceptance({
        cwd: runDir,
        id: probe.id,
        url: `${served.url}/${probe.id}.html?zoneless=${probe.zoneless ? '1' : '0'}`,
      });
      browserResults.push(result);
      console.log(
        `${probe.id}: theme=${result.theme.trigger} workers=${result.workerUrls.length} surfaces=${result.surfacesAfterRemount}`,
      );
    }
    for (const mutation of [
      {
        id: 'missing-row-content',
        expectation: { message: 'row command was not mounted synchronously' },
      },
      {
        id: 'skip-row-cleanup',
        expectation: { message: 'row leases were not released exactly once' },
      },
      {
        id: 'main-thread-sort',
        expectation: { code: MISSING_SORT_WORKER_ERROR_CODE },
      },
    ]) {
      let rejected = false;
      let message = '';
      let rejection;
      try {
        await runInstalledBrowserAcceptance({
          cwd: runDir,
          id: `mutation-${mutation.id}`,
          url: `${served.url}/acceptance-zoneless.html?zoneless=1&fault=${mutation.id}`,
        });
      } catch (error) {
        rejected = true;
        rejection = error;
        message = error instanceof Error ? error.message : String(error);
      }
      if (
        !rejected ||
        !matchesMutationFailure(rejection, mutation.expectation)
      ) {
        fail(
          `Mutation ${mutation.id} did not fail at its acceptance guard: ${message}`,
        );
      }
      mutationResults.push({
        id: mutation.id,
        rejected: true,
        expected:
          'code' in mutation.expectation
            ? mutation.expectation.code
            : mutation.expectation.message,
      });
      console.log(`mutation ${mutation.id}: rejected by acceptance guard`);
    }
  } finally {
    await served.close();
  }

  console.log('Rendering packed host-only SSR and building hydration client...');
  const ssrTsconfig = join(runDir, 'tsconfig.ssr-app.json');
  writeJson(ssrTsconfig, {
    compilerOptions: {
      experimentalDecorators: true,
      importHelpers: true,
      lib: ['ES2022', 'DOM'],
      module: 'ES2022',
      moduleResolution: 'bundler',
      skipLibCheck: true,
      strict: true,
      target: 'ES2022',
      useDefineForClassFields: false,
      types: ['node'],
      outDir: 'dist-ssr-src',
      rootDir: '.',
    },
    angularCompilerOptions: {
      compilationMode: 'full',
      strictInjectionParameters: true,
      strictInputAccessModifiers: true,
      strictTemplates: true,
    },
    files: ['ssr-app/server.ts', 'ssr-app/client.ts'],
  });
  assertNoSourceAliases(ssrTsconfig);
  const ssrEmit = runCommand(ngc, ['-p', ssrTsconfig], runDir);
  if (ssrEmit.status !== 0) {
    fail(`SSR/hydration emit failed\n${ssrEmit.stdout}\n${ssrEmit.stderr}`);
  }
  const ssrBundle = join(runDir, 'dist-ssr/server.mjs');
  const ssrLinked = await bundleLinkedAngularApp({
    cwd: runDir,
    entry: join(runDir, 'dist-ssr-src/ssr-app/server.js'),
    outfile: ssrBundle,
    platform: 'node',
    format: 'esm',
    external: ['node:fs', 'node:path', 'node:url', 'node:module'],
  });
  assertBundledInputsIsolated(runDir, ssrLinked.inputs);
  const hydrationOutDir = join(runDir, 'dist-hydration');
  const hydrationBuild = await buildInstalledBrowserApp({
    cwd: runDir,
    entry: join(runDir, 'dist-ssr-src/ssr-app/client.js'),
    outDir: hydrationOutDir,
  });
  const ssrHtmlPath = join(hydrationOutDir, 'hydration.html');
  const ssrRun = runCommand(process.execPath, [ssrBundle], runDir, {
    env: { ...process.env, LFG_SSR_HTML_OUT: ssrHtmlPath },
  });
  if (
    ssrRun.status !== 0 ||
    !ssrRun.stdout.includes('ok packed-ssr-host-only-no-grid')
  ) {
    fail(`Packed SSR failed\n${ssrRun.stdout}\n${ssrRun.stderr}`);
  }
  const serverHtml = readFileSync(ssrHtmlPath, 'utf8');
  writeFileSync(
    ssrHtmlPath,
    serverHtml.replace(
      '</body>',
      `<script>globalThis.__lfgServerTitle = document.getElementById('hydration-title');</script><script type="module" src="./app.js"></script></body>`,
    ),
  );
  const hydrationServer = await serveDirectory(hydrationOutDir);
  let hydrationResult;
  try {
    hydrationResult = await runInstalledHydrationAcceptance({
      cwd: runDir,
      url: `${hydrationServer.url}/hydration.html`,
    });
  } finally {
    await hydrationServer.close();
  }

  return {
    runDir,
    resolved,
    angularVersion,
    typescriptVersion,
    negatives: negativeResults,
    linkedFiles: bundled.linkedFiles,
    modeRuns,
    browserLinkedFiles: browserBuild.linkedFiles,
    browserOutDir,
    browserResults,
    mutationResults,
    ssr: {
      marker: 'ok packed-ssr-host-only-no-grid',
      linkedFiles: ssrLinked.linkedFiles,
      html: ssrHtmlPath,
    },
    hydration: {
      linkedFiles: hydrationBuild.linkedFiles,
      result: hydrationResult,
    },
  };
}

async function runVersionMatrixConsumer(slot, packed) {
  // Keep matrix artifacts separate from the floor consumer. The floor run also
  // carries the browser, SSR, hydration, and mutation evidence for 20.3.0.
  const runDir = join(RUNS_DIR, `matrix-${slot.id}`);
  console.log(
    `\n=== Packed consumer ${slot.id} / TS ${slot.typescript} / zone ${slot.zone} ===`,
  );
  rmSync(runDir, { recursive: true, force: true });
  mkdirSync(runDir, { recursive: true });
  cpSync(join(CONSUMER_TEMPLATE_DIR, 'aot-app'), join(runDir, 'aot-app'), {
    recursive: true,
  });
  mkdirSync(join(runDir, 'fixtures'), { recursive: true });
  cpSync(
    join(ANGULAR_PACKAGE_DIR, 'compiler-fixtures/positive.ts'),
    join(runDir, 'fixtures/positive.ts'),
  );
  writeJson(join(runDir, 'package.json'), {
    name: `lfg-angular-installed-${slot.id}`,
    private: true,
    type: 'module',
    dependencies: {
      ...angularPackages(slot.angular),
      '@babel/core': FLOOR.babelCore,
      '@lightfastgrid/angular': `file:${ANGULAR_TARBALL}`,
      '@lightfastgrid/core': `file:${CORE_TARBALL}`,
      '@types/node': FLOOR.typesNode,
      esbuild: FLOOR.esbuild,
      jsdom: FLOOR.jsdom,
      rxjs: FLOOR.rxjs,
      tslib: FLOOR.tslib,
      typescript: slot.typescript,
      'zone.js': slot.zone,
    },
  });

  runCommandOrThrow('npm', ['install', '--ignore-scripts'], runDir);
  const resolvedPackage = assertInstalledPackageShape(
    runDir,
    packed.coreVersion,
  );
  const resolved = {
    angular: JSON.parse(
      readFileSync(join(runDir, 'node_modules/@angular/core/package.json'), 'utf8'),
    ).version,
    compilerCli: JSON.parse(
      readFileSync(
        join(runDir, 'node_modules/@angular/compiler-cli/package.json'),
        'utf8',
      ),
    ).version,
    typescript: JSON.parse(
      readFileSync(join(runDir, 'node_modules/typescript/package.json'), 'utf8'),
    ).version,
    zone: JSON.parse(
      readFileSync(join(runDir, 'node_modules/zone.js/package.json'), 'utf8'),
    ).version,
  };
  if (
    resolved.angular !== slot.angular ||
    resolved.compilerCli !== slot.angular ||
    resolved.typescript !== slot.typescript ||
    resolved.zone !== slot.zone
  ) {
    fail(
      `${slot.id} resolved incompatible tooling: expected=${JSON.stringify(slot)} actual=${JSON.stringify(resolved)}`,
    );
  }

  const ngc = join(runDir, 'node_modules/.bin/ngc');
  const positiveTsconfig = join(runDir, 'tsconfig.positive.json');
  writeJson(positiveTsconfig, compilerTsconfig(['fixtures/positive.ts']));
  assertNoSourceAliases(positiveTsconfig);
  const positive = runCommand(ngc, ['-p', positiveTsconfig], runDir);
  if (positive.status !== 0) {
    fail(
      `${slot.id} positive template compilation failed\n${positive.stdout}\n${positive.stderr}`,
    );
  }

  const aotTsconfig = join(runDir, 'tsconfig.aot-app.json');
  writeJson(aotTsconfig, {
    compilerOptions: {
      experimentalDecorators: true,
      importHelpers: true,
      lib: ['ES2022', 'DOM'],
      module: 'ES2022',
      moduleResolution: 'bundler',
      skipLibCheck: true,
      strict: true,
      target: 'ES2022',
      useDefineForClassFields: false,
      types: ['node'],
      outDir: 'dist-aot',
      rootDir: '.',
    },
    angularCompilerOptions: {
      compilationMode: 'full',
      strictInjectionParameters: true,
      strictInputAccessModifiers: true,
      strictTemplates: true,
    },
    files: ['aot-app/main.ts'],
  });
  assertNoSourceAliases(aotTsconfig);
  const emit = runCommand(ngc, ['-p', aotTsconfig], runDir);
  if (emit.status !== 0) {
    fail(`${slot.id} AOT emit failed\n${emit.stdout}\n${emit.stderr}`);
  }

  const outfile = join(runDir, 'dist-aot/app.mjs');
  const bundled = await bundleLinkedAngularApp({
    cwd: runDir,
    entry: join(runDir, 'dist-aot/aot-app/main.js'),
    outfile,
    platform: 'node',
    format: 'esm',
    external: ['jsdom', 'node:fs', 'node:path', 'node:url', 'node:module'],
  });
  assertBundledInputsIsolated(runDir, bundled.inputs);
  for (const linked of bundled.linkedFiles) {
    assertInsideConsumerNodeModules(runDir, linked, 'Linked Angular FESM');
  }
  if (bundled.linkedFiles.length === 0) {
    fail(`${slot.id} linker did not process packed @lightfastgrid/angular`);
  }

  const modes = [];
  for (const mode of ['zone', 'zoneless']) {
    const args = mode === 'zoneless' ? [outfile, '--zoneless'] : [outfile];
    const run = runCommand(process.execPath, args, runDir);
    const marker = `ok packed-aot-app-ran mode=${mode}`;
    if (run.status !== 0 || !run.stdout.includes(marker)) {
      fail(
        `${slot.id} ${mode} linked runtime failed\n${run.stdout}\n${run.stderr}`,
      );
    }
    modes.push({ mode, status: run.status, marker });
  }
  console.log(
    `${slot.id}: Angular ${resolved.angular}, compiler-cli ${resolved.compilerCli}, TS ${resolved.typescript}, zone ${resolved.zone}; zone+zoneless linked runs passed`,
  );
  return {
    id: slot.id,
    runDir,
    resolved,
    angularEntry: resolvedPackage.angularEntry,
    coreEntry: resolvedPackage.coreEntry,
    linkedFiles: bundled.linkedFiles,
    modes,
  };
}

const packed = prepareInstalledPackageArtifacts();
mkdirSync(SCRATCH_ROOT, { recursive: true });
mkdirSync(RUNS_DIR, { recursive: true });

const report = await runFloorConsumer(packed);
const matrix = [];
for (const slot of VERSION_MATRIX) {
  matrix.push(await runVersionMatrixConsumer(slot, packed));
}

writeJson(join(RUNS_DIR, 'report.json'), {
  stage: '4',
  packed,
  floor: FLOOR,
  artifactsDir: ARTIFACTS_DIR,
  consumer: {
    runDir: report.runDir,
    angularVersion: report.angularVersion,
    typescriptVersion: report.typescriptVersion,
    angularReal: report.resolved.angularReal,
    coreReal: report.resolved.coreReal,
    angularEntry: report.resolved.angularEntry,
    coreEntry: report.resolved.coreEntry,
    negatives: report.negatives,
    linkedFiles: report.linkedFiles,
    modeRuns: report.modeRuns,
    browserOutDir: report.browserOutDir,
    browserLinkedFiles: report.browserLinkedFiles,
    browserResults: report.browserResults,
    mutationResults: report.mutationResults,
    ssr: report.ssr,
    hydration: report.hydration,
  },
  matrix,
});

console.log('\nStage 4 packed floor, browser, and version-matrix consumers passed.');
console.log(
  `Angular ${report.angularVersion} / TypeScript ${report.typescriptVersion}`,
);
console.log(
  `Packed Angular @${packed.angularVersion} depends on @lightfastgrid/core@${packed.angularCoreDep}`,
);
console.log(`Tarballs: ${CORE_TARBALL}`);
console.log(`          ${ANGULAR_TARBALL}`);
console.log(`Browser build: ${report.browserOutDir}`);
console.log(`Report: ${join(RUNS_DIR, 'report.json')}`);
console.log(`Harness root: ${INSTALLED_PACKAGE_DIR}`);
console.log(`Repo: ${REPO_ROOT}`);
