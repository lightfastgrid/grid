import type { OnChanges, OnDestroy, OnInit, SimpleChanges } from '@angular/core';
import {
  ApplicationRef,
  ChangeDetectionStrategy,
  Component,
  EnvironmentInjector,
  inject,
  Input,
  output,
  ViewChild,
} from '@angular/core';
import {
  type AngularCellRendererRegistry,
  type AngularGridOverlaysOptions,
  type AngularLightFastGridEvents,
  type AngularLightFastGridHandle,
  LightFastGridComponent,
  LightFastGridOverlayDirective,
  LightFastGridRowActionDirective,
} from '@lightfastgrid/angular';
import type {
  CellMenuOptions,
  GridThemeOptions,
  LightFastGridBeforeCellEditCommitEvent,
  LightFastGridColumnInput,
  RowSelectionOptions,
} from '@lightfastgrid/core';

import { logEvent } from '../event-log/eventLogStore.ts';

import {
  gridDemoColumnMenu,
  gridDemoColumnOrder,
  gridDemoColumnSelection,
  gridDemoDefaultColDef,
  gridDemoExecution,
  gridDemoFloatingFilters,
  gridDemoGetRowId,
  gridDemoRowDrag,
} from './config/index.ts';
import { createGridDemoCellMenu } from './custom-content/createCellMenu.ts';
import { duplicateRow, type RowDialogState } from './custom-content/rowRecords.ts';
import type { GridDatasetSnapshot } from './data-loading/GridDatasetController.ts';
import { GridDemoEventHandlers } from './GridDemoEventHandlers.ts';

