import type { Grid } from '@lightfastgrid/core';

export function cleanupGridLifecycle(
  grid: Grid,
  unsubscribeCallbacks: (() => void) | undefined,
): void {
  let failed = false;
  let firstError: unknown;
  try {
    unsubscribeCallbacks?.();
  } catch (error) {
    failed = true;
    firstError = error;
  }
  try {
    grid.destroy();
  } catch (error) {
    if (!failed) {
      failed = true;
      firstError = error;
    }
  }
  if (failed) {
    throw firstError;
  }
}

/**
 * Ordinary teardown: attempt every step even if an earlier step throws.
 * Preserve the first error, including undefined.
 */
export function teardownGridSession(
  cancelPendingWork: () => void,
  grid: Grid | null,
  unsubscribeCallbacks: (() => void) | undefined,
  shouldCleanupGrid: boolean,
  drainLeases: () => void = () => undefined,
): void {
  let failed = false;
  let firstError: unknown;
  try {
    cancelPendingWork();
  } catch (error) {
    failed = true;
    firstError = error;
  }
  try {
    if (shouldCleanupGrid && grid !== null) {
      cleanupGridLifecycle(grid, unsubscribeCallbacks);
    }
  } catch (error) {
    if (!failed) {
      failed = true;
      firstError = error;
    }
  }
  try {
    drainLeases();
  } catch (error) {
    if (!failed) {
      failed = true;
      firstError = error;
    }
  }
  if (failed) {
    throw firstError;
  }
}
