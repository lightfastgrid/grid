import { Component, ViewChild } from '@angular/core';
import {
  type AngularCellRendererRegistry,
  type AngularCellShellOverlayRegistry,
  type AngularGridOverlaysOptions,
  type AngularHeaderRendererRegistry,
  type AngularLightFastGridEvents,
  type AngularLightFastGridInputs,
  LightFastGridCellShellOverlayDirective,
  LightFastGridComponent,
  LightFastGridHeaderActionDirective,
  LightFastGridOverlayDirective,
  LightFastGridRowActionDirective,
} from '@lightfastgrid/angular';
import type {
  LightFastGridSelectionChangedEvent,
  RowData,
} from '@lightfastgrid/core';

@Component({
  selector: 'positive-authoring',
  standalone: true,
  imports: [
    LightFastGridComponent,
    LightFastGridRowActionDirective,
    LightFastGridHeaderActionDirective,
    LightFastGridOverlayDirective,
    LightFastGridCellShellOverlayDirective,
  ],
  template: `
    <light-fast-grid
      #grid="lightFastGrid"
      [rows]="rows"
      [columns]="columns"
      [getRowId]="getRowId"
      [getParentId]="getParentId"
      [mode]="mode"
      [rowModelType]="rowModelType"
      [defaultColDef]="defaultColDef"
      [rowSelection]="rowSelection"
      [columnSelection]="columnSelection"
      [columnOrder]="columnOrder"
      [rowDrag]="rowDrag"
      [rowPinning]="rowPinning"
      [rowClass]="rowClass"
      [getRowClass]="getRowClass"
      [rowClassRules]="rowClassRules"
      [initialSortModel]="initialSortModel"
      [pagination]="pagination"
      [paginationPageSize]="paginationPageSize"
      [paginationPageSizeOptions]="paginationPageSizeOptions"
      [theme]="theme"
      [suppressRowVirtualization]="suppressRowVirtualization"
      [suppressColumnVirtualization]="suppressColumnVirtualization"
      [floatingFilters]="floatingFilters"
      [columnGroupHeaders]="columnGroupHeaders"
      [quickFilter]="quickFilter"
      [quickFilterText]="quickFilterText"
      [columnMenu]="columnMenu"
      [cellMenu]="cellMenu"
      [asyncTransactionWaitMillis]="asyncTransactionWaitMillis"
      [execution]="execution"
      [loading]="loading"
      [accessibility]="accessibility"
      [csvExport]="csvExport"
      [onBeforeCellEditCommit]="onBeforeCellEditCommit"
      [height]="height"
      [immutableRows]="immutableRows"
      [cellRenderers]="cellRenderers"
      [headerRenderers]="headerRenderers"
      [cellShellOverlays]="cellShellOverlays"
      [overlays]="overlays"
      (gridReady)="onReady()"
      (columnResized)="onColumnResized($event)"
      (sortChanged)="onSortChanged($event)"
      (filterChanged)="onFilterChanged($event)"
      (selectionChanged)="onSelection($event)"
      (columnSelectionChanged)="onColumnSelectionChanged($event)"
      (columnOrderChanged)="onColumnOrderChanged($event)"
      (columnPinChanged)="onColumnPinChanged($event)"
      (rowPinChanged)="onRowPinChanged($event)"
      (columnVisibilityChanged)="onColumnVisibilityChanged($event)"
      (rowOrderChanged)="onRowOrderChanged($event)"
      (cellValueChanged)="onCellValueChanged($event)"
      (paginationChanged)="onPaginationChanged($event)"
      (focusedCellChanged)="onFocusedCellChanged($event)"
      (cellShellAction)="onCellShellAction($event)"
      (rowDataUpdated)="onRowDataUpdated($event)"
      (quickFilterChanged)="onQuickFilterChanged($event)"
      (quickSearchPendingChanged)="onQuickSearchPendingChanged($event)"
      (asyncTransactionsFlushed)="onAsyncTransactionsFlushed($event)"
      (csvExportProgress)="onCsvExportProgress($event)"
      (csvExportCompleted)="onCsvExportCompleted($event)"
      (csvExportCancelled)="onCsvExportCancelled($event)"
      (csvExportError)="onCsvExportError($event)"
    />
    <ng-template lfgRowAction #rowAction="lfgRowAction" let-ctx>
      <button type="button" (click)="ctx.close()">{{ ctx.rowId }}</button>
    </ng-template>
    <ng-template lfgHeaderAction #headerAction="lfgHeaderAction" let-ctx>
      <span>{{ ctx.field }}</span>
    </ng-template>
    <ng-template lfgOverlay #overlay="lfgOverlay" let-ctx>
      <span>{{ ctx.kind }}</span>
    </ng-template>
    <ng-template
      lfgCellShellOverlay
      #cellShell="lfgCellShellOverlay"
      let-ctx
    >
      <span>{{ ctx.overlayKey }}</span>
    </ng-template>
  `,
})
export class PositiveAuthoringComponent {
  @ViewChild(LightFastGridComponent, { static: true })
  grid!: LightFastGridComponent;
  @ViewChild('rowAction', { static: true })
  rowAction!: LightFastGridRowActionDirective;
  @ViewChild('headerAction', { static: true })
  headerAction!: LightFastGridHeaderActionDirective;
  @ViewChild('overlay', { static: true })
  overlay!: LightFastGridOverlayDirective;
  @ViewChild('cellShell', { static: true })
  cellShell!: LightFastGridCellShellOverlayDirective;

