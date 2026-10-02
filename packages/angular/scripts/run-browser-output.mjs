import { createServer } from 'node:http';
import { existsSync, mkdirSync, readFileSync, writeFileSync, cpSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const packageRoot = join(dirname(fileURLToPath(import.meta.url)), '..');
const outDir = join(packageRoot, '.ngc', 'browser-output');
const require = createRequire(join(packageRoot, 'package.json'));

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
};

function resolveNgc() {
  const candidates = [
    join(packageRoot, 'node_modules/.bin/ngc'),
    join(packageRoot, '../../node_modules/.bin/ngc'),
  ];
  const found = candidates.find((candidate) => existsSync(candidate));
  if (!found) {
    throw new Error('Angular compiler ngc was not found');
  }
  return found;
}

function runOrThrow(command, args, cwd) {
  const result = spawnSync(command, args, {
    cwd,
    encoding: 'utf8',
    maxBuffer: 20 * 1024 * 1024,
  });
  if (result.status !== 0) {
    throw new Error(
      `${command} ${args.join(' ')} failed\n${result.stdout}\n${result.stderr}`,
    );
  }
}

function htmlPage(scriptSrc, zoneSrc, kind) {
  const tag = kind === 'renderer' ? 'renderer-app' : 'output-app';
  const title =
    kind === 'renderer'
      ? 'Angular adaptor renderer fixture'
      : 'Angular adaptor output fixture';
  const layoutStyles =
    kind === 'renderer'
      ? `<style>
  .lfg-overlay.overlay-layout-host {
    display: grid;
    grid-template-columns: 1fr 1fr;
    box-sizing: border-box;
    width: 280px;
    height: 120px;
    padding: 0;
    max-width: none;
  }
  .overlay-fill,
  .overlay-grid-a,
  .overlay-grid-b {
    box-sizing: border-box;
    min-width: 0;
  }
  .overlay-grid-a,
  .overlay-grid-b {
    height: 100%;
  }
  .overlay-fill {
    width: 100%;
    height: 100%;
    display: flex;
    align-items: center;
    justify-content: center;
  }
</style>`
      : '';
  return `<!DOCTYPE html>
<html>
  <head>
    <meta charset="utf-8" />
    <title>${title}</title>
    <link rel="stylesheet" href="./default.css" />
    ${layoutStyles}
  </head>
  <body>
    <${tag}></${tag}>
    ${zoneSrc ? `<script src="${zoneSrc}"></script>` : ''}
    <script src="${scriptSrc}"></script>
  </body>
</html>`;
}

function serveDirectory(root) {
  const server = createServer((request, response) => {
    const url = new URL(request.url ?? '/', 'http://127.0.0.1');
    const relative = url.pathname === '/' ? '/index.html' : url.pathname;
    const filePath = join(root, decodeURIComponent(relative).replace(/^\/+/, ''));
    if (!filePath.startsWith(root) || !existsSync(filePath)) {
      response.writeHead(404);
      response.end('not found');
      return;
    }
    const type = TYPES[extname(filePath)] ?? 'application/octet-stream';
    response.writeHead(200, { 'content-type': type });
    response.end(readFileSync(filePath));
  });
  return new Promise((resolve) => {
    server.listen(0, '127.0.0.1', () => {
      const address = server.address();
      resolve({
        url: `http://127.0.0.1:${address.port}`,
        close: () =>
          new Promise((closeResolve, closeReject) => {
            server.close((error) =>
              error ? closeReject(error) : closeResolve(),
            );
          }),
      });
    });
  });
}

