<script setup lang="ts">
import type { GridThemeDensity } from "@lightfastgrid/core";
import {
  LightFastGrid,
  type VueLightFastGridHandle,
} from "@lightfastgrid/vue";
import {
  onMounted,
  onUnmounted,
  ref,
  useTemplateRef,
  watch,
  computed,
} from "vue";

import { createGridDemoCellMenu } from "./cellMenu/index.ts";
import type { GridDemoRowEditFields } from "./cellRenderers/rowActionTransactions.ts";
import {
  type GridDemoRowDialogState,
  saveGridDemoRowEdit,
} from "./cellRenderers/handleGridDemoRowAction.ts";
import { createGridDemoCellRenderers } from "./cellRenderers/index.ts";
import { setGridDemoRowActionHost } from "./cellRenderers/rowActionHost.ts";
import RowRecordDialog from "./cellRenderers/RowRecordDialog.vue";
import {
  readStoredDemoDensity,
  writeStoredDemoDensity,
} from "./InteractiveDemo/actions/density/demoDensityStorage.ts";
import InteractiveDemoToolbar from "./InteractiveDemo/InteractiveDemoToolbar.vue";
import { resolveDemoColumns } from "./InteractiveDemo/panels/settings/commands/groupDemoColumns.ts";
import {
  DEFAULT_DEMO_SETTINGS,
  type DemoThemePreference,
  resolveDemoThemeBase,
} from "./InteractiveDemo/panels/settings/commands/settingsPanelModel.ts";
import {
  gridDemoColumnMenu,
  gridDemoColumnOrder,
  gridDemoColumnSelection,
  gridDemoDefaultColDef,
  gridDemoExecution,
  gridDemoFloatingFilters,
  gridDemoGetRowId,
  gridDemoRowDrag,
  gridDemoRowSelection,
} from "./config";
import {
  createGridDemoOverlays,
  resolveGridDatasetUrl,
  useGridDataset,
} from "./dataLoading";
import DemoStatus from "./DemoStatus.vue";
import { useDemoGridEvents } from "./useDemoGridEvents.ts";
import { useDemoStatus } from "./useDemoStatus.ts";

import "./gridDemo.css";

const PAGINATION_PAGE_SIZE_OPTIONS = [25, 50, 100, 250, 500, 1000];

function readSystemPrefersDark(): boolean {
  return window.matchMedia("(prefers-color-scheme: dark)").matches;
}

const gridRef = useTemplateRef<VueLightFastGridHandle>("grid");
const datasetUrl = resolveGridDatasetUrl();
const { rows, columns, loading, error } = useGridDataset(datasetUrl);
const overlays = computed(() => createGridDemoOverlays(error.value));
const { status, announce } = useDemoStatus();
const dialog = ref<GridDemoRowDialogState | null>(null);
const density = ref<GridThemeDensity>(readStoredDemoDensity() ?? "standard");
const floatingFiltersEnabled = ref(
  DEFAULT_DEMO_SETTINGS.floatingFiltersEnabled &&
    gridDemoFloatingFilters.enabled !== false,
);
const groupedHeadersEnabled = ref(DEFAULT_DEMO_SETTINGS.groupedHeadersEnabled);
const paginationEnabled = ref(DEFAULT_DEMO_SETTINGS.paginationEnabled);
const themePreference = ref<DemoThemePreference>(
  DEFAULT_DEMO_SETTINGS.themePreference,
);
const systemPrefersDark = ref(readSystemPrefersDark());

const themeBase = computed(() =>
  resolveDemoThemeBase(themePreference.value, systemPrefersDark.value),
);
const theme = computed(() => ({
  base: themeBase.value,
  density: density.value,
}));
const floatingFilters = computed(() => ({
  ...gridDemoFloatingFilters,
  enabled: floatingFiltersEnabled.value,
}));
const displayColumns = computed(() =>
  resolveDemoColumns(columns.value, groupedHeadersEnabled.value),
);
const cellRenderers = createGridDemoCellRenderers();
const cellMenu = createGridDemoCellMenu();
const { onFilterChanged, onSortChanged, activeFilterCount, activeSortCount } =
  useDemoGridEvents();

const getGrid = (): VueLightFastGridHandle | null => gridRef.value ?? null;

function handleDensityChange(next: GridThemeDensity): void {
  density.value = next;
  writeStoredDemoDensity(next);
}

watch(
  themePreference,
  (preference, _prev, onCleanup) => {
    if (preference !== "system") return;
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const sync = () => {
      systemPrefersDark.value = media.matches;
    };
    sync();
    media.addEventListener("change", sync);
    onCleanup(() => media.removeEventListener("change", sync));
  },
  { immediate: true },
);

onMounted(() => {
  setGridDemoRowActionHost({
    getGrid,
    openDialog: (state) => {
      dialog.value = state;
    },
  });
});
onUnmounted(() => {
  setGridDemoRowActionHost(null);
});

function closeDialog(): void {
  dialog.value = null;
}

function saveDialog(fields: GridDemoRowEditFields): void {
  const current = dialog.value;
  if (!current) return;
  saveGridDemoRowEdit({
    grid: getGrid(),
    row: current.row,
    fields,
  });
  closeDialog();
}
</script>

<template>
  <div
    class="grid-demo"
    :class="{ 'grid-demo--light': themeBase === 'light' }"
    :data-demo-theme="themeBase"
  >
    <InteractiveDemoToolbar
      :get-grid="getGrid"
      :density="density"
      :on-density-change="handleDensityChange"
      :active-filter-count="activeFilterCount"
      :active-sort-count="activeSortCount"
      :floating-filters-enabled="floatingFiltersEnabled"
      :on-floating-filters-change="(enabled) => (floatingFiltersEnabled = enabled)"
      :grouped-headers-enabled="groupedHeadersEnabled"
      :on-grouped-headers-change="(enabled) => (groupedHeadersEnabled = enabled)"
      :pagination-enabled="paginationEnabled"
      :on-pagination-change="(enabled) => (paginationEnabled = enabled)"
      :theme-preference="themePreference"
      :on-theme-preference-change="(preference) => (themePreference = preference)"
      :on-status="announce"
    />
    <DemoStatus :message="status" />
    <div class="grid-demo-surface">
      <LightFastGrid
        ref="grid"
        :theme="theme"
        :rows="rows"
        :columns="displayColumns"
        :column-group-headers="groupedHeadersEnabled"
        :get-row-id="gridDemoGetRowId"
        :loading="loading"
        :pagination="paginationEnabled"
        :pagination-page-size="1000"
        :pagination-page-size-options="PAGINATION_PAGE_SIZE_OPTIONS"
        :row-selection="gridDemoRowSelection"
        :column-selection="gridDemoColumnSelection"
        :default-col-def="gridDemoDefaultColDef"
        :execution="gridDemoExecution"
        :column-menu="gridDemoColumnMenu"
        :floating-filters="floatingFilters"
        :column-order="gridDemoColumnOrder"
        :row-drag="gridDemoRowDrag"
        :overlays="overlays"
        :cell-renderers="cellRenderers"
        :cell-menu="cellMenu"
        :accessibility="{ ariaLabel: 'Customers' }"
        @filter-changed="onFilterChanged"
        @sort-changed="onSortChanged"
      />
    </div>
    <RowRecordDialog
      v-if="dialog"
      :key="`${dialog.mode}:${dialog.record.rowId}`"
      :mode="dialog.mode"
      :record="dialog.record"
      :on-close="closeDialog"
      :on-save="saveDialog"
    />
  </div>
</template>
