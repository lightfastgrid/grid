<script setup lang="ts">
import { preventToolbarFocusSteal } from "./preventToolbarFocusSteal.ts";
import { IconChevronDown } from "./ToolbarIcons.ts";

defineProps<{
  label: string;
  active?: boolean;
  primary?: boolean;
  chevron?: boolean;
  badge?: number;
  title?: string;
  ariaLabel?: string;
  demoAnchor?: string;
}>();

const emit = defineEmits<{
  click: [];
}>();
</script>

<template>
  <button
    type="button"
    :class="[
      'interactive-demo-btn',
      primary ? 'interactive-demo-btn-primary' : '',
      active ? 'is-active' : '',
    ].filter(Boolean).join(' ')"
    :title="title ?? label"
    :aria-label="ariaLabel"
    :aria-expanded="active"
    :aria-pressed="active"
    aria-haspopup="dialog"
    :data-demo-anchor="demoAnchor"
    @mousedown="preventToolbarFocusSteal"
    @click="emit('click')"
  >
    <span class="interactive-demo-btn-icon"><slot name="icon" /></span>
    <span class="interactive-demo-btn-label">{{ label }}</span>
    <span v-if="typeof badge === 'number' && badge > 0" class="interactive-demo-badge">{{ badge }}</span>
    <span v-if="chevron" class="interactive-demo-btn-chevron">
      <IconChevronDown />
    </span>
  </button>
</template>