  readonly rows: RowData[] = [{ id: '1' }];
  readonly columns: AngularLightFastGridInputs['columns'] = [{ field: 'id' }];
  readonly getRowId: AngularLightFastGridInputs['getRowId'] = (row) => row.id;
  readonly getParentId: AngularLightFastGridInputs['getParentId'] = () => null;
  readonly mode: AngularLightFastGridInputs['mode'] = 'flat';
  readonly rowModelType: AngularLightFastGridInputs['rowModelType'] = 'client';
  readonly defaultColDef: AngularLightFastGridInputs['defaultColDef'] = {};
  readonly rowSelection: AngularLightFastGridInputs['rowSelection'] = 'multiple';
  readonly columnSelection: AngularLightFastGridInputs['columnSelection'] = true;
  readonly columnOrder: AngularLightFastGridInputs['columnOrder'] = true;
  readonly rowDrag: AngularLightFastGridInputs['rowDrag'] = true;
  readonly rowPinning: AngularLightFastGridInputs['rowPinning'] = { top: [] };
  readonly rowClass = 'row';
  readonly getRowClass: AngularLightFastGridInputs['getRowClass'] = () => '';
  readonly rowClassRules: AngularLightFastGridInputs['rowClassRules'] = {};
  readonly initialSortModel: AngularLightFastGridInputs['initialSortModel'] = [];
  readonly pagination = true;
  readonly paginationPageSize = 25;
  readonly paginationPageSizeOptions = [25, 50];
  readonly theme: AngularLightFastGridInputs['theme'] = 'light';
  readonly suppressRowVirtualization = true;
  readonly suppressColumnVirtualization = true;
  readonly floatingFilters = true;
  readonly columnGroupHeaders = true;
  readonly quickFilter = true;
  readonly quickFilterText = 'q';
  readonly columnMenu: AngularLightFastGridInputs['columnMenu'] = {};
  readonly cellMenu: AngularLightFastGridInputs['cellMenu'] = {};
  readonly asyncTransactionWaitMillis = 50;
  readonly execution: AngularLightFastGridInputs['execution'] = {};
  readonly loading = true;
  readonly accessibility: AngularLightFastGridInputs['accessibility'] = {};
  readonly csvExport: AngularLightFastGridInputs['csvExport'] = true;
  readonly onBeforeCellEditCommit: AngularLightFastGridInputs['onBeforeCellEditCommit'] =
    () => undefined;
  readonly height: AngularLightFastGridInputs['height'] = 420;
  readonly immutableRows = true;