async function bundleLinkedApp(entry, outfile) {
  const esbuild = require('esbuild');
  const babel = require('@babel/core');
  const { createEs2015LinkerPlugin } = require('@angular/compiler-cli/linker/babel');
  const { ConsoleLogger, LogLevel, NodeJSFileSystem } = require('@angular/compiler-cli');
  const linker = createEs2015LinkerPlugin({
    fileSystem: new NodeJSFileSystem(),
    logger: new ConsoleLogger(LogLevel.error),
    linkerJitMode: false,
  });
  let linkedPackedLibrary = false;

  await esbuild.build({
    absWorkingDir: packageRoot,
    entryPoints: [entry],
    outfile,
    bundle: true,
    format: 'iife',
    platform: 'browser',
    target: 'es2022',
    plugins: [
      {
        name: 'angular-linker',
        setup(build) {
          build.onLoad(
            {
              filter:
                /(node_modules\/(@angular|@lightfastgrid)|dist\/fesm2022)\/.*\.(mjs|js)$/,
            },
            (args) => {
              const source = readFileSync(args.path, 'utf8');
              const isPackedLibrary =
                args.path.includes('lightfastgrid-angular.mjs') ||
                args.path.includes('/@lightfastgrid/angular/');
              const isAngularRuntimeApi =
                /\/@angular\/(core)\/fesm2022\/core\.mjs$/.test(args.path) ||
                args.path.includes('/@angular/compiler/');
              if (isAngularRuntimeApi) {
                return { contents: source, loader: 'js' };
              }
              if (
                !source.includes('ɵɵngDeclareComponent') &&
                !source.includes('ɵɵngDeclareDirective') &&
                !source.includes('ɵɵngDeclareNgModule') &&
                !source.includes('ɵɵngDeclarePipe') &&
                !source.includes('ɵɵngDeclareInjectable') &&
                !source.includes('ɵɵngDeclareFactory') &&
                !source.includes('ɵɵngDeclareInjector')
              ) {
                return { contents: source, loader: 'js' };
              }
              const result = babel.transformSync(source, {
                filename: args.path,
                plugins: [linker],
                compact: false,
                configFile: false,
                babelrc: false,
              });
              if (!result?.code) {
                throw new Error(`Angular linker produced empty output for ${args.path}`);
              }
              if (
                isPackedLibrary &&
                (result.code.includes('ɵɵngDeclareComponent') ||
                  result.code.includes('ɵɵngDeclareDirective'))
              ) {
                throw new Error(
                  `Angular linker left partial declarations in ${args.path}`,
                );
              }
              if (isPackedLibrary) {
                linkedPackedLibrary = true;
              }
              return { contents: result.code, loader: 'js' };
            },
          );
        },
      },
    ],
  });

  if (!linkedPackedLibrary) {
    throw new Error(
      'Angular linker did not process packed @lightfastgrid/angular',
    );
  }
}

