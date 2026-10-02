import type {
  GridApi,
  GridEventCallbacks,
  GridHooks,
  GridOptions,
} from '@lightfastgrid/core';

import type { GRID_INPUT_NAMES, GRID_OUTPUT_NAMES } from '../gridRuntimeContract';
import type { LightFastGridComponent } from '../LightFastGridComponent';
import type {
  AngularGridOverlaysOptions,
  AngularLightFastGridEvents,
  AngularLightFastGridHandle,
  AngularLightFastGridInputs,
} from '../types';

type IsExact<A, B> =
  (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2
    ? (<T>() => T extends B ? 1 : 2) extends <T>() => T extends A ? 1 : 2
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

type ExpectedOutputKey =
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
    keyof AngularLightFastGridInputs,
    keyof GridOptions | keyof GridHooks | WrapperOnlyField
  >
>(true);
assertTrue<
  IsExact<Extract<keyof AngularLightFastGridInputs, keyof GridEventCallbacks>, never>
>(true);
assertTrue<IsExact<keyof AngularLightFastGridEvents, ExpectedOutputKey>>(true);
assertTrue<IsExact<AngularLightFastGridEvents['gridReady'], undefined>>(true);
assertTrue<
  IsExact<
    Exclude<(typeof GRID_INPUT_NAMES)[number], keyof AngularLightFastGridInputs>,
    never
  >
>(true);
assertTrue<
  IsExact<
    Exclude<keyof AngularLightFastGridInputs, (typeof GRID_INPUT_NAMES)[number]>,
    never
  >
>(true);
assertTrue<
  IsExact<
    Exclude<(typeof GRID_OUTPUT_NAMES)[number], keyof AngularLightFastGridEvents>,
    never
  >
>(true);
assertTrue<
  IsExact<
    Exclude<keyof AngularLightFastGridEvents, (typeof GRID_OUTPUT_NAMES)[number]>,
    never
  >
>(true);

assertTrue<
  IsExact<Extract<keyof AngularLightFastGridHandle, 'getInstance'>, never>
>(true);
assertTrue<
  IsExact<
    AngularLightFastGridHandle['setOverlays'],
    (overlays?: AngularGridOverlaysOptions) => void
  >
>(true);

declare const handle: AngularLightFastGridHandle;
const api: Omit<GridApi, 'setOverlays'> = handle;
const omittedBooleans: AngularLightFastGridInputs = {
  columns: [],
  rows: [],
};
const paginationWhenOmitted: boolean | undefined = omittedBooleans.pagination;
const loadingWhenOmitted: boolean | undefined = omittedBooleans.loading;
const floatingFiltersWhenOmitted: AngularLightFastGridInputs['floatingFilters'] =
  omittedBooleans.floatingFilters;

void api;
void paginationWhenOmitted;
void loadingWhenOmitted;
void floatingFiltersWhenOmitted;

const valid: AngularLightFastGridInputs = {
  columns: [{ field: 'customer' }],
  rows: [{ id: 'order-1001', customer: 'Acme' }],
  height: 420,
  immutableRows: true,
  onBeforeCellEditCommit: () => {},
};

void valid;

declare const component: LightFastGridComponent;
void component.api;
void component.gridReady;
void component.selectionChanged;

// @ts-expect-error Angular handle has no getInstance escape hatch
handle.getInstance();
