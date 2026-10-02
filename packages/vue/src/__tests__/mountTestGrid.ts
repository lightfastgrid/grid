import { vi } from 'vitest';
import { type App, createApp, h, mergeProps, nextTick, reactive } from 'vue';

import { LightFastGrid } from '../LightFastGrid';
import type {
  VueLightFastGridEvents,
  VueLightFastGridHandle,
  VueLightFastGridProps,
} from '../types';

export const BASE_GRID_PROPS: VueLightFastGridProps = {
  columns: [{ field: 'name', headerName: 'Name' }],
  rows: [{ id: 'r1', name: 'Alpha' }],
  getRowId: (row) => String(row.id),
};

export type GridTestListeners = {
  [K in keyof VueLightFastGridEvents]?: (
    ...args: VueLightFastGridEvents[K]
  ) => void;
};

export interface MountedTestGrid {
  readonly app: ReturnType<typeof createApp>;
  readonly root: HTMLDivElement;
  readonly props: VueLightFastGridProps;
  readonly listeners: GridTestListeners;
  readonly handle: VueLightFastGridHandle;
  readonly gridReady: {
    (): void;
    mock: { calls: unknown[][] };
  };
  update(patch: Partial<VueLightFastGridProps>): Promise<void>;
  unmount(): void;
}

export async function flushGridRenders(): Promise<void> {
  await new Promise<void>((resolve) => {
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        resolve();
      });
    });
  });
}

export async function mountTestGrid(
  props: VueLightFastGridProps = BASE_GRID_PROPS,
  options: {
    listeners?: GridTestListeners;
    onError?: (error: unknown) => void;
    onHandleExposed?: (handle: VueLightFastGridHandle) => void;
    onHandleAtGridReady?: (handle: VueLightFastGridHandle) => void;
    configureApp?: (app: App) => void;
  } = {},
): Promise<MountedTestGrid> {
  const root = document.createElement('div');
  Object.assign(root.style, { width: '600px', height: '400px' });
  document.body.appendChild(root);
  const reactiveProps = reactive({ ...props }) as VueLightFastGridProps;
  const reactiveListeners = reactive({
    ...(options.listeners ?? {}),
  }) as GridTestListeners;
  const handleRef: { current: VueLightFastGridHandle | null } = {
    current: null,
  };
  const gridReady = vi.fn((...args: VueLightFastGridEvents['gridReady']) => {
    if (handleRef.current === null) {
      throw new Error('LightFastGrid handle was missing during gridReady');
    }
    options.onHandleAtGridReady?.(handleRef.current);
    reactiveListeners.gridReady?.(...args);
  });

  const app = createApp({
    setup() {
      return () =>
        h(
          LightFastGrid,
          mergeProps(reactiveProps as Record<string, unknown>, {
            ref: (instance: unknown) => {
              const next = instance as VueLightFastGridHandle | null;
              handleRef.current = next;
              if (next !== null) {
                options.onHandleExposed?.(next);
              }
            },
            onGridReady: gridReady,
            onColumnResized: reactiveListeners.columnResized,
            onSortChanged: reactiveListeners.sortChanged,
            onFilterChanged: reactiveListeners.filterChanged,
            onSelectionChanged: reactiveListeners.selectionChanged,
            onColumnSelectionChanged: reactiveListeners.columnSelectionChanged,
            onColumnOrderChanged: reactiveListeners.columnOrderChanged,
            onColumnPinChanged: reactiveListeners.columnPinChanged,
            onRowPinChanged: reactiveListeners.rowPinChanged,
            onColumnVisibilityChanged:
              reactiveListeners.columnVisibilityChanged,
            onRowOrderChanged: reactiveListeners.rowOrderChanged,
            onCellValueChanged: reactiveListeners.cellValueChanged,
            onPaginationChanged: reactiveListeners.paginationChanged,
            onFocusedCellChanged: reactiveListeners.focusedCellChanged,
            onCellShellAction: reactiveListeners.cellShellAction,
            onRowDataUpdated: reactiveListeners.rowDataUpdated,
            onQuickFilterChanged: reactiveListeners.quickFilterChanged,
            onQuickSearchPendingChanged:
              reactiveListeners.quickSearchPendingChanged,
            onAsyncTransactionsFlushed:
              reactiveListeners.asyncTransactionsFlushed,
            onCsvExportProgress: reactiveListeners.csvExportProgress,
            onCsvExportCompleted: reactiveListeners.csvExportCompleted,
            onCsvExportCancelled: reactiveListeners.csvExportCancelled,
            onCsvExportError: reactiveListeners.csvExportError,
          }),
        );
    },
  });
  if (options.onError !== undefined) {
    app.config.errorHandler = (error) => {
      options.onError?.(error);
    };
  }
  options.configureApp?.(app);
  app.mount(root);
  await nextTick();
  if (handleRef.current === null) {
    throw new Error('LightFastGrid handle was not exposed');
  }
  return {
    app,
    root,
    props: reactiveProps,
    listeners: reactiveListeners,
    handle: handleRef.current,
    gridReady,
    async update(patch) {
      Object.assign(reactiveProps, patch);
      await nextTick();
    },
    unmount() {
      app.unmount();
      root.remove();
    },
  };
}
