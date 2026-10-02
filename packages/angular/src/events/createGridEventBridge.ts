import type { GridEventCallbacks } from '@lightfastgrid/core';

import type { AngularLightFastGridEvents } from '../types';

export type AngularGridOutputEmitters = {
  [K in keyof AngularLightFastGridEvents]: {
    emit(value: AngularLightFastGridEvents[K]): void;
  };
};

export function createGridEventBridge(
  outputs: AngularGridOutputEmitters,
  markHandleReady: () => void,
  isLive: () => boolean,
  runInAngular: (work: () => void) => void,
): GridEventCallbacks {
  const deliver = <K extends keyof AngularLightFastGridEvents>(
    outputRef: AngularGridOutputEmitters[K],
    value: AngularLightFastGridEvents[K],
  ): void => {
    if (!isLive()) {
      return;
    }
    runInAngular(() => {
      outputRef.emit(value);
    });
  };

  return {
    onGridReady: () => {
      markHandleReady();
      deliver(outputs.gridReady, undefined);
    },
    onColumnResized: (event) => {
      deliver(outputs.columnResized, event);
    },
    onSortChanged: (event) => {
      deliver(outputs.sortChanged, event);
    },
    onFilterChanged: (event) => {
      deliver(outputs.filterChanged, event);
    },
    onSelectionChanged: (event) => {
      deliver(outputs.selectionChanged, event);
    },
    onColumnSelectionChanged: (event) => {
      deliver(outputs.columnSelectionChanged, event);
    },
    onColumnOrderChanged: (event) => {
      deliver(outputs.columnOrderChanged, event);
    },
    onColumnPinChanged: (event) => {
      deliver(outputs.columnPinChanged, event);
    },
    onRowPinChanged: (event) => {
      deliver(outputs.rowPinChanged, event);
    },
    onColumnVisibilityChanged: (event) => {
      deliver(outputs.columnVisibilityChanged, event);
    },
    onRowOrderChanged: (event) => {
      deliver(outputs.rowOrderChanged, event);
    },
    onCellValueChanged: (event) => {
      deliver(outputs.cellValueChanged, event);
    },
    onPaginationChanged: (event) => {
      deliver(outputs.paginationChanged, event);
    },
    onFocusedCellChanged: (event) => {
      deliver(outputs.focusedCellChanged, event);
    },
    onCellShellAction: (event) => {
      deliver(outputs.cellShellAction, event);
    },
    onRowDataUpdated: (event) => {
      deliver(outputs.rowDataUpdated, event);
    },
    onQuickFilterChanged: (event) => {
      deliver(outputs.quickFilterChanged, event);
    },
    onQuickSearchPendingChanged: (event) => {
      deliver(outputs.quickSearchPendingChanged, event);
    },
    onAsyncTransactionsFlushed: (event) => {
      deliver(outputs.asyncTransactionsFlushed, event);
    },
    onCsvExportProgress: (event) => {
      deliver(outputs.csvExportProgress, event);
    },
    onCsvExportCompleted: (event) => {
      deliver(outputs.csvExportCompleted, event);
    },
    onCsvExportCancelled: (event) => {
      deliver(outputs.csvExportCancelled, event);
    },
    onCsvExportError: (event) => {
      deliver(outputs.csvExportError, event);
    },
  };
}
