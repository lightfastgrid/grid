<script setup lang="ts">
import type { GridThemeDensity } from "@lightfastgrid/core";
import { computed, onWatcherCleanup, useTemplateRef, watch } from "vue";

import { getPanelEntry, type OpenPanelId } from "../panels/panelRegistry.ts";
import type { DemoGridGetter, DemoThemePreference } from "../runtime/types.ts";
import type { InteractiveDemoPanelId } from "../types.ts";

import ToolbarPanelHost, {
  type ToolbarPanelAlign,
} from "./ToolbarPanelHost.vue";

const props = withDefaults(
  defineProps<{
    panelId: OpenPanelId;
    openPanel: InteractiveDemoPanelId;
    getGrid: DemoGridGetter;
    onClose: () => void;
    /** Settings (right side) anchors to the trigger’s right edge. */
    align?: ToolbarPanelAlign;
    floatingFiltersEnabled?: boolean;
    onFloatingFiltersChange?: (enabled: boolean) => void;
    density?: GridThemeDensity;
    onDensityChange?: (density: GridThemeDensity) => void;
    groupedHeadersEnabled?: boolean;
    onGroupedHeadersChange?: (enabled: boolean) => void;
    paginationEnabled?: boolean;
    onPaginationChange?: (enabled: boolean) => void;
    themePreference?: DemoThemePreference;
    onThemePreferenceChange?: (preference: DemoThemePreference) => void;
    onStatus?: (message: string) => void;
  }>(),
  { align: "start" },
);

const rootRef = useTemplateRef<HTMLDivElement>("root");
const restoreFocusOnClose = { current: false };

function readNavTrigger(root: HTMLElement | null): HTMLButtonElement | null {
  if (!root) return null;
  return root.querySelector(":scope > .interactive-demo-btn");
}

const isOpen = computed(() => props.openPanel === props.panelId);
const entry = computed(() => (isOpen.value ? getPanelEntry(props.panelId) : null));
const OpenPanel = computed(() => entry.value?.Panel);

function closeAndRestoreFocus(): void {
  restoreFocusOnClose.current = true;
  props.onClose();
}

watch(isOpen, (open) => {
  if (open) return;
  if (!restoreFocusOnClose.current) return;
  restoreFocusOnClose.current = false;
  readNavTrigger(rootRef.value)?.focus();
});

watch(isOpen, (open) => {
  if (!open) return;

  const onPointerDown = (event: PointerEvent) => {
    const root = rootRef.value;
    const target = event.target;
    if (!(root && target instanceof Node)) return;
    if (root.contains(target)) return;
    restoreFocusOnClose.current = false;
    props.onClose();
  };

  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key !== "Escape") return;
    event.preventDefault();
    closeAndRestoreFocus();
  };

  document.addEventListener("pointerdown", onPointerDown);
  document.addEventListener("keydown", onKeyDown);
  onWatcherCleanup(() => {
    document.removeEventListener("pointerdown", onPointerDown);
    document.removeEventListener("keydown", onKeyDown);
  });
}, { immediate: true });
</script>

<template>
  <div ref="root" class="interactive-demo-nav-item">
    <slot />
    <ToolbarPanelHost
      v-if="entry && OpenPanel"
      :ariaLabel="entry.title"
      :align="align"
    >
      <component
        :is="OpenPanel"
        :get-grid="getGrid"
        :on-close="closeAndRestoreFocus"
        :floating-filters-enabled="floatingFiltersEnabled"
        :on-floating-filters-change="onFloatingFiltersChange"
        :density="density"
        :on-density-change="onDensityChange"
        :grouped-headers-enabled="groupedHeadersEnabled"
        :on-grouped-headers-change="onGroupedHeadersChange"
        :pagination-enabled="paginationEnabled"
        :on-pagination-change="onPaginationChange"
        :theme-preference="themePreference"
        :on-theme-preference-change="onThemePreferenceChange"
        :on-status="onStatus"
      />
    </ToolbarPanelHost>
  </div>
</template>
