import type { GridEventCallbacks } from '@lightfastgrid/core';

import type { VueLightFastGridEvents } from './types';

type GridEmit = {
  <K extends keyof VueLightFastGridEvents>(
    event: K,
    ...args: VueLightFastGridEvents[K]
  ): void;
};

export function createGridEventBridge(
  emit: GridEmit,
  markHandleReady: () => void,
  isLive: () => boolean,
): GridEventCallbacks {
  const forward = <K extends keyof VueLightFastGridEvents>(
    event: K,
    ...args: VueLightFastGridEvents[K]
  ): void => {
    if (!isLive()) {
      return;
    }
    emit(event, ...args);
  };

  return {
    onGridReady: () => {
      markHandleReady();
      forward('gridReady');
    },
    onColumnResized: (event) => {
      forward('columnResized', event);
    },
    onSortChanged: (event) => {
      forward('sortChanged', event);
    },
    onFilterChanged: (event) => {
      forward('filterChanged', event);
    },
    onSelectionChanged: (event) => {
      forward('selectionChanged', event);
    },
    onColumnSelectionChanged: (event) => {
      forward('columnSelectionChanged', event);
    },
    onColumnOrderChanged: (event) => {
      forward('columnOrderChanged', event);
    },
    onColumnPinChanged: (event) => {
      forward('columnPinChanged', event);
    },
    onRowPinChanged: (event) => {
      forward('rowPinChanged', event);
    },
    onColumnVisibilityChanged: (event) => {
      forward('columnVisibilityChanged', event);
    },
    onRowOrderChanged: (event) => {
      forward('rowOrderChanged', event);
    },
    onCellValueChanged: (event) => {
      forward('cellValueChanged', event);
    },
    onPaginationChanged: (event) => {
      forward('paginationChanged', event);
    },
    onFocusedCellChanged: (event) => {
      forward('focusedCellChanged', event);
    },
    onCellShellAction: (event) => {
      forward('cellShellAction', event);
    },
    onRowDataUpdated: (event) => {
      forward('rowDataUpdated', event);
    },
    onQuickFilterChanged: (event) => {
      forward('quickFilterChanged', event);
    },
    onQuickSearchPendingChanged: (event) => {
      forward('quickSearchPendingChanged', event);
    },
    onAsyncTransactionsFlushed: (event) => {
      forward('asyncTransactionsFlushed', event);
    },
    onCsvExportProgress: (event) => {
      forward('csvExportProgress', event);
    },
    onCsvExportCompleted: (event) => {
      forward('csvExportCompleted', event);
    },
    onCsvExportCancelled: (event) => {
      forward('csvExportCancelled', event);
    },
    onCsvExportError: (event) => {
      forward('csvExportError', event);
    },
  };
}
