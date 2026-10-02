import type { AfterRenderRef, OnChanges, SimpleChanges } from '@angular/core';
import {
  afterNextRender,
  ApplicationRef,
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  EnvironmentInjector,
  ErrorHandler,
  inject,
  Input,
  NgZone,
  output,
} from '@angular/core';
import type { Grid, LightFastGridBeforeCellEditCommitEvent } from '@lightfastgrid/core';

import { createGridEventBridge } from './events/createGridEventBridge';
import { createGridHandle } from './handle/createGridHandle';
import { buildCoreGridOptions } from './inputs/buildCoreGridOptions';
import type { GridInputSnapshot } from './inputs/reconcileGridInputs';
import {
  reconcileGridInputs,
  seedGridInputSnapshot,
} from './inputs/reconcileGridInputs';
import type { INITIAL_ONLY_INPUT_NAMES } from './inputs/warnInitialOnlyChanges';
import { warnInitialOnlyChanges } from './inputs/warnInitialOnlyChanges';
import { teardownGridSession } from './lifecycle/cleanupGridLifecycle';
import { createMountedGrid } from './lifecycle/createMountedGrid';
import { createRendererLeaseOwner } from './renderers/createRendererLeaseOwner';
import { GRID_INPUT_NAMES } from './gridRuntimeContract';
import { resolveHostHeight } from './resolveHostHeight';
import type {
  AngularLightFastGridEvents,
  AngularLightFastGridHandle,
  AngularLightFastGridInputs,
} from './types';

@Component({
  selector: 'light-fast-grid',
  standalone: true,
  exportAs: 'lightFastGrid',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    ngSkipHydration: 'true',
    '[style.display]': '"block"',
    '[style.height]': 'hostHeight',
  },
  template: '',
})
export class LightFastGridComponent implements OnChanges {
  private readonly hostRef = inject(ElementRef<HTMLElement>);
  private readonly ngZone = inject(NgZone);
  private readonly errorHandler = inject(ErrorHandler);
  private readonly destroyRef = inject(DestroyRef);
  private readonly environmentInjector = inject(EnvironmentInjector);
  private readonly applicationRef = inject(ApplicationRef);
  private generation: object = {};
  private sessionActive = false;
  private sessionCleanupClaimed = false;
  private readonly leaseOwner = createRendererLeaseOwner({
    environmentInjector: this.environmentInjector,
    applicationRef: this.applicationRef,
    ngZone: this.ngZone,
    getGeneration: () => this.generation,
    isCurrent: (started) => this.sessionActive && started === this.generation,
  });

  readonly api: AngularLightFastGridHandle = createGridHandle(
    () => (this.isLive() ? this.grid : null),
    (work) => this.ngZone.runOutsideAngular(work),
    this.leaseOwner.mountRenderer,
  );

  @Input() rows?: AngularLightFastGridInputs['rows'];
  @Input() columns?: AngularLightFastGridInputs['columns'];
  @Input() getRowId?: AngularLightFastGridInputs['getRowId'];
  @Input() getParentId?: AngularLightFastGridInputs['getParentId'];
  @Input() mode?: AngularLightFastGridInputs['mode'];
  @Input() rowModelType?: AngularLightFastGridInputs['rowModelType'];
  @Input() defaultColDef?: AngularLightFastGridInputs['defaultColDef'];
  @Input() rowSelection?: AngularLightFastGridInputs['rowSelection'];
  @Input() columnSelection?: AngularLightFastGridInputs['columnSelection'];
  @Input() columnOrder?: AngularLightFastGridInputs['columnOrder'];
  @Input() rowDrag?: AngularLightFastGridInputs['rowDrag'];
  @Input() rowPinning?: AngularLightFastGridInputs['rowPinning'];
  @Input() rowClass?: AngularLightFastGridInputs['rowClass'];
  @Input() getRowClass?: AngularLightFastGridInputs['getRowClass'];
  @Input() rowClassRules?: AngularLightFastGridInputs['rowClassRules'];
  @Input() initialSortModel?: AngularLightFastGridInputs['initialSortModel'];
  @Input() pagination?: AngularLightFastGridInputs['pagination'];
  @Input() paginationPageSize?: AngularLightFastGridInputs['paginationPageSize'];
  @Input()
  paginationPageSizeOptions?: AngularLightFastGridInputs['paginationPageSizeOptions'];
  @Input() theme?: AngularLightFastGridInputs['theme'];
  @Input()
  suppressRowVirtualization?: AngularLightFastGridInputs['suppressRowVirtualization'];
  @Input()
  suppressColumnVirtualization?: AngularLightFastGridInputs['suppressColumnVirtualization'];
  @Input() floatingFilters?: AngularLightFastGridInputs['floatingFilters'];
  @Input()
  columnGroupHeaders?: AngularLightFastGridInputs['columnGroupHeaders'];
  @Input() quickFilter?: AngularLightFastGridInputs['quickFilter'];
  @Input() quickFilterText?: AngularLightFastGridInputs['quickFilterText'];
  @Input() columnMenu?: AngularLightFastGridInputs['columnMenu'];
  @Input() cellMenu?: AngularLightFastGridInputs['cellMenu'];
  @Input()
  asyncTransactionWaitMillis?: AngularLightFastGridInputs['asyncTransactionWaitMillis'];
  @Input() execution?: AngularLightFastGridInputs['execution'];
  @Input() loading?: AngularLightFastGridInputs['loading'];
  @Input() accessibility?: AngularLightFastGridInputs['accessibility'];
  @Input() csvExport?: AngularLightFastGridInputs['csvExport'];
  @Input()
  onBeforeCellEditCommit?: AngularLightFastGridInputs['onBeforeCellEditCommit'];
  @Input() height?: AngularLightFastGridInputs['height'];
  @Input() immutableRows?: AngularLightFastGridInputs['immutableRows'];
  @Input() cellRenderers?: AngularLightFastGridInputs['cellRenderers'];
  @Input() headerRenderers?: AngularLightFastGridInputs['headerRenderers'];
  @Input()
  cellShellOverlays?: AngularLightFastGridInputs['cellShellOverlays'];
  @Input() overlays?: AngularLightFastGridInputs['overlays'];

