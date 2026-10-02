<script setup lang="ts">
import { h, useTemplateRef } from 'vue';
import {
  LightFastGrid,
  type VueLightFastGridHandle,
} from '@lightfastgrid/vue';

type Order = { id: string; customer: string; total: number };

const rows: Order[] = [{ id: 'order-1001', customer: 'Acme', total: 1200 }];
const columns = [
  { field: 'customer', headerName: 'Customer' },
  { field: 'total', headerName: 'Total' },
];
const gridRef = useTemplateRef<VueLightFastGridHandle>('grid');

function onSelectionChanged(event: { selectedCount: number }): void {
  void event.selectedCount;
  void gridRef.value;
}

function onGridReady(): void {}

void h(LightFastGrid, {
  rows,
  columns,
  onSelectionChanged: (event) => {
    const selectedCount: number = event.selectedCount;
    void selectedCount;
  },
  onGridReady: () => {},
});
</script>

<template>
  <LightFastGrid
    ref="grid"
    class="orders-grid"
    :rows="rows"
    :columns="columns"
    :height="420"
    @selection-changed="onSelectionChanged"
    @grid-ready="onGridReady"
  />
  <LightFastGrid
    :rows="rows"
    :columns="columns"
    :height="420"
    @selection-changed="
      (event) => {
        const selectedCount: number = event.selectedCount;
        void selectedCount;
      }
    "
    @grid-ready="() => {}"
  />
</template>
