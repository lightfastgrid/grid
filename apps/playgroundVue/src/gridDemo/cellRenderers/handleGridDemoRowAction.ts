import type { VueLightFastGridHandle } from "@lightfastgrid/vue";

import type { GridDemoRowActionDetail } from "./rowActions.ts";
import {
  buildDuplicateRow,
  buildUpdatedRow,
  type GridDemoRowEditFields,
  type GridDemoRowRecord,
  logGridDemoTransaction,
  toGridDemoRowRecord,
} from "./rowActionTransactions.ts";
import type { RowRecordDialogMode } from "./RowRecordDialog.vue";

export type GridDemoRowDialogState = {
  mode: RowRecordDialogMode;
  record: GridDemoRowRecord;
  /** Source row snapshot used when saving an edit. */
  row: GridDemoRowActionDetail["row"];
};

export type HandleGridDemoRowActionOptions = {
  detail: GridDemoRowActionDetail;
  grid: VueLightFastGridHandle | null;
  openDialog: (state: GridDemoRowDialogState) => void;
};

/** Apply duplicate / delete transactions, or open View / Edit dialogs. */
export function handleGridDemoRowAction(
  options: HandleGridDemoRowActionOptions,
): void {
  const { detail, grid, openDialog } = options;

  switch (detail.actionId) {
    case "view":
      openDialog({
        mode: "view",
        record: toGridDemoRowRecord(detail.row, detail.rowId),
        row: detail.row,
      });
      return;

    case "edit":
      openDialog({
        mode: "edit",
        record: toGridDemoRowRecord(detail.row, detail.rowId),
        row: detail.row,
      });
      return;

    case "duplicate": {
      if (!grid) return;
      const result = grid.applyTransaction({
        add: [buildDuplicateRow(detail.row, detail.rowId)],
        addAfterId: detail.rowId,
      });
      logGridDemoTransaction("duplicate", result);
      return;
    }

    case "delete": {
      if (!grid) return;
      const customer =
        typeof detail.row.name === "string" ? detail.row.name : detail.rowId;
      const confirmed = window.confirm(`Delete row “${customer}”?`);
      if (!confirmed) return;
      const result = grid.applyTransaction({
        removeIds: [detail.rowId],
      });
      logGridDemoTransaction("delete", result);
      return;
    }

    case "open-tab": {
      const url = new URL(window.location.href);
      url.hash = `row=${encodeURIComponent(detail.rowId)}`;
      window.open(url.toString(), "_blank", "noopener,noreferrer");
      break;
    }
  }
}

/** Commit Edit dialog fields via `applyTransaction({ update })`. */
export function saveGridDemoRowEdit(options: {
  grid: VueLightFastGridHandle | null;
  row: GridDemoRowActionDetail["row"];
  fields: GridDemoRowEditFields;
}): void {
  const { grid, row, fields } = options;
  if (!grid) return;
  const result = grid.applyTransaction({
    update: [buildUpdatedRow(row, fields)],
  });
  logGridDemoTransaction("update", result);
}
