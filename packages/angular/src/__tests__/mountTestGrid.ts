import '@angular/compiler';

import type { AfterViewInit, ApplicationRef } from '@angular/core';
import {
  ChangeDetectorRef,
  Component,
  ErrorHandler,
  inject,
  provideZonelessChangeDetection,
  ViewChild,
} from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { vi } from 'vitest';

import { GRID_OUTPUT_NAMES } from '../gridRuntimeContract';
import { LightFastGridComponent } from '../LightFastGridComponent';
import type {
  AngularLightFastGridEvents,
  AngularLightFastGridHandle,
  AngularLightFastGridInputs,
} from '../types';

export const BASE_GRID_INPUTS: AngularLightFastGridInputs = {
  columns: [{ field: 'name', headerName: 'Name' }],
  rows: [{ id: 'r1', name: 'Alpha' }],
  getRowId: (row) => String(row.id),
};

export type GridTestListeners = {
  [K in keyof AngularLightFastGridEvents]?: (
    payload: AngularLightFastGridEvents[K],
  ) => void;
};

export interface MountedTestGrid {
  readonly appRef: ApplicationRef;
  readonly root: HTMLElement;
  readonly host: GridTestHost;
  readonly inputs: AngularLightFastGridInputs;
  readonly listeners: GridTestListeners;
  readonly handle: AngularLightFastGridHandle;
  readonly grid: LightFastGridComponent | undefined;
  readonly gridReady: ReturnType<typeof vi.fn>;
  update(patch: Partial<AngularLightFastGridInputs>): Promise<void>;
  unmount(): void;
}

interface PendingGridMount {
  inputs: AngularLightFastGridInputs;
  listeners: GridTestListeners;
  gridReady: ReturnType<typeof vi.fn>;
  onHandleExposed?: (handle: AngularLightFastGridHandle) => void;
  onHandleAtGridReady?: (handle: AngularLightFastGridHandle) => void;
  destroyOnGridReady?: boolean;
}

let pendingGridMount: PendingGridMount | null = null;

@Component({
  selector: 'grid-test-host',
  standalone: true,
  imports: [LightFastGridComponent],
  template: `
    @if (showGrid) {
    <light-fast-grid
      [csvExport]="inputs.csvExport"
      [rows]="inputs.rows"
      [immutableRows]="inputs.immutableRows"
      [columns]="inputs.columns"
      [getRowId]="inputs.getRowId"
      [getParentId]="inputs.getParentId"
      [mode]="inputs.mode"
      [rowModelType]="inputs.rowModelType"
      [defaultColDef]="inputs.defaultColDef"
      [rowSelection]="inputs.rowSelection"
      [columnSelection]="inputs.columnSelection"
      [columnOrder]="inputs.columnOrder"
      [rowDrag]="inputs.rowDrag"
      [rowPinning]="inputs.rowPinning"
      [rowClass]="inputs.rowClass"
      [getRowClass]="inputs.getRowClass"
      [rowClassRules]="inputs.rowClassRules"
      [initialSortModel]="inputs.initialSortModel"
      [pagination]="inputs.pagination"
      [paginationPageSize]="inputs.paginationPageSize"
      [paginationPageSizeOptions]="inputs.paginationPageSizeOptions"
      [theme]="inputs.theme"
      [suppressRowVirtualization]="inputs.suppressRowVirtualization"
      [suppressColumnVirtualization]="inputs.suppressColumnVirtualization"
      [floatingFilters]="inputs.floatingFilters"
      [columnGroupHeaders]="inputs.columnGroupHeaders"
      [quickFilter]="inputs.quickFilter"
      [quickFilterText]="inputs.quickFilterText"
      [columnMenu]="inputs.columnMenu"
      [cellMenu]="inputs.cellMenu"
      [cellRenderers]="inputs.cellRenderers"
      [headerRenderers]="inputs.headerRenderers"
      [cellShellOverlays]="inputs.cellShellOverlays"
      [asyncTransactionWaitMillis]="inputs.asyncTransactionWaitMillis"
      [execution]="inputs.execution"
      [loading]="inputs.loading"
      [overlays]="inputs.overlays"
      [accessibility]="inputs.accessibility"
      [onBeforeCellEditCommit]="inputs.onBeforeCellEditCommit"
      [height]="inputs.height"
    />
    }
  `,
})
export class GridTestHost implements AfterViewInit {
  @ViewChild(LightFastGridComponent)
  grid?: LightFastGridComponent;

