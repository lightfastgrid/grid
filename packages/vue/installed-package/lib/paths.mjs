import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));

export const INSTALLED_PACKAGE_DIR = join(here, '..');
export const VUE_PACKAGE_DIR = join(INSTALLED_PACKAGE_DIR, '..');
export const REPO_ROOT = join(VUE_PACKAGE_DIR, '../..');
export const CORE_PACKAGE_DIR = join(REPO_ROOT, 'packages/core');
export const ARTIFACTS_DIR = join(INSTALLED_PACKAGE_DIR, 'artifacts');
export const RUNS_DIR = join(INSTALLED_PACKAGE_DIR, 'runs');
export const TEMPLATE_DIR = join(INSTALLED_PACKAGE_DIR, 'template');
export const CORE_TARBALL = join(ARTIFACTS_DIR, 'lightfastgrid-core.tgz');
export const VUE_TARBALL = join(ARTIFACTS_DIR, 'lightfastgrid-vue.tgz');
