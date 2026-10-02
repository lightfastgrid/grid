<script setup lang="ts">
import { computed, h, onWatcherCleanup, ref, useId, watch } from "vue";

import type { InteractiveDemoPanelProps } from "../../runtime/types.ts";
import PanelInfoFooter from "../../shell/ui/PanelInfoFooter.vue";
import PanelMenuItem from "../../shell/ui/PanelMenuItem.vue";
import PanelSearchField from "../../shell/ui/PanelSearchField.vue";

import {
  autoSizeVisibleDemoColumns,
  clearAllDemoColumnPinning,
  fitDemoColumnsToGrid,
  hideSelectedDemoColumns,
  resetDemoColumnWidths,
  showAllDemoColumns,
} from "./commands/columnBulkActions.ts";
import {
  type DemoColumnListSnapshot,
  type DemoColumnPin,
  filterDemoColumns,
} from "./commands/listDemoColumns.ts";
import { readDemoColumnSnapshot } from "./commands/readDemoColumnSnapshot.ts";
import { setDemoColumnPin } from "./commands/setDemoColumnPin.ts";
import { setDemoColumnVisible } from "./commands/setDemoColumnVisible.ts";
import {
  IconAutoSizeColumns,
  IconClearPinning,
  IconFitColumns,
  IconHideSelectedColumns,
  IconResetColumnWidths,
  IconShowAllColumns,
} from "./columnPanelIcons.ts";

const EMPTY_SNAPSHOT: DemoColumnListSnapshot = {
  columns: [],
  hiddenCount: 0,
  totalCount: 0,
  selectedColumnIds: [],
};

/**
 * Columns panel — visibility / pin / sizing only (architecture §5.2).
 * Isolated: must not import sibling panels.
 */
const props = defineProps<InteractiveDemoPanelProps>();

const searchId = useId();
const query = ref("");
const snapshot = ref<DemoColumnListSnapshot>(EMPTY_SNAPSHOT);

watch(
  () => props.getGrid,
  (getGrid) => {
    const sync = () => {
      snapshot.value = readDemoColumnSnapshot(getGrid);
    };
    sync();
    const timer = window.setInterval(sync, 250);
    onWatcherCleanup(() => window.clearInterval(timer));
  },
  { immediate: true },
);

const visibleRows = computed(() =>
  filterDemoColumns(snapshot.value.columns, query.value),
);

/** Same four text children as React `{hiddenCount} of {totalCount} columns hidden`. */
function ColumnSummaryLine(props: { hiddenCount: number; totalCount: number }) {
  return h("p", { class: "interactive-demo-column-summary" }, [
    String(props.hiddenCount),
    " of ",
    String(props.totalCount),
    " columns hidden",
  ]);
}
ColumnSummaryLine.props = ["hiddenCount", "totalCount"];

const hasColumnSelection = computed(
  () => snapshot.value.selectedColumnIds.length > 0,
);

function onPinChange(field: string, value: string) {
  const pinned: DemoColumnPin =
    value === "left" ? "left" : value === "right" ? "right" : false;
  setDemoColumnPin(props.getGrid, field, pinned);
  snapshot.value = readDemoColumnSnapshot(props.getGrid);
}

function onPinSelect(field: string, event: Event) {
  onPinChange(field, (event.target as HTMLSelectElement).value);
}

function onVisibleChange(field: string, event: Event) {
  setDemoColumnVisible(
    props.getGrid,
    field,
    (event.target as HTMLInputElement).checked,
  );
  snapshot.value = readDemoColumnSnapshot(props.getGrid);
}

function pinValue(column: DemoColumnListSnapshot["columns"][number]) {
  return column.pinned === "left"
    ? "left"
    : column.pinned === "right"
      ? "right"
      : "none";
}

function showAll() {
  showAllDemoColumns(props.getGrid);
  snapshot.value = readDemoColumnSnapshot(props.getGrid);
}

function hideSelected() {
  hideSelectedDemoColumns(props.getGrid);
  snapshot.value = readDemoColumnSnapshot(props.getGrid);
}

function clearPinning() {
  clearAllDemoColumnPinning(props.getGrid);
  snapshot.value = readDemoColumnSnapshot(props.getGrid);
}
</script>

<template>
  <div class="interactive-demo-panel-stack">
    <PanelSearchField
      :id="searchId"
      :value="query"
      placeholder="Search columns..."
      @change="query = $event"
    />

    <div class="interactive-demo-column-list" role="list">
      <p
        v-if="visibleRows.length === 0"
        class="interactive-demo-panel-placeholder"
      >
        No columns match.
      </p>
      <template v-else>
      <div
        v-for="column in visibleRows"
        :key="column.field"
        class="interactive-demo-column-row"
        role="listitem"
      >
        <label class="interactive-demo-column-check">
          <input
            type="checkbox"
            :checked="column.visible"
            @change="onVisibleChange(column.field, $event)"
          />
          <span class="interactive-demo-column-label">{{ column.label }}</span>
        </label>

        <select
          class="interactive-demo-column-pin"
          :aria-label="`Pin ${column.label}`"
          :title="
            column.pinnable
              ? undefined
              : 'This column is locked and cannot change pin position'
          "
          :value="pinValue(column)"
          :disabled="!column.pinnable"
          @change="onPinSelect(column.field, $event)"
        >
          <option value="left">Left</option>
          <option value="none">None</option>
          <option value="right">Right</option>
        </select>
      </div>
      </template>
    </div>

    <ColumnSummaryLine
      :hiddenCount="snapshot.hiddenCount"
      :totalCount="snapshot.totalCount"
    />

    <div class="interactive-demo-panel-menu">
      <PanelMenuItem title="Show all columns" @click="showAll">
        <template #icon>
          <IconShowAllColumns />
        </template>
      </PanelMenuItem>
      <PanelMenuItem
        title="Hide selected columns"
        :hint="hasColumnSelection ? undefined : 'Select columns to hide'"
        :disabled="!hasColumnSelection"
        @click="hideSelected"
      >
        <template #icon>
          <IconHideSelectedColumns />
        </template>
      </PanelMenuItem>
      <PanelMenuItem
        title="Auto-size visible columns"
        @click="autoSizeVisibleDemoColumns(getGrid)"
      >
        <template #icon>
          <IconAutoSizeColumns />
        </template>
      </PanelMenuItem>
      <PanelMenuItem
        title="Fit columns to grid"
        @click="fitDemoColumnsToGrid(getGrid)"
      >
        <template #icon>
          <IconFitColumns />
        </template>
      </PanelMenuItem>
      <PanelMenuItem
        title="Reset column widths"
        @click="resetDemoColumnWidths(getGrid)"
      >
        <template #icon>
          <IconResetColumnWidths />
        </template>
      </PanelMenuItem>
      <PanelMenuItem title="Clear all pinning" @click="clearPinning">
        <template #icon>
          <IconClearPinning />
        </template>
      </PanelMenuItem>
    </div>

    <PanelInfoFooter>
      Pinning keeps columns visible while scrolling. Use Left / None / Right to
      control position.
    </PanelInfoFooter>
  </div>
</template>
