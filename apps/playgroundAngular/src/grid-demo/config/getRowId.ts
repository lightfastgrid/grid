import type { RowData } from "@lightfastgrid/core";

/** Set by datasetTransforms.mjs — apps/docs/features/row-identity.md */
export function gridDemoGetRowId(row: RowData): string {
  const id = row.id;
  return typeof id === "string" ? id : String(id);
}
