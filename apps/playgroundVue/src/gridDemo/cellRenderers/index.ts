/**
 * gridDemo cell renderers (Vue / runtime only)
 * ---------------------------------------------------------------------------
 *
 * WHAT LIVES IN STATIC JSON (`schemas/lightfastgrid-customer-operations-1k.json` -> `columnDefs`)
 * ---------------------------------------------------------------------------
 * JSON-safe column wiring, e.g. `cellKind: "actions"`, `actionsKey: "rowActions"`
 * / `"customRowDropdown"`.
 * Regenerate: pnpm transform:grid-demo-dataset:smoke
 *
 * WHAT LIVES HERE
 * ---------------
 * `createGridDemoCellRenderers()` — registry for LightFastGrid.
 * - `rowActions` — built-in menu mode + transactions
 * - `customRowDropdown` — `mode: "custom"` Vue panel
 *   (apps/docs/features/row-action-cell-renderers.md)
 *
 * Docs: apps/docs/features/row-action-cell-renderers.md,
 *       apps/docs/features/row-data-transactions.md
 */

export { createCustomRowDropdownRenderer } from "./createCustomRowDropdownRenderer.ts";
export { createGridDemoCellRenderers } from "./createGridDemoCellRenderers.ts";
export type { CustomRowDropdownProps } from "./CustomRowDropdown.vue";
export { default as CustomRowDropdown } from "./CustomRowDropdown.vue";
export type { GridDemoRowDialogState } from "./handleGridDemoRowAction.ts";
export {
  handleGridDemoRowAction,
  saveGridDemoRowEdit,
} from "./handleGridDemoRowAction.ts";
export {
  GRID_DEMO_ROW_ACTION_LOG_SOURCE,
  logGridDemoRowAction,
} from "./logRowAction.ts";
export type { GridDemoRowActionHost } from "./rowActionHost.ts";
export {
  getGridDemoRowActionHost,
  setGridDemoRowActionHost,
} from "./rowActionHost.ts";
export type {
  GridDemoRowActionDetail,
  GridDemoRowActionHandler,
} from "./rowActions.ts";
export {
  createGridDemoRowActionsRenderer,
  GRID_DEMO_ROW_ACTION_ITEMS,
  toGridDemoRowActionDetail,
} from "./rowActions.ts";
export type {
  GridDemoRowEditFields,
  GridDemoRowRecord,
} from "./rowActionTransactions.ts";
export {
  buildDuplicateRow,
  buildUpdatedRow,
  GRID_DEMO_EDIT_COUNTRIES,
  GRID_DEMO_EDIT_STATUSES,
  logGridDemoTransaction,
  toGridDemoRowRecord,
} from "./rowActionTransactions.ts";
export type { RowRecordDialogMode, RowRecordDialogProps } from "./RowRecordDialog.vue";
export { default as RowRecordDialog } from "./RowRecordDialog.vue";
