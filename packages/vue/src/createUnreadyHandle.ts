import type { VueLightFastGridHandle } from './types';

export const LFG_VUE_GRID_NOT_READY = 'LFG_VUE_GRID_NOT_READY' as const;

export const UNREADY_HANDLE_METHODS = [
  'exportDataAsCsv',
  'getDataAsCsv',
  'getRows',
  'getSelectedRowIds',
  'getSelectedRows',
  'setSelectedRowIds',
  'clearSelection',
  'getSelectedColumnIds',
  'setSelectedColumnIds',
  'clearColumnSelection',
  'setSortModel',
  'getSortModel',
  'clearSort',
  'toggleColumnSort',
  'setFilterModel',
  'getFilterModel',
  'clearFilters',
  'setColumnFilterModel',
  'getColumnFilterModel',
  'clearColumnFilter',
  'getColumnFilterConfig',
  'setFloatingFilters',
  'setColumnGroupHeaders',
  'isColumnGroupHeadersEnabled',
  'setQuickFilterText',
  'setQuickFilterConfig',
  'clearQuickFilter',
  'getQuickFilterText',
  'isQuickFilterPresent',
  'pinColumn',
  'unpinColumn',
  'setColumnPinState',
  'getColumnPinState',
  'clearColumnPinning',
  'getColumns',
  'setColumnVisible',
  'hideColumns',
  'showColumns',
  'setColumnVisibilityState',
  'getColumnVisibilityState',
  'showAllColumns',
  'pinRow',
  'pinRows',
  'unpinRows',
  'setRowPinState',
  'getRowPinState',
  'clearRowPinning',
  'setRowStyling',
  'sizeColumnsToFit',
  'sizeSelectedColumnsToFit',
  'resetColumnWidths',
  'autoSizeColumn',
  'autoSizeColumns',
  'autoSizeSelectedColumns',
  'setLoading',
  'showLoadingOverlay',
  'showNoRowsOverlay',
  'showNoMatchingRowsOverlay',
  'hideOverlay',
  'setOverlays',
  'getPaginationState',
  'setPaginationConfig',
  'setPageIndex',
  'setPageSize',
  'nextPage',
  'previousPage',
  'firstPage',
  'lastPage',
  'applyTransaction',
  'applyTransactionAsync',
  'flushAsyncTransactions',
  'setRowsImmutable',
  'setExecutionOptions',
  'setTheme',
  'getFocusedCell',
  'setFocusedCell',
  'clearFocusedCell',
  'moveFocusedCell',
] as const satisfies readonly (keyof VueLightFastGridHandle)[];

export function createVueGridNotReadyError(): Error & {
  code: typeof LFG_VUE_GRID_NOT_READY;
} {
  return Object.assign(
    new Error(
      'LightFastGrid Vue handle is not ready. Wait for the gridReady event or nextTick after mount.',
    ),
    { code: LFG_VUE_GRID_NOT_READY },
  );
}

function notReady(): never {
  throw createVueGridNotReadyError();
}

export function createUnreadyHandle(): VueLightFastGridHandle {
  const handle = {} as Record<keyof VueLightFastGridHandle, () => never>;
  for (const method of UNREADY_HANDLE_METHODS) {
    handle[method] = notReady;
  }
  return handle as VueLightFastGridHandle;
}
