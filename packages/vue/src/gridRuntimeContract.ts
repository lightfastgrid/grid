import type { VueLightFastGridEvents, VueLightFastGridProps } from './types';

type VueEmitValidators = {
  [K in keyof VueLightFastGridEvents]: (
    ...args: VueLightFastGridEvents[K]
  ) => boolean;
};

function emitValidator<K extends keyof VueLightFastGridEvents>(
  _name: K,
): (...args: VueLightFastGridEvents[K]) => true {
  return () => true;
}

export const GRID_PROP_NAMES = [
  'csvExport',
  'rows',
  'immutableRows',
  'columns',
  'getRowId',
  'getParentId',
  'mode',
  'rowModelType',
  'defaultColDef',
  'rowSelection',
  'columnSelection',
  'columnOrder',
  'rowDrag',
  'rowPinning',
  'rowClass',
  'getRowClass',
  'rowClassRules',
  'initialSortModel',
  'pagination',
  'paginationPageSize',
  'paginationPageSizeOptions',
  'theme',
  'suppressRowVirtualization',
  'suppressColumnVirtualization',
  'floatingFilters',
  'columnGroupHeaders',
  'quickFilter',
  'quickFilterText',
  'columnMenu',
  'cellMenu',
  'cellRenderers',
  'headerRenderers',
  'cellShellOverlays',
  'asyncTransactionWaitMillis',
  'execution',
  'loading',
  'overlays',
  'accessibility',
  'onBeforeCellEditCommit',
  'height',
] as const satisfies readonly (keyof VueLightFastGridProps)[];

export const GRID_EMIT_NAMES = [
  'gridReady',
  'columnResized',
  'sortChanged',
  'filterChanged',
  'selectionChanged',
  'columnSelectionChanged',
  'columnOrderChanged',
  'columnPinChanged',
  'rowPinChanged',
  'columnVisibilityChanged',
  'rowOrderChanged',
  'cellValueChanged',
  'paginationChanged',
  'focusedCellChanged',
  'cellShellAction',
  'rowDataUpdated',
  'quickFilterChanged',
  'quickSearchPendingChanged',
  'asyncTransactionsFlushed',
  'csvExportProgress',
  'csvExportCompleted',
  'csvExportCancelled',
  'csvExportError',
] as const satisfies readonly (keyof VueLightFastGridEvents)[];

export const GRID_EMITS = {
  gridReady: emitValidator('gridReady'),
  columnResized: emitValidator('columnResized'),
  sortChanged: emitValidator('sortChanged'),
  filterChanged: emitValidator('filterChanged'),
  selectionChanged: emitValidator('selectionChanged'),
  columnSelectionChanged: emitValidator('columnSelectionChanged'),
  columnOrderChanged: emitValidator('columnOrderChanged'),
  columnPinChanged: emitValidator('columnPinChanged'),
  rowPinChanged: emitValidator('rowPinChanged'),
  columnVisibilityChanged: emitValidator('columnVisibilityChanged'),
  rowOrderChanged: emitValidator('rowOrderChanged'),
  cellValueChanged: emitValidator('cellValueChanged'),
  paginationChanged: emitValidator('paginationChanged'),
  focusedCellChanged: emitValidator('focusedCellChanged'),
  cellShellAction: emitValidator('cellShellAction'),
  rowDataUpdated: emitValidator('rowDataUpdated'),
  quickFilterChanged: emitValidator('quickFilterChanged'),
  quickSearchPendingChanged: emitValidator('quickSearchPendingChanged'),
  asyncTransactionsFlushed: emitValidator('asyncTransactionsFlushed'),
  csvExportProgress: emitValidator('csvExportProgress'),
  csvExportCompleted: emitValidator('csvExportCompleted'),
  csvExportCancelled: emitValidator('csvExportCancelled'),
  csvExportError: emitValidator('csvExportError'),
} as const satisfies VueEmitValidators;
