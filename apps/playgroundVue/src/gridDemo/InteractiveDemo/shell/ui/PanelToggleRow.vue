<script setup lang="ts">
defineProps<{
  label: string;
  description?: string;
  checked: boolean;
}>();

const emit = defineEmits<{
  change: [checked: boolean];
}>();
</script>

<template>
  <div class="interactive-demo-panel-toggle">
    <span v-if="$slots.icon" class="interactive-demo-panel-toggle-icon" aria-hidden="true">
      <slot name="icon" />
    </span>
    <span class="interactive-demo-panel-toggle-copy">
      <span class="interactive-demo-panel-toggle-label">{{ label }}</span>
      <span v-if="description" class="interactive-demo-panel-toggle-desc">{{ description }}</span>
    </span>
    <button
      type="button"
      :class="['interactive-demo-switch', checked ? 'is-on' : ''].filter(Boolean).join(' ')"
      role="switch"
      :aria-checked="checked"
      :aria-label="label"
      @click="emit('change', !checked)"
    >
      <span class="interactive-demo-switch-thumb" />
    </button>
  </div>
</template>
