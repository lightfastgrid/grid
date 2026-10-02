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
