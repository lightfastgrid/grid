import type {
  ColumnMenuSectionActionContext,
  ColumnMenuSectionsFn,
} from "@lightfastgrid/core";

import { logGridDemoEvent } from "../grid-events/logGridDemoEvent.ts";

/** App-owned column-menu sections for the grid demo. */
export const createGridDemoColumnMenuSections: ColumnMenuSectionsFn = () => [
  {
    id: "demo-actions",
    position: "bottom",
    items: [
      {
        id: "inspect-column",
        label: "Inspect column",
        action: inspectColumnFromMenu,
      },
    ],
  },
];

function inspectColumnFromMenu({
  field,
  column,
  grid,
  close,
}: ColumnMenuSectionActionContext): void {
  logGridDemoEvent(
    "columnMenu",
    `Inspect · ${column.headerName ?? field}`,
    {
      field,
      headerName: column.headerName ?? null,
      sortModel: grid.getSortModel(),
    },
  );
  close();
}