  readonly cellRenderers: AngularCellRendererRegistry = {
    edit: {
      kind: 'actions',
      mode: 'custom',
      render: () => ({ template: this.rowAction.template }),
    },
  };
  readonly headerRenderers: AngularHeaderRendererRegistry = {
    gear: {
      kind: 'header-action',
      mode: 'custom',
      render: () => ({ template: this.headerAction.template }),
    },
  };
  readonly cellShellOverlays: AngularCellShellOverlayRegistry = {
    note: {
      kind: 'cell-shell-overlay',
      render: () => ({ template: this.cellShell.template }),
    },
  };
  readonly overlays: AngularGridOverlaysOptions = {
    loading: {
      render: () => ({ template: this.overlay.template }),
    },
  };

  onReady(): void {
    this.grid.api.clearSelection();
  }

  onColumnResized(event: AngularLightFastGridEvents['columnResized']): void {
    void event;
  }
  onSortChanged(event: AngularLightFastGridEvents['sortChanged']): void {
    void event;
  }
  onFilterChanged(event: AngularLightFastGridEvents['filterChanged']): void {
    void event;
  }
  onSelection(event: AngularLightFastGridEvents['selectionChanged']): void {
    const typed: LightFastGridSelectionChangedEvent = event;
    void typed.selectedRowIds;
  }
  onColumnSelectionChanged(
    event: AngularLightFastGridEvents['columnSelectionChanged'],
  ): void {
    void event;
  }
  onColumnOrderChanged(
    event: AngularLightFastGridEvents['columnOrderChanged'],
  ): void {
    void event;
  }
  onColumnPinChanged(
    event: AngularLightFastGridEvents['columnPinChanged'],
  ): void {
    void event;
  }
  onRowPinChanged(event: AngularLightFastGridEvents['rowPinChanged']): void {
    void event;
  }
  onColumnVisibilityChanged(
    event: AngularLightFastGridEvents['columnVisibilityChanged'],
  ): void {
    void event;
  }
  onRowOrderChanged(event: AngularLightFastGridEvents['rowOrderChanged']): void {
    void event;
  }
  onCellValueChanged(
    event: AngularLightFastGridEvents['cellValueChanged'],
  ): void {
    void event;
  }
  onPaginationChanged(
    event: AngularLightFastGridEvents['paginationChanged'],
  ): void {
    void event;
  }
  onFocusedCellChanged(
    event: AngularLightFastGridEvents['focusedCellChanged'],
  ): void {
    void event;
  }
  onCellShellAction(event: AngularLightFastGridEvents['cellShellAction']): void {
    void event;
  }
  onRowDataUpdated(event: AngularLightFastGridEvents['rowDataUpdated']): void {
    void event;
  }
  onQuickFilterChanged(
    event: AngularLightFastGridEvents['quickFilterChanged'],
  ): void {
    void event;
  }
  onQuickSearchPendingChanged(
    event: AngularLightFastGridEvents['quickSearchPendingChanged'],
  ): void {
    void event;
  }
  onAsyncTransactionsFlushed(
    event: AngularLightFastGridEvents['asyncTransactionsFlushed'],
  ): void {
    void event;
  }
  onCsvExportProgress(
    event: AngularLightFastGridEvents['csvExportProgress'],
  ): void {
    void event;
  }
  onCsvExportCompleted(
    event: AngularLightFastGridEvents['csvExportCompleted'],
  ): void {
    void event;
  }
  onCsvExportCancelled(
    event: AngularLightFastGridEvents['csvExportCancelled'],
  ): void {
    void event;
  }
  onCsvExportError(event: AngularLightFastGridEvents['csvExportError']): void {
    void event;
  }
}
