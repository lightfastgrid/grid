import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const packageRoot = join(dirname(fileURLToPath(import.meta.url)), '..');
const distPkgPath = join(packageRoot, 'dist/package.json');
const corePkg = JSON.parse(
  readFileSync(join(packageRoot, '../core/package.json'), 'utf8'),
);
const distPkg = JSON.parse(readFileSync(distPkgPath, 'utf8'));

if (distPkg.dependencies?.['@lightfastgrid/core'] === 'workspace:*') {
  distPkg.dependencies['@lightfastgrid/core'] = corePkg.version;
}

if (distPkg.dependencies?.['@lightfastgrid/core'] !== corePkg.version) {
  throw new Error(
    `Packed Angular Core dependency was ${String(
      distPkg.dependencies?.['@lightfastgrid/core'],
    )}, expected ${corePkg.version}`,
  );
}

if (distPkg.main || distPkg.require) {
  throw new Error('Angular APF dist must not declare a CommonJS entry');
}

delete distPkg.files;
delete distPkg.scripts;
delete distPkg.devDependencies;

const exportsMap = distPkg.exports?.['.'];
if (
  exportsMap?.types !== './index.d.ts' ||
  exportsMap?.default !== './fesm2022/lightfastgrid-angular.mjs'
) {
  throw new Error(
    `Angular APF exports were ${JSON.stringify(exportsMap)}, expected types ./index.d.ts and default ./fesm2022/lightfastgrid-angular.mjs`,
  );
}

for (const file of ['README.md', 'LICENSE', 'CHANGELOG.md']) {
  if (!existsSync(join(packageRoot, 'dist', file))) {
    throw new Error(`Angular APF dist is missing ${file}`);
  }
}

writeFileSync(distPkgPath, `${JSON.stringify(distPkg, null, 2)}\n`);
