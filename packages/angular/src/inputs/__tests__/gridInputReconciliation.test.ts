// @vitest-environment jsdom

import type * as Core from '@lightfastgrid/core';
import { Grid } from '@lightfastgrid/core';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';

import {
  BASE_GRID_INPUTS,
  flushInputCommit,
  mountTestGrid,
} from '../../__tests__/mountTestGrid';

const { capturedOptions } = vi.hoisted(() => ({
  capturedOptions: {
    current: undefined as Record<string, unknown> | undefined,
  },
}));

vi.mock('@lightfastgrid/core', async (importOriginal) => {
  const actual = await importOriginal<typeof Core>();
  class CapturingGrid extends actual.Grid {
    constructor(options: ConstructorParameters<typeof actual.Grid>[0]) {
      capturedOptions.current = options as Record<string, unknown>;
      super(options);
    }
  }
  return {
    ...actual,
    Grid: CapturingGrid,
  };
});

type GridSetterName =
  | 'setColumnMenu'
  | 'setCellMenu'
  | 'setCellRenderers'
  | 'setCellShellOverlays'
  | 'setHeaderRenderers'
  | 'setCsvExportConfig'
  | 'setBeforeCellEditCommitHook'
  | 'setTheme'
  | 'setAccessibilityOptions'
  | 'setDefaultColDef'
  | 'setColumns'
  | 'setRows'
  | 'setRowsImmutable'
  | 'setRowSelection'
  | 'setColumnSelection'
  | 'setColumnOrder'
  | 'setRowDrag'
  | 'setRowStyling'
  | 'setLoading'
  | 'setAsyncTransactionWaitMillis'
  | 'setExecutionOptions'
  | 'setPaginationConfig'
  | 'setOverlays'
  | 'setFloatingFilters'
  | 'setColumnGroupHeaders'
  | 'setQuickFilterConfig'
  | 'setQuickFilterText';

function spySetter(name: GridSetterName, order: string[]): void {
  const original = Grid.prototype[name] as (
    this: Grid,
    ...args: never[]
  ) => unknown;
  vi.spyOn(Grid.prototype, name).mockImplementation(function (
    this: Grid,
    ...args: never[]
  ) {
    order.push(name);
    return original.apply(this, args) as never;
  } as never);
}

afterEach(() => {
  vi.restoreAllMocks();
  document.body.replaceChildren();
});

