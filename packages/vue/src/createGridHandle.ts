import type { Grid } from '@lightfastgrid/core';

import { adaptOverlays } from './adaptOverlays';
import type { MountRenderer } from './createRendererLeaseOwner';
import {
  createVueGridNotReadyError,
  UNREADY_HANDLE_METHODS,
} from './createUnreadyHandle';
import type { VueGridOverlaysOptions, VueLightFastGridHandle } from './types';

export function createGridHandle(
  getLiveGrid: () => Grid | null,
  mountRenderer: MountRenderer,
): VueLightFastGridHandle {
  const requireLiveGrid = (): Grid => {
    const grid = getLiveGrid();
    if (grid === null) {
      throw createVueGridNotReadyError();
    }
    return grid;
  };

  const methods: Record<string, (...args: never[]) => unknown> = {};
  for (const method of UNREADY_HANDLE_METHODS) {
    if (method === 'setOverlays') {
      methods.setOverlays = ((overlays?: VueGridOverlaysOptions) => {
        requireLiveGrid().setOverlays(adaptOverlays(overlays, mountRenderer));
      }) as (...args: never[]) => unknown;
      continue;
    }
    methods[method] = (...args: never[]) => {
      const grid = requireLiveGrid();
      return (grid[method] as (...methodArgs: never[]) => unknown)(...args);
    };
  }
  return methods as VueLightFastGridHandle;
}
