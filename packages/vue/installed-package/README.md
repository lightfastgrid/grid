# Vue installed-package proof

Isolated consumer of packed `@lightfastgrid/core` and `@lightfastgrid/vue`
tarballs. This directory is not a workspace package.

```bash
pnpm --filter @lightfastgrid/vue run test:installed-package
```

The runner:

1. Builds and `pnpm pack`s Core and Vue.
2. Installs those tarballs with `pnpm install --ignore-workspace`.
3. Typechecks Bundler, NodeNext, and Node16 declarations against the installed
   `.d.ts` files, including the same SFC/core-type fixtures as package-output.
4. Loads ESM/CJS JavaScript with CSS stubbed (raw Node CSS is unsupported).
5. Proves Vite SSR `renderToString` is host-only, then a browser client with
   theme CSS and a completed sort-worker operation.

Artifacts under `artifacts/` and `runs/` are gitignored.