  showGrid = true;
  retainedHandle!: AngularLightFastGridHandle;

  readonly cdr = inject(ChangeDetectorRef);
  readonly inputs: AngularLightFastGridInputs;
  listeners: GridTestListeners;

  constructor() {
    const pending = pendingGridMount;
    if (pending === null) {
      throw new Error('grid test host was created without mount configuration');
    }
    this.inputs = pending.inputs;
    this.listeners = pending.listeners;
  }

  ngAfterViewInit(): void {
    const grid = this.grid;
    if (grid === undefined) {
      return;
    }
    this.retainedHandle = grid.api;
    pendingGridMount?.onHandleExposed?.(grid.api);
    grid.gridReady.subscribe(() => {
      this.onGridReady();
    });
    for (const name of GRID_OUTPUT_NAMES) {
      if (name === 'gridReady') {
        continue;
      }
      grid[name].subscribe((payload) => {
        this.forward(name, payload);
      });
    }
  }

  onGridReady(): void {
    if (this.grid !== undefined) {
      this.retainedHandle = this.grid.api;
      pendingGridMount?.onHandleAtGridReady?.(this.grid.api);
    }
    pendingGridMount?.gridReady();
    this.listeners.gridReady?.(undefined);
    if (pendingGridMount?.destroyOnGridReady === true) {
      this.showGrid = false;
      this.cdr.detectChanges();
    }
  }

  forward<K extends Exclude<keyof AngularLightFastGridEvents, 'gridReady'>>(
    name: K,
    payload: AngularLightFastGridEvents[K],
  ): void {
    this.listeners[name]?.(payload);
  }
}

export async function flushGridMount(): Promise<void> {
  await Promise.resolve();
  await new Promise<void>((resolve) => {
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        resolve();
      });
    });
  });
}

export async function flushInputCommit(): Promise<void> {
  await Promise.resolve();
  await Promise.resolve();
  await Promise.resolve();
}

export async function mountTestGrid(
  inputs: AngularLightFastGridInputs = BASE_GRID_INPUTS,
  options: {
    listeners?: GridTestListeners;
    onError?: (error: unknown) => void;
    onHandleExposed?: (handle: AngularLightFastGridHandle) => void;
    onHandleAtGridReady?: (handle: AngularLightFastGridHandle) => void;
    destroyOnGridReady?: boolean;
  } = {},
): Promise<MountedTestGrid> {
  const root = document.createElement('div');
  Object.assign(root.style, { width: '600px', height: '400px' });
  document.body.appendChild(root);
  const hostElement = document.createElement('grid-test-host');
  root.appendChild(hostElement);

  const gridReady = vi.fn();
  const listeners: GridTestListeners = { ...(options.listeners ?? {}) };
  pendingGridMount = {
    inputs: {
      ...inputs,
      rows: inputs.rows?.map((row) => ({ ...row })),
      columns: inputs.columns?.map((column) => ({ ...column })),
    },
    listeners,
    gridReady,
    onHandleExposed: options.onHandleExposed,
    onHandleAtGridReady: options.onHandleAtGridReady,
    destroyOnGridReady: options.destroyOnGridReady,
  };

  const providers = [
    provideZonelessChangeDetection(),
    ...(options.onError === undefined
      ? []
      : [
          {
            provide: ErrorHandler,
            useValue: {
              handleError(error: unknown) {
                options.onError?.(error);
              },
            },
          },
        ]),
  ];

  const appRef = await bootstrapApplication(GridTestHost, { providers });
  await flushGridMount();
  const component = appRef.components[0];
  if (component === undefined) {
    throw new Error('expected a bootstrapped grid test host');
  }
  const host = component.instance as GridTestHost;

  return {
    appRef,
    root: document.querySelector('light-fast-grid') as HTMLElement,
    host,
    inputs: host.inputs,
    listeners: host.listeners,
    handle: host.retainedHandle,
    grid: host.grid,
    gridReady,
    async update(patch) {
      Object.assign(host.inputs, patch);
      await Promise.resolve();
      host.cdr.detectChanges();
      await flushInputCommit();
    },
    unmount() {
      appRef.destroy();
      root.remove();
      pendingGridMount = null;
    },
  };
}
