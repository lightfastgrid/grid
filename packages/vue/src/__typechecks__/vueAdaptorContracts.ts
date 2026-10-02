import type {
  GridApi,
  GridEventCallbacks,
  GridHooks,
  GridOptions,
} from '@lightfastgrid/core';

import type { GRID_EMIT_NAMES, GRID_EMITS, GRID_PROP_NAMES } from '../gridRuntimeContract';
import type { LightFastGrid } from '../LightFastGrid';
import type {
  VueGridOverlaysOptions,
  VueLightFastGridEvents,
  VueLightFastGridHandle,
  VueLightFastGridProps,
} from '../types';

type IsExact<A, B> =
  (<T>() => T extends A ? 1 : 2) extends (<T>() => T extends B ? 1 : 2)
    ? (<T>() => T extends B ? 1 : 2) extends (<T>() => T extends A ? 1 : 2)
      ? true
      : false
    : false;

function assertTrue<T extends true>(_value: T): void {}

type LiveGridOption =
  | 'csvExport'
  | 'rows'
  | 'columns'
  | 'defaultColDef'
  | 'rowSelection'
  | 'columnSelection'
  | 'columnOrder'
  | 'rowDrag'
  | 'rowClass'
  | 'getRowClass'
  | 'rowClassRules'
  | 'pagination'
  | 'paginationPageSize'
  | 'paginationPageSizeOptions'
  | 'theme'
  | 'floatingFilters'
  | 'columnGroupHeaders'
  | 'quickFilter'
  | 'quickFilterText'
  | 'columnMenu'
  | 'cellMenu'
  | 'cellRenderers'
  | 'headerRenderers'
  | 'cellShellOverlays'
  | 'asyncTransactionWaitMillis'
  | 'execution'
  | 'loading'
  | 'overlays'
  | 'accessibility';

type InitialOnlyGridOption =
  | 'getRowId'
  | 'rowPinning'
  | 'initialSortModel'
  | 'suppressRowVirtualization'
  | 'suppressColumnVirtualization';

type ReservedGridOption = 'getParentId' | 'mode' | 'rowModelType';

type WrapperOnlyField = 'height' | 'immutableRows';

type ExpectedEmitKey =
  | 'gridReady'
  | 'columnResized'
  | 'sortChanged'
  | 'filterChanged'
  | 'selectionChanged'
  | 'columnSelectionChanged'
  | 'columnOrderChanged'
  | 'columnPinChanged'
  | 'rowPinChanged'
  | 'columnVisibilityChanged'
  | 'rowOrderChanged'
  | 'cellValueChanged'
  | 'paginationChanged'
  | 'focusedCellChanged'
  | 'cellShellAction'
  | 'rowDataUpdated'
  | 'quickFilterChanged'
  | 'quickSearchPendingChanged'
  | 'asyncTransactionsFlushed'
  | 'csvExportProgress'
  | 'csvExportCompleted'
  | 'csvExportCancelled'
  | 'csvExportError';

assertTrue<
  IsExact<
    keyof GridOptions,
    LiveGridOption | InitialOnlyGridOption | ReservedGridOption
  >
>(true);
assertTrue<IsExact<Extract<keyof GridOptions, WrapperOnlyField>, never>>(true);
assertTrue<IsExact<keyof GridHooks, 'onBeforeCellEditCommit'>>(true);
assertTrue<
  IsExact<
    keyof VueLightFastGridProps,
    keyof GridOptions | keyof GridHooks | WrapperOnlyField
  >
>(true);
assertTrue<
  IsExact<Extract<keyof VueLightFastGridProps, keyof GridEventCallbacks>, never>
>(true);
assertTrue<IsExact<keyof VueLightFastGridEvents, ExpectedEmitKey>>(true);
assertTrue<IsExact<VueLightFastGridEvents['gridReady'], []>>(true);
assertTrue<
  IsExact<
    Exclude<(typeof GRID_PROP_NAMES)[number], keyof VueLightFastGridProps>,
    never
  >
>(true);
assertTrue<
  IsExact<
    Exclude<keyof VueLightFastGridProps, (typeof GRID_PROP_NAMES)[number]>,
    never
  >
>(true);
assertTrue<
  IsExact<
    Exclude<(typeof GRID_EMIT_NAMES)[number], keyof VueLightFastGridEvents>,
    never
  >
>(true);
assertTrue<
  IsExact<
    Exclude<keyof VueLightFastGridEvents, (typeof GRID_EMIT_NAMES)[number]>,
    never
  >
>(true);
assertTrue<
  IsExact<keyof typeof GRID_EMITS, keyof VueLightFastGridEvents>
>(true);

type GridListenerProps = InstanceType<typeof LightFastGrid>['$props'];

assertTrue<
  IsExact<
    Parameters<NonNullable<GridListenerProps['onGridReady']>>,
    VueLightFastGridEvents['gridReady']
  >
>(true);
assertTrue<
  IsExact<
    Parameters<NonNullable<GridListenerProps['onSelectionChanged']>>,
    VueLightFastGridEvents['selectionChanged']
  >
>(true);
assertTrue<
  IsExact<
    Parameters<NonNullable<GridListenerProps['onCsvExportError']>>,
    VueLightFastGridEvents['csvExportError']
  >
>(true);
assertTrue<IsExact<Extract<keyof VueLightFastGridHandle, 'getInstance'>, never>>(
  true,
);
assertTrue<
  IsExact<
    VueLightFastGridHandle['setOverlays'],
    (overlays?: VueGridOverlaysOptions) => void
  >
>(true);

declare const handle: VueLightFastGridHandle;
const api: Omit<GridApi, 'setOverlays'> = handle;
const omittedBooleans: VueLightFastGridProps = {
  columns: [],
  rows: [],
};
const paginationWhenOmitted: boolean | undefined = omittedBooleans.pagination;
const loadingWhenOmitted: boolean | undefined = omittedBooleans.loading;
const floatingFiltersWhenOmitted: VueLightFastGridProps['floatingFilters'] =
  omittedBooleans.floatingFilters;

void api;
void paginationWhenOmitted;
void loadingWhenOmitted;
void floatingFiltersWhenOmitted;

const valid: VueLightFastGridProps = {
  columns: [{ field: 'customer' }],
  rows: [{ id: 'order-1001', customer: 'Acme' }],
  height: 420,
  immutableRows: true,
  onBeforeCellEditCommit: () => {},
};

void valid;

const invalidCallbackProp: VueLightFastGridProps = {
  columns: [],
  rows: [],
  // @ts-expect-error grid events are Vue emits, not props
  onSelectionChanged: () => {},
};

void invalidCallbackProp;

const invalidClassName: VueLightFastGridProps = {
  columns: [],
  rows: [],
  // @ts-expect-error Vue host styling uses class fallthrough, not className
  className: 'orders-grid',
};

void invalidClassName;

// @ts-expect-error Vue handle has no getInstance escape hatch
handle.getInstance();
