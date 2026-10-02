import type { RowSelectionOptions } from "@lightfastgrid/core";

/** apps/docs/features/row-selection.md — Common Setup */
export const gridDemoRowSelection: RowSelectionOptions = {
  mode: "multiple",
  checkboxes: true,
  headerCheckbox: true,
  selectAllScope: "all",
  enableRowClickSelection: true,
  checkboxColumn: {
    width: 55,
    pinned: "left",
  },
};

/** Compact viewports: selection checkbox scrolls with the row, not a pin lane. */
export const gridDemoCompactRowSelection: RowSelectionOptions = {
  ...gridDemoRowSelection,
  checkboxColumn: {
    width: 55,
    pinned: false,
  },
};
