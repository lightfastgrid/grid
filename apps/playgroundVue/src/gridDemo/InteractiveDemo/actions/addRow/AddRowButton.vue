<script setup lang="ts">
import type { DemoGridGetter } from "../../runtime/types.ts";
import { preventToolbarFocusSteal } from "../../shell/preventToolbarFocusSteal.ts";

import { addDemoRow } from "./addDemoRow.ts";

defineProps<{
  getGrid: DemoGridGetter;
}>();
</script>

<template>
  <button
    type="button"
    class="interactive-demo-btn interactive-demo-btn-primary"
    @mousedown="preventToolbarFocusSteal"
    @click="addDemoRow(getGrid)"
  >
    <span aria-hidden="true">+</span>
    Add Row
  </button>
</template>
