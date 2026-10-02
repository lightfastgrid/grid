import { createLibraryConfig } from '@lightfastgrid/shared/vite';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));

export default createLibraryConfig({
  entry: 'src/index.ts',
  dirname: __dirname,
  external: [
    'vue',
    '@lightfastgrid/core',
    '@lightfastgrid/core/themes/default.css',
  ],
  globals: {
    vue: 'Vue',
  },
  dtsOptions: {
    tsconfigPath: resolve(__dirname, 'tsconfig.build.json'),
    rollupTypes: true,
  },
});