@Component({
  selector: 'lfg-grid-demo-surface',
  standalone: true,
  imports: [LightFastGridComponent, LightFastGridOverlayDirective, LightFastGridRowActionDirective],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ng-template lfgOverlay #loadingOverlay="lfgOverlay">
      <div class="grid-loading-skeleton" data-testid="loading-skeleton">
        <div class="grid-loading-skeleton-table">
          <div class="grid-loading-skeleton-row grid-loading-skeleton-group-row">
            @for (span of headerGroups; track $index) {
              <div class="grid-loading-skeleton-group" [style.flex]="span">
                <span class="grid-loading-skeleton-bar grid-loading-skeleton-bar-wide"></span>
              </div>
            }
          </div>
          <div class="grid-loading-skeleton-row grid-loading-skeleton-header-row">
            @for (_ of skeletonColumns; track $index) {
              <div class="grid-loading-skeleton-cell">
                <span class="grid-loading-skeleton-bar"></span>
              </div>
            }
          </div>
          @for (_ of skeletonRows; track $index) {
            <div class="grid-loading-skeleton-row grid-loading-skeleton-body-row">
              @for (_ of skeletonColumns; track $index) {
                <div class="grid-loading-skeleton-cell">
                  <span
                    class="grid-loading-skeleton-bar"
                    [class.grid-loading-skeleton-bar-wide]="$index === 0"
                  ></span>
                </div>
              }
            </div>
          }
        </div>
        <div class="grid-loading-skeleton-footer">
          <span class="grid-loading-skeleton-bar grid-loading-skeleton-bar-wide"></span>
          <div class="grid-loading-skeleton-footer-pages">
            @for (_ of footerPages; track $index) {
              <span class="grid-loading-skeleton-page"></span>
            }
          </div>
          <span class="grid-loading-skeleton-bar"></span>
        </div>
      </div>
    </ng-template>

    <ng-template lfgOverlay #errorOverlay="lfgOverlay">
      <div class="grid-demo-error-overlay-body" data-testid="dataset-error">
        <p class="grid-demo-error-overlay-title">Failed to load dataset</p>
        <p class="grid-demo-error-overlay-message">{{ snapshot.error }}</p>
      </div>
    </ng-template>

    <ng-template lfgRowAction #customRowAction="lfgRowAction" let-ctx>
      <div class="custom-row-dropdown">
        <header class="custom-row-dropdown-header">
          <div>
            <p class="custom-row-dropdown-kicker">Per-cell dropdown</p>
            <h3>{{ rowText(ctx.row, 'name') }}</h3>
            <div class="custom-row-dropdown-subtitle">
              <span class="custom-row-dropdown-chip">{{ rowText(ctx.row, 'status') }}</span>
              <span class="custom-row-dropdown-muted">{{ rowText(ctx.row, 'country') }}</span>
            </div>
          </div>
          <button type="button" class="custom-row-dropdown-icon-btn" aria-label="Close" (click)="ctx.close()">×</button>
        </header>
        <section class="custom-row-dropdown-links" aria-label="Row links">
          <p class="custom-row-dropdown-section-label">Links</p>
          <ul>
            <li>@if (hasEmail(ctx.row)) { <a [href]="'mailto:' + rowText(ctx.row, 'email')" (click)="logCustomLink(ctx.rowId, ctx.rowIndex, 'mailto', rowText(ctx.row, 'email'))">Email {{ rowText(ctx.row, 'name') }}</a> } @else { <span class="custom-row-dropdown-link-disabled">No email</span> }</li>
            <li><a [href]="profileHref(ctx.rowId)" (click)="onCustomProfile($event, ctx)">View profile</a></li>
            <li><a href="https://github.com/lightfastai/lightfastgrid" target="_blank" rel="noreferrer" (click)="logCustomLink(ctx.rowId, ctx.rowIndex, 'docs')">Grid docs ↗</a></li>
          </ul>
        </section>
        <dl class="custom-row-dropdown-meta">
          <div><dt>Row id</dt><dd>{{ ctx.rowId }}</dd></div>
          <div><dt>Index</dt><dd>{{ ctx.rowIndex }}</dd></div>
          <div class="custom-row-dropdown-meta-span"><dt>Email</dt><dd>{{ rowText(ctx.row, 'email') }}</dd></div>
        </dl>
        <footer class="custom-row-dropdown-footer">
          <button type="button" (click)="copyRowId(ctx.rowId, ctx.rowIndex)">Copy id</button>
          <button type="button" class="custom-row-dropdown-primary" (click)="openCustomView(ctx)">View row</button>
        </footer>
      </div>
    </ng-template>

    @if (overlays && cellRenderers) {
      <light-fast-grid
        #grid="lightFastGrid"
        data-testid="grid"
        height="100%"
        [theme]="theme"
        [rows]="snapshot.rows"
        [columns]="columns"
        [columnGroupHeaders]="groupedHeadersEnabled"
        [getRowId]="getRowId"
        [loading]="snapshot.loading"
        [pagination]="paginationEnabled"
        [paginationPageSize]="1000"
        [paginationPageSizeOptions]="paginationPageSizeOptions"
        [rowSelection]="rowSelection"
        [columnSelection]="columnSelection"
        [defaultColDef]="defaultColDef"
        [execution]="execution"
        [columnMenu]="columnMenu"
        [floatingFilters]="floatingFiltersEnabled ? floatingFilters : false"
        [columnOrder]="columnOrder"
        [rowDrag]="rowDrag"
        [overlays]="overlays"
        [cellRenderers]="cellRenderers"
        [cellMenu]="cellMenu"
        [asyncTransactionWaitMillis]="50"
        [onBeforeCellEditCommit]="beforeCellEditCommit"
        (gridReady)="onGridReady(grid.api)"
        (columnResized)="events.columnResized($event)"
        (sortChanged)="onSortChanged($event)"
        (filterChanged)="onFilterChanged($event)"
        (selectionChanged)="onSelectionChanged($event)"
        (columnSelectionChanged)="onColumnSelectionChanged($event)"
        (columnOrderChanged)="events.columnOrderChanged($event)"
        (columnPinChanged)="onColumnPinChanged($event)"
        (rowPinChanged)="events.rowPinChanged($event)"
        (columnVisibilityChanged)="onColumnVisibilityChanged($event)"
        (rowOrderChanged)="events.rowOrderChanged($event)"
        (cellValueChanged)="events.cellValueChanged($event)"
        (paginationChanged)="events.paginationChanged($event)"
        (focusedCellChanged)="events.focusedCellChanged($event)"
        (cellShellAction)="events.cellShellAction($event)"
        (rowDataUpdated)="events.rowDataUpdated($event)"
        (quickFilterChanged)="events.quickFilterChanged($event)"
        (quickSearchPendingChanged)="events.quickSearchPendingChanged($event)"
        (asyncTransactionsFlushed)="events.asyncTransactionsFlushed($event)"
        (csvExportProgress)="events.csvExportProgress($event)"
        (csvExportCompleted)="events.csvExportCompleted($event)"
        (csvExportCancelled)="events.csvExportCancelled($event)"
        (csvExportError)="events.csvExportError($event)"
      />
    }
  `,
})
export class GridDemoSurfaceComponent implements OnChanges, OnInit, OnDestroy {
  @Input({ required: true }) snapshot!: GridDatasetSnapshot;
  @Input({ required: true }) columns!: LightFastGridColumnInput[];
  @Input({ required: true }) theme!: GridThemeOptions;
  @Input({ required: true }) rowSelection!: RowSelectionOptions;
  @Input() groupedHeadersEnabled = false;
  @Input() floatingFiltersEnabled = true;
  @Input() paginationEnabled = true;

  @ViewChild('loadingOverlay', { static: true })
  private loadingOverlay!: LightFastGridOverlayDirective;
  @ViewChild('errorOverlay', { static: true })
  private errorOverlay!: LightFastGridOverlayDirective;
  @ViewChild('customRowAction', { static: true })
  private customRowAction!: LightFastGridRowActionDirective;

  private readonly application = inject(ApplicationRef);
  private readonly environmentInjector = inject(EnvironmentInjector);

  readonly ready = output<AngularLightFastGridHandle>();
  readonly stateChanged = output<void>();
  readonly selectedRowCountChanged = output<number>();
  readonly selectedColumnCountChanged = output<number>();
  readonly filterCountChanged = output<number>();
  readonly sortCountChanged = output<number>();
  readonly openDialog = output<RowDialogState>();
  readonly events = new GridDemoEventHandlers();
  readonly headerGroups = [3, 2, 3, 1];
  readonly skeletonColumns = Array.from({ length: 9 });
  readonly skeletonRows = Array.from({ length: 20 });
  readonly footerPages = Array.from({ length: 4 });
  readonly paginationPageSizeOptions = [25, 50, 100, 250, 500, 1000];
  readonly getRowId = gridDemoGetRowId;
  readonly columnSelection = gridDemoColumnSelection;
  readonly defaultColDef = gridDemoDefaultColDef;
  readonly execution = gridDemoExecution;
  readonly columnMenu = gridDemoColumnMenu;
  readonly floatingFilters = gridDemoFloatingFilters;
  readonly columnOrder = gridDemoColumnOrder;
  readonly rowDrag = gridDemoRowDrag;
  readonly cellMenu: CellMenuOptions = createGridDemoCellMenu(this.application, this.environmentInjector, () => !this.disposed);
  readonly beforeCellEditCommit = (event: LightFastGridBeforeCellEditCommitEvent): void => {
    this.events.beforeCellEditCommit(event);
  };
  overlays: AngularGridOverlaysOptions | null = null;
  cellRenderers: AngularCellRendererRegistry | null = null;
  private liveHandle: AngularLightFastGridHandle | null = null;
  private disposed = false;
  private initialized = false;
  private renderedError: string | null = null;

  ngOnInit(): void {
    this.initialized = true;
    this.updateOverlays();
    this.cellRenderers = {
      rowActions: {
        kind: 'actions',
        getActions: () => [
          { id: 'view', label: 'View' }, { id: 'edit', label: 'Edit' },
          { id: 'duplicate', label: 'Duplicate' }, { id: 'open-tab', label: 'Open in a new tab' },
          { id: 'delete', label: 'Delete', className: 'danger-item' },
        ],
        onAction: (context) => {
          if (this.disposed) return;
          logEvent({ source: 'row-action', summary: `${context.action.label} · ${context.rowId}`, payload: { actionId: context.actionId, rowId: context.rowId, rowIndex: context.rowIndex, field: context.column.field } });
          this.runRowAction(context.actionId, context.row, context.rowId);
          context.close();
        },
      },
      customRowDropdown: {
        kind: 'actions',
        mode: 'custom',
        render: () => ({ template: this.customRowAction.template }),
      },
    };
  }

  ngOnChanges(_changes: SimpleChanges): void {
    if (this.initialized && this.renderedError !== this.snapshot.error) {
      this.updateOverlays();
    }
  }

  ngOnDestroy(): void {
    this.disposed = true;
    this.liveHandle = null;
    this.events.dispose();
  }

  onGridReady(handle: AngularLightFastGridHandle): void {
    this.liveHandle = handle;
    this.events.gridReady();
    this.ready.emit(handle);
  }

  rowText(row: Record<string, unknown>, key: string): string {
    return typeof row[key] === 'string' ? row[key] as string : '—';
  }
  hasEmail(row: Record<string, unknown>): boolean { return this.rowText(row, 'email').includes('@'); }
  profileHref(rowId: string): string { return `#/demo/people/${encodeURIComponent(rowId)}`; }
  logCustomLink(rowId: string, rowIndex: number, kind: 'mailto' | 'docs', email?: string): void {
    logEvent({ source: 'custom-dropdown', summary: kind === 'mailto' ? `mailto · ${email}` : 'External docs link', payload: { rowId, rowIndex, ...(email ? { email } : {}) } });
  }
  onCustomProfile(event: MouseEvent, context: { row: Record<string, unknown>; rowId: string; rowIndex: number; close: () => void }): void {
    event.preventDefault();
    const name = this.rowText(context.row, 'name');
    const href = this.profileHref(context.rowId);
    logEvent({ source: 'custom-dropdown', summary: `Open profile link · ${name}`, payload: { rowId: context.rowId, rowIndex: context.rowIndex, href } });
    context.close();
  }
  copyRowId(rowId: string, rowIndex: number): void {
    void navigator.clipboard.writeText(rowId).catch((error: unknown) => {
      logEvent({ source: 'custom-dropdown', summary: 'Clipboard error', payload: String(error) });
    });
    logEvent({ source: 'custom-dropdown', summary: `Copied row id · ${rowId}`, payload: { rowId, rowIndex } });
  }
  openCustomView(context: { row: Record<string, unknown>; rowId: string; rowIndex: number; close: () => void }): void {
    logEvent({ source: 'custom-dropdown', summary: `View from custom panel · ${this.rowText(context.row, 'name')}`, payload: { rowId: context.rowId, rowIndex: context.rowIndex, name: this.rowText(context.row, 'name') } });
    this.openDialog.emit({ mode: 'view', row: context.row, rowId: context.rowId });
    context.close();
  }
  private runRowAction(actionId: string, row: Record<string, unknown>, rowId: string): void {
    if (actionId === 'view' || actionId === 'edit') {
      this.openDialog.emit({ mode: actionId, row, rowId });
      return;
    }
    const grid = this.liveHandle;
    if (!grid) return;
    if (actionId === 'duplicate') {
      const result = grid.applyTransaction({ add: [duplicateRow(row, rowId)], addAfterId: rowId });
      this.logTransaction('duplicate', result);
    } else if (actionId === 'delete') {
      const name = this.rowText(row, 'name');
      if (!window.confirm(`Delete row “${name === '—' ? rowId : name}”?`)) return;
      const result = grid.applyTransaction({ removeIds: [rowId] });
      this.logTransaction('delete', result);
    } else if (actionId === 'open-tab') {
      const url = new URL(window.location.href);
      url.hash = `row=${encodeURIComponent(rowId)}`;
      window.open(url.toString(), '_blank', 'noopener,noreferrer');
    }
  }
  private logTransaction(action: 'duplicate' | 'delete', result: ReturnType<AngularLightFastGridHandle['applyTransaction']>): void {
    logEvent({ source: 'transaction', summary: `${action} · +${result.addCount} ~${result.updateCount} −${result.removeCount}`, payload: { action, addCount: result.addCount, updateCount: result.updateCount, removeCount: result.removeCount, skippedCount: result.skippedCount } });
  }

  onSortChanged(event: AngularLightFastGridEvents['sortChanged']): void {
    this.events.sortChanged(event);
    this.sortCountChanged.emit(event.sortModel.length);
    this.stateChanged.emit();
  }

  onFilterChanged(event: AngularLightFastGridEvents['filterChanged']): void {
    this.events.filterChanged(event);
    this.filterCountChanged.emit(event.activeFilterCount);
    this.stateChanged.emit();
  }

  onSelectionChanged(event: AngularLightFastGridEvents['selectionChanged']): void {
    this.events.selectionChanged(event);
    this.selectedRowCountChanged.emit(event.selectedCount);
    this.stateChanged.emit();
  }

  onColumnSelectionChanged(event: AngularLightFastGridEvents['columnSelectionChanged']): void {
    this.events.columnSelectionChanged(event);
    this.selectedColumnCountChanged.emit(event.selectedColumnIds.length);
    this.stateChanged.emit();
  }

  onColumnPinChanged(event: AngularLightFastGridEvents['columnPinChanged']): void {
    this.events.columnPinChanged(event);
    this.stateChanged.emit();
  }

  onColumnVisibilityChanged(event: AngularLightFastGridEvents['columnVisibilityChanged']): void {
    this.events.columnVisibilityChanged(event);
    this.stateChanged.emit();
  }

  private updateOverlays(): void {
    this.renderedError = this.snapshot.error;
    this.overlays = {
      loading: {
        text: 'Loading data…',
        className: 'grid-demo-loading-skeleton',
        render: () => ({ template: this.loadingOverlay.template }),
      },
      noRows: this.snapshot.error
        ? {
            text: this.snapshot.error,
            className: 'grid-demo-error-overlay',
            render: () => ({ template: this.errorOverlay.template }),
          }
        : { text: 'No rows to show.' },
    };
  }
}