const LAYOUT_PROBE_SOURCE = `(() => {
  function almostEqual(a, b, epsilon) {
    return Math.abs(a - b) <= epsilon;
  }
  function box(el) {
    return el.getBoundingClientRect();
  }
  function overlaps(a, b, pad) {
    return (
      a.left < b.right + pad &&
      a.right > b.left - pad &&
      a.top < b.bottom + pad &&
      a.bottom > b.top - pad
    );
  }
  function containsBox(outer, inner, pad) {
    return (
      inner.left >= outer.left - pad &&
      inner.right <= outer.right + pad &&
      inner.top >= outer.top - pad &&
      inner.bottom <= outer.bottom + pad
    );
  }
  globalThis.measurePopupLayout = function measurePopupLayout(
    triggerSelector,
    contentSelector,
  ) {
    const trigger = document.querySelector(triggerSelector);
    const content = document.querySelector(contentSelector);
    const floating = content?.closest('.lfg-floating');
    const mountHost = floating?.querySelector('lfg-renderer-root');
    if (!trigger || !content || !floating || !mountHost) {
      return {
        ok: false,
        error: 'missing trigger, content, floating host, or renderer root',
      };
    }
    const triggerBox = box(trigger);
    const contentBox = box(content);
    const floatingBox = box(floating);
    const display = getComputedStyle(mountHost).display;
    if (display !== 'contents') {
      return {
        ok: false,
        error: 'renderer root is not display:contents',
        display,
      };
    }
    if (contentBox.width < 4 || contentBox.height < 4) {
      return { ok: false, error: 'popup content has no size', contentBox };
    }
    if (!containsBox(floatingBox, contentBox, 2)) {
      return {
        ok: false,
        error: 'popup content is not inside the Core floating host',
        floatingBox,
        contentBox,
      };
    }
    if (!overlaps(triggerBox, floatingBox, 64)) {
      return {
        ok: false,
        error: 'popup is not positioned near its trigger',
        triggerBox,
        floatingBox,
      };
    }
    return {
      ok: true,
      display,
      triggerBox,
      floatingBox,
      contentBox,
    };
  };
  globalThis.measureOverlayLayout = function measureOverlayLayout() {
    const probe = document.createElement('lfg-unstyled-probe');
    document.body.appendChild(probe);
    const unstyledDisplay = getComputedStyle(probe).display;
    probe.remove();
    const overlay = document.querySelector('.lfg-overlay');
    const layer = overlay?.closest('.lfg-overlay-layer');
    const mountHost = overlay?.querySelector('lfg-renderer-root');
    const fill = overlay?.querySelector('.overlay-fill');
    const cellA = overlay?.querySelector('.overlay-grid-a');
    const cellB = overlay?.querySelector('.overlay-grid-b');
    if (!overlay || !layer || !mountHost || !fill || !cellA || !cellB) {
      return {
        ok: false,
        error: 'missing overlay layout nodes',
      };
    }
    const display = getComputedStyle(mountHost).display;
    const overlayBox = box(overlay);
    const layerBox = box(layer);
    const fillBox = box(fill);
    const cellABox = box(cellA);
    const cellBBox = box(cellB);
    if (unstyledDisplay !== 'inline') {
      return {
        ok: false,
        error: 'unstyled custom element was not inline; layout probe is invalid',
        unstyledDisplay,
      };
    }
    if (display !== 'contents') {
      return {
        ok: false,
        error: 'renderer root is not display:contents',
        display,
        unstyledDisplay,
      };
    }
    if (!almostEqual(overlayBox.width, 280, 2) || !almostEqual(overlayBox.height, 120, 2)) {
      return {
        ok: false,
        error: 'overlay host is not the intended 280x120 size',
        overlayBox,
      };
    }
    if (!almostEqual(cellABox.width, 140, 2) || !almostEqual(cellBBox.width, 140, 2)) {
      return {
        ok: false,
        error: 'multiple template roots did not share the overlay grid equally',
        cellABox,
        cellBBox,
      };
    }
    if (!almostEqual(cellABox.top, cellBBox.top, 1.5)) {
      return {
        ok: false,
        error: 'overlay template roots are stacked instead of grid-aligned',
        cellABox,
        cellBBox,
      };
    }
    if (
      !almostEqual(fillBox.width, cellABox.width, 1.5) ||
      !almostEqual(fillBox.height, cellABox.height, 1.5)
    ) {
      return {
        ok: false,
        error: 'full-size overlay fill does not match its grid cell',
        fillBox,
        cellABox,
      };
    }
    const overlayCenterX = overlayBox.left + overlayBox.width / 2;
    const overlayCenterY = overlayBox.top + overlayBox.height / 2;
    const layerCenterX = layerBox.left + layerBox.width / 2;
    const layerCenterY = layerBox.top + layerBox.height / 2;
    if (
      !almostEqual(overlayCenterX, layerCenterX, 2) ||
      !almostEqual(overlayCenterY, layerCenterY, 2)
    ) {
      return {
        ok: false,
        error: 'overlay host is not centered in the overlay layer',
        overlayBox,
        layerBox,
      };
    }
    return {
      ok: true,
      display,
      unstyledDisplay,
      overlayBox,
      cellABox,
      cellBBox,
      fillBox,
    };
  };
})();`;

function throwIfLayoutFailed(id, label, result) {
  if (result.ok !== true) {
    throw new Error(
      `${id} ${label}: ${result.error}; measured=${JSON.stringify(result)}`,
    );
  }
}

