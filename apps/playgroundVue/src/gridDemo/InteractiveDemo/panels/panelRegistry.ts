import type { Component } from "vue";

import DensityPanel from "../actions/density/DensityPanel.vue";
import ExportPanel from "../actions/export/ExportPanel.vue";
import type { InteractiveDemoPanelProps } from "../runtime/types.ts";
import type { InteractiveDemoPanelId } from "../types.ts";

import ColumnsPanel from "./columns/ColumnsPanel.vue";
import FiltersPanel from "./filters/FiltersPanel.vue";
import RowsPanel from "./rows/RowsPanel.vue";
import SettingsPanel from "./settings/SettingsPanel.vue";
import SortPanel from "./sort/SortPanel.vue";

export type OpenPanelId = Exclude<InteractiveDemoPanelId, null>;

const PANEL_REGISTRY: Record<
  OpenPanelId,
  { title: string; Panel: Component<InteractiveDemoPanelProps> }
> = {
  rows: { title: "Row actions", Panel: RowsPanel },
  columns: { title: "Columns", Panel: ColumnsPanel },
  filters: { title: "Filters", Panel: FiltersPanel },
  sort: { title: "Sort", Panel: SortPanel },
  density: { title: "Density", Panel: DensityPanel },
  export: { title: "Export", Panel: ExportPanel },
  settings: { title: "Settings", Panel: SettingsPanel },
};

export function getPanelEntry(id: OpenPanelId) {
  return PANEL_REGISTRY[id];
}
