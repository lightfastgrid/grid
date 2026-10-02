import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const dtsPath = resolve(here, 'dist/index.d.ts');
const fromTail = ', string, ComponentProvideOptions, true, {}, any>;';
const toTail = ', string, ComponentProvideOptions, true, {}>;';

const dts = readFileSync(dtsPath, 'utf8');
if (!dts.includes(fromTail)) {
  throw new Error(
    `dist/index.d.ts is missing the Vue 3.5.42 DefineComponent tail (${fromTail}). Vue 3.5.0 allows at most 19 type arguments.`,
  );
}
writeFileSync(dtsPath, dts.replace(fromTail, toTail));
