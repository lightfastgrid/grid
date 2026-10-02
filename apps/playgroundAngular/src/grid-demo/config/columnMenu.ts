import type { ColumnMenuOptions } from "@lightfastgrid/core";

import { createGridDemoColumnMenuSections } from "./createGridDemoColumnMenuSections.ts";

/**
 * Column menu (⋯) + dedicated header filter triggers.
 *
 * Filter UI stays on the dedicated funnel (`placement: "dedicatedMenu"`).
 * See apps/docs/features/column-menu.md.
 */
export const gridDemoColumnMenu: ColumnMenuOptions = {
  enabled: true,
  sort: { asc: true, desc: true, clear: true },
  pinning: { pinLeft: true, pinRight: true, unpin: true },
  visibility: { hideColumn: true, hideSelectedColumns: true },
  sizing: {
    autoSizeColumn: true,
    autoSizeSelectedColumns: true,
    sizeColumnsToFit: true,
    sizeSelectedColumnsToFit: true,
    resetColumnWidths: true,
  },
  filter: {
    enabled: true,
    placement: "dedicatedMenu",
    clear: true,
  },
  sections: createGridDemoColumnMenuSections,
};
