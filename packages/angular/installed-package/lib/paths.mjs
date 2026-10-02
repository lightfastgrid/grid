import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));

export const INSTALLED_PACKAGE_DIR = join(here, '..');
export const ANGULAR_PACKAGE_DIR = join(INSTALLED_PACKAGE_DIR, '..');
export const REPO_ROOT = join(ANGULAR_PACKAGE_DIR, '../..');
export const CORE_PACKAGE_DIR = join(REPO_ROOT, 'packages/core');
export const ANGULAR_DIST_DIR = join(ANGULAR_PACKAGE_DIR, 'dist');
export const ARTIFACTS_DIR = join(INSTALLED_PACKAGE_DIR, 'artifacts');
// Must not live under packages/angular: Node/esbuild self-resolve the package name
// to the workspace package.json when the consumer is nested inside it.
export const SCRATCH_ROOT = join(REPO_ROOT, '.tmp/angular-installed-package');
export const RUNS_DIR = join(SCRATCH_ROOT, 'runs');
export const CONSUMER_TEMPLATE_DIR = join(INSTALLED_PACKAGE_DIR, 'consumer');
export const CORE_TARBALL = join(ARTIFACTS_DIR, 'lightfastgrid-core.tgz');
export const ANGULAR_TARBALL = join(ARTIFACTS_DIR, 'lightfastgrid-angular.tgz');

/** Approved Angular adaptor floor (architecture §4 / §5.6). */
export const FLOOR = {
  angular: '20.3.0',
  typescript: '5.9.3',
  zone: '0.15.0',
  rxjs: '7.8.1',
  tslib: '2.8.1',
  babelCore: '7.26.0',
  esbuild: '0.25.9',
  jsdom: '26.1.0',
  typesNode: '22.13.10',
  vite: '6.3.5',
  playwright: '1.56.1',
};

export const VERSION_MATRIX = [
  { id: 'angular-20.3.0', angular: '20.3.0', typescript: '5.9.3', zone: '0.15.0' },
  { id: 'angular-20.3.31', angular: '20.3.31', typescript: '5.9.3', zone: '0.15.0' },
  { id: 'angular-21.0.0', angular: '21.0.0', typescript: '5.9.3', zone: '0.15.0' },
  { id: 'angular-21.2.23', angular: '21.2.23', typescript: '5.9.3', zone: '0.16.0' },
  { id: 'angular-22.0.0', angular: '22.0.0', typescript: '6.0.3', zone: '0.16.0' },
  { id: 'angular-22.1.6', angular: '22.1.6', typescript: '6.0.3', zone: '0.16.0' },
];
