import vue from '@vitejs/plugin-vue';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [vue()],
  resolve: {
    dedupe: ['vue'],
  },
  ssr: {
    noExternal: ['@lightfastgrid/vue', '@lightfastgrid/core'],
  },
  server: {
    host: '127.0.0.1',
    port: 4179,
    strictPort: true,
  },
  preview: {
    host: '127.0.0.1',
    port: 4179,
    strictPort: true,
  },
});
