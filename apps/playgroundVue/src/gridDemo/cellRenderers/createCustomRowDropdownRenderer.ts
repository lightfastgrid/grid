import type { VueCellRendererRegistry } from "@lightfastgrid/vue";
import { h } from "vue";

import CustomRowDropdown from "./CustomRowDropdown.vue";
import { getGridDemoRowActionHost } from "./rowActionHost.ts";
import { toGridDemoRowRecord } from "./rowActionTransactions.ts";

/**
 * Custom-mode row action renderer (`mode: "custom"`).
 * Docs: apps/docs/features/row-action-cell-renderers.md — Custom Dropdown Mode.
 */
export function createCustomRowDropdownRenderer(): Extract<
  VueCellRendererRegistry[string],
  { kind: "actions"; mode: "custom" }
> {
  return {
    kind: "actions",
    mode: "custom",
    render: (ctx) =>
      h(CustomRowDropdown, {
        row: ctx.row,
        rowIndex: ctx.rowIndex,
        rowId: ctx.rowId,
        close: ctx.close,
        onView: () => {
          const host = getGridDemoRowActionHost();
          host?.openDialog({
            mode: "view",
            record: toGridDemoRowRecord(ctx.row, ctx.rowId),
            row: ctx.row,
          });
          ctx.close();
        },
      }),
  };
}
