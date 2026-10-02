import type { AngularLightFastGridHandle } from '../types';
import { ANGULAR_GRID_NOT_READY } from '../types';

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
] as const satisfies readonly (keyof AngularLightFastGridHandle)[];

export function createAngularGridNotReadyError(): Error & {
  code: typeof ANGULAR_GRID_NOT_READY;
} {
  return Object.assign(new Error('LightFastGrid is not ready'), {
    code: ANGULAR_GRID_NOT_READY,
  });
}

function notReady(): never {
  throw createAngularGridNotReadyError();
}

export function createUnreadyHandle(): AngularLightFastGridHandle {
  const handle = {} as Record<keyof AngularLightFastGridHandle, () => never>;
  for (const method of UNREADY_HANDLE_METHODS) {
    handle[method] = notReady;
  }
  return handle as AngularLightFastGridHandle;
}
