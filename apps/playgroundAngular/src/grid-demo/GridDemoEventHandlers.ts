import type { AngularLightFastGridEvents } from '@lightfastgrid/angular';
import type { LightFastGridBeforeCellEditCommitEvent } from '@lightfastgrid/core';

import { createAsyncTransactionEventLogCoalescer } from './grid-events/asyncTransactionEventLogCoalescer.ts';
import { logGridDemoEvent } from './grid-events/logGridDemoEvent.ts';
import { snapshotSelectionChangedPayload } from './grid-events/snapshotSelectionChangedPayload.ts';

function sortSummary(
  sortModel: ReadonlyArray<{ field: string; sort: string }>,
): string {
  if (sortModel.length === 0) return 'cleared';
  return sortModel.map((item) => `${item.field}:${item.sort}`).join(', ');
}

/** Stable, generation-scoped callbacks for the complete Angular output inventory. */
export class GridDemoEventHandlers {
  private readonly asyncTransactionLog =
    createAsyncTransactionEventLogCoalescer();
  private disposed = false;

  dispose(): void {
    this.disposed = true;
  }

  gridReady(): void {
    this.log('grid', 'Ready');
  }

  sortChanged(event: AngularLightFastGridEvents['sortChanged']): void {
    this.log('sort', sortSummary(event.sortModel), event.sortModel);
  }

  filterChanged(event: AngularLightFastGridEvents['filterChanged']): void {
    this.log(
      'filter',
      `${event.activeFilterCount} active · ${event.source}`,
      event.filterModel,
    );
  }

  selectionChanged(event: AngularLightFastGridEvents['selectionChanged']): void {
    this.log(
      'selection',
      `${event.changeKind} · ${event.selectedCount} selected · ${event.source}`,
      snapshotSelectionChangedPayload(event),
    );
  }

  columnSelectionChanged(
    event: AngularLightFastGridEvents['columnSelectionChanged'],
  ): void {
    this.log(
      'column-selection',
      `${event.selectedColumnIds.length} selected · ${event.source}`,
      {
        selectedColumnIds: [...event.selectedColumnIds],
        changedColumnIds: [...event.changedColumnIds],
      },
    );
  }

  rowOrderChanged(event: AngularLightFastGridEvents['rowOrderChanged']): void {
    this.log(
      'row-order',
      `${event.rowIds.length} row(s) · ${event.fromIndex}→${event.toIndex} · ${event.source}`,
      {
        rowId: event.rowId,
        rowIds: [...event.rowIds],
        movedCount: event.rowIds.length,
        row: event.row,
        rows: event.rows,
        fromIndex: event.fromIndex,
        fromIndices: [...event.fromIndices],
        toIndex: event.toIndex,
        source: event.source,
      },
    );
  }

  columnOrderChanged(
    event: AngularLightFastGridEvents['columnOrderChanged'],
  ): void {
    this.log('column-order', `${event.movedColumnId} · ${event.source}`, event);
  }

  cellShellAction(event: AngularLightFastGridEvents['cellShellAction']): void {
    this.log(
      'cell-shell',
      `${event.actionKey} · ${event.field} · row ${event.rowId}`,
      {
        actionKey: event.actionKey,
        rowId: event.rowId,
        rowIndex: event.rowIndex,
        field: event.field,
        value: event.value,
        formattedValue: event.formattedValue,
      },
    );
  }

  cellValueChanged(event: AngularLightFastGridEvents['cellValueChanged']): void {
    const columnId = event.columnId ?? '?';
    const rowId =
      event.row && typeof event.row.id === 'string' ? event.row.id : undefined;
    this.log('cell-edit', rowId ? `${columnId} · row ${rowId}` : columnId, event);
  }

  columnResized(event: AngularLightFastGridEvents['columnResized']): void {
    this.log('column-resize', `${event.field} → ${event.width}px`, {
      field: event.field,
      width: event.width,
    });
  }

  columnPinChanged(event: AngularLightFastGridEvents['columnPinChanged']): void {
    this.log('column-pin', `${event.field} → ${String(event.pinned)} · ${event.source}`, {
      field: event.field,
      pinned: event.pinned,
      source: event.source,
    });
  }

  columnVisibilityChanged(
    event: AngularLightFastGridEvents['columnVisibilityChanged'],
  ): void {
    this.log('column-visibility', event.source, {
      changedColumns: event.changedColumns,
      source: event.source,
    });
  }

  paginationChanged(
    event: AngularLightFastGridEvents['paginationChanged'],
  ): void {
    this.log(
      'pagination',
      `page ${event.pageIndex + 1}/${Math.max(event.pageCount, 1)} · size ${event.pageSize}`,
      event,
    );
  }

  focusedCellChanged(
    event: AngularLightFastGridEvents['focusedCellChanged'],
  ): void {
    const cell = event.focusedCell;
    this.log('focus', cell ? `${cell.field} · row ${cell.rowId}` : 'cleared', event);
  }

  rowPinChanged(event: AngularLightFastGridEvents['rowPinChanged']): void {
    this.log('row-pin', `${event.changedRows.length} row(s) · ${event.source}`, event);
  }

  rowDataUpdated(event: AngularLightFastGridEvents['rowDataUpdated']): void {
    if (event.source === 'asyncTransaction') return;
    this.log(
      'row-data',
      `+${event.addCount} ~${event.updateCount} -${event.removeCount} · ${event.source}`,
      event,
    );
  }

  asyncTransactionsFlushed(
    event: AngularLightFastGridEvents['asyncTransactionsFlushed'],
  ): void {
    const summary = this.asyncTransactionLog.record(event.results);
    if (summary === null) return;
    this.log(
      'async-transactions',
      `${summary.updateCount} update(s) · ${summary.flushCount} flush(es)`,
      summary,
    );
  }

  quickFilterChanged(
    event: AngularLightFastGridEvents['quickFilterChanged'],
  ): void {
    this.log(
      'quick-filter',
      event.quickFilterText.length > 0 ? event.quickFilterText : 'cleared',
      event,
    );
  }

  quickSearchPendingChanged(
    event: AngularLightFastGridEvents['quickSearchPendingChanged'],
  ): void {
    this.log('quick-search', event.pending ? 'pending' : 'settled', event);
  }

  beforeCellEditCommit(event: LightFastGridBeforeCellEditCommitEvent): void {
    this.log('before-cell-edit-commit', event.columnId, event);
  }

  csvExportProgress(event: AngularLightFastGridEvents['csvExportProgress']): void {
    this.log(
      'csv-export',
      `${event.phase} · ${event.processedRows}/${event.totalRows}`,
      event,
    );
  }

  csvExportCompleted(
    event: AngularLightFastGridEvents['csvExportCompleted'],
  ): void {
    this.log(
      'csv-export',
      `completed · ${event.rowCount} rows · ${event.byteLength} bytes`,
      event,
    );
  }

  csvExportCancelled(
    event: AngularLightFastGridEvents['csvExportCancelled'],
  ): void {
    this.log('csv-export', `cancelled · task ${event.taskId}`, event);
  }

  csvExportError(event: AngularLightFastGridEvents['csvExportError']): void {
    this.log('csv-export', `error · task ${event.taskId}`, event);
  }

  private log(source: string, summary: string, payload?: unknown): void {
    if (this.disposed) return;
    logGridDemoEvent(source, summary, payload);
  }
}
