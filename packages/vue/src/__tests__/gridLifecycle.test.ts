// @vitest-environment jsdom

import { Grid } from '@lightfastgrid/core';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createApp, h, nextTick, reactive } from 'vue';

import { LFG_VUE_GRID_NOT_READY } from '../createUnreadyHandle';
import { LightFastGrid } from '../LightFastGrid';
import type { VueLightFastGridHandle } from '../types';

import { BASE_GRID_PROPS, mountTestGrid } from './mountTestGrid';

vi.mock('@lightfastgrid/core', async () => import('../../../core/src/index'));

afterEach(() => {
  vi.restoreAllMocks();
  document.body.replaceChildren();
});

describe('Vue grid lifecycle', () => {
  it('constructs one Grid, subscribes before mount, and emits gridReady once', async () => {
    const order: string[] = [];
    const originalOn = Grid.prototype.on;
    const originalMount = Grid.prototype.mount;
    vi.spyOn(Grid.prototype, 'on').mockImplementation(function (
      this: Grid,
      event,
      handler,
    ) {
      order.push(`on:${String(event)}`);
      return originalOn.call(this, event, handler);
    });
    vi.spyOn(Grid.prototype, 'mount').mockImplementation(function (
      this: Grid,
      host,
    ) {
      order.push('mount');
      return originalMount.call(this, host);
    });

    const mounted = await mountTestGrid();
    expect(mounted.gridReady).toHaveBeenCalledOnce();
    expect(mounted.gridReady).toHaveBeenCalledWith();
    expect(order.filter((entry) => entry === 'mount')).toHaveLength(1);
    const subscribeIndex = order.indexOf('on:grid:mounted');
    const mountIndex = order.indexOf('mount');
    expect(subscribeIndex).toBeGreaterThan(-1);
    expect(subscribeIndex).toBeLessThan(mountIndex);
    expect(mounted.root.querySelector('.lfg-grid-surface')).not.toBeNull();
    mounted.unmount();
  });

  it('makes the handle usable before forwarding gridReady', async () => {
    let rowsDuringReady: unknown = null;
    const mounted = await mountTestGrid(BASE_GRID_PROPS, {
      onHandleAtGridReady(handle) {
        rowsDuringReady = handle.getRows();
      },
    });
    expect(rowsDuringReady).toEqual(
      expect.arrayContaining([expect.objectContaining({ id: 'r1' })]),
    );
    mounted.unmount();
  });

  it('throws LFG_VUE_GRID_NOT_READY before readiness', async () => {
    let exposed: VueLightFastGridHandle | null = null;
    let threw: unknown;
    const originalMount = Grid.prototype.mount;
    vi.spyOn(Grid.prototype, 'mount').mockImplementation(function (
      this: Grid,
      host,
    ) {
      try {
        exposed?.setOverlays({ loading: { text: 'Wait' } });
      } catch (error) {
        threw = error;
      }
      return originalMount.call(this, host);
    });

    const mounted = await mountTestGrid(BASE_GRID_PROPS, {
      onHandleExposed(handle) {
        exposed = handle;
      },
    });
    expect(threw).toBeInstanceOf(Error);
    expect((threw as Error & { code?: string }).code).toBe(
      LFG_VUE_GRID_NOT_READY,
    );
    expect(mounted.handle.getRows()[0]).toMatchObject({ id: 'r1' });
    mounted.unmount();
  });

  it('unsubscribes and destroys on mount failure while preserving the primary error', async () => {
    const originalDestroy = Grid.prototype.destroy;
    const originalOn = Grid.prototype.on;
    const unsubscribes: string[] = [];
    vi.spyOn(Grid.prototype, 'on').mockImplementation(function (
      this: Grid,
      event,
      handler,
    ) {
      const unsubscribe = originalOn.call(this, event, handler);
      return () => {
        unsubscribes.push(String(event));
        unsubscribe();
      };
    });
    const destroy = vi
      .spyOn(Grid.prototype, 'destroy')
      .mockImplementation(function (this: Grid) {
        originalDestroy.call(this);
        throw new Error('destroy failed');
      });
    vi.spyOn(Grid.prototype, 'mount').mockImplementation(() => {
      throw new Error('mount failed');
    });

    let captured: unknown;
    const mounted = await mountTestGrid(BASE_GRID_PROPS, {
      onError(error) {
        captured = error;
      },
    });
    expect(captured).toBeInstanceOf(Error);
    expect((captured as Error).message).toBe('mount failed');
    expect(unsubscribes.length).toBeGreaterThan(0);
    expect(destroy).toHaveBeenCalled();
    expect(() => mounted.handle.getRows()).toThrowError(
      expect.objectContaining({ code: LFG_VUE_GRID_NOT_READY }),
    );
    mounted.unmount();
  });

  it('invalidates before cleanup when mount emits gridReady then throws', async () => {
    const originalMount = Grid.prototype.mount;
    const originalDestroy = Grid.prototype.destroy;
    const originalOn = Grid.prototype.on;
    const filterChanged = vi.fn();
    const handleErrors: unknown[] = [];
    let exposed: VueLightFastGridHandle | null = null;
    let emittedDuringCleanup = false;

    const captureHandle = (): void => {
      try {
        exposed?.getRows();
        handleErrors.push('did-not-throw');
      } catch (error) {
        handleErrors.push(error);
      }
    };

    vi.spyOn(Grid.prototype, 'on').mockImplementation(function (
      this: Grid,
      event,
      handler,
    ) {
      const unsubscribe = originalOn.call(this, event, handler);
      return () => {
        captureHandle();
        if (!emittedDuringCleanup) {
          emittedDuringCleanup = true;
          this.setQuickFilterText('cleanup-unsub');
        }
        unsubscribe();
      };
    });
    vi.spyOn(Grid.prototype, 'destroy').mockImplementation(function (this: Grid) {
      captureHandle();
      this.setQuickFilterText('cleanup-destroy');
      originalDestroy.call(this);
    });
    vi.spyOn(Grid.prototype, 'mount').mockImplementation(function (
      this: Grid,
      host,
    ) {
      originalMount.call(this, host);
      throw new Error('mount failed after ready');
    });

    let captured: unknown;
    const mounted = await mountTestGrid(BASE_GRID_PROPS, {
      listeners: { quickFilterChanged: filterChanged },
      onHandleExposed(handle) {
        exposed = handle;
      },
      onError(error) {
        captured = error;
      },
    });

    expect(captured).toBeInstanceOf(Error);
    expect((captured as Error).message).toBe('mount failed after ready');
    expect(mounted.gridReady).toHaveBeenCalledOnce();
    expect(filterChanged).not.toHaveBeenCalled();
    expect(handleErrors.length).toBeGreaterThan(0);
    expect(
      handleErrors.every(
        (error) =>
          error instanceof Error &&
          (error as Error & { code?: string }).code === LFG_VUE_GRID_NOT_READY,
      ),
    ).toBe(true);
    expect(() => mounted.handle.getRows()).toThrowError(
      expect.objectContaining({ code: LFG_VUE_GRID_NOT_READY }),
    );
    mounted.unmount();
  });

  it('stops wrapper delivery after unmount and keeps independent grids isolated', async () => {
    const firstFilter = vi.fn();
    const secondFilter = vi.fn();
    const first = await mountTestGrid(BASE_GRID_PROPS, {
      listeners: { quickFilterChanged: firstFilter },
    });
    const second = await mountTestGrid(
      {
        ...BASE_GRID_PROPS,
        rows: [{ id: 'r2', name: 'Beta' }],
      },
      { listeners: { quickFilterChanged: secondFilter } },
    );

    first.handle.setQuickFilterText('alpha');
    second.handle.setQuickFilterText('beta');
    expect(firstFilter).toHaveBeenCalledOnce();
    expect(secondFilter).toHaveBeenCalledOnce();
    expect(first.handle.getRows()[0]).toMatchObject({ id: 'r1' });
    expect(second.handle.getRows()[0]).toMatchObject({ id: 'r2' });

    const retained = first.handle;
    first.unmount();
    expect(() => retained.getRows()).toThrowError(
      expect.objectContaining({ code: LFG_VUE_GRID_NOT_READY }),
    );

    second.handle.setQuickFilterText('still-live');
    expect(secondFilter).toHaveBeenCalledTimes(2);
    second.unmount();
  });

  it('does not remount when the host is hidden and supports keyed remount', async () => {
    const mount = vi.spyOn(Grid.prototype, 'mount');
    const mounted = await mountTestGrid();
    expect(mount).toHaveBeenCalledOnce();
    const host = mounted.root.firstElementChild as HTMLElement;
    host.style.display = 'none';
    host.getBoundingClientRect();
    await nextTick();
    expect(mount).toHaveBeenCalledOnce();
    mounted.unmount();

    const root = document.createElement('div');
    document.body.appendChild(root);
    const state = reactive({ key: 'a' });
    const ready = vi.fn();
    const app = createApp({
      setup() {
        return () =>
          h(LightFastGrid, {
            key: state.key,
            ...BASE_GRID_PROPS,
            onGridReady: ready,
          });
      },
    });
    app.mount(root);
    await nextTick();
    const mountsAfterFirst = mount.mock.calls.length;
    expect(ready).toHaveBeenCalledOnce();
    state.key = 'b';
    await nextTick();
    expect(mount.mock.calls.length).toBe(mountsAfterFirst + 1);
    expect(ready).toHaveBeenCalledTimes(2);
    app.unmount();
    root.remove();
  });

  it('unmount during pending async transactions does not deliver wrapper events afterwards', async () => {
    const flushed = vi.fn();
    const completed = vi.fn();
    const mounted = await mountTestGrid(
      {
        ...BASE_GRID_PROPS,
        asyncTransactionWaitMillis: 1_000,
        csvExport: true,
      },
      {
        listeners: {
          asyncTransactionsFlushed: flushed,
          csvExportCompleted: completed,
        },
      },
    );
    mounted.handle.applyTransactionAsync({
      add: [{ id: 'r-late', name: 'Late' }],
    });
    const exportTask = mounted.handle.exportDataAsCsv({
      output: { type: 'text' },
    });
    const exportSettled = exportTask.promise.catch(() => undefined);
    mounted.unmount();
    await new Promise((resolve) => {
      setTimeout(resolve, 80);
    });
    expect(flushed).not.toHaveBeenCalled();
    expect(completed).not.toHaveBeenCalled();
    await exportSettled;
  });

  it('unmount during pending quick search does not deliver wrapper events afterwards', async () => {
    const pending = vi.fn();
    let heldComplete: ((completion: never) => void) | undefined;
    const { GridExecutionService } = await import(
      '../../../core/src/execution/GridExecutionService'
    );
    vi.spyOn(
      GridExecutionService.prototype,
      'scheduleQuickSearch',
    ).mockImplementation((_input, onComplete) => {
      heldComplete = onComplete as (completion: never) => void;
      return 1;
    });

    const mounted = await mountTestGrid(BASE_GRID_PROPS, {
      listeners: { quickSearchPendingChanged: pending },
    });
    mounted.handle.setQuickFilterText('alpha');
    expect(pending).toHaveBeenCalledWith({ pending: true });
    expect(heldComplete).toEqual(expect.any(Function));
    mounted.unmount();
    heldComplete?.(null as never);
    await Promise.resolve();
    expect(pending).toHaveBeenCalledTimes(1);
    expect(pending).not.toHaveBeenCalledWith({ pending: false });
  });

  it('reentrant listeners cannot command a disposed generation', async () => {
    const setRows = vi.spyOn(Grid.prototype, 'setRows');
    const mounted = await mountTestGrid(BASE_GRID_PROPS, {
      listeners: {
        quickFilterChanged() {
          mounted.props.rows = [{ id: 'r-queued', name: 'Queued' }];
          mounted.unmount();
          expect(() => mounted.handle.getRows()).toThrowError(
            expect.objectContaining({ code: LFG_VUE_GRID_NOT_READY }),
          );
        },
      },
    });
    setRows.mockClear();
    mounted.handle.setQuickFilterText('dispose-now');
    await nextTick();
    expect(setRows).not.toHaveBeenCalled();
  });
});

