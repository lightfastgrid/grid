<script setup lang="ts">
import { nextTick, onWatcherCleanup, ref, watch } from "vue";

import type { InteractiveDemoPanelProps } from "../../runtime/types.ts";
import PanelActionRow from "../../shell/ui/PanelActionRow.vue";
import PanelDivider from "../../shell/ui/PanelDivider.vue";
import PanelHeader from "../../shell/ui/PanelHeader.vue";
import PanelInfoFooter from "../../shell/ui/PanelInfoFooter.vue";

import AdvancedExportPanel from "./AdvancedExportPanel.vue";
import {
  exportCurrentPageCsv,
  exportFilteredAndSortedCsv,
  exportSelectedColumnsCsv,
  exportSelectedRowsCsv,
  readDemoExportSelection,
} from "./exportDemoCsv.ts";
import {
  IconExportChevron,
  IconExportDownload,
} from "./exportPanelIcons.ts";
import {
  selectedColumnsExportHint,
  selectedRowsExportHint,
} from "./exportPanelModel.ts";
import { applyAdvancedExportPlacement } from "./placeAdvancedExportFlyout.ts";

/**
 * Export dropdown — CSV scopes via `exportDataAsCsv` (architecture S6).
 * Advanced options open as a right-side flyout submenu.
 */
const props = defineProps<InteractiveDemoPanelProps>();

const rootRef = ref<HTMLDivElement | null>(null);
const flyoutRef = ref<HTMLDivElement | null>(null);
const advancedOpen = ref(false);
const rowCount = ref(0);
const columnCount = ref(0);

watch(
  () => props.getGrid,
  (getGrid) => {
    const sync = () => {
      const selection = readDemoExportSelection(getGrid);
      rowCount.value = selection.rowCount;
      columnCount.value = selection.columnCount;
    };
    sync();
    const timer = window.setInterval(sync, 250);
    onWatcherCleanup(() => window.clearInterval(timer));
  },
  { immediate: true },
);

watch(
  advancedOpen,
  (open) => {
    if (!open) return;

    let disposed = false;
    let teardown: (() => void) | undefined;

    void nextTick(() => {
      if (disposed) return;
      const root = rootRef.value;
      const flyout = flyoutRef.value;
      if (!root || !flyout) return;

      const apply = () => applyAdvancedExportPlacement(flyout, root);
      if (typeof flyout.showPopover === "function") {
        try {
          flyout.showPopover();
        } catch {
          /* already open (Strict Mode remount) */
        }
      }
      apply();
      const observer = new ResizeObserver(apply);
      observer.observe(root);
      observer.observe(flyout);
      window.addEventListener("resize", apply);
      window.addEventListener("scroll", apply, true);
      teardown = () => {
        observer.disconnect();
        window.removeEventListener("resize", apply);
        window.removeEventListener("scroll", apply, true);
        if (typeof flyout.hidePopover === "function") {
          try {
            flyout.hidePopover();
          } catch {
            /* already closed */
          }
        }
      };
    });

    onWatcherCleanup(() => {
      disposed = true;
      teardown?.();
    });
  },
  { flush: "post" },
);

function run(action: () => void) {
  action();
  props.onClose();
}

function closeAdvanced() {
  advancedOpen.value = false;
}
</script>

<template>
  <div
    ref="rootRef"
    :class="`interactive-demo-export-root${
      advancedOpen ? ' has-advanced' : ''
    }`"
  >
    <div class="interactive-demo-panel-stack">
      <PanelHeader title="Export" @close="onClose" />

      <div class="interactive-demo-panel-actions">
        <PanelActionRow
          title="Download filtered and sorted rows"
          @click="run(() => exportFilteredAndSortedCsv(getGrid))"
        >
          <template #icon>
            <IconExportDownload />
          </template>
        </PanelActionRow>
        <PanelActionRow
          title="Download selected rows"
          :description="selectedRowsExportHint(rowCount)"
          :disabled="rowCount === 0"
          @click="run(() => exportSelectedRowsCsv(getGrid))"
        >
          <template #icon>
            <IconExportDownload />
          </template>
        </PanelActionRow>
        <PanelActionRow
          title="Download selected columns"
          :description="selectedColumnsExportHint(columnCount)"
          :disabled="columnCount === 0"
          @click="run(() => exportSelectedColumnsCsv(getGrid))"
        >
          <template #icon>
            <IconExportDownload />
          </template>
        </PanelActionRow>
        <PanelActionRow
          title="Download current page"
          @click="run(() => exportCurrentPageCsv(getGrid))"
        >
          <template #icon>
            <IconExportDownload />
          </template>
        </PanelActionRow>
      </div>

      <PanelDivider />

      <div class="interactive-demo-panel-actions">
        <PanelActionRow
          title="Advanced export..."
          @click="advancedOpen = !advancedOpen"
        >
          <template #icon>
            <IconExportDownload />
          </template>
          <template #trailing>
            <IconExportChevron />
          </template>
        </PanelActionRow>
      </div>

      <PanelInfoFooter>
        Selected options require an active selection.
      </PanelInfoFooter>
    </div>

    <div
      v-if="advancedOpen"
      ref="flyoutRef"
      class="interactive-demo-export-advanced"
      role="dialog"
      aria-label="Advanced export"
      popover="manual"
    >
      <AdvancedExportPanel
        :get-grid="getGrid"
        :on-close="onClose"
        :on-close-advanced="closeAdvanced"
      />
    </div>
  </div>
</template>