  readonly gridReady = output<undefined>();
  readonly columnResized =
    output<AngularLightFastGridEvents['columnResized']>();
  readonly sortChanged =
    output<AngularLightFastGridEvents['sortChanged']>();
  readonly filterChanged =
    output<AngularLightFastGridEvents['filterChanged']>();
  readonly selectionChanged =
    output<AngularLightFastGridEvents['selectionChanged']>();
  readonly columnSelectionChanged =
    output<AngularLightFastGridEvents['columnSelectionChanged']>();
  readonly columnOrderChanged =
    output<AngularLightFastGridEvents['columnOrderChanged']>();
  readonly columnPinChanged =
    output<AngularLightFastGridEvents['columnPinChanged']>();
  readonly rowPinChanged =
    output<AngularLightFastGridEvents['rowPinChanged']>();
  readonly columnVisibilityChanged =
    output<AngularLightFastGridEvents['columnVisibilityChanged']>();
  readonly rowOrderChanged =
    output<AngularLightFastGridEvents['rowOrderChanged']>();
  readonly cellValueChanged =
    output<AngularLightFastGridEvents['cellValueChanged']>();
  readonly paginationChanged =
    output<AngularLightFastGridEvents['paginationChanged']>();
  readonly focusedCellChanged =
    output<AngularLightFastGridEvents['focusedCellChanged']>();
  readonly cellShellAction =
    output<AngularLightFastGridEvents['cellShellAction']>();
  readonly rowDataUpdated =
    output<AngularLightFastGridEvents['rowDataUpdated']>();
  readonly quickFilterChanged =
    output<AngularLightFastGridEvents['quickFilterChanged']>();
  readonly quickSearchPendingChanged =
    output<AngularLightFastGridEvents['quickSearchPendingChanged']>();
  readonly asyncTransactionsFlushed =
    output<AngularLightFastGridEvents['asyncTransactionsFlushed']>();
  readonly csvExportProgress =
    output<AngularLightFastGridEvents['csvExportProgress']>();
  readonly csvExportCompleted =
    output<AngularLightFastGridEvents['csvExportCompleted']>();
  readonly csvExportCancelled =
    output<AngularLightFastGridEvents['csvExportCancelled']>();
  readonly csvExportError =
    output<AngularLightFastGridEvents['csvExportError']>();

  private readonly eventBridge = createGridEventBridge(
    {
      gridReady: this.gridReady,
      columnResized: this.columnResized,
      sortChanged: this.sortChanged,
      filterChanged: this.filterChanged,
      selectionChanged: this.selectionChanged,
      columnSelectionChanged: this.columnSelectionChanged,
      columnOrderChanged: this.columnOrderChanged,
      columnPinChanged: this.columnPinChanged,
      rowPinChanged: this.rowPinChanged,
      columnVisibilityChanged: this.columnVisibilityChanged,
      rowOrderChanged: this.rowOrderChanged,
      cellValueChanged: this.cellValueChanged,
      paginationChanged: this.paginationChanged,
      focusedCellChanged: this.focusedCellChanged,
      cellShellAction: this.cellShellAction,
      rowDataUpdated: this.rowDataUpdated,
      quickFilterChanged: this.quickFilterChanged,
      quickSearchPendingChanged: this.quickSearchPendingChanged,
      asyncTransactionsFlushed: this.asyncTransactionsFlushed,
      csvExportProgress: this.csvExportProgress,
      csvExportCompleted: this.csvExportCompleted,
      csvExportCancelled: this.csvExportCancelled,
      csvExportError: this.csvExportError,
    },
    () => {
      this.markHandleReady();
    },
    () => this.isLive(),
    (work) => {
      this.ngZone.run(work);
    },
  );

