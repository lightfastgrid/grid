import type { Grid } from '@lightfastgrid/core';
import { quickFilterOptionsEqual } from '@lightfastgrid/core';

import { adaptCellRenderers } from './adaptCellRenderers';
import { adaptCellShellOverlays } from './adaptCellShellOverlays';
import { adaptHeaderRenderers } from './adaptHeaderRenderers';
import { adaptOverlays } from './adaptOverlays';
import type { MountRenderer } from './createRendererLeaseOwner';
import type { VueLightFastGridProps } from './types';

export interface GridInputSnapshot {
  columnMenu: VueLightFastGridProps['columnMenu'];
  cellMenu: VueLightFastGridProps['cellMenu'];
  cellRenderers: VueLightFastGridProps['cellRenderers'];
  cellShellOverlays: VueLightFastGridProps['cellShellOverlays'];
  headerRenderers: VueLightFastGridProps['headerRenderers'];
  csvExport: VueLightFastGridProps['csvExport'];
  onBeforeCellEditCommit: VueLightFastGridProps['onBeforeCellEditCommit'];
  theme: VueLightFastGridProps['theme'];
  accessibility: VueLightFastGridProps['accessibility'];
  defaultColDef: VueLightFastGridProps['defaultColDef'];
  columns: VueLightFastGridProps['columns'];
  rows: VueLightFastGridProps['rows'];
  immutableRows: VueLightFastGridProps['immutableRows'];
  rowSelection: VueLightFastGridProps['rowSelection'];
  columnSelection: VueLightFastGridProps['columnSelection'];
  columnOrder: VueLightFastGridProps['columnOrder'];
  rowDrag: VueLightFastGridProps['rowDrag'];
  rowClass: VueLightFastGridProps['rowClass'];
  getRowClass: VueLightFastGridProps['getRowClass'];
  rowClassRules: VueLightFastGridProps['rowClassRules'];
  loading: VueLightFastGridProps['loading'];
  asyncTransactionWaitMillis: VueLightFastGridProps['asyncTransactionWaitMillis'];
  execution: VueLightFastGridProps['execution'];
  paginationKey: string;
  overlays: VueLightFastGridProps['overlays'];
  floatingFilters: VueLightFastGridProps['floatingFilters'];
  columnGroupHeaders: VueLightFastGridProps['columnGroupHeaders'];
  quickFilter: VueLightFastGridProps['quickFilter'];
  quickFilterText: VueLightFastGridProps['quickFilterText'];
  getRowId: VueLightFastGridProps['getRowId'];
  rowPinning: VueLightFastGridProps['rowPinning'];
  initialSortModel: VueLightFastGridProps['initialSortModel'];
  suppressRowVirtualization: VueLightFastGridProps['suppressRowVirtualization'];
  suppressColumnVirtualization: VueLightFastGridProps['suppressColumnVirtualization'];
}

export function paginationConfigKey(props: VueLightFastGridProps): string {
  return JSON.stringify({
    enabled: props.pagination === true,
    pageSize: props.paginationPageSize,
    pageSizeOptions: props.paginationPageSizeOptions,
  });
}

export function seedGridInputSnapshot(
  props: VueLightFastGridProps,
): GridInputSnapshot {
  return {
    columnMenu: props.columnMenu,
    cellMenu: props.cellMenu,
    cellRenderers: props.cellRenderers,
    cellShellOverlays: props.cellShellOverlays,
    headerRenderers: props.headerRenderers,
    csvExport: props.csvExport,
    onBeforeCellEditCommit: props.onBeforeCellEditCommit,
    theme: props.theme,
    accessibility: props.accessibility,
    defaultColDef: props.defaultColDef,
    columns: props.columns,
    rows: props.rows,
    immutableRows: props.immutableRows,
    rowSelection: props.rowSelection,
    columnSelection: props.columnSelection,
    columnOrder: props.columnOrder,
    rowDrag: props.rowDrag,
    rowClass: props.rowClass,
    getRowClass: props.getRowClass,
    rowClassRules: props.rowClassRules,
    loading: props.loading,
    asyncTransactionWaitMillis: props.asyncTransactionWaitMillis,
    execution: props.execution,
    paginationKey: paginationConfigKey(props),
    overlays: props.overlays,
    floatingFilters: props.floatingFilters,
    columnGroupHeaders: props.columnGroupHeaders,
    quickFilter: props.quickFilter,
    quickFilterText: props.quickFilterText,
    getRowId: props.getRowId,
    rowPinning: props.rowPinning,
    initialSortModel: props.initialSortModel,
    suppressRowVirtualization: props.suppressRowVirtualization,
    suppressColumnVirtualization: props.suppressColumnVirtualization,
  };
}

