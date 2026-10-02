import {
  Component,
  DestroyRef,
  effect,
  inject,
  input,
  provideZoneChangeDetection,
  provideZonelessChangeDetection,
  type Signal,
  signal,
  ViewChild,
} from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import {
  type AngularCellRendererRegistry,
  type AngularCellShellOverlayRegistry,
  type AngularGridOverlaysOptions,
  type AngularHeaderRendererRegistry,
  type AngularLightFastGridEvents,
  LightFastGridCellShellOverlayDirective,
  LightFastGridComponent,
  LightFastGridHeaderActionDirective,
  LightFastGridOverlayDirective,
  LightFastGridRowActionDirective,
} from '@lightfastgrid/angular';

type Row = { id: string; name: string; customer: string };
type Surface = 'row' | 'header' | 'overlay' | 'shell';
const acceptanceFault = new URLSearchParams(location.search).get('fault');

type SurfaceCounts = Record<Surface, number>;

const createSurfaceCounts = (): SurfaceCounts => ({
  row: 0,
  header: 0,
  overlay: 0,
  shell: 0,
});

const resources = {
  acquired: createSurfaceCounts(),
  cleanups: createSurfaceCounts(),
  destroyed: createSurfaceCounts(),
  reactiveRuns: createSurfaceCounts(),
};

@Component({
  selector: 'surface-resource-probe',
  standalone: true,
  template: '',
  host: { style: 'display: none' },
})
export class SurfaceResourceProbe {
  readonly surface = input.required<Surface>();
  readonly pulse = input.required<Signal<number>>();

  constructor() {
    const destroyRef = inject(DestroyRef);
    effect(() => {
      const surface = this.surface();
      this.pulse()();
      resources.reactiveRuns[surface] += 1;
    });
    destroyRef.onDestroy(() => {
      resources.destroyed[this.surface()] += 1;
    });
  }
}

@Component({
  selector: 'acceptance-app',
  standalone: true,
  imports: [
    LightFastGridComponent,
    LightFastGridRowActionDirective,
    LightFastGridHeaderActionDirective,
    LightFastGridOverlayDirective,
    LightFastGridCellShellOverlayDirective,
    SurfaceResourceProbe,
  ],
  template: `
    <ng-template lfgRowAction #rowAction="lfgRowAction" let-ctx>
      <surface-resource-probe surface="row" [pulse]="resourcePulse" />
      <button class="row-cmd" type="button" (click)="bumpRow()">
        Row {{ rowCount() }}
      </button>
    </ng-template>
    <ng-template lfgHeaderAction #headerAction="lfgHeaderAction" let-ctx>
      <surface-resource-probe surface="header" [pulse]="resourcePulse" />
      <button class="header-cmd" type="button" (click)="bumpHeader()">
        Header {{ headerCount() }}
      </button>
    </ng-template>
    <ng-template lfgOverlay #overlay="lfgOverlay" let-ctx>
      <surface-resource-probe surface="overlay" [pulse]="resourcePulse" />
      <div class="overlay-fill overlay-grid-a">
        <button class="overlay-cmd" type="button" (click)="bumpOverlay()">
          {{ overlayCount() }}
        </button>
      </div>
      <div class="overlay-grid-b"></div>
    </ng-template>
    <ng-template lfgCellShellOverlay #shell="lfgCellShellOverlay" let-ctx>
      <surface-resource-probe surface="shell" [pulse]="resourcePulse" />
      <div class="shell-overlay">
        <span class="shell-value">{{ ctx.formattedValue }}</span>
        <button class="shell-update" type="button" (click)="bumpShell()">
          Shell {{ shellCount() }}
        </button>
        <button class="shell-cmd" type="button" (click)="ctx.close()">Close</button>
      </div>
    </ng-template>

    <span class="ready">{{ ready() ? 'yes' : 'no' }}</span>
    <span class="count">{{ count() }}</span>
    <button
      class="select-two"
      type="button"
      data-testid="select-two"
      (click)="selectTwo()"
    >
      select
    </button>
    <button class="select-one" type="button" (click)="selectOne()">
      select one
    </button>
    <button class="show-overlay" type="button" (click)="loading.set(true)">
      Show overlay
    </button>
    <button class="hide-overlay" type="button" (click)="loading.set(false)">
      Hide overlay
    </button>
    <button id="toggle-grid" type="button" (click)="toggleMounted()">
      Toggle
    </button>
    <button id="dispose-pending" type="button" (click)="disposeWithPendingWork()">
      Dispose pending
    </button>
    <button id="pulse-resources" type="button" (click)="bumpResourcePulse()">
      Pulse resources
    </button>
    <button id="sort-customer" type="button" (click)="sortCustomer()">
      Sort
    </button>

    @if (mounted()) {
      <div class="grid-host" style="height: 320px">
        <light-fast-grid
          #grid="lightFastGrid"
          class="installed-acceptance-grid"
          [rows]="rows"
          [columns]="columns"
          [getRowId]="getRowId"
          [rowSelection]="'multiple'"
          [loading]="loading()"
          [overlays]="overlays"
          [cellRenderers]="cellRenderers"
          [headerRenderers]="headerRenderers"
          [cellShellOverlays]="cellShellOverlays"
          [execution]="execution"
          [suppressRowVirtualization]="true"
          [suppressColumnVirtualization]="true"
          [height]="320"
          (gridReady)="onReady(grid)"
          (selectionChanged)="onSelection($event)"
          (asyncTransactionsFlushed)="onAsyncTransactionsFlushed()"
        />
      </div>
    }
  `,
})
export class AcceptanceApp {
  @ViewChild('grid')
  grid?: LightFastGridComponent;
  @ViewChild('rowAction', { static: true })
  rowAction!: LightFastGridRowActionDirective;
  @ViewChild('headerAction', { static: true })
  headerAction!: LightFastGridHeaderActionDirective;
  @ViewChild('overlay', { static: true })
  overlay!: LightFastGridOverlayDirective;
  @ViewChild('shell', { static: true })
  shell!: LightFastGridCellShellOverlayDirective;

