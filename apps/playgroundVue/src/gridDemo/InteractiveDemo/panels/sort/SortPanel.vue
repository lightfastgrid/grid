<script setup lang="ts">
import type { SortDirection, SortModel } from "@lightfastgrid/core";
import { computed, onWatcherCleanup, ref, watch } from "vue";

import type { InteractiveDemoPanelProps } from "../../runtime/types.ts";
import PanelDivider from "../../shell/ui/PanelDivider.vue";
import PanelHeader from "../../shell/ui/PanelHeader.vue";
import PanelInfoFooter from "../../shell/ui/PanelInfoFooter.vue";
import PanelMenuItem from "../../shell/ui/PanelMenuItem.vue";

import {
  applyDemoMultiSortExample,
  clearDemoSort,
  listSortableColumns,
  readDemoSortRows,
  suggestNextSortColumn,
  writeDemoSortModel,
} from "./commands/sortPanelActions.ts";
import {
  type DemoSortRow,
  moveSortModelEntry,
  withAddedSort,
  withoutSortAt,
  withSortDirectionAt,
  withSortFieldAt,
} from "./commands/sortPanelModel.ts";
import { IconClearSort, IconSortDrag } from "./sortPanelIcons.ts";

/**
 * Sort panel — sort model only (architecture §5.4).
 * Row order is sort priority; drag-reorder writes a reordered `setSortModel`.
 */
const props = defineProps<InteractiveDemoPanelProps>();

const rows = ref<DemoSortRow[]>([]);
const dragFrom = ref<number | null>(null);

watch(
  () => props.getGrid,
  (getGrid) => {
    const sync = () => {
      rows.value = readDemoSortRows(getGrid);
    };
    sync();
    const timer = window.setInterval(sync, 250);
    onWatcherCleanup(() => window.clearInterval(timer));
  },
  { immediate: true },
);

function refresh() {
  rows.value = readDemoSortRows(props.getGrid);
}

function currentModel(): SortModel {
  return props.getGrid()?.getSortModel().map((entry) => ({ ...entry })) ?? [];
}

function write(model: SortModel) {
  writeDemoSortModel(props.getGrid, model);
  refresh();
}

const sortable = computed(() => {
  void rows.value;
  return listSortableColumns(props.getGrid);
});
const modelFields = computed(() => {
  void rows.value;
  return new Set(currentModel().map((entry) => entry.field));
});
const canAdd = computed(
  () => suggestNextSortColumn(props.getGrid, modelFields.value) !== null,
);

function fieldOptionsFor(row: DemoSortRow) {
  if (sortable.value.some((column) => column.field === row.field)) {
    return sortable.value;
  }
  return [{ field: row.field, label: row.label }, ...sortable.value];
}

function addSort() {
  const liveModel = currentModel();
  const used = new Set(liveModel.map((entry) => entry.field));
  const next = suggestNextSortColumn(props.getGrid, used);
  if (!next) return;
  write(withAddedSort(liveModel, next.field, "asc"));
}

function applyExample() {
  applyDemoMultiSortExample(props.getGrid);
  refresh();
}

function clearSorting() {
  clearDemoSort(props.getGrid);
  refresh();
}

function onSortDragOver(event: DragEvent, index: number) {
  if (dragFrom.value === null || dragFrom.value === index) return;
  event.preventDefault();
  if (event.dataTransfer) event.dataTransfer.dropEffect = "move";
}

function onSortDrop(event: DragEvent, index: number) {
  event.preventDefault();
  if (dragFrom.value === null || dragFrom.value === index) return;
  write(moveSortModelEntry(currentModel(), dragFrom.value, index));
  dragFrom.value = null;
}

function onSortDragStart(event: DragEvent, index: number) {
  dragFrom.value = index;
  if (event.dataTransfer) {
    event.dataTransfer.effectAllowed = "move";
    event.dataTransfer.setData("text/plain", String(index));
  }
}

function onSortDragEnd() {
  dragFrom.value = null;
}

function onSortFieldChange(index: number, event: Event) {
  write(
    withSortFieldAt(
      currentModel(),
      index,
      (event.target as HTMLSelectElement).value,
    ),
  );
}

function onSortDirectionChange(index: number, event: Event) {
  write(
    withSortDirectionAt(
      currentModel(),
      index,
      (event.target as HTMLSelectElement).value as SortDirection,
    ),
  );
}

function isFieldDisabled(row: DemoSortRow, field: string) {
  return field !== row.field && modelFields.value.has(field);
}
</script>

<template>
  <div class="interactive-demo-panel-stack">
    <PanelHeader :title="`Sort by (${rows.length})`" @close="onClose" />

    <div
      v-if="rows.length === 0"
      class="interactive-demo-panel-placeholder-stack"
    >
      <p class="interactive-demo-panel-placeholder">
        No active sorts. Use + Add sort, or apply the Status → Balance
        example. Header Shift+click also appends multi-sort.
      </p>
      <button
        type="button"
        class="interactive-demo-sort-add"
        @click="applyExample"
      >
        Apply Status → Balance
      </button>
    </div>
    <div v-else class="interactive-demo-sort-list">
      <div
        v-for="(row, index) in rows"
        :key="`${row.field}:${index}`"
        :class="`interactive-demo-sort-row${
          dragFrom === index ? ' is-dragging' : ''
        }`"
        @dragover="onSortDragOver($event, index)"
        @drop="onSortDrop($event, index)"
      >
        <button
          type="button"
          class="interactive-demo-sort-drag"
          draggable="true"
          :aria-label="`Reorder ${row.label} sort priority`"
          title="Drag to change priority"
          @dragstart="onSortDragStart($event, index)"
          @dragend="onSortDragEnd"
        >
          <IconSortDrag />
        </button>

        <span class="interactive-demo-sort-index" aria-hidden="true">
          {{ index + 1 }}
        </span>

        <select
          class="interactive-demo-sort-select"
          :aria-label="`Sort column ${index + 1}`"
          :value="row.field"
          @change="onSortFieldChange(index, $event)"
        >
          <option
            v-for="column in fieldOptionsFor(row)"
            :key="column.field"
            :value="column.field"
            :disabled="isFieldDisabled(row, column.field)"
          >
            {{ column.label }}
          </option>
        </select>

        <select
          class="interactive-demo-sort-select interactive-demo-sort-dir"
          :aria-label="`${row.label} direction`"
          :value="row.sort"
          @change="onSortDirectionChange(index, $event)"
        >
          <option value="asc">Asc</option>
          <option value="desc">Desc</option>
        </select>

        <button
          type="button"
          class="interactive-demo-sort-remove"
          :aria-label="`Remove ${row.label} sort`"
          @click="write(withoutSortAt(currentModel(), index))"
        >
          ×
        </button>
      </div>
    </div>

    <button
      type="button"
      class="interactive-demo-sort-add"
      :disabled="!canAdd"
      @click="addSort"
    >
      <span aria-hidden="true">+</span>
      Add sort
    </button>

    <PanelDivider />

    <div class="interactive-demo-panel-menu">
      <PanelMenuItem
        title="Clear sorting"
        :disabled="rows.length === 0"
        @click="clearSorting"
      >
        <template #icon>
          <IconClearSort />
        </template>
      </PanelMenuItem>
    </div>

    <PanelInfoFooter>
      Priority is top to bottom. Secondary sorts only change order when
      higher-priority values are equal (e.g. Status, then Balance). Badge
      count should match the rows above.
    </PanelInfoFooter>
  </div>
</template>
