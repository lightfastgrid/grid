import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

/**
 * Bundle an Angular app with the official linker (linkerJitMode: false).
 * Proves packed @lightfastgrid/angular partial declarations are linked.
 * Adapted from engineering/research/adaptors/angular-probes.
 */
export async function bundleLinkedAngularApp(options) {
  const require = createRequire(join(options.cwd, 'package.json'));
  const esbuild = require('esbuild');
  const babel = require('@babel/core');
  const { createEs2015LinkerPlugin } = require('@angular/compiler-cli/linker/babel');
  const { ConsoleLogger, LogLevel, NodeJSFileSystem } = require('@angular/compiler-cli');
  const linker = createEs2015LinkerPlugin({
    fileSystem: new NodeJSFileSystem(),
    logger: new ConsoleLogger(LogLevel.error),
    linkerJitMode: false,
  });
  const linkedFiles = [];

  const result = await esbuild.build({
    absWorkingDir: options.cwd,
    entryPoints: [options.entry],
    outfile: options.outfile,
    bundle: true,
    metafile: true,
    format: options.format ?? 'esm',
    platform: options.platform ?? 'node',
    target: 'es2022',
    nodePaths: [join(options.cwd, 'node_modules')],
    plugins: [
      {
        name: 'angular-linker',
        setup(build) {
          build.onLoad(
            {
              filter:
                /node_modules\/(@angular|@lightfastgrid)\/.*\.(mjs|js)$/,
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
              const transformed = babel.transformSync(source, {
                filename: args.path,
                plugins: [linker],
                compact: false,
                configFile: false,
                babelrc: false,
              });
              if (!transformed?.code) {
                throw new Error(
                  `Angular linker produced empty output for ${args.path}`,
                );
              }
              if (
                isPackedLibrary &&
                (transformed.code.includes('ɵɵngDeclareComponent') ||
                  transformed.code.includes('ɵɵngDeclareDirective'))
              ) {
                throw new Error(
                  `Angular linker left partial declarations in ${args.path}`,
                );
              }
              if (isPackedLibrary) {
                linkedFiles.push(args.path);
              }
              return { contents: transformed.code, loader: 'js' };
            },
          );
        },
      },
    ],
    external: options.external,
  });

  const packedLinked = linkedFiles.filter((path) =>
    path.includes('/@lightfastgrid/angular/') ||
    path.includes('lightfastgrid-angular.mjs'),
  );
  if (packedLinked.length === 0) {
    throw new Error(
      `Angular linker did not process packed @lightfastgrid/angular while bundling ${options.entry}`,
    );
  }
  return {
    linkedFiles: packedLinked,
    inputs: Object.keys(result.metafile?.inputs ?? {}),
  };
}
