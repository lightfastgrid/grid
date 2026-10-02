<script setup lang="ts">
import { ref } from "vue";

import type { InteractiveDemoPanelProps } from "../../runtime/types.ts";
import { preventToolbarFocusSteal } from "../../shell/preventToolbarFocusSteal.ts";
import PanelDivider from "../../shell/ui/PanelDivider.vue";
import PanelHeader from "../../shell/ui/PanelHeader.vue";
import PanelInfoFooter from "../../shell/ui/PanelInfoFooter.vue";
import PanelMenuItem from "../../shell/ui/PanelMenuItem.vue";
import PanelToggleRow from "../../shell/ui/PanelToggleRow.vue";

import { applyDemoOverlay } from "./commands/demoOverlayActions.ts";
import { resetDemoSettings } from "./commands/resetDemoSettings.ts";
import {
  DEMO_OVERLAY_OPTIONS,
  DEMO_THEME_OPTIONS,
  type DemoOverlayKind,
  type DemoSettingsSnapshot,
  type DemoThemePreference,
} from "./commands/settingsPanelModel.ts";
import {
  IconFloatingFilters,
  IconGroupedHeaders,
  IconOverlayHide,
  IconOverlayLoading,
  IconOverlayNoMatching,
  IconOverlayNoRows,
  IconPagination,
  IconResetDemo,
  IconThemeDark,
  IconThemeLight,
  IconThemeSystem,
} from "./settingsPanelIcons.ts";

export type SettingsPanelProps = InteractiveDemoPanelProps & {
  floatingFiltersEnabled?: boolean;
  onFloatingFiltersChange?: (enabled: boolean) => void;
  groupedHeadersEnabled?: boolean;
  onGroupedHeadersChange?: (enabled: boolean) => void;
  paginationEnabled?: boolean;
  onPaginationChange?: (enabled: boolean) => void;
  themePreference?: DemoThemePreference;
  onThemePreferenceChange?: (preference: DemoThemePreference) => void;
};

function overlayIcon(kind: DemoOverlayKind) {
  if (kind === "loading") return IconOverlayLoading;
  if (kind === "noRows") return IconOverlayNoRows;
  if (kind === "noMatchingRows") return IconOverlayNoMatching;
  return IconOverlayHide;
}

function themeIcon(value: DemoThemePreference) {
  if (value === "light") return IconThemeLight;
  if (value === "dark") return IconThemeDark;
  return IconThemeSystem;
}

/**
 * Settings panel — demo chrome toggles / theme / overlays / reset (§5.5).
 * Controlled props come from parent; overlay + reset use `getGrid()`.
 */
const props = withDefaults(defineProps<SettingsPanelProps>(), {
  floatingFiltersEnabled: true,
  groupedHeadersEnabled: true,
  paginationEnabled: true,
  themePreference: "dark",
});

const demoOverlayKind = ref<DemoOverlayKind>(null);

function applyChrome(next: DemoSettingsSnapshot) {
  props.onGroupedHeadersChange?.(next.groupedHeadersEnabled);
  props.onFloatingFiltersChange?.(next.floatingFiltersEnabled);
  props.onPaginationChange?.(next.paginationEnabled);
  props.onThemePreferenceChange?.(next.themePreference);
  demoOverlayKind.value = next.demoOverlayKind;
}

function selectOverlay(kind: DemoOverlayKind) {
  demoOverlayKind.value = kind;
  applyDemoOverlay(props.getGrid, kind);
}

function resetDemo() {
  resetDemoSettings(props.getGrid, applyChrome);
}
</script>

<template>
  <div class="interactive-demo-settings-root interactive-demo-panel-stack">
    <PanelHeader title="Settings" @close="onClose" />

    <div class="interactive-demo-settings-toggles">
      <PanelToggleRow
        label="Grouped headers"
        :checked="groupedHeadersEnabled"
        @change="(enabled) => onGroupedHeadersChange?.(enabled)"
      >
        <template #icon>
          <IconGroupedHeaders />
        </template>
      </PanelToggleRow>
      <PanelToggleRow
        label="Floating filters"
        :checked="floatingFiltersEnabled"
        @change="(enabled) => onFloatingFiltersChange?.(enabled)"
      >
        <template #icon>
          <IconFloatingFilters />
        </template>
      </PanelToggleRow>
      <PanelToggleRow
        label="Pagination"
        :checked="paginationEnabled"
        @change="(enabled) => onPaginationChange?.(enabled)"
      >
        <template #icon>
          <IconPagination />
        </template>
      </PanelToggleRow>
    </div>

    <PanelDivider />

    <section class="interactive-demo-settings-section">
      <h3 class="interactive-demo-settings-section-title">Theme</h3>
      <div
        class="interactive-demo-settings-theme"
        role="radiogroup"
        aria-label="Theme"
      >
        <button
          v-for="option in DEMO_THEME_OPTIONS"
          :key="option.value"
          type="button"
          role="radio"
          :aria-checked="themePreference === option.value"
          :class="`interactive-demo-settings-theme-btn${
            themePreference === option.value ? ' is-selected' : ''
          }`"
          @mousedown="preventToolbarFocusSteal"
          @click="onThemePreferenceChange?.(option.value)"
        >
          <span aria-hidden="true">
            <component :is="themeIcon(option.value)" />
          </span>
          {{ option.label }}
        </button>
      </div>
    </section>

    <PanelDivider />

    <section class="interactive-demo-settings-section">
      <h3 class="interactive-demo-settings-section-title">
        Demo overlays
      </h3>
      <div class="interactive-demo-settings-overlays">
        <PanelMenuItem
          v-for="option in DEMO_OVERLAY_OPTIONS"
          :key="option.label"
          :title="option.label"
          :selected="demoOverlayKind === option.value"
          @click="selectOverlay(option.value)"
        >
          <template #icon>
            <component :is="overlayIcon(option.value)" />
          </template>
        </PanelMenuItem>
      </div>
    </section>

    <PanelDivider />

    <section class="interactive-demo-settings-section">
      <h3 class="interactive-demo-settings-section-title">Reset demo</h3>
      <button
        type="button"
        class="interactive-demo-settings-reset"
        @mousedown="preventToolbarFocusSteal"
        @click="resetDemo"
      >
        <span aria-hidden="true">
          <IconResetDemo />
        </span>
        Reset complete demo
      </button>
    </section>

    <PanelInfoFooter>
      Settings affect the demo only and are not saved to your data.
    </PanelInfoFooter>
  </div>
</template>
