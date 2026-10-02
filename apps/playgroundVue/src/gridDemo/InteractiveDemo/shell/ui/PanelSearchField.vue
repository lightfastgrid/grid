<script setup lang="ts">
import { IconSearch } from "../ToolbarIcons.ts";

defineProps<{
  value: string;
  placeholder: string;
  id?: string;
}>();

const emit = defineEmits<{
  change: [value: string];
}>();
</script>

<template>
  <label class="interactive-demo-panel-search" :for="id">
    <span class="interactive-demo-panel-search-icon" aria-hidden="true">
      <IconSearch />
    </span>
    <input
      :id="id"
      type="search"
      :value="value"
      :placeholder="placeholder"
      autocomplete="off"
      @input="emit('change', ($event.target as HTMLInputElement).value)"
    />
  </label>
</template>
