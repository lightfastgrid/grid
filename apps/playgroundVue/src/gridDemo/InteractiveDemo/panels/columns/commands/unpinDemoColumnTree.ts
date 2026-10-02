import type { LightFastGridColumnInput } from "@lightfastgrid/core";

/** Matches the website compact header: hamburger layout below 960px. */
export const DEMO_COMPACT_COLUMN_PIN_QUERY = "(max-width: 959px)";

function isColumnGroup(
  column: LightFastGridColumnInput,
): column is Extract<LightFastGridColumnInput, { children: LightFastGridColumnInput[] }> {
  return "children" in column && Array.isArray(column.children);
}

/**
 * Clear `pinned` on every leaf, including locked chrome columns (`pinnable: false`)
 * such as ID, row actions, and the custom panel. The pin API cannot move those.
 */
export function unpinDemoColumnTree(
  columns: readonly LightFastGridColumnInput[],
): LightFastGridColumnInput[] {
  return columns.map((column) => {
    if (isColumnGroup(column)) {
      return {
        ...column,
        children: unpinDemoColumnTree(column.children),
      };
    }
    return { ...column, pinned: false };
  });
}
