# Angular installed-package proof (Stage 4)

Isolated consumer of packed `@lightfastgrid/core` and pack-from-dist
`@lightfastgrid/angular` APF tarballs. This directory is not a workspace
package.

```bash
pnpm --filter @lightfastgrid/angular run test:installed-package
```

## Stage 4a — pack, install, link, typing

1. Builds Core and Angular, then packs Core from `packages/core` and Angular
   from finalized `packages/angular/dist` (exact Core version, not `workspace:*`).
2. Installs both tarballs into one isolated npm consumer at the approved floor
   (`@angular/*@20.3.0`, TypeScript `5.9.3`).
3. Asserts no workspace source/dist leaks, public exports/declarations, and
   README / LICENSE / CHANGELOG presence.
4. Compiles positive template fixtures and requires negatives to fail with the
   expected fixture file, diagnostic code, and types/properties. Unrelated
   assignability errors cannot satisfy output-negative checks.
5. Emits a minimal AOT app with `ngc`, Angular-links the packed FESM
   (`linkerJitMode: false`), and runs it (`ok packed-aot-app-ran`).

## Stage 4b — Chromium acceptance (zone + zoneless)

6. Emits the acceptance app with `ngc` and builds a production ESM bundle with
   Vite so Core `import.meta.url` worker assets emit real worker files. Theme
   CSS is copied from the installed Core package.
7. Playwright Chromium proves output bindings, all four renderer surfaces and
   their exactly-once resource release, synchronous row content/focus inside the
   click call, Escape, `display: contents` layout and Core-host reuse, pending
   work disposal, the exact not-ready code, fresh remount behavior, installed
   theme CSS, and a correlated successful sort-worker response with the complete
   expected index/result order.
8. Controlled query-only mutations remove row content, skip user cleanup, and
   force sort off the worker. Each mutation must be rejected by its critical
   browser acceptance guard. The sort mutation requires the exact
   `LFG_ANGULAR_ACCEPTANCE_SORT_WORKER_NOT_OBSERVED` code emitted only by the
   sort-worker observation guard; generic readiness and DOM timeouts cannot
   satisfy it.

## Version, SSR, and hydration gates

9. Packed APF consumers run positive `ngc`, full AOT emit, Angular linker, and
   execution in zone and zoneless modes on Angular 20.3.0, 20.3.31, 21.0.0,
   21.2.23, 22.0.0, and 22.1.6. Angular 22 uses isolated TypeScript 6.0.3;
   Angular 20/21 use TypeScript 5.9.3.
10. Packed server rendering runs without browser globals, renders only the grid
    host, and emits no `gridReady`/Core surface. The generated HTML is then
    served and genuinely hydrated: surrounding parent node identity and parent
    interaction are preserved, exactly one client Grid mounts, no browser or
    hydration errors occur, and client teardown removes it.

`noEmit` package-output typechecking is not a substitute for linker or browser
proof.

Artifacts under `artifacts/` and repo `.tmp/angular-installed-package/` are
gitignored. The consumer run directory is outside `packages/angular` so
Node/esbuild cannot self-resolve `@lightfastgrid/angular` to workspace source.
The playground, website, publish policy, npm publication, and owner acceptance
remain outside this harness.
