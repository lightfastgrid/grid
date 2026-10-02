import type { Grid } from '@lightfastgrid/core';
import { describe, expect, it, vi } from 'vitest';

import { cleanupGridLifecycle, teardownGridSession } from '../cleanupGridLifecycle';

function thrownValue(work: () => void): unknown {
  try {
    work();
    return 'did-not-throw';
  } catch (error) {
    return error;
  }
}

describe('cleanupGridLifecycle', () => {
  it('unsubscribes before destroy and preserves the first ordinary error', () => {
    const order: string[] = [];
    const first = new Error('unsubscribe failed');
    const unsubscribe = (): void => {
      order.push('unsubscribe');
      throw first;
    };
    const grid = {
      destroy(): void {
        order.push('destroy');
        throw new Error('destroy failed');
      },
    } as unknown as Grid;

    expect(thrownValue(() => cleanupGridLifecycle(grid, unsubscribe))).toBe(
      first,
    );
    expect(order).toEqual(['unsubscribe', 'destroy']);
  });

  it('rethrows an undefined unsubscribe error after attempting destroy', () => {
    const destroy = vi.fn(() => {
      throw new Error('destroy failed');
    });
    const grid = { destroy } as unknown as Grid;
    expect(
      thrownValue(() =>
        cleanupGridLifecycle(grid, () => {
          throw undefined;
        }),
      ),
    ).toBeUndefined();
    expect(destroy).toHaveBeenCalledOnce();
  });

  it('rethrows an undefined destroy error when unsubscribe succeeds', () => {
    const unsubscribe = vi.fn();
    const grid = {
      destroy(): void {
        throw undefined;
      },
    } as unknown as Grid;
    expect(
      thrownValue(() => cleanupGridLifecycle(grid, unsubscribe)),
    ).toBeUndefined();
    expect(unsubscribe).toHaveBeenCalledOnce();
  });

  it('still destroys when unsubscribe is missing', () => {
    const destroy = vi.fn();
    const grid = { destroy } as unknown as Grid;
    cleanupGridLifecycle(grid, undefined);
    expect(destroy).toHaveBeenCalledOnce();
  });
});

describe('teardownGridSession', () => {
  it('cancels pending work before unsubscribe/destroy and keeps going after cancel throws', () => {
    const order: string[] = [];
    const cancelError = undefined;
    const grid = {
      destroy(): void {
        order.push('destroy');
      },
    } as unknown as Grid;

    expect(
      thrownValue(() =>
        teardownGridSession(
          () => {
            order.push('cancel');
            throw cancelError;
          },
          grid,
          () => {
            order.push('unsubscribe');
          },
          true,
        ),
      ),
    ).toBeUndefined();
    expect(order).toEqual(['cancel', 'unsubscribe', 'destroy']);
  });

  it('skips grid cleanup when another owner already claimed it', () => {
    const destroy = vi.fn();
    const unsubscribe = vi.fn();
    const drain = vi.fn();
    const grid = { destroy } as unknown as Grid;
    const cancelError = new Error('cancel failed');
    expect(
      thrownValue(() =>
        teardownGridSession(
          () => {
            throw cancelError;
          },
          grid,
          unsubscribe,
          false,
          drain,
        ),
      ),
    ).toBe(cancelError);
    expect(unsubscribe).not.toHaveBeenCalled();
    expect(destroy).not.toHaveBeenCalled();
    expect(drain).toHaveBeenCalledOnce();
  });

  it('drains leases after destroy throws and still drains when drain throws', () => {
    const order: string[] = [];
    const destroyError = new Error('destroy failed');
    const grid = {
      destroy(): void {
        order.push('destroy');
        throw destroyError;
      },
    } as unknown as Grid;
    expect(
      thrownValue(() =>
        teardownGridSession(
          () => {
            order.push('cancel');
          },
          grid,
          () => {
            order.push('unsubscribe');
          },
          true,
          () => {
            order.push('drain');
            throw undefined;
          },
        ),
      ),
    ).toBe(destroyError);
    expect(order).toEqual(['cancel', 'unsubscribe', 'destroy', 'drain']);
  });
});
