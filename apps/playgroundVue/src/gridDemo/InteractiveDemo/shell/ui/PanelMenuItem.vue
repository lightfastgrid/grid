<script setup lang="ts">
import { preventToolbarFocusSteal } from "../preventToolbarFocusSteal.ts";

withDefaults(
  defineProps<{
    title: string;
    hint?: string;
    disabled?: boolean;
    selected?: boolean;
  }>(),
  { disabled: false, selected: false },
);

const emit = defineEmits<{
  click: [];
}>();
</script>

<template>
  <button
    type="button"
    :class="[
      'interactive-demo-panel-menu-item',
      selected ? 'is-selected' : '',
    ].filter(Boolean).join(' ')"
    :disabled="disabled"
    :aria-pressed="selected"
    @mousedown="preventToolbarFocusSteal"
    @click="emit('click')"
  >
    <span class="interactive-demo-panel-menu-icon" aria-hidden="true">
      <slot name="icon" />
    </span>
    <span class="interactive-demo-panel-menu-title">{{ title }}</span>
    <span v-if="hint" class="interactive-demo-panel-menu-hint">{{ hint }}</span>
  </button>
</template>
