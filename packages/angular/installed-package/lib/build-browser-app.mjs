import { createRequire } from 'node:module';
import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

/**
 * Production ESM browser build via Vite so Core `new URL("./assets/…",
 * import.meta.url)` worker references emit real worker files. Angular
 * partial APF is linked with linkerJitMode: false (no JIT fallback).
 */
export async function buildInstalledBrowserApp(options) {
  const require = createRequire(join(options.cwd, 'package.json'));
  const vite = require('vite');
  const babel = require('@babel/core');
  const { createEs2015LinkerPlugin } = require('@angular/compiler-cli/linker/babel');
  const { ConsoleLogger, LogLevel, NodeJSFileSystem } = require('@angular/compiler-cli');
  const linker = createEs2015LinkerPlugin({
    fileSystem: new NodeJSFileSystem(),
    logger: new ConsoleLogger(LogLevel.error),
    linkerJitMode: false,
  });

  const linkedFiles = [];
  mkdirSync(options.outDir, { recursive: true });

  await vite.build({
    root: options.cwd,
    configFile: false,
    appType: 'custom',
    publicDir: false,
    logLevel: 'error',
    build: {
      outDir: options.outDir,
      emptyOutDir: true,
      sourcemap: false,
      minify: false,
      target: 'es2022',
      lib: {
        entry: options.entry,
        formats: ['es'],
        fileName: () => 'app',
      },
      rollupOptions: {
        output: {
          entryFileNames: 'app.js',
          chunkFileNames: 'chunks/[name]-[hash].js',
          assetFileNames: 'assets/[name]-[hash][extname]',
        },
      },
    },
    plugins: [
      {
        name: 'angular-linker',
        enforce: 'pre',
        transform(code, id) {
          const normalized = id.split('?')[0];
          if (
            !normalized.includes('/node_modules/@angular/') &&
            !normalized.includes('/node_modules/@lightfastgrid/angular/')
          ) {
            return null;
          }
          if (
            /\/@angular\/(core)\/fesm2022\/core\.mjs$/.test(normalized) ||
            normalized.includes('/@angular/compiler/')
          ) {
            return null;
          }
          if (
            !code.includes('ɵɵngDeclareComponent') &&
            !code.includes('ɵɵngDeclareDirective') &&
            !code.includes('ɵɵngDeclareNgModule') &&
            !code.includes('ɵɵngDeclarePipe') &&
            !code.includes('ɵɵngDeclareInjectable') &&
            !code.includes('ɵɵngDeclareFactory') &&
            !code.includes('ɵɵngDeclareInjector')
          ) {
            return null;
          }
          const result = babel.transformSync(code, {
            filename: normalized,
            plugins: [linker],
            compact: false,
            configFile: false,
            babelrc: false,
          });
          if (!result?.code) {
            throw new Error(`Angular linker produced empty output for ${normalized}`);
          }
          const isPackedLibrary =
            normalized.includes('lightfastgrid-angular.mjs') ||
            normalized.includes('/@lightfastgrid/angular/');
          if (
            isPackedLibrary &&
            (result.code.includes('ɵɵngDeclareComponent') ||
              result.code.includes('ɵɵngDeclareDirective'))
          ) {
            throw new Error(
              `Angular linker left partial declarations in ${normalized}`,
            );
          }
          if (isPackedLibrary) {
            linkedFiles.push(normalized);
          }
          return { code: result.code, map: null };
        },
      },
    ],
  });

  if (linkedFiles.length === 0) {
    throw new Error(
      'Angular linker did not process packed @lightfastgrid/angular during browser build',
    );
  }

  const themeSrc = join(
    options.cwd,
    'node_modules/@lightfastgrid/core/dist/themes/default.css',
  );
  if (!existsSync(themeSrc)) {
    throw new Error(`Installed Core theme CSS missing at ${themeSrc}`);
  }
  cpSync(themeSrc, join(options.outDir, 'default.css'));

  const zoneSrc = join(
    options.cwd,
    'node_modules/zone.js/bundles/zone.umd.js',
  );
  if (!existsSync(zoneSrc)) {
    throw new Error(`zone.js UMD missing at ${zoneSrc}`);
  }
  cpSync(zoneSrc, join(options.outDir, 'zone.js'));

  const layoutStyles = `<style>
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
</style>`;

  for (const probe of [
    { id: 'acceptance-zone', zoneless: false },
    { id: 'acceptance-zoneless', zoneless: true },
  ]) {
    writeFileSync(
      join(options.outDir, `${probe.id}.html`),
      `<!DOCTYPE html>
<html>
  <head>
    <meta charset="utf-8" />
    <title>Angular installed-package acceptance</title>
    <link rel="stylesheet" href="./default.css" />
    ${layoutStyles}
  </head>
  <body>
    <acceptance-app></acceptance-app>
    ${probe.zoneless ? '' : '<script src="./zone.js"></script>'}
    <script type="module" src="./app.js"></script>
  </body>
</html>
`,
    );
  }

  return { linkedFiles, outDir: options.outDir };
}