async function assertRendererUi(page, id) {
  await page.waitForFunction(() => globalThis.__lfgReady === true, null, {
    timeout: 15000,
  });
  const bootError = await page.evaluate(() => globalThis.__lfgError ?? null);
  if (bootError) {
    throw new Error(`${id} boot error: ${bootError}`);
  }
  await page.waitForFunction(
    () => globalThis.__lfgGridReady === true,
    null,
    { timeout: 5000 },
  );
  await page.waitForSelector('.lfg-action-trigger', { timeout: 5000 });
  await page.click('.lfg-action-trigger');
  await page.waitForSelector('.row-cmd', { timeout: 5000 });
  const rowFocus = await page.evaluate(() => {
    const button = document.querySelector('.row-cmd');
    return {
      exists: button !== null,
      focused: document.activeElement === button,
      activeTag: document.activeElement?.tagName ?? null,
      activeClass: document.activeElement?.className ?? null,
    };
  });
  if (!rowFocus.exists) {
    throw new Error(`${id} row command was not mounted synchronously`);
  }
  if (!rowFocus.focused) {
    throw new Error(
      `${id} row popup button was not focused immediately after click (active=${rowFocus.activeTag}.${rowFocus.activeClass})`,
    );
  }
  throwIfLayoutFailed(
    id,
    'row popup layout',
    await page.evaluate(() => measurePopupLayout('.lfg-action-trigger', '.row-cmd')),
  );
  await page.evaluate(() => {
    globalThis.__lfgRowHost = document.querySelector('.lfg-floating');
  });
  await page.keyboard.press('Escape');
  await page.waitForFunction(
    () =>
      document.querySelector('.row-cmd') === null &&
      document.activeElement?.classList.contains('lfg-action-trigger') === true,
    null,
    { timeout: 5000 },
  );
  await page.click('.lfg-action-trigger');
  await page.waitForSelector('.row-cmd', { timeout: 5000 });
  const rowHostReused = await page.evaluate(
    () => document.querySelector('.lfg-floating') === globalThis.__lfgRowHost,
  );
  if (rowHostReused !== true) {
    throw new Error(`${id} row popup did not reuse the Core floating host`);
  }
  await page.keyboard.press('Escape');
  await page.waitForFunction(
    () => document.querySelector('.row-cmd') === null,
    null,
    { timeout: 5000 },
  );

  await page.waitForSelector('.lfg-header-action-trigger', { timeout: 5000 });
  await page.locator('.lfg-header-action-trigger').click({ force: true });
  await page.waitForSelector('.header-cmd', { timeout: 5000 });
  const headerMounted = await page.evaluate(
    () => document.querySelector('.header-cmd') !== null,
  );
  if (!headerMounted) {
    throw new Error(`${id} header command was not mounted synchronously`);
  }
  throwIfLayoutFailed(
    id,
    'header popup layout',
    await page.evaluate(() =>
      measurePopupLayout('.lfg-header-action-trigger', '.header-cmd'),
    ),
  );
  await page.evaluate(() => {
    globalThis.__lfgHeaderHost = document.querySelector('.lfg-floating');
  });
  await page.locator('.lfg-header-action-trigger').click({ force: true });
  await page.waitForFunction(
    () => document.querySelector('.header-cmd') === null,
    null,
    { timeout: 5000 },
  );
  await page.locator('.lfg-header-action-trigger').click({ force: true });
  await page.waitForSelector('.header-cmd', { timeout: 5000 });
  const headerHostReused = await page.evaluate(
    () => document.querySelector('.lfg-floating') === globalThis.__lfgHeaderHost,
  );
  if (headerHostReused !== true) {
    throw new Error(`${id} header popup did not reuse the Core floating host`);
  }
  await page.locator('.lfg-header-action-trigger').click({ force: true });
  await page.waitForFunction(
    () => document.querySelector('.header-cmd') === null,
    null,
    { timeout: 5000 },
  );

  await page.click('.show-overlay');
  await page.waitForSelector('.overlay-cmd', { timeout: 5000 });
  throwIfLayoutFailed(
    id,
    'overlay child-host layout',
    await page.evaluate(() => measureOverlayLayout()),
  );
  await page.evaluate(() => {
    globalThis.__lfgOverlayHost = document.querySelector('.lfg-overlay');
  });
  await page.click('.overlay-cmd');
  await page.waitForFunction(
    () => document.querySelector('.overlay-cmd')?.textContent?.trim() === '1',
    null,
    { timeout: 5000 },
  );
  await page.click('.hide-overlay');
  await page.waitForFunction(
    () => document.querySelector('.overlay-cmd') === null,
    null,
    { timeout: 5000 },
  );
  await page.click('.show-overlay');
  await page.waitForSelector('.overlay-cmd', { timeout: 5000 });
  const overlayHostReused = await page.evaluate(
    () => document.querySelector('.lfg-overlay') === globalThis.__lfgOverlayHost,
  );
  if (overlayHostReused !== true) {
    throw new Error(`${id} overlay did not reuse the Core overlay host`);
  }
  await page.click('.hide-overlay');
  await page.waitForFunction(
    () => document.querySelector('.overlay-cmd') === null,
    null,
    { timeout: 5000 },
  );

  await page.click('.lfg-cell-shell[data-overlay-key="details"]');
  await page.waitForSelector('.shell-cmd', { timeout: 5000 });
  const shellValue = await page.evaluate(
    () => document.querySelector('.shell-value')?.textContent ?? null,
  );
  if (shellValue !== 'Alpha') {
    throw new Error(`${id} cell-shell overlay value was ${shellValue}`);
  }
  throwIfLayoutFailed(
    id,
    'cell-shell popup layout',
    await page.evaluate(() =>
      measurePopupLayout('.lfg-cell-shell[data-overlay-key="details"]', '.shell-cmd'),
    ),
  );
  await page.evaluate(() => {
    globalThis.__lfgShellHost = document.querySelector('.lfg-floating');
  });
  await page.click('.shell-cmd');
  await page.waitForFunction(
    () => document.querySelector('.shell-cmd') === null,
    null,
    { timeout: 5000 },
  );
  await page.click('.lfg-cell-shell[data-overlay-key="details"]');
  await page.waitForSelector('.shell-cmd', { timeout: 5000 });
  const shellHostReused = await page.evaluate(
    () => document.querySelector('.lfg-floating') === globalThis.__lfgShellHost,
  );
  if (shellHostReused !== true) {
    throw new Error(`${id} cell-shell popup did not reuse the Core floating host`);
  }
  await page.click('.shell-cmd');
  await page.waitForFunction(
    () => document.querySelector('.shell-cmd') === null,
    null,
    { timeout: 5000 },
  );
}

