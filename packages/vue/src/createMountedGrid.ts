import type { GridCreateOptions, GridEventCallbacks } from '@lightfastgrid/core';
import {
  Grid,
  subscribeGridEventCallbacks,
} from '@lightfastgrid/core';

import { cleanupGridLifecycle } from './cleanupGridLifecycle';

/**
 * Authorized Vue lifecycle owner for `new Grid(...)`. Other Vue source must
 * not construct Grid.
 */
export function createMountedGrid(
  host: HTMLElement,
  coreOptions: GridCreateOptions,
  getCallbacks: () => Readonly<GridEventCallbacks>,
  bindGrid: (grid: Grid) => void,
  invalidateBeforeCleanup: () => void,
  drainLeases: () => void,
): { grid: Grid; unsubscribe: () => void } {
  let grid: Grid | undefined;
  let unsubscribe: (() => void) | undefined;
  try {
    grid = new Grid(coreOptions);
    bindGrid(grid);
    unsubscribe = subscribeGridEventCallbacks(grid, getCallbacks);
    grid.mount(host);
  } catch (error) {
    invalidateBeforeCleanup();
    if (grid !== undefined) {
      try {
        cleanupGridLifecycle(grid, unsubscribe);
      } catch {
        // Preserve the subscription or mount failure.
      }
    }
    try {
      drainLeases();
    } catch {
      // Preserve the subscription or mount failure.
    }
    throw error;
  }
  return { grid, unsubscribe };
}