function assignInitialOnlySnapshot(
  previous: GridInputSnapshot,
  props: VueLightFastGridProps,
): void {
  previous.getRowId = props.getRowId;
  previous.rowPinning = props.rowPinning;
  previous.initialSortModel = props.initialSortModel;
  previous.suppressRowVirtualization = props.suppressRowVirtualization;
  previous.suppressColumnVirtualization = props.suppressColumnVirtualization;
}

/**
 * Live + initial-only top-level getters. Overlay registries share the same
 * flush; they are adapted only when their input reference changes.
 */
export function liveInputGetters(
  props: VueLightFastGridProps,
): Array<() => unknown> {
  return [
    () => props.columnMenu,
    () => props.cellMenu,
    () => props.cellRenderers,
    () => props.cellShellOverlays,
    () => props.headerRenderers,
    () => props.csvExport,
    () => props.onBeforeCellEditCommit,
    () => props.theme,
    () => props.accessibility,
    () => props.defaultColDef,
    () => props.columns,
    () => props.rows,
    () => props.immutableRows,
    () => props.rowSelection,
    () => props.columnSelection,
    () => props.columnOrder,
    () => props.rowDrag,
    () => props.rowClass,
    () => props.getRowClass,
    () => props.rowClassRules,
    () => props.loading,
    () => props.asyncTransactionWaitMillis,
    () => props.execution,
    () => props.pagination,
    () => props.paginationPageSize,
    () => props.paginationPageSizeOptions,
    () => props.overlays,
    () => props.floatingFilters,
    () => props.columnGroupHeaders,
    () => props.quickFilter,
    () => props.quickFilterText,
    () => props.getRowId,
    () => props.rowPinning,
    () => props.initialSortModel,
    () => props.suppressRowVirtualization,
    () => props.suppressColumnVirtualization,
  ];
}