async function assertOutputUi(page, id) {
  await page.waitForFunction(() => globalThis.__lfgReady === true, null, {
    timeout: 15000,
  });
  const bootError = await page.evaluate(() => globalThis.__lfgError ?? null);
  if (bootError) {
    throw new Error(`${id} boot error: ${bootError}`);
  }
  await page.waitForFunction(
    () => document.querySelector('.ready')?.textContent === 'yes',
    null,
    { timeout: 5000 },
  );
  await page.click('[data-testid="select-two"]');
  await page.waitForFunction(
    () => document.querySelector('.count')?.textContent === '2',
    null,
    { timeout: 5000 },
  );
}

async function main() {
  if (!existsSync(join(packageRoot, 'dist/fesm2022/lightfastgrid-angular.mjs'))) {
    throw new Error('Build @lightfastgrid/angular before test:browser');
  }
  mkdirSync(outDir, { recursive: true });
  const tsconfigPath = join(outDir, 'tsconfig.json');
  writeFileSync(
    tsconfigPath,
    `${JSON.stringify(
      {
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
          outDir: join(outDir, 'src'),
          rootDir: join(packageRoot, 'browser-tests'),
          paths: {
            '@lightfastgrid/angular': [join(packageRoot, 'dist')],
            '@lightfastgrid/core': [join(packageRoot, '../core/dist')],
          },
        },
        angularCompilerOptions: {
          compilationMode: 'full',
          strictInjectionParameters: true,
          strictInputAccessModifiers: true,
          strictTemplates: true,
        },
        files: [join(packageRoot, 'browser-tests/main.ts')],
      },
      null,
      2,
    )}\n`,
  );
  runOrThrow(resolveNgc(), ['-p', tsconfigPath], packageRoot);

  const zoneUmd = join(packageRoot, 'node_modules/zone.js/bundles/zone.umd.js');
  const zoneUmdRoot = join(
    packageRoot,
    '../../node_modules/zone.js/bundles/zone.umd.js',
  );
  const zoneFile = existsSync(zoneUmd) ? zoneUmd : zoneUmdRoot;
  if (!existsSync(zoneFile)) {
    throw new Error('zone.js UMD bundle was not found');
  }
  cpSync(zoneFile, join(outDir, 'zone.js'));
  cpSync(
    join(packageRoot, '../core/dist/themes/default.css'),
    join(outDir, 'default.css'),
  );

  const cases = [
    { id: 'output-zone', zoneless: false, kind: 'output' },
    { id: 'output-zoneless', zoneless: true, kind: 'output' },
    { id: 'renderer-zone', zoneless: false, kind: 'renderer' },
    { id: 'renderer-zoneless', zoneless: true, kind: 'renderer' },
  ];
  await bundleLinkedApp(join(outDir, 'src/main.js'), join(outDir, 'app.js'));
  for (const probe of cases) {
    writeFileSync(
      join(outDir, `${probe.id}.html`),
      htmlPage('./app.js', probe.zoneless ? '' : './zone.js', probe.kind),
    );
  }

  const { chromium } = require('playwright');
  const served = await serveDirectory(outDir);
  const browser = await chromium.launch({ headless: true });
  try {
    for (const probe of cases) {
      const page = await browser.newPage();
      const errors = [];
      page.on('pageerror', (error) => errors.push(`pageerror:${error}`));
      page.on('console', (msg) => {
        if (msg.type() === 'error') {
          errors.push(`console:${msg.text()}`);
        }
      });
      await page.addInitScript({ content: LAYOUT_PROBE_SOURCE });
      await page.goto(
        `${served.url}/${probe.id}.html?zoneless=${probe.zoneless ? '1' : '0'}&kind=${probe.kind}`,
      );
      try {
        if (probe.kind === 'renderer') {
          await assertRendererUi(page, probe.id);
        } else {
          await assertOutputUi(page, probe.id);
        }
      } catch (error) {
        const dump = await page.evaluate(() => ({
          ready: globalThis.__lfgReady ?? null,
          bootError: globalThis.__lfgError ?? null,
          gridReady: globalThis.__lfgGridReady ?? null,
          readyText: document.querySelector('.ready')?.textContent ?? null,
          countText: document.querySelector('.count')?.textContent ?? null,
          rowCmd: document.querySelector('.row-cmd')?.textContent ?? null,
          headerCmd: document.querySelector('.header-cmd')?.textContent ?? null,
          overlayCmd: document.querySelector('.overlay-cmd')?.textContent ?? null,
          overlayDisplay:
            document.querySelector('lfg-renderer-root') === null
              ? null
              : getComputedStyle(
                  document.querySelector('lfg-renderer-root'),
                ).display,
          shellCmd: document.querySelector('.shell-cmd')?.textContent ?? null,
          activeClass: document.activeElement?.className ?? null,
          selected: Array.from(
            document.querySelectorAll('.lfg-row-selected'),
            (row) => row.getAttribute('data-row-id'),
          ),
          body: document.body?.innerHTML?.slice(0, 2000) ?? '',
        }));
        throw new Error(
          `${probe.id} failed: ${error instanceof Error ? error.message : error}; dump=${JSON.stringify(dump)}; logs=${errors.join(' | ')}`,
        );
      }
      await page.close();
    }
  } finally {
    await browser.close();
    await served.close();
  }
}

main().catch((error) => {
  process.stderr.write(`${error instanceof Error ? error.stack : error}\n`);
  process.exitCode = 1;
});
