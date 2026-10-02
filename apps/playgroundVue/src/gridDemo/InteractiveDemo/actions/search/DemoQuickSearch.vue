<script setup lang="ts">
import { onMounted, onUnmounted, onWatcherCleanup, ref, useId, useTemplateRef, watch } from "vue";

import type { DemoGridGetter } from "../../runtime/types.ts";
import { IconSearch } from "../../shell/ToolbarIcons.ts";

const SEARCH_DEBOUNCE_MS = 120;

const props = defineProps<{
  getGrid: DemoGridGetter;
  /** Challenge choreography only; never writes through to the grid. */
  visualValue?: string;
}>();

const searchId = useId();
const searchRef = useTemplateRef<HTMLInputElement>("search");
const searchText = ref("");

function onWindowKeyDown(event: KeyboardEvent): void {
  if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
    event.preventDefault();
    searchRef.value?.focus();
  }
}

onMounted(() => {
  window.addEventListener("keydown", onWindowKeyDown);
});
onUnmounted(() => {
  window.removeEventListener("keydown", onWindowKeyDown);
});

watch(
  [searchText, () => props.visualValue, () => props.getGrid],
  () => {
    if (props.visualValue !== undefined) return;
    const handle = props.getGrid();
    if (!handle) return;
    const timer = window.setTimeout(() => {
      const keepFocus = document.activeElement === searchRef.value;
      handle.setQuickFilterText(searchText.value);
      // Quick-search DOM sync can recycle grid widgets and restore surface
      // focus; put the caret back when the user was still typing here.
      if (keepFocus) {
        searchRef.value?.focus({ preventScroll: true });
      }
    }, SEARCH_DEBOUNCE_MS);
    onWatcherCleanup(() => window.clearTimeout(timer));
  },
  { immediate: true },
);
</script>

<template>
  <label class="interactive-demo-search" :for="searchId">
    <span class="interactive-demo-search-icon" aria-hidden="true">
      <IconSearch />
    </span>
    <input
      ref="search"
      :id="searchId"
      type="search"
      :value="visualValue ?? searchText"
      placeholder="Search..."
      autocomplete="off"
      data-demo-anchor="search"
      @input="searchText = ($event.target as HTMLInputElement).value"
    >
    <kbd class="interactive-demo-search-kbd">⌘K</kbd>
  </label>
</template>
