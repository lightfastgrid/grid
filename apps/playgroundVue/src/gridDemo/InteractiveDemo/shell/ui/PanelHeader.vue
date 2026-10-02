<script setup lang="ts">
import { preventToolbarFocusSteal } from "../preventToolbarFocusSteal.ts";

defineProps<{
  title: string;
}>();

const emit = defineEmits<{
  close: [];
}>();
</script>

<template>
  <div class="interactive-demo-panel-heading">
    <strong class="interactive-demo-panel-heading-title">{{ title }}</strong>
    <button
      type="button"
      class="interactive-demo-panel-heading-close"
      aria-label="Close"
      @mousedown="preventToolbarFocusSteal"
      @click="emit('close')"
    >
      ×
    </button>
  </div>
</template>
