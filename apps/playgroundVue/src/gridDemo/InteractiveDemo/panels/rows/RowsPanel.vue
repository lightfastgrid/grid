<script setup lang="ts">
import { computed, onWatcherCleanup, ref, watch } from "vue";

import type { InteractiveDemoPanelProps } from "../../runtime/types.ts";
import PanelActionRow from "../../shell/ui/PanelActionRow.vue";
import PanelDivider from "../../shell/ui/PanelDivider.vue";
import PanelInfoFooter from "../../shell/ui/PanelInfoFooter.vue";

import { addDemoRows } from "./commands/addDemoRows.ts";
import { applyAsyncBatch } from "./commands/applyAsyncBatch.ts";
import { removeSelectedRows } from "./commands/removeSelectedRows.ts";
import { updateSelectedRow } from "./commands/updateSelectedRow.ts";
import {
  IconAddManyRows,
  IconAddOneRow,
  IconAsyncBatch,
  IconRemoveRows,
  IconUpdateRow,
} from "./rowPanelIcons.ts";

/**
 * Rows panel — row transactions only (architecture §5.1).
 * Isolated: must not import sibling panels.
 */
const props = defineProps<InteractiveDemoPanelProps>();

const selectedCount = ref(0);

watch(
  () => props.getGrid,
  (getGrid) => {
    const sync = () => {
      selectedCount.value = getGrid()?.getSelectedRowIds().length ?? 0;
    };
    sync();
    const timer = window.setInterval(sync, 250);
    onWatcherCleanup(() => window.clearInterval(timer));
  },
  { immediate: true },
);

const hasSelection = computed(() => selectedCount.value > 0);
const hasSingleSelection = computed(() => selectedCount.value === 1);

function run(action: () => void) {
  action();
  props.onClose();
}
</script>

<template>
  <div class="interactive-demo-panel-stack">
    <div class="interactive-demo-panel-actions">
      <PanelActionRow
        title="Add one row"
        description="Insert a single row"
        @click="run(() => addDemoRows(getGrid, 1))"
      >
        <template #icon>
          <IconAddOneRow />
        </template>
      </PanelActionRow>
      <PanelActionRow
        title="Add 100 rows"
        description="Insert 100 rows"
        @click="run(() => addDemoRows(getGrid, 100))"
      >
        <template #icon>
          <IconAddManyRows />
        </template>
      </PanelActionRow>
    </div>

    <PanelDivider />

    <div class="interactive-demo-panel-actions">
      <PanelActionRow
        title="Update selected row"
        description="Edit values of selected row"
        :disabled="!hasSingleSelection"
        @click="run(() => updateSelectedRow(getGrid))"
      >
        <template #icon>
          <IconUpdateRow />
        </template>
      </PanelActionRow>
      <PanelActionRow
        title="Remove selected rows"
        description="Delete all selected rows"
        :disabled="!hasSelection"
        @click="run(() => removeSelectedRows(getGrid))"
      >
        <template #icon>
          <IconRemoveRows />
        </template>
      </PanelActionRow>
      <PanelActionRow
        title="Apply async batch"
        description="Apply batched transactions"
        @click="run(() => applyAsyncBatch(getGrid))"
      >
        <template #icon>
          <IconAsyncBatch />
        </template>
      </PanelActionRow>
    </div>

    <PanelInfoFooter>
      Update and Remove actions are disabled when no rows are selected.
    </PanelInfoFooter>
  </div>
</template>
