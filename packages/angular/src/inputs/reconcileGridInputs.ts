import type { Grid } from '@lightfastgrid/core';
import { quickFilterOptionsEqual } from '@lightfastgrid/core';

import { adaptCellRenderers } from '../renderers/adaptCellRenderers';
import { adaptCellShellOverlays } from '../renderers/adaptCellShellOverlays';
import { adaptHeaderRenderers } from '../renderers/adaptHeaderRenderers';
import { adaptOverlays } from '../renderers/adaptOverlays';
import type { MountRenderer } from '../renderers/createRendererLeaseOwner';
import type { AngularLightFastGridInputs } from '../types';

export interface GridInputSnapshot {
  columnMenu: AngularLightFastGridInputs['columnMenu'];
  cellMenu: AngularLightFastGridInputs['cellMenu'];
  cellRenderers: AngularLightFastGridInputs['cellRenderers'];
  cellShellOverlays: AngularLightFastGridInputs['cellShellOverlays'];
  headerRenderers: AngularLightFastGridInputs['headerRenderers'];
  csvExport: AngularLightFastGridInputs['csvExport'];
  onBeforeCellEditCommit: AngularLightFastGridInputs['onBeforeCellEditCommit'];
  theme: AngularLightFastGridInputs['theme'];
  accessibility: AngularLightFastGridInputs['accessibility'];
  defaultColDef: AngularLightFastGridInputs['defaultColDef'];
  columns: AngularLightFastGridInputs['columns'];
  rows: AngularLightFastGridInputs['rows'];
  immutableRows: AngularLightFastGridInputs['immutableRows'];
  rowSelection: AngularLightFastGridInputs['rowSelection'];
  columnSelection: AngularLightFastGridInputs['columnSelection'];
  columnOrder: AngularLightFastGridInputs['columnOrder'];
  rowDrag: AngularLightFastGridInputs['rowDrag'];
  rowClass: AngularLightFastGridInputs['rowClass'];
  getRowClass: AngularLightFastGridInputs['getRowClass'];
  rowClassRules: AngularLightFastGridInputs['rowClassRules'];
  loading: AngularLightFastGridInputs['loading'];
  asyncTransactionWaitMillis: AngularLightFastGridInputs['asyncTransactionWaitMillis'];
  execution: AngularLightFastGridInputs['execution'];
  paginationKey: string;
  overlays: AngularLightFastGridInputs['overlays'];
  floatingFilters: AngularLightFastGridInputs['floatingFilters'];
  columnGroupHeaders: AngularLightFastGridInputs['columnGroupHeaders'];
  quickFilter: AngularLightFastGridInputs['quickFilter'];
  quickFilterText: AngularLightFastGridInputs['quickFilterText'];
  getRowId: AngularLightFastGridInputs['getRowId'];
  rowPinning: AngularLightFastGridInputs['rowPinning'];
  initialSortModel: AngularLightFastGridInputs['initialSortModel'];
  suppressRowVirtualization: AngularLightFastGridInputs['suppressRowVirtualization'];
  suppressColumnVirtualization: AngularLightFastGridInputs['suppressColumnVirtualization'];
}

export function paginationConfigKey(inputs: AngularLightFastGridInputs): string {
  return JSON.stringify({
    enabled: inputs.pagination === true,
    pageSize: inputs.paginationPageSize,
    pageSizeOptions: inputs.paginationPageSizeOptions,
  });
}

export function seedGridInputSnapshot(
  inputs: AngularLightFastGridInputs,
): GridInputSnapshot {
  return {
    columnMenu: inputs.columnMenu,
    cellMenu: inputs.cellMenu,
    cellRenderers: inputs.cellRenderers,
    cellShellOverlays: inputs.cellShellOverlays,
    headerRenderers: inputs.headerRenderers,
    csvExport: inputs.csvExport,
    onBeforeCellEditCommit: inputs.onBeforeCellEditCommit,
    theme: inputs.theme,
    accessibility: inputs.accessibility,
    defaultColDef: inputs.defaultColDef,
    columns: inputs.columns,
    rows: inputs.rows,
    immutableRows: inputs.immutableRows,
    rowSelection: inputs.rowSelection,
    columnSelection: inputs.columnSelection,
    columnOrder: inputs.columnOrder,
    rowDrag: inputs.rowDrag,
    rowClass: inputs.rowClass,
    getRowClass: inputs.getRowClass,
    rowClassRules: inputs.rowClassRules,
    loading: inputs.loading,
    asyncTransactionWaitMillis: inputs.asyncTransactionWaitMillis,
    execution: inputs.execution,
    paginationKey: paginationConfigKey(inputs),
    overlays: inputs.overlays,
    floatingFilters: inputs.floatingFilters,
    columnGroupHeaders: inputs.columnGroupHeaders,
    quickFilter: inputs.quickFilter,
    quickFilterText: inputs.quickFilterText,
    getRowId: inputs.getRowId,
    rowPinning: inputs.rowPinning,
    initialSortModel: inputs.initialSortModel,
    suppressRowVirtualization: inputs.suppressRowVirtualization,
    suppressColumnVirtualization: inputs.suppressColumnVirtualization,
  };
}

