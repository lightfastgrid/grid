import { describe, expect, it, vi } from 'vitest';

import type { AngularLightFastGridEvents } from '../../types';
import { createGridEventBridge } from '../createGridEventBridge';

function emitter<T = unknown>(): { emit: (value: T) => void; calls: T[] } {
  const calls: T[] = [];
  return {
    calls,
    emit(value: T): void {
      calls.push(value);
    },
  };
}

describe('createGridEventBridge', () => {
  it('forwards payload identity through NgZone reentry and drops stale events', () => {
    const selection = emitter<AngularLightFastGridEvents['selectionChanged']>();
    const ready = emitter<undefined>();
    let live = true;
    const runInAngular = vi.fn((work: () => void) => {
      work();
    });
    const markHandleReady = vi.fn();
    const bridge = createGridEventBridge(
      {
        gridReady: ready,
        columnResized: emitter(),
        sortChanged: emitter(),
        filterChanged: emitter(),
        selectionChanged: selection,
        columnSelectionChanged: emitter(),
        columnOrderChanged: emitter(),
        columnPinChanged: emitter(),
        rowPinChanged: emitter(),
        columnVisibilityChanged: emitter(),
        rowOrderChanged: emitter(),
        cellValueChanged: emitter(),
        paginationChanged: emitter(),
        focusedCellChanged: emitter(),
        cellShellAction: emitter(),
        rowDataUpdated: emitter(),
        quickFilterChanged: emitter(),
        quickSearchPendingChanged: emitter(),
        asyncTransactionsFlushed: emitter(),
        csvExportProgress: emitter(),
        csvExportCompleted: emitter(),
        csvExportCancelled: emitter(),
        csvExportError: emitter(),
      },
      markHandleReady,
      () => live,
      runInAngular,
    );

    const payload = {
      selectedRowIds: ['r1'],
    } as unknown as AngularLightFastGridEvents['selectionChanged'];
    bridge.onSelectionChanged?.(payload);
    expect(selection.calls).toHaveLength(1);
    expect(selection.calls[0]).toBe(payload);
    expect(runInAngular).toHaveBeenCalledOnce();

    live = false;
    bridge.onSelectionChanged?.({
      selectedRowIds: ['late'],
    } as unknown as AngularLightFastGridEvents['selectionChanged']);
    expect(selection.calls).toHaveLength(1);
  });

  it('marks the handle ready before forwarding gridReady', () => {
    const order: string[] = [];
    const noop = {
      emit(): void {
        void 0;
      },
    };
    const ready = {
      emit(): void {
        order.push('emit');
      },
    };
    const bridge = createGridEventBridge(
      {
        gridReady: ready,
        columnResized: noop,
        sortChanged: noop,
        filterChanged: noop,
        selectionChanged: noop,
        columnSelectionChanged: noop,
        columnOrderChanged: noop,
        columnPinChanged: noop,
        rowPinChanged: noop,
        columnVisibilityChanged: noop,
        rowOrderChanged: noop,
        cellValueChanged: noop,
        paginationChanged: noop,
        focusedCellChanged: noop,
        cellShellAction: noop,
        rowDataUpdated: noop,
        quickFilterChanged: noop,
        quickSearchPendingChanged: noop,
        asyncTransactionsFlushed: noop,
        csvExportProgress: noop,
        csvExportCompleted: noop,
        csvExportCancelled: noop,
        csvExportError: noop,
      },
      () => {
        order.push('ready');
      },
      () => true,
      (work) => {
        work();
      },
    );
    bridge.onGridReady?.();
    expect(order).toEqual(['ready', 'emit']);
  });
});
