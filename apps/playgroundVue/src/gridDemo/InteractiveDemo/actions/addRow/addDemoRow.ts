import { createDemoRow } from "../../createDemoRow.ts";
import type { DemoGridGetter } from "../../runtime/types.ts";

/** Runtime: `applyTransaction` only. */
export function addDemoRow(getGrid: DemoGridGetter): void {
  const grid = getGrid();
  if (!grid) return;
  grid.applyTransaction({ add: [createDemoRow()], addIndex: 0 });
}
