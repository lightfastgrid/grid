import vue from "@vitejs/plugin-vue";
import path from "node:path";
import { fileURLToPath } from "node:url";
import type { Plugin } from "vite";
import { defineConfig } from "vite";

import { createPlaygroundDatasetPlugin } from "../../schemas/vite-plugin.ts";

const appDir = path.dirname(fileURLToPath(import.meta.url));
const workspaceRoot = path.resolve(appDir, "../..");

/**
 * Core / Vue adaptor use imperative Grid instances. Vite HMR can leave stale
 * class instances; full reload keeps demos on the latest Grid implementation.
 */
function fullReloadOnLinkedPackages(root: string): Plugin {
  const watchedRoots = [
    path.resolve(root, "packages/core/src"),
    path.resolve(root, "packages/vue/src"),
  ].map((p) => path.normalize(p));

  function shouldReload(filePath: string): boolean {
    const normalized = path.normalize(filePath);
    return watchedRoots.some(
      (prefix) =>
        normalized === prefix || normalized.startsWith(`${prefix}${path.sep}`),
    );
  }

  return {
    name: "full-reload-linked-packages",
    configureServer(server) {
      const reload = (changedPath: string) => {
        if (shouldReload(changedPath)) {
          server.ws.send({ type: "full-reload", path: "*" });
        }
      };
      server.watcher.on("change", reload);
      server.watcher.on("add", reload);
    },
  };
}

export default defineConfig({
  plugins: [
    vue(),
    createPlaygroundDatasetPlugin(workspaceRoot, appDir),
    fullReloadOnLinkedPackages(workspaceRoot),
  ],
  resolve: {
    alias: {
      "@lightfastgrid/core/themes/default.css": path.resolve(
        workspaceRoot,
        "packages/core/src/themes/default.css",
      ),
      "@lightfastgrid/core": path.resolve(
        workspaceRoot,
        "packages/core/src/index.ts",
      ),
      "@lightfastgrid/vue": path.resolve(
        workspaceRoot,
        "packages/vue/src/index.ts",
      ),
    },
  },
  server: {
    // Keep distinct from playgroundReact (5173) and playgroundJavascript (5174).
    port: 5175,
    strictPort: true,
    fs: {
      allow: [workspaceRoot],
    },
  },
  preview: {
    port: 4175,
    strictPort: true,
  },
  optimizeDeps: {
    exclude: ["@lightfastgrid/vue", "@lightfastgrid/core"],
  },
});
