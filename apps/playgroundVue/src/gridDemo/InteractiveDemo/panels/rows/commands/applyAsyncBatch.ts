import { createDemoRow } from "../../../createDemoRow.ts";
import type { DemoGridGetter } from "../../../runtime/types.ts";

/**
 * Demo async batch: queue add + optional remove via `applyTransactionAsync`.
 * Runtime: `applyTransactionAsync` only.
 */
export function applyAsyncBatch(getGrid: DemoGridGetter): void {
  const grid = getGrid();
  if (!grid) return;

  const seed = Date.now();
  grid.applyTransactionAsync({
    add: [createDemoRow(seed), createDemoRow(seed + 1)],
    addIndex: 0,
  });

  const selected = grid.getSelectedRowIds();
  if (selected.length > 0) {
    grid.applyTransactionAsync({
      removeIds: selected.slice(0, 1),
    });
  }
}
