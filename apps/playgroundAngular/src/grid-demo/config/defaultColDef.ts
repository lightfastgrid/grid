import type { LightFastGridDefaultColDef } from "@lightfastgrid/core";

/** apps/docs/features/column-order.md — production-style defaults for declarative columns */
export const gridDemoDefaultColDef: LightFastGridDefaultColDef = {
  sortable: true,
  filter: true,
  resizable: true,
  reorderable: true,
  floatingFilter: true,
  cellChangeFlash: true,
};
