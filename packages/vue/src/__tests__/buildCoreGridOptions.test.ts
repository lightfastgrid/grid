import { describe, expect, it, vi } from 'vitest';

import { buildCoreGridOptions } from '../buildCoreGridOptions';

const mountRenderer = vi.fn(() => () => undefined);

describe('buildCoreGridOptions', () => {
  it('omits wrapper fields and injects adapted action and overlay registries', () => {
    const hook = (): void => undefined;
    const vueCellRenderers = {
      actions: {
        kind: 'actions' as const,
        mode: 'custom' as const,
        render: () => null,
      },
    };
    const vueHeaderRenderers = {
      actions: {
        kind: 'header-action' as const,
        mode: 'custom' as const,
        render: () => null,
      },
    };
    const vueCellShellOverlays = {
      badge: {
        kind: 'cell-shell-overlay' as const,
        render: () => null,
      },
    };
    const vueOverlays = {
      loading: { text: 'Loading' },
    };
    const options = buildCoreGridOptions(
      {
        height: 240,
        immutableRows: true,
        columns: [{ field: 'name' }],
        rows: [{ id: 'r1', name: 'Alpha' }],
        cellRenderers: vueCellRenderers,
        headerRenderers: vueHeaderRenderers,
        cellShellOverlays: vueCellShellOverlays,
        overlays: vueOverlays,
        onBeforeCellEditCommit: () => undefined,
      },
      hook,
      mountRenderer,
    );

    expect(options).not.toHaveProperty('height');
    expect(options).not.toHaveProperty('immutableRows');
    expect(options).not.toHaveProperty('onSelectionChanged');
    expect(options).not.toHaveProperty('onGridReady');
    expect(options.pagination).toBeUndefined();
    expect(options.loading).toBeUndefined();
    expect(options.onBeforeCellEditCommit).toBe(hook);
    expect(options.columns).toEqual([{ field: 'name' }]);
    expect(options.cellRenderers?.actions).toMatchObject({
      kind: 'actions',
      mode: 'custom',
    });
    expect(options.cellRenderers?.actions).not.toBe(vueCellRenderers.actions);
    expect(options.headerRenderers?.actions).toMatchObject({
      kind: 'header-action',
      mode: 'custom',
    });
    expect(options.headerRenderers?.actions).not.toBe(
      vueHeaderRenderers.actions,
    );
    expect(options.cellShellOverlays?.badge).toMatchObject({
      kind: 'cell-shell-overlay',
      render: expect.any(Function),
    });
    expect(options.cellShellOverlays?.badge).not.toBe(vueCellShellOverlays.badge);
    expect(options.overlays?.loading).toEqual({
      text: 'Loading',
      className: undefined,
    });
    expect(options.overlays?.loading).not.toHaveProperty('render');
  });

  it('omits action and overlay registries when the Vue props are unset', () => {
    const options = buildCoreGridOptions(
      {
        columns: [{ field: 'name' }],
        rows: [{ id: 'r1', name: 'Alpha' }],
      },
      undefined,
      mountRenderer,
    );
    expect(options).not.toHaveProperty('cellRenderers');
    expect(options).not.toHaveProperty('headerRenderers');
    expect(options).not.toHaveProperty('cellShellOverlays');
    expect(options).not.toHaveProperty('overlays');
  });
});
