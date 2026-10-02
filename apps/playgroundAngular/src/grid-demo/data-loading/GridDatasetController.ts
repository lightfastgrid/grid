import type { LightFastGridColumnInput, RowData } from '@lightfastgrid/core';

import {
  type GridDataset,
  loadGridDataset,
  resolveGridDatasetUrl,
} from './loadGridDataset.ts';

export interface GridDatasetSnapshot {
  readonly url: string;
  readonly rows: RowData[];
  readonly columns: LightFastGridColumnInput[];
  readonly loading: boolean;
  readonly error: string | null;
}

export interface GridDatasetControllerOptions {
  readonly load?: (
    url: string,
    options: { signal: AbortSignal },
  ) => Promise<GridDataset>;
}

export interface GridDatasetController {
  replace(url?: string): Promise<void>;
  getSnapshot(): GridDatasetSnapshot;
  subscribe(listener: () => void): () => void;
  destroy(): void;
}

function nextGeneration(generation: number): number {
  return generation === Number.MAX_SAFE_INTEGER ? 1 : generation + 1;
}

function createSnapshot(
  url: string,
  rows: RowData[],
  columns: LightFastGridColumnInput[],
  loading: boolean,
  error: string | null,
): GridDatasetSnapshot {
  return Object.freeze({ url, rows, columns, loading, error });
}

/**
 * Owns one replaceable dataset request without any framework state dependency.
 * Aborting is best-effort; the generation check is the stale-commit authority.
 */
export function createGridDatasetController(
  options: GridDatasetControllerOptions = {},
): GridDatasetController {
  const load = options.load ?? loadGridDataset;
  let generation = 0;
  let destroyed = false;
  let abortController: AbortController | null = null;
  let snapshot = createSnapshot(resolveGridDatasetUrl(), [], [], false, null);
  const listeners = new Set<() => void>();

  function publish(next: GridDatasetSnapshot): void {
    snapshot = next;
    for (const listener of listeners) listener();
  }

  return {
    async replace(url = resolveGridDatasetUrl()) {
      if (destroyed) {
        throw new Error('Dataset controller is destroyed.');
      }

      abortController?.abort();
      abortController = new AbortController();
      generation = nextGeneration(generation);
      const owner = generation;
      const signal = abortController.signal;
      publish(createSnapshot(url, [], [], true, null));

      try {
        const dataset = await load(url, { signal });
        if (signal.aborted || generation !== owner) return;
        abortController = null;
        publish(
          createSnapshot(
            url,
            dataset.rowData,
            dataset.columnDefs,
            false,
            null,
          ),
        );
      } catch (error) {
        if (signal.aborted || generation !== owner) return;
        abortController = null;
        publish(
          createSnapshot(
            url,
            [],
            [],
            false,
            error instanceof Error ? error.message : 'Failed to load dataset',
          ),
        );
      }
    },
    getSnapshot: () => snapshot,
    subscribe(listener) {
      if (destroyed) return () => undefined;
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    destroy() {
      if (destroyed) return;
      destroyed = true;
      generation = nextGeneration(generation);
      abortController?.abort();
      abortController = null;
      listeners.clear();
    },
  };
}
