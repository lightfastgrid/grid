import type { GridCreateOptions, GridEventCallbacks } from '@lightfastgrid/core';
import {
  Grid,
  subscribeGridEventCallbacks,
} from '@lightfastgrid/core';

import { cleanupGridLifecycle } from './cleanupGridLifecycle';

/**
 * Authorized Angular lifecycle owner for `new Grid(...)`. Other Angular source
 * must not construct Grid.
 */
export function createMountedGrid(
  host: HTMLElement,
  coreOptions: GridCreateOptions,
  getCallbacks: () => Readonly<GridEventCallbacks>,
  bindGrid: (grid: Grid) => void,
  bindUnsubscribe: (unsubscribe: () => void) => void,
  invalidateBeforeCleanup: () => void,
  drainLeases: () => void,
  claimCleanup: () => boolean,
): { grid: Grid; unsubscribe: () => void } {
  let grid: Grid | undefined;
  let unsubscribe: (() => void) | undefined;
  try {
    grid = new Grid(coreOptions);
    bindGrid(grid);
    unsubscribe = subscribeGridEventCallbacks(grid, getCallbacks);
    bindUnsubscribe(unsubscribe);
    grid.mount(host);
  } catch (error) {
    invalidateBeforeCleanup();
    if (grid !== undefined && claimCleanup()) {
      try {
        cleanupGridLifecycle(grid, unsubscribe);
      } catch (cleanupError) {
        void cleanupError;
      }
    }
    try {
      drainLeases();
    } catch (drainError) {
      void drainError;
    }
    throw error;
  }
  return { grid, unsubscribe };
}