describe('Vue grid lifecycle source order', () => {
  it('constructs Grid, binds it, subscribes, then mounts', async () => {
    const source = await readFile(resolve('src/createMountedGrid.ts'), 'utf8');
    const constructIndex = source.indexOf('new Grid(coreOptions)');
    const bindIndex = source.indexOf('bindGrid(grid)');
    const subscribeIndex = source.indexOf('subscribeGridEventCallbacks(');
    const mountIndex = source.indexOf('grid.mount(host)');
    expect(constructIndex).toBeGreaterThan(-1);
    expect(constructIndex).toBeLessThan(bindIndex);
    expect(bindIndex).toBeLessThan(subscribeIndex);
    expect(subscribeIndex).toBeLessThan(mountIndex);
  });

  it('invalidates generation before failed-mount cleanup', async () => {
    const source = await readFile(resolve('src/createMountedGrid.ts'), 'utf8');
    const catchIndex = source.indexOf('} catch (error) {');
    const invalidateIndex = source.indexOf('invalidateBeforeCleanup()');
    const cleanupIndex = source.indexOf('cleanupGridLifecycle(grid, unsubscribe)');
    const drainIndex = source.indexOf('drainLeases()');
    expect(catchIndex).toBeGreaterThan(-1);
    expect(invalidateIndex).toBeGreaterThan(catchIndex);
    expect(cleanupIndex).toBeGreaterThan(invalidateIndex);
    expect(drainIndex).toBeGreaterThan(cleanupIndex);
  });

  it('does not install observational callbacks through the constructor options builder', async () => {
    const source = await readFile(
      resolve('src/buildCoreGridOptions.ts'),
      'utf8',
    );
    expect(source).not.toContain('onGridReady');
    expect(source).not.toContain('onSelectionChanged');
    expect(source).toContain('onBeforeCellEditCommit');
  });
});
