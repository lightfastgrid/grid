import type { GridApi, GridCreateOptions } from '@lightfastgrid/core';
import {
  LightFastGrid,
  type VueLightFastGridEvents,
  type VueLightFastGridHandle,
  type VueLightFastGridProps,
} from '@lightfastgrid/vue';
import { h } from 'vue';

type IsExact<A, B> =
  (<T>() => T extends A ? 1 : 2) extends (<T>() => T extends B ? 1 : 2)
    ? (<T>() => T extends B ? 1 : 2) extends (<T>() => T extends A ? 1 : 2)
      ? true
      : false
    : false;

declare const handle: VueLightFastGridHandle;

const api: Omit<GridApi, 'setOverlays'> = handle;
const options: GridCreateOptions = { columns: [], rows: [] };
const props: VueLightFastGridProps = {
  columns: options.columns,
  rows: options.rows,
  height: 500,
  immutableRows: true,
};

const gridReady: VueLightFastGridEvents['gridReady'] = [];
type GridListenerProps = InstanceType<typeof LightFastGrid>['$props'];
const selectionArgs: IsExact<
  Parameters<NonNullable<GridListenerProps['onSelectionChanged']>>,
  VueLightFastGridEvents['selectionChanged']
> = true;
const gridReadyArgs: IsExact<
  Parameters<NonNullable<GridListenerProps['onGridReady']>>,
  VueLightFastGridEvents['gridReady']
> = true;

void LightFastGrid;
void api;
void props;
void gridReady;
void selectionArgs;
void gridReadyArgs;
void h(LightFastGrid, {
  columns: options.columns,
  rows: options.rows,
  onSelectionChanged: (event) => {
    const selectedCount: number = event.selectedCount;
    void selectedCount;
  },
  onGridReady: () => {},
});

// @ts-expect-error Vue handle has no getInstance escape hatch
handle.getInstance();
