import { describe, expect, it, vi } from 'vitest';

import { buildCoreGridOptions } from '../buildCoreGridOptions';

const mountRenderer = vi.fn(() => () => undefined);

describe('buildCoreGridOptions', () => {
  it('omits wrapper fields and observational callbacks', () => {
    const hook = (): void => undefined;
    const options = buildCoreGridOptions(
      {
        height: 240,
        immutableRows: true,
        columns: [{ field: 'name' }],
        rows: [{ id: 'r1', name: 'Alpha' }],
        cellRenderers: {
          actions: {
            kind: 'actions',
            mode: 'custom',
            render: () => null,
          },
        },
        headerRenderers: {
          actions: {
            kind: 'header-action',
            mode: 'custom',
            render: () => null,
          },
        },
        cellShellOverlays: {
          badge: {
            kind: 'cell-shell-overlay',
            render: () => null,
          },
        },
        overlays: { loading: { text: 'Loading' } },
        onBeforeCellEditCommit: () => undefined,
      },
      hook,
      mountRenderer,
    );

    expect(options).not.toHaveProperty('height');
    expect(options).not.toHaveProperty('immutableRows');
    expect(options).not.toHaveProperty('onSelectionChanged');
    expect(options).not.toHaveProperty('onGridReady');
    expect(options).toHaveProperty('cellRenderers');
    expect(options).toHaveProperty('headerRenderers');
    expect(options).toHaveProperty('cellShellOverlays');
    expect(options).toHaveProperty('overlays');
    expect(options.pagination).toBeUndefined();
    expect(options.loading).toBeUndefined();
    expect(options.onBeforeCellEditCommit).toBe(hook);
    expect(options.columns).toEqual([{ field: 'name' }]);
  });

  it('omits renderer registries when unset', () => {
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