export function reconcileGridInputs(
  grid: Grid,
  props: VueLightFastGridProps,
  previous: GridInputSnapshot,
  isLive: () => boolean,
  invokeBeforeCellEditCommit: NonNullable<
    VueLightFastGridProps['onBeforeCellEditCommit']
  >,
  mountRenderer: MountRenderer,
): void {
  const apply = (work: () => void): void => {
    if (!isLive()) {
      return;
    }
    work();
  };

  if (previous.columnMenu !== props.columnMenu) {
    apply(() => {
      grid.setColumnMenu(props.columnMenu);
    });
    previous.columnMenu = props.columnMenu;
  }
  if (!isLive()) {
    return;
  }

  if (previous.cellMenu !== props.cellMenu) {
    apply(() => {
      grid.setCellMenu(props.cellMenu);
    });
    previous.cellMenu = props.cellMenu;
  }
  if (!isLive()) {
    return;
  }

  if (previous.cellRenderers !== props.cellRenderers) {
    apply(() => {
      grid.setCellRenderers(
        adaptCellRenderers(props.cellRenderers, mountRenderer),
      );
    });
    previous.cellRenderers = props.cellRenderers;
  }
  if (!isLive()) {
    return;
  }

  if (previous.cellShellOverlays !== props.cellShellOverlays) {
    apply(() => {
      grid.setCellShellOverlays(
        adaptCellShellOverlays(props.cellShellOverlays, mountRenderer),
      );
    });
    previous.cellShellOverlays = props.cellShellOverlays;
  }
  if (!isLive()) {
    return;
  }

  if (previous.headerRenderers !== props.headerRenderers) {
    apply(() => {
      grid.setHeaderRenderers(
        adaptHeaderRenderers(props.headerRenderers, mountRenderer),
      );
    });
    previous.headerRenderers = props.headerRenderers;
  }
  if (!isLive()) {
    return;
  }

  if (previous.csvExport !== props.csvExport) {
    apply(() => {
      grid.setCsvExportConfig(props.csvExport);
    });
    previous.csvExport = props.csvExport;
  }
  if (!isLive()) {
    return;
  }

  if (previous.onBeforeCellEditCommit !== props.onBeforeCellEditCommit) {
    apply(() => {
      grid.setBeforeCellEditCommitHook(
        props.onBeforeCellEditCommit === undefined
          ? undefined
          : invokeBeforeCellEditCommit,
      );
    });
    previous.onBeforeCellEditCommit = props.onBeforeCellEditCommit;
  }
  if (!isLive()) {
    return;
  }

  if (previous.theme !== props.theme) {
    apply(() => {
      grid.setTheme(props.theme);
    });
    previous.theme = props.theme;
  }
  if (!isLive()) {
    return;
  }

  if (previous.accessibility !== props.accessibility) {
    apply(() => {
      grid.setAccessibilityOptions(props.accessibility);
    });
    previous.accessibility = props.accessibility;
  }
  if (!isLive()) {
    return;
  }

  if (previous.defaultColDef !== props.defaultColDef) {
    apply(() => {
      grid.setDefaultColDef(props.defaultColDef);
    });
    previous.defaultColDef = props.defaultColDef;
  }
  if (!isLive()) {
    return;
  }

  if (previous.columns !== props.columns) {
    apply(() => {
      grid.setColumns(props.columns ?? []);
    });
    previous.columns = props.columns;
  }
  if (!isLive()) {
    return;
  }

  if (
    previous.rows !== props.rows ||
    previous.immutableRows !== props.immutableRows
  ) {
    apply(() => {
      if (props.immutableRows === true) {
        grid.setRowsImmutable(props.rows ?? []);
      } else {
        grid.setRows(props.rows ?? []);
      }
    });
    previous.rows = props.rows;
    previous.immutableRows = props.immutableRows;
  }
  if (!isLive()) {
    return;
  }

  if (previous.rowSelection !== props.rowSelection) {
    apply(() => {
      grid.setRowSelection(props.rowSelection);
    });
    previous.rowSelection = props.rowSelection;
  }
  if (!isLive()) {
    return;
  }

  if (previous.columnSelection !== props.columnSelection) {
    apply(() => {
      grid.setColumnSelection(props.columnSelection);
    });
    previous.columnSelection = props.columnSelection;
  }
  if (!isLive()) {
    return;
  }

  if (previous.columnOrder !== props.columnOrder) {
    apply(() => {
      grid.setColumnOrder(props.columnOrder);
    });
    previous.columnOrder = props.columnOrder;
  }
  if (!isLive()) {
    return;
  }

  if (previous.rowDrag !== props.rowDrag) {
    apply(() => {
      grid.setRowDrag(props.rowDrag);
    });
    previous.rowDrag = props.rowDrag;
  }
  if (!isLive()) {
    return;
  }

  if (
    previous.rowClass !== props.rowClass ||
    previous.getRowClass !== props.getRowClass ||
    previous.rowClassRules !== props.rowClassRules
  ) {
    apply(() => {
      grid.setRowStyling({
        rowClass: props.rowClass,
        getRowClass: props.getRowClass,
        rowClassRules: props.rowClassRules,
      });
    });
    previous.rowClass = props.rowClass;
    previous.getRowClass = props.getRowClass;
    previous.rowClassRules = props.rowClassRules;
  }
  if (!isLive()) {
    return;
  }

  if (previous.loading !== props.loading) {
    apply(() => {
      grid.setLoading(props.loading ?? false);
    });
    previous.loading = props.loading;
  }
  if (!isLive()) {
    return;
  }

  if (previous.asyncTransactionWaitMillis !== props.asyncTransactionWaitMillis) {
    apply(() => {
      grid.setAsyncTransactionWaitMillis(props.asyncTransactionWaitMillis);
    });
    previous.asyncTransactionWaitMillis = props.asyncTransactionWaitMillis;
  }
  if (!isLive()) {
    return;
  }

  if (previous.execution !== props.execution) {
    apply(() => {
      grid.setExecutionOptions(props.execution);
    });
    previous.execution = props.execution;
  }
  if (!isLive()) {
    return;
  }

  const nextPaginationKey = paginationConfigKey(props);
  if (previous.paginationKey !== nextPaginationKey) {
    apply(() => {
      grid.setPaginationConfig({
        enabled: props.pagination === true,
        pageSize: props.paginationPageSize,
        pageSizeOptions: props.paginationPageSizeOptions,
      });
    });
    previous.paginationKey = nextPaginationKey;
  }
  if (!isLive()) {
    return;
  }

  if (previous.overlays !== props.overlays) {
    apply(() => {
      grid.setOverlays(adaptOverlays(props.overlays, mountRenderer));
    });
    previous.overlays = props.overlays;
  }
  if (!isLive()) {
    return;
  }

  if (previous.floatingFilters !== props.floatingFilters) {
    apply(() => {
      grid.setFloatingFilters(props.floatingFilters);
    });
    previous.floatingFilters = props.floatingFilters;
  }
  if (!isLive()) {
    return;
  }

  if (previous.columnGroupHeaders !== props.columnGroupHeaders) {
    apply(() => {
      grid.setColumnGroupHeaders(props.columnGroupHeaders);
    });
    previous.columnGroupHeaders = props.columnGroupHeaders;
  }
  if (!isLive()) {
    return;
  }

  if (!quickFilterOptionsEqual(previous.quickFilter, props.quickFilter)) {
    apply(() => {
      grid.setQuickFilterConfig(props.quickFilter);
    });
    previous.quickFilter = props.quickFilter;
  }
  if (!isLive()) {
    return;
  }

  if (previous.quickFilterText !== props.quickFilterText) {
    if (props.quickFilterText !== undefined) {
      apply(() => {
        grid.setQuickFilterText(props.quickFilterText as string);
      });
    }
    previous.quickFilterText = props.quickFilterText;
  }

  assignInitialOnlySnapshot(previous, props);
}
