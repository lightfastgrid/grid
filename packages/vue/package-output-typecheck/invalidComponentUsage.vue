<script setup lang="ts">
import { h } from 'vue';
import { LightFastGrid } from '@lightfastgrid/vue';

void h(LightFastGrid, {
  rows: [],
  columns: [{ field: 'customer' }],
  onSelectionChanged: (event) => {
    const selectedCount: number = event.selectedCount;
    void selectedCount;
  },
  onGridReady: () => {},
});

void h(LightFastGrid, {
  rows: [],
  columns: [],
  // @ts-expect-error selection-changed does not accept a string payload
  onSelectionChanged: (_payload: string) => {},
});

void h(LightFastGrid, {
  rows: [],
  columns: [],
  // @ts-expect-error grid-ready does not take an argument
  onGridReady: (_arg: unknown) => {},
});

void h(LightFastGrid, {
  // @ts-expect-error rows must be row data, not a number
  rows: 1,
  columns: [],
});
</script>

<template>
  <LightFastGrid
    :rows="[]"
    :columns="[{ field: 'customer' }]"
    @selection-changed="
      (event) => {
        const selectedCount: number = event.selectedCount;
        void selectedCount;
      }
    "
    @grid-ready="() => {}"
  />
  <!-- @vue-expect-error selection-changed does not accept a string payload -->
  <LightFastGrid
    :rows="[]"
    :columns="[]"
    @selection-changed="(_payload: string) => {}"
  />
  <!-- @vue-expect-error grid-ready does not take an argument -->
  <LightFastGrid
    :rows="[]"
    :columns="[]"
    @grid-ready="(_arg: unknown) => {}"
  />
  <!-- @vue-expect-error rows must be row data, not a number -->
  <LightFastGrid :rows="1" :columns="[]" />
</template>
