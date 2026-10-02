import type { ColumnSelectionOptions } from "@lightfastgrid/core";

/**
 * Column selection stays enabled for runtime APIs / Columns panel / keyboard.
 * Header-click selection is off so header click + Shift+click multi-sort work
 * (see apps/docs/features/column-selection.md § Header Click Selection And Sorting).
 */
export const gridDemoColumnSelection: ColumnSelectionOptions = {
  mode: "multiple",
  enableHeaderClickSelection: true,
  clearOnOutsideClick: false,
};
