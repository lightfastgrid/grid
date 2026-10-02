<script setup lang="ts">
import { preventToolbarFocusSteal } from "../preventToolbarFocusSteal.ts";

withDefaults(
  defineProps<{
    title: string;
    description?: string;
    disabled?: boolean;
  }>(),
  { disabled: false },
);

const emit = defineEmits<{
  click: [];
}>();
</script>

<template>
  <button
    type="button"
    class="interactive-demo-panel-action"
    :disabled="disabled"
    @mousedown="preventToolbarFocusSteal"
    @click="emit('click')"
  >
    <span class="interactive-demo-panel-action-icon" aria-hidden="true">
      <slot name="icon" />
    </span>
    <span class="interactive-demo-panel-action-text">
      <span class="interactive-demo-panel-action-title">{{ title }}</span>
      <span v-if="description" class="interactive-demo-panel-action-desc">
        {{ description }}
      </span>
    </span>
    <span v-if="$slots.trailing" class="interactive-demo-panel-action-trailing" aria-hidden="true">
      <slot name="trailing" />
    </span>
  </button>
</template>
