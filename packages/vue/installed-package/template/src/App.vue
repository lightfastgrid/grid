<script setup lang="ts">
import { ref, useTemplateRef } from 'vue';
import {
  LightFastGrid,
  type VueLightFastGridHandle,
} from '@lightfastgrid/vue';

type Order = { id: string; customer: string };

const rows: Order[] = [
  { id: 'r1', customer: 'Zeta' },
  { id: 'r2', customer: 'Alpha' },
  { id: 'r3', customer: 'Mu' },
];
const columns = [{ field: 'customer', headerName: 'Customer' }];
const mounted = ref(true);
const gridRef = useTemplateRef<VueLightFastGridHandle>('grid');

function onGridReady(): void {
  (
    window as Window & { __lfgHandle?: VueLightFastGridHandle | null }
  ).__lfgHandle = gridRef.value;
}
</script>

<template>
  <div>
    <button id="toggle-grid" type="button" @click="mounted = !mounted">
      Toggle
    </button>
    <div class="grid-host" style="height: 420px">
      <LightFastGrid
        v-if="mounted"
        ref="grid"
        class="installed-consumer-grid"
        :rows="rows"
        :columns="columns"
        :get-row-id="(row) => String(row.id)"
        :execution="{
          thresholds: { sort: 1, filter: 1, quickSearch: 1, csvExport: 1 },
        }"
        :height="420"
        :accessibility="{ ariaLabel: 'Installed consumer' }"
        @grid-ready="onGridReady"
      />
    </div>
  </div>
</template>
