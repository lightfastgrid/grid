import type { DemoGridGetter } from "../../../runtime/types.ts";

/** Runtime: `applyTransaction({ removeIds })` for current selection. */
export function removeSelectedRows(getGrid: DemoGridGetter): void {
  const grid = getGrid();
  if (!grid) return;
  const removeIds = grid.getSelectedRowIds();
  if (removeIds.length === 0) return;
  grid.applyTransaction({ removeIds });
}