describe('Angular grid input reconciliation', () => {
  it('omits wrapper fields and observational callbacks', async () => {
    const mounted = await mountTestGrid({
      ...BASE_GRID_INPUTS,
      height: 320,
      immutableRows: true,
      cellRenderers: {
        actions: {
          kind: 'actions',
          mode: 'custom',
          render: () => null,
        },
      },
      overlays: { loading: { text: 'Wait' } },
      cellShellOverlays: {
        badge: {
          kind: 'cell-shell-overlay',
          render: () => null,
        },
      },
    });
    expect(capturedOptions.current).not.toHaveProperty('height');
    expect(capturedOptions.current).not.toHaveProperty('immutableRows');
    expect(capturedOptions.current).not.toHaveProperty('onGridReady');
    expect(capturedOptions.current).not.toHaveProperty('onSelectionChanged');
    expect(capturedOptions.current).toHaveProperty('cellRenderers');
    expect(capturedOptions.current).not.toHaveProperty('headerRenderers');
    expect(capturedOptions.current).toHaveProperty('cellShellOverlays');
    expect(capturedOptions.current).toHaveProperty('overlays');
    expect(capturedOptions.current?.pagination).toBeUndefined();
    expect(capturedOptions.current?.loading).toBeUndefined();
    expect(mounted.handle.getPaginationState().enabled).toBe(false);
    expect(mounted.root.style.height).toBe('320px');
    mounted.unmount();
  });

  it('captures latest pre-mount inputs and does not replay construction', async () => {
    const order: string[] = [];
    spySetter('setTheme', order);
    spySetter('setRows', order);
    spySetter('setColumns', order);
    spySetter('setLoading', order);
    const mounted = await mountTestGrid({
      ...BASE_GRID_INPUTS,
      rows: [{ id: 'r-late', name: 'Latest' }],
    });
    expect(capturedOptions.current?.rows).toEqual([
      { id: 'r-late', name: 'Latest' },
    ]);
    order.length = 0;
    await flushInputCommit();
    expect(order).toEqual([]);
    expect(mounted.handle.getRows()[0]).toMatchObject({ id: 'r-late' });
    mounted.unmount();
  });

  it('invokes only matching setters after mount and does not replay construction', async () => {
    const order: string[] = [];
    spySetter('setTheme', order);
    spySetter('setRows', order);
    spySetter('setColumns', order);
    spySetter('setLoading', order);
    const mounted = await mountTestGrid();
    order.length = 0;
    await flushInputCommit();
    expect(order).toEqual([]);

    await mounted.update({ theme: 'dark' });
    expect(order).toEqual(['setTheme']);
    mounted.unmount();
  });

  it('applies same-batch live changes in Section 6.1 order including renderer and overlay setters', async () => {
    const order: string[] = [];
    spySetter('setColumnMenu', order);
    spySetter('setCsvExportConfig', order);
    spySetter('setDefaultColDef', order);
    spySetter('setColumns', order);
    spySetter('setRows', order);
    spySetter('setLoading', order);
    spySetter('setCellRenderers', order);
    spySetter('setHeaderRenderers', order);
    spySetter('setCellShellOverlays', order);
    spySetter('setOverlays', order);
    const mounted = await mountTestGrid();
    order.length = 0;

    await mounted.update({
      columnMenu: { enabled: true },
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
      csvExport: { includeColumnHeaders: true },
      defaultColDef: { sortable: true },
      columns: [
        { field: 'name', headerName: 'Renamed' },
        { field: 'extra' },
      ],
      rows: [
        { id: 'r1', name: 'Alpha' },
        { id: 'r2', name: 'Beta' },
      ],
      loading: true,
      overlays: { loading: { text: 'Please wait' } },
    });

    expect(order).toEqual([
      'setColumnMenu',
      'setCellRenderers',
      'setCellShellOverlays',
      'setHeaderRenderers',
      'setCsvExportConfig',
      'setDefaultColDef',
      'setColumns',
      'setRows',
      'setLoading',
      'setOverlays',
    ]);
    mounted.unmount();
  });

  it('delegates immutable updates and missing-ID fallback to core without an echo loop', async () => {
    const rowDataUpdated = vi.fn();
    const mounted = await mountTestGrid(
      {
        ...BASE_GRID_INPUTS,
        immutableRows: true,
      },
      { listeners: { rowDataUpdated } },
    );

    const nextRows = [{ id: 'r1', name: 'Alpha-2' }];
    await mounted.update({ rows: nextRows });
    expect(mounted.handle.getRows()[0]).toMatchObject({ name: 'Alpha-2' });
    expect(rowDataUpdated).toHaveBeenCalled();
    expect(rowDataUpdated.mock.calls[0]?.[0]).toMatchObject({
      source: 'immutableRows',
    });

    rowDataUpdated.mockClear();
    const result = mounted.handle.applyTransaction({
      update: [{ id: 'r1', name: 'From-tx' }],
    });
    const updatesAfterTransaction = rowDataUpdated.mock.calls.length;
    expect(updatesAfterTransaction).toBe(1);
    await mounted.update({ rows: result.rows });
    await flushInputCommit();
    const updatesAfterResync = rowDataUpdated.mock.calls.length;
    expect(updatesAfterResync).toBeLessThanOrEqual(updatesAfterTransaction + 1);
    await flushInputCommit();
    expect(rowDataUpdated.mock.calls.length).toBe(updatesAfterResync);
    mounted.unmount();

    const fallback = await mountTestGrid({
      columns: [{ field: 'name' }],
      rows: [{ name: 'No-id' }],
      immutableRows: true,
    });
    const setRows = vi.spyOn(Grid.prototype, 'setRows');
    const setRowsImmutable = vi.spyOn(Grid.prototype, 'setRowsImmutable');
    await fallback.update({ rows: [{ name: 'Replaced' }] });
    expect(fallback.handle.getRows()[0]).toMatchObject({ name: 'Replaced' });
    expect(setRowsImmutable).toHaveBeenCalled();
    expect(setRows).toHaveBeenCalled();
    fallback.unmount();
  });

  it('does not traverse nested row mutations or remount on wrapper-only height changes', async () => {
    const order: string[] = [];
    spySetter('setRows', order);
    spySetter('setRowsImmutable', order);
    const mount = vi.spyOn(Grid.prototype, 'mount');
    const mounted = await mountTestGrid();
    order.length = 0;
    const mounts = mount.mock.calls.length;

    const rows = mounted.inputs.rows as Array<{ id: string; name: string }>;
    rows[0]!.name = 'mutated-in-place';
    await mounted.update({});
    expect(order).toEqual([]);
    expect(mounted.handle.getRows()[0]).toMatchObject({
      name: 'mutated-in-place',
    });

    await mounted.update({ height: 480 });
    expect(order).toEqual([]);
    expect(mount.mock.calls.length).toBe(mounts);
    expect(mounted.root.style.height).toBe('480px');
    mounted.unmount();
  });

  it('clears live inputs with documented undefined behavior including renderer registries', async () => {
    const order: string[] = [];
    spySetter('setColumnMenu', order);
    spySetter('setCsvExportConfig', order);
    spySetter('setBeforeCellEditCommitHook', order);
    spySetter('setTheme', order);
    spySetter('setDefaultColDef', order);
    spySetter('setRowSelection', order);
    spySetter('setLoading', order);
    spySetter('setCellRenderers', order);
    spySetter('setCellShellOverlays', order);
    spySetter('setOverlays', order);
    spySetter('setQuickFilterText', order);
    const mounted = await mountTestGrid({
      ...BASE_GRID_INPUTS,
      columnMenu: { enabled: true },
      csvExport: { includeColumnHeaders: true },
      onBeforeCellEditCommit: () => undefined,
      theme: 'dark',
      defaultColDef: { sortable: true },
      rowSelection: 'single',
      loading: true,
      quickFilterText: 'alpha',
      cellRenderers: {
        actions: {
          kind: 'actions',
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
      overlays: { loading: { text: 'Wait' } },
    });
    order.length = 0;

    await mounted.update({
      columnMenu: undefined,
      csvExport: undefined,
      onBeforeCellEditCommit: undefined,
      theme: undefined,
      defaultColDef: undefined,
      rowSelection: undefined,
      loading: undefined,
      quickFilterText: undefined,
      cellRenderers: undefined,
      cellShellOverlays: undefined,
      overlays: undefined,
    });

    expect(order).toEqual([
      'setColumnMenu',
      'setCellRenderers',
      'setCellShellOverlays',
      'setCsvExportConfig',
      'setBeforeCellEditCommitHook',
      'setTheme',
      'setDefaultColDef',
      'setRowSelection',
      'setLoading',
      'setOverlays',
    ]);
    expect(Grid.prototype.setBeforeCellEditCommitHook).toHaveBeenLastCalledWith(
      undefined,
    );
    expect(Grid.prototype.setLoading).toHaveBeenLastCalledWith(false);
    expect(mounted.handle.getQuickFilterText()).toBe('alpha');
    mounted.unmount();
  });

  it('clears rows and columns with empty arrays and clears quick filter with empty string', async () => {
    const order: string[] = [];
    spySetter('setRows', order);
    spySetter('setColumns', order);
    spySetter('setQuickFilterText', order);
    const mounted = await mountTestGrid({
      ...BASE_GRID_INPUTS,
      quickFilterText: 'alpha',
    });
    order.length = 0;
    await mounted.update({
      rows: undefined,
      columns: undefined,
      quickFilterText: '',
    });
    expect(order).toEqual(['setColumns', 'setRows', 'setQuickFilterText']);
    expect(Grid.prototype.setColumns).toHaveBeenLastCalledWith([]);
    expect(Grid.prototype.setRows).toHaveBeenLastCalledWith([]);
    expect(Grid.prototype.setQuickFilterText).toHaveBeenLastCalledWith('');
    mounted.unmount();
  });

  it('preserves imperative pagination and quick-filter state for value-equivalent configs', async () => {
    const order: string[] = [];
    spySetter('setPaginationConfig', order);
    spySetter('setQuickFilterConfig', order);
    const rows = Array.from({ length: 40 }, (_, index) => ({
      id: `r${index}`,
      name: `Row ${index}`,
    }));
    const mounted = await mountTestGrid({
      ...BASE_GRID_INPUTS,
      rows,
      pagination: true,
      paginationPageSize: 10,
      paginationPageSizeOptions: [10, 25, 50],
      quickFilter: { enabled: true, includeHiddenColumns: false },
    });
    mounted.handle.setPageIndex(2);
    mounted.handle.setQuickFilterText('Row');
    expect(mounted.handle.getPaginationState().pageIndex).toBe(2);
    order.length = 0;

    await mounted.update({
      paginationPageSizeOptions: [10, 25, 50],
      quickFilter: { enabled: true, includeHiddenColumns: false },
    });
    expect(order).toEqual([]);
    expect(mounted.handle.getPaginationState().pageIndex).toBe(2);
    expect(mounted.handle.getQuickFilterText()).toBe('Row');
    mounted.unmount();
  });

  it('warns once per changed initial-only key and does not remount', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const mount = vi.spyOn(Grid.prototype, 'mount');
    const mounted = await mountTestGrid({
      ...BASE_GRID_INPUTS,
      suppressRowVirtualization: true,
    });
    const mounts = mount.mock.calls.length;
    await mounted.update({
      getRowId: (row) => `x-${String(row.id)}`,
    });
    await mounted.update({
      getRowId: (row) => `y-${String(row.id)}`,
    });
    await mounted.update({
      suppressRowVirtualization: false,
    });
    const initialOnlyWarnings = warn.mock.calls.filter(
      (call) =>
        typeof call[0] === 'string' && call[0].includes('initial-only'),
    );
    expect(initialOnlyWarnings).toHaveLength(2);
    expect(initialOnlyWarnings.join('\n')).not.toContain('Alpha');
    expect(mount.mock.calls.length).toBe(mounts);
    expect(mounted.handle.getRows()[0]).toMatchObject({ id: 'r1' });
    mounted.unmount();
  });

  it('aborts a failed setter without rollback or automatic retry', async () => {
    const order: string[] = [];
    const handled: unknown[] = [];
    spySetter('setRows', order);
    const mounted = await mountTestGrid(BASE_GRID_INPUTS, {
      onError(error) {
        handled.push(error);
      },
    });
    order.length = 0;
    vi.spyOn(Grid.prototype, 'setTheme').mockImplementation(() => {
      order.push('setTheme');
      throw new Error('theme failed');
    });
    await mounted.update({
      theme: 'dark',
      rows: [{ id: 'r1', name: 'After-fail' }],
    });
    expect(order).toEqual(['setTheme']);
    expect(handled[0]).toEqual(
      expect.objectContaining({ message: 'theme failed' }),
    );
    expect(mounted.handle.getRows()[0]).toMatchObject({ name: 'Alpha' });
    mounted.unmount();
  });

  it('schedules at most one successor batch for reentrant input changes', async () => {
    const order: string[] = [];
    spySetter('setLoading', order);
    const mounted = await mountTestGrid();
    order.length = 0;
    const originalSetTheme = Grid.prototype.setTheme;
    vi.spyOn(Grid.prototype, 'setTheme').mockImplementation(function (
      this: Grid,
      theme: Parameters<Grid['setTheme']>[0],
    ) {
      order.push('setTheme');
      const grid = mounted.grid;
      if (grid === undefined) {
        throw new Error('expected a live grid component');
      }
      grid.loading = true;
      grid.ngOnChanges({});
      return originalSetTheme.call(this, theme);
    } as never);
    await mounted.update({ theme: 'dark' });
    expect(order.filter((entry) => entry === 'setTheme')).toHaveLength(1);
    expect(order).toContain('setLoading');
    mounted.unmount();
  });
});

describe('Angular reconciler source contract', () => {
  it('applies renderer and overlay setters at the frozen steps', async () => {
    const source = await readFile(
      resolve('src/inputs/reconcileGridInputs.ts'),
      'utf8',
    );
    expect(source).toContain('grid.setCellRenderers');
    expect(source).toContain('grid.setCellShellOverlays');
    expect(source).toContain('grid.setHeaderRenderers');
    expect(source).toContain('grid.setOverlays');
    expect(source).not.toContain('Stage 3b');
    const cellIndex = source.indexOf('setCellRenderers');
    const shellIndex = source.indexOf('setCellShellOverlays');
    const headerIndex = source.indexOf('setHeaderRenderers');
    const csvIndex = source.indexOf('setCsvExportConfig');
    const paginationIndex = source.indexOf('setPaginationConfig');
    const overlaysIndex = source.indexOf('setOverlays');
    const floatingIndex = source.indexOf('setFloatingFilters');
    expect(cellIndex).toBeGreaterThan(-1);
    expect(cellIndex).toBeLessThan(shellIndex);
    expect(shellIndex).toBeLessThan(headerIndex);
    expect(headerIndex).toBeLessThan(csvIndex);
    expect(paginationIndex).toBeGreaterThan(-1);
    expect(paginationIndex).toBeLessThan(overlaysIndex);
    expect(overlaysIndex).toBeLessThan(floatingIndex);
    const component = await readFile(
      resolve('src/LightFastGridComponent.ts'),
      'utf8',
    );
    expect(component).toContain('ngOnChanges');
    expect(component).toContain('queueMicrotask');
    expect(component).toContain('runOutsideAngular');
    expect(component).toContain('createRendererLeaseOwner');
    expect(component).toContain('drainLeases');
  });
});
