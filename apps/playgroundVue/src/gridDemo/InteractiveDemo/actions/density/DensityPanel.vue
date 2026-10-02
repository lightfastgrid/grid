<script setup lang="ts">
import type { InteractiveDemoPanelProps } from "../../runtime/types.ts";
import PanelHeader from "../../shell/ui/PanelHeader.vue";
import PanelInfoFooter from "../../shell/ui/PanelInfoFooter.vue";
import PanelRadioRow from "../../shell/ui/PanelRadioRow.vue";

import { DEMO_DENSITY_OPTIONS } from "./densityOptions.ts";

/**
 * Density dropdown — controlled theme density only (architecture actions/*).
 * Does not call the grid handle; parent owns React `theme.density`.
 */
withDefaults(defineProps<InteractiveDemoPanelProps>(), {
  density: "standard",
});
</script>

<template>
  <div class="interactive-demo-panel-stack">
    <PanelHeader title="Density" @close="onClose" />

    <div
      class="interactive-demo-density-list"
      role="radiogroup"
      aria-label="Grid density"
    >
      <PanelRadioRow
        v-for="option in DEMO_DENSITY_OPTIONS"
        :key="option.value"
        :title="option.label"
        :description="option.description"
        :selected="density === option.value"
        @select="onDensityChange?.(option.value)"
      />
    </div>

    <PanelInfoFooter>
      Density changes are saved to your browser.
    </PanelInfoFooter>
  </div>
</template>