  private liveGrid: LightFastGridComponent | null = null;

  readonly ready = signal(false);
  readonly count = signal(0);
  readonly mounted = signal(true);
  readonly loading = signal(false);
  readonly rowCount = signal(0);
  readonly headerCount = signal(0);
  readonly overlayCount = signal(0);
  readonly shellCount = signal(0);
  readonly resourcePulse = signal(0);

  readonly rows: Row[] = [
    { id: 'r1', name: 'Alpha', customer: 'Zeta' },
    { id: 'r2', name: 'Beta', customer: 'Alpha' },
    { id: 'r3', name: 'Gamma', customer: 'Mu' },
  ];
  readonly columns = [
    {
      field: 'customer',
      headerName: 'Customer',
      headerActions: [{ id: 'inspect', rendererKey: 'inspect' }],
      cellShell: {
        kind: 'button' as const,
        overlay: { key: 'details' },
      },
    },
    {
      field: 'actions',
      cellKind: 'actions' as const,
      actionsKey: 'row',
      actionTrigger: { icon: '⋯' },
    },
  ];
  readonly getRowId = (row: { id?: unknown }) => String(row.id);
  readonly execution = {
    thresholds: {
      sort: acceptanceFault === 'main-thread-sort' ? 100_000 : 1,
      filter: 1,
      quickSearch: 1,
      csvExport: 1,
    },
  };

  readonly cellRenderers: AngularCellRendererRegistry = {
    row: {
      kind: 'actions',
      mode: 'custom',
      render: () =>
        acceptanceFault === 'missing-row-content'
          ? null
          : {
              template: this.rowAction.template,
              cleanup: this.acquire('row'),
            },
    },
  };

  readonly headerRenderers: AngularHeaderRendererRegistry = {
    inspect: {
      kind: 'header-action',
      mode: 'custom',
      render: () => ({
        template: this.headerAction.template,
        cleanup: this.acquire('header'),
      }),
    },
  };

