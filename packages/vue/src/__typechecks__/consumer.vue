<script setup lang="ts">
import { useTemplateRef } from 'vue';

import { LightFastGrid } from '../index';
import type { VueLightFastGridHandle } from '../types';

type Order = { id: string; customer: string; total: number };

const rows: Order[] = [
  { id: 'order-1001', customer: 'Acme', total: 1200 },
];
const columns = [
  { field: 'customer', headerName: 'Customer' },
  { field: 'total', headerName: 'Total' },
];
const gridRef = useTemplateRef<VueLightFastGridHandle>('grid');

function onSelectionChanged(event: {
  selectedCount: number;
}): void {
  const count: number = event.selectedCount;
  void count;
  void gridRef.value?.getRows;
}

function onGridReady(): void {}
</script>

<template>
  <LightFastGrid
    ref="grid"
    class="orders-grid"
    :rows="rows"
    :columns="columns"
    :get-row-id="(row) => String(row.id)"
    :height="420"
    :accessibility="{ ariaLabel: 'Orders' }"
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