function assignInitialOnlySnapshot(
  previous: GridInputSnapshot,
  inputs: AngularLightFastGridInputs,
): void {
  previous.getRowId = inputs.getRowId;
  previous.rowPinning = inputs.rowPinning;
  previous.initialSortModel = inputs.initialSortModel;
  previous.suppressRowVirtualization = inputs.suppressRowVirtualization;
  previous.suppressColumnVirtualization = inputs.suppressColumnVirtualization;
}

/**
 * Section 6.1 order. Snapshot entries update only after a successful setter.
 */
export function reconcileGridInputs(
  grid: Grid,
  inputs: AngularLightFastGridInputs,
  previous: GridInputSnapshot,
  isLive: () => boolean,
  invokeBeforeCellEditCommit: NonNullable<
    AngularLightFastGridInputs['onBeforeCellEditCommit']
  >,
  mountRenderer: MountRenderer,
): void {
  if (previous.columnMenu !== inputs.columnMenu) {
    if (!isLive()) {
      return;
    }
    grid.setColumnMenu(inputs.columnMenu);
    previous.columnMenu = inputs.columnMenu;
  }

  if (previous.cellMenu !== inputs.cellMenu) {
    if (!isLive()) {
      return;
    }
    grid.setCellMenu(inputs.cellMenu);
    previous.cellMenu = inputs.cellMenu;
  }

  if (previous.cellRenderers !== inputs.cellRenderers) {
    if (!isLive()) {
      return;
    }
    grid.setCellRenderers(
      adaptCellRenderers(inputs.cellRenderers, mountRenderer),
    );
    previous.cellRenderers = inputs.cellRenderers;
  }

  if (previous.cellShellOverlays !== inputs.cellShellOverlays) {
    if (!isLive()) {
      return;
    }
    grid.setCellShellOverlays(
      adaptCellShellOverlays(inputs.cellShellOverlays, mountRenderer),
    );
    previous.cellShellOverlays = inputs.cellShellOverlays;
  }

  if (previous.headerRenderers !== inputs.headerRenderers) {
    if (!isLive()) {
      return;
    }
    grid.setHeaderRenderers(
      adaptHeaderRenderers(inputs.headerRenderers, mountRenderer),
    );
    previous.headerRenderers = inputs.headerRenderers;
  }

  if (previous.csvExport !== inputs.csvExport) {
    if (!isLive()) {
      return;
    }
    grid.setCsvExportConfig(inputs.csvExport);
    previous.csvExport = inputs.csvExport;
  }

  if (previous.onBeforeCellEditCommit !== inputs.onBeforeCellEditCommit) {
    if (!isLive()) {
      return;
    }
    grid.setBeforeCellEditCommitHook(
      inputs.onBeforeCellEditCommit === undefined
        ? undefined
        : invokeBeforeCellEditCommit,
    );
    previous.onBeforeCellEditCommit = inputs.onBeforeCellEditCommit;
  }

  if (previous.theme !== inputs.theme) {
    if (!isLive()) {
      return;
    }
    grid.setTheme(inputs.theme);
    previous.theme = inputs.theme;
  }

  if (previous.accessibility !== inputs.accessibility) {
    if (!isLive()) {
      return;
    }
    grid.setAccessibilityOptions(inputs.accessibility);
    previous.accessibility = inputs.accessibility;
  }

  if (previous.defaultColDef !== inputs.defaultColDef) {
    if (!isLive()) {
      return;
    }
    grid.setDefaultColDef(inputs.defaultColDef);
    previous.defaultColDef = inputs.defaultColDef;
  }

  if (previous.columns !== inputs.columns) {
    if (!isLive()) {
      return;
    }
    grid.setColumns(inputs.columns ?? []);
    previous.columns = inputs.columns;
  }

  if (
    previous.rows !== inputs.rows ||
    previous.immutableRows !== inputs.immutableRows
  ) {
    if (!isLive()) {
      return;
    }
    if (inputs.immutableRows === true) {
      grid.setRowsImmutable(inputs.rows ?? []);
    } else {
      grid.setRows(inputs.rows ?? []);
    }
    previous.rows = inputs.rows;
    previous.immutableRows = inputs.immutableRows;
  }

  if (previous.rowSelection !== inputs.rowSelection) {
    if (!isLive()) {
      return;
    }
    grid.setRowSelection(inputs.rowSelection);
    previous.rowSelection = inputs.rowSelection;
  }

  if (previous.columnSelection !== inputs.columnSelection) {
    if (!isLive()) {
      return;
    }
    grid.setColumnSelection(inputs.columnSelection);
    previous.columnSelection = inputs.columnSelection;
  }

  if (previous.columnOrder !== inputs.columnOrder) {
    if (!isLive()) {
      return;
    }
    grid.setColumnOrder(inputs.columnOrder);
    previous.columnOrder = inputs.columnOrder;
  }

  if (previous.rowDrag !== inputs.rowDrag) {
    if (!isLive()) {
      return;
    }
    grid.setRowDrag(inputs.rowDrag);
    previous.rowDrag = inputs.rowDrag;
  }

  if (
    previous.rowClass !== inputs.rowClass ||
    previous.getRowClass !== inputs.getRowClass ||
    previous.rowClassRules !== inputs.rowClassRules
  ) {
    if (!isLive()) {
      return;
    }
    grid.setRowStyling({
      rowClass: inputs.rowClass,
      getRowClass: inputs.getRowClass,
      rowClassRules: inputs.rowClassRules,
    });
    previous.rowClass = inputs.rowClass;
    previous.getRowClass = inputs.getRowClass;
    previous.rowClassRules = inputs.rowClassRules;
  }

  if (previous.loading !== inputs.loading) {
    if (!isLive()) {
      return;
    }
    grid.setLoading(inputs.loading ?? false);
    previous.loading = inputs.loading;
  }

  if (previous.asyncTransactionWaitMillis !== inputs.asyncTransactionWaitMillis) {
    if (!isLive()) {
      return;
    }
    grid.setAsyncTransactionWaitMillis(inputs.asyncTransactionWaitMillis);
    previous.asyncTransactionWaitMillis = inputs.asyncTransactionWaitMillis;
  }

  if (previous.execution !== inputs.execution) {
    if (!isLive()) {
      return;
    }
    grid.setExecutionOptions(inputs.execution);
    previous.execution = inputs.execution;
  }

  const nextPaginationKey = paginationConfigKey(inputs);
  if (previous.paginationKey !== nextPaginationKey) {
    if (!isLive()) {
      return;
    }
    grid.setPaginationConfig({
      enabled: inputs.pagination === true,
      pageSize: inputs.paginationPageSize,
      pageSizeOptions: inputs.paginationPageSizeOptions,
    });
    previous.paginationKey = nextPaginationKey;
  }

  if (previous.overlays !== inputs.overlays) {
    if (!isLive()) {
      return;
    }
    grid.setOverlays(adaptOverlays(inputs.overlays, mountRenderer));
    previous.overlays = inputs.overlays;
  }

  if (previous.floatingFilters !== inputs.floatingFilters) {
    if (!isLive()) {
      return;
    }
    grid.setFloatingFilters(inputs.floatingFilters);
    previous.floatingFilters = inputs.floatingFilters;
  }

  if (previous.columnGroupHeaders !== inputs.columnGroupHeaders) {
    if (!isLive()) {
      return;
    }
    grid.setColumnGroupHeaders(inputs.columnGroupHeaders);
    previous.columnGroupHeaders = inputs.columnGroupHeaders;
  }

  if (!quickFilterOptionsEqual(previous.quickFilter, inputs.quickFilter)) {
    if (!isLive()) {
      return;
    }
    grid.setQuickFilterConfig(inputs.quickFilter);
    previous.quickFilter = inputs.quickFilter;
  }

  if (previous.quickFilterText !== inputs.quickFilterText) {
    if (!isLive()) {
      return;
    }
    if (inputs.quickFilterText !== undefined) {
      grid.setQuickFilterText(inputs.quickFilterText);
    }
    previous.quickFilterText = inputs.quickFilterText;
  }

  if (!isLive()) {
    return;
  }
  assignInitialOnlySnapshot(previous, inputs);
}