  private readonly pendingMount: AfterRenderRef = afterNextRender({
    mixedReadWrite: () => {
      this.mountClientGrid();
    },
  });

  private ready = false;
  private grid: Grid | null = null;
  private unsubscribe: (() => void) | undefined;
  private snapshot: GridInputSnapshot | null = null;
  private commitScheduled = false;
  private successorQueued = false;
  private reconciling = false;
  private readonly warnedInitialOnly = new Set<
    (typeof INITIAL_ONLY_INPUT_NAMES)[number]
  >();

  constructor() {
    this.destroyRef.onDestroy(() => {
      this.dispose();
    });
  }

  ngOnChanges(_changes: SimpleChanges): void {
    if (!this.isLive()) {
      return;
    }
    this.scheduleCommit();
  }

  protected get hostHeight(): string {
    return resolveHostHeight(this.height);
  }

  private isLive(): boolean {
    return this.sessionActive && this.ready && this.grid !== null;
  }

  private markHandleReady(): void {
    if (!this.sessionActive || this.grid === null) {
      return;
    }
    this.ready = true;
  }

  private readBoundInputs(): AngularLightFastGridInputs {
    const inputs = {} as Record<keyof AngularLightFastGridInputs, unknown>;
    for (const name of GRID_INPUT_NAMES) {
      inputs[name] = this[name];
    }
    return inputs as AngularLightFastGridInputs;
  }

  private invokeBeforeCellEditCommit(
    event: LightFastGridBeforeCellEditCommitEvent,
  ): void {
    const hook = this.onBeforeCellEditCommit;
    if (hook === undefined) {
      return;
    }
    this.ngZone.run(() => {
      hook(event);
    });
  }

  private mountClientGrid(): void {
    if (this.sessionActive) {
      return;
    }
    this.ngZone.runOutsideAngular(() => {
      this.sessionActive = true;
      this.sessionCleanupClaimed = false;
      this.ready = false;
      const inputs = this.readBoundInputs();
      this.snapshot = seedGridInputSnapshot(inputs);
      this.warnedInitialOnly.clear();
      const hook =
        inputs.onBeforeCellEditCommit === undefined
          ? undefined
          : (event: LightFastGridBeforeCellEditCommitEvent) => {
              this.invokeBeforeCellEditCommit(event);
            };
      try {
        createMountedGrid(
          this.hostRef.nativeElement,
          buildCoreGridOptions(inputs, hook, this.leaseOwner.mountRenderer),
          () => this.eventBridge,
          (instance) => {
            this.grid = instance;
          },
          (unsubscribe) => {
            this.unsubscribe = unsubscribe;
          },
          () => {
            this.invalidateGeneration();
          },
          () => this.leaseOwner.drainLeases(),
          () => this.claimSessionCleanup(),
        );
      } catch (error) {
        this.invalidateGeneration();
        throw error;
      }
    });
  }

  private scheduleCommit(): void {
    if (this.reconciling) {
      this.successorQueued = true;
      return;
    }
    if (this.commitScheduled) {
      return;
    }
    this.commitScheduled = true;
    this.ngZone.runOutsideAngular(() => {
      queueMicrotask(() => {
        this.flushCommit();
      });
    });
  }

  private flushCommit(): void {
    this.commitScheduled = false;
    if (!this.isLive() || this.grid === null || this.snapshot === null) {
      return;
    }
    this.reconciling = true;
    this.successorQueued = false;
    try {
      const inputs = this.readBoundInputs();
      warnInitialOnlyChanges(this.snapshot, inputs, this.warnedInitialOnly);
      reconcileGridInputs(
        this.grid,
        inputs,
        this.snapshot,
        () => this.isLive(),
        (event) => {
          this.invokeBeforeCellEditCommit(event);
        },
        this.leaseOwner.mountRenderer,
      );
    } catch (error) {
      this.errorHandler.handleError(error);
    } finally {
      this.reconciling = false;
      // Reentrant ngOnChanges during setters can queue one successor batch.
      // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition -- callback CFA
      if (this.successorQueued && this.isLive()) {
        this.scheduleCommit();
      }
    }
  }

  private claimSessionCleanup(): boolean {
    if (this.sessionCleanupClaimed) {
      return false;
    }
    this.sessionCleanupClaimed = true;
    return true;
  }

  private invalidateGeneration(): void {
    this.generation = {};
    this.sessionActive = false;
    this.ready = false;
    this.grid = null;
    this.unsubscribe = undefined;
    this.snapshot = null;
    this.warnedInitialOnly.clear();
    this.commitScheduled = false;
    this.successorQueued = false;
    this.reconciling = false;
  }

  private dispose(): void {
    const mounted = this.grid;
    const mountedUnsubscribe = this.unsubscribe;
    this.invalidateGeneration();
    teardownGridSession(
      () => {
        this.pendingMount.destroy();
      },
      mounted,
      mountedUnsubscribe,
      this.claimSessionCleanup(),
      () => this.leaseOwner.drainLeases(),
    );
  }
}
