import { getGridDemoRowActionHost } from "../../../../cellRenderers/rowActionHost.ts";
import { toGridDemoRowRecord } from "../../../../cellRenderers/rowActionTransactions.ts";
import type { DemoGridGetter } from "../../../runtime/types.ts";

/**
 * Opens the existing Edit dialog for the single selected row.
 * Runtime: `getSelectedRowIds` + `getSelectedRows`.
 */
export function updateSelectedRow(getGrid: DemoGridGetter): void {
  const grid = getGrid();
  const host = getGridDemoRowActionHost();
  if (!grid || !host) return;

  const ids = grid.getSelectedRowIds();
  if (ids.length !== 1) return;
  const rows = grid.getSelectedRows();
  const row = rows[0];
  const rowId = ids[0];
  if (!row || !rowId) return;

  host.openDialog({
    mode: "edit",
    record: toGridDemoRowRecord(row, rowId),
    row,
  });
}
