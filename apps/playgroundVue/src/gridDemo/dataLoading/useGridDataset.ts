import type { LightFastGridColumnInput, RowData } from "@lightfastgrid/core";
import { computed, type ComputedRef, type MaybeRefOrGetter,shallowRef, toValue, watch } from "vue";

import { loadGridDataset, resolveGridDatasetUrl } from "./loadGridDataset";

export interface GridDatasetState {
  rows: RowData[];
  columns: LightFastGridColumnInput[];
  loading: boolean;
  error: string | null;
}

interface DatasetSnapshot {
  url: string;
  rows: RowData[];
  columns: LightFastGridColumnInput[];
  loading: boolean;
  error: string | null;
}

/**
 * Dataset loading for gridDemo — mirrors apps/docs/features/overlays.md
 * ("Loading remote data"): mount the grid, set `loading` until fetch completes.
 */
export function useGridDataset(
  url?: MaybeRefOrGetter<string | undefined>,
): {
  rows: ComputedRef<RowData[]>;
  columns: ComputedRef<LightFastGridColumnInput[]>;
  loading: ComputedRef<boolean>;
  error: ComputedRef<string | null>;
} {
  const datasetUrl = computed(() => toValue(url) ?? resolveGridDatasetUrl());
  const snapshot = shallowRef<DatasetSnapshot>({
    url: datasetUrl.value,
    rows: [],
    columns: [],
    loading: true,
    error: null,
  });

  watch(
    datasetUrl,
    (nextUrl, _prev, onCleanup) => {
      const abortController = new AbortController();
      onCleanup(() => abortController.abort());

      void loadGridDataset(nextUrl, { signal: abortController.signal })
        .then((dataset) => {
          snapshot.value = {
            url: nextUrl,
            rows: dataset.rowData,
            columns: dataset.columnDefs,
            loading: false,
            error: null,
          };
        })
        .catch((err: unknown) => {
          if (abortController.signal.aborted) return;
          console.error(err);
          snapshot.value = {
            url: nextUrl,
            rows: [],
            columns: [],
            loading: false,
            error:
              err instanceof Error ? err.message : "Failed to load dataset",
          };
        });
    },
    { immediate: true },
  );

  const rows = computed(() => snapshot.value.rows);
  const columns = computed(() => snapshot.value.columns);
  const loading = computed(
    () => snapshot.value.loading || snapshot.value.url !== datasetUrl.value,
  );
  const error = computed(() => snapshot.value.error);

  return { rows, columns, loading, error };
}
