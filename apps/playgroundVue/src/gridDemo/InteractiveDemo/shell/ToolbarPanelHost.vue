<script lang="ts">
export type ToolbarPanelAlign = "start" | "end";
</script>

<script setup lang="ts">
import { preventToolbarFocusSteal } from "./preventToolbarFocusSteal.ts";

withDefaults(
  defineProps<{
    ariaLabel: string;
    align?: ToolbarPanelAlign;
  }>(),
  { align: "start" },
);
</script>

<template>
  <div
    class="interactive-demo-panel"
    :data-align="align"
    role="dialog"
    :aria-modal="false"
    :aria-label="ariaLabel"
    @mousedown="preventToolbarFocusSteal"
  >
    <slot />
  </div>
</template>
