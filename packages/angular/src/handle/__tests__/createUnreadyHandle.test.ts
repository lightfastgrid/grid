import { describe, expect, it } from 'vitest';

import { ANGULAR_GRID_NOT_READY } from '../../types';
import {
  createUnreadyHandle,
  UNREADY_HANDLE_METHODS,
} from '../createUnreadyHandle';

describe('createUnreadyHandle', () => {
  it('throws LFG_ANGULAR_GRID_NOT_READY from every GridApi method including setOverlays', () => {
    const handle = createUnreadyHandle();
    expect(UNREADY_HANDLE_METHODS).toContain('setOverlays');
    for (const method of UNREADY_HANDLE_METHODS) {
      expect(() =>
        (handle[method] as (...args: never[]) => unknown)(),
      ).toThrowError(
        expect.objectContaining({ code: ANGULAR_GRID_NOT_READY }),
      );
    }
    expect('getInstance' in handle).toBe(false);
  });

  it('keeps a stable method table', () => {
    const handle = createUnreadyHandle();
    expect(handle.clearSelection).toBe(handle.setOverlays);
  });
});
