# LightFastGrid Angular playground

Public example of `@lightfastgrid/angular`. After `pnpm dev`, it loads
`schemas/lightfastgrid-customer-operations-1k.json` from the repository root
(copied into the Angular assets output) and demonstrates virtualization, Quick
Search, sorting, column filters, column visibility, pagination, column sizing
and ordering, row selection, inline editing, CSV export, and worker-assisted
execution.

The main grid configuration lives in `src/grid-demo/`.

Generated demo JSON (1k, 10k, 100k) lives in the repository-root
[`schemas/`](../../schemas) folder.

Requires Node `^20.19.0`, `^22.12.0`, or `>=24.0.0` for the Angular 20.3
toolchain.

## Run

From the monorepo root:

```bash
pnpm --filter playground-angular dev
```

Or from this directory:

```bash
pnpm dev
```

Dev server: http://localhost:5176

## Learn more

- React, Vue, and Vanilla documentation: https://lightfastgrid.com/docs
- Performance evidence: https://lightfastgrid.com/benchmarks
