import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';

const here = dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  root: resolve(here, 'browser-tests/harness'),
  server: {
    host: '127.0.0.1',
    port: 4178,
    strictPort: true,
  },
  define: {
    __VUE_OPTIONS_API__: 'true',
    __VUE_PROD_DEVTOOLS__: 'false',
    __VUE_PROD_HYDRATION_MISMATCH_DETAILS__: 'false',
  },
  resolve: {
    alias: {
      '@lightfastgrid/core/themes/default.css': resolve(
        here,
        '../core/src/themes/default.css',
      ),
      '@lightfastgrid/core': resolve(here, '../core/src/index.ts'),
    },
  },
});
