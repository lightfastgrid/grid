<script setup lang="ts">
import { preventToolbarFocusSteal } from "../preventToolbarFocusSteal.ts";

defineProps<{
  title: string;
  description?: string;
  badge?: string;
  selected: boolean;
}>();

const emit = defineEmits<{
  select: [];
}>();
</script>

<template>
  <button
    type="button"
    role="radio"
    :aria-checked="selected"
    :class="['interactive-demo-panel-radio', selected ? 'is-selected' : ''].filter(Boolean).join(' ')"
    @mousedown="preventToolbarFocusSteal"
    @click="emit('select')"
  >
    <span class="interactive-demo-panel-radio-mark" aria-hidden="true" />
    <span class="interactive-demo-panel-radio-text">
      <span class="interactive-demo-panel-radio-title-row">
        <span class="interactive-demo-panel-radio-title">{{ title }}</span>
        <span v-if="badge" class="interactive-demo-panel-radio-badge">{{ badge }}</span>
      </span>
      <span v-if="description" class="interactive-demo-panel-radio-desc">{{ description }}</span>
    </span>
  </button>
</template>