  readonly overlays: AngularGridOverlaysOptions = {
    loading: {
      className: 'overlay-layout-host',
      render: () => ({
        template: this.overlay.template,
        cleanup: this.acquire('overlay'),
      }),
    },
  };

  readonly cellShellOverlays: AngularCellShellOverlayRegistry = {
    details: {
      kind: 'cell-shell-overlay',
      render: () => ({
        template: this.shell.template,
        cleanup: this.acquire('shell'),
      }),
    },
  };

  onReady(grid: LightFastGridComponent): void {
    this.liveGrid = grid;
    this.ready.set(true);
    const readyEvents =
      typeof globalThis.__lfgReadyEvents === 'number'
        ? globalThis.__lfgReadyEvents + 1
        : 1;
    Object.assign(globalThis, {
      __lfgGridReady: true,
      __lfgHandle: grid.api,
      __lfgReadyEvents: readyEvents,
      __lfgResources: resources,
    });
  }

  onSelection(event: AngularLightFastGridEvents['selectionChanged']): void {
    this.count.set(event.getSelectedRowIds().length);
  }

  selectTwo(): void {
    this.liveGrid?.api.setSelectedRowIds(['r1', 'r2']);
  }

  selectOne(): void {
    this.liveGrid?.api.setSelectedRowIds(['r3']);
  }

  bumpOverlay(): void {
    this.overlayCount.update((value) => value + 1);
    this.resourcePulse.update((value) => value + 1);
  }

  bumpRow(): void {
    this.rowCount.update((value) => value + 1);
    this.resourcePulse.update((value) => value + 1);
  }

  bumpHeader(): void {
    this.headerCount.update((value) => value + 1);
    this.resourcePulse.update((value) => value + 1);
  }

  bumpShell(): void {
    this.shellCount.update((value) => value + 1);
    this.resourcePulse.update((value) => value + 1);
  }

  bumpResourcePulse(): void {
    this.resourcePulse.update((value) => value + 1);
  }

  toggleMounted(): void {
    const next = !this.mounted();
    this.mounted.set(next);
    if (!next) {
      this.liveGrid = null;
      this.ready.set(false);
      this.loading.set(false);
      Object.assign(globalThis, {
        __lfgGridReady: false,
        __lfgHandle: null,
      });
    }
  }

  sortCustomer(): void {
    this.liveGrid?.api.setSortModel([{ field: 'customer', sort: 'asc' }]);
  }

  onAsyncTransactionsFlushed(): void {
    globalThis.__lfgAsyncFlushOutputs =
      (globalThis.__lfgAsyncFlushOutputs ?? 0) + 1;
  }

  disposeWithPendingWork(): void {
    this.liveGrid?.api.applyTransactionAsync(
      { add: [{ id: 'late', name: 'Late', customer: 'Omega' }] },
      () => {
        globalThis.__lfgLateTransactionCallbacks =
          (globalThis.__lfgLateTransactionCallbacks ?? 0) + 1;
      },
    );
    this.toggleMounted();
    setTimeout(() => {
      globalThis.__lfgPostDisposeCheckpoint = true;
    }, 0);
  }

  private acquire(surface: Surface): () => void {
    resources.acquired[surface] += 1;
    if (surface === 'row' && acceptanceFault === 'skip-row-cleanup') {
      return () => undefined;
    }
    let released = false;
    return () => {
      if (released) {
        throw new Error(`duplicate ${surface} cleanup`);
      }
      released = true;
      resources.cleanups[surface] += 1;
    };
  }
}

declare global {
  // Acceptance-only observability. The installed fixture is not a public API.
  var __lfgReadyEvents: number | undefined;
  var __lfgResources: typeof resources | undefined;
  var __lfgAsyncFlushOutputs: number | undefined;
  var __lfgLateTransactionCallbacks: number | undefined;
  var __lfgPostDisposeCheckpoint: boolean | undefined;
}

export async function bootAcceptanceApp(zoneless: boolean): Promise<void> {
  await bootstrapApplication(AcceptanceApp, {
    providers: [
      zoneless
        ? provideZonelessChangeDetection()
        : provideZoneChangeDetection(),
    ],
  });
}
