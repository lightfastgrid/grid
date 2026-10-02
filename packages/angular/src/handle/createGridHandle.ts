import type { Grid } from '@lightfastgrid/core';

import { adaptOverlays } from '../renderers/adaptOverlays';
import type { MountRenderer } from '../renderers/createRendererLeaseOwner';
import type {
  AngularGridOverlaysOptions,
  AngularLightFastGridHandle,
} from '../types';

import {
  createAngularGridNotReadyError,
  UNREADY_HANDLE_METHODS,
} from './createUnreadyHandle';

export function createGridHandle(
  getLiveGrid: () => Grid | null,
  runOutsideAngular: <T>(work: () => T) => T,
  mountRenderer: MountRenderer,
): AngularLightFastGridHandle {
  const requireLiveGrid = (): Grid => {
    const grid = getLiveGrid();
    if (grid === null) {
      throw createAngularGridNotReadyError();
    }
    return grid;
  };

  const methods: Record<string, (...args: never[]) => unknown> = {};
  for (const method of UNREADY_HANDLE_METHODS) {
    if (method === 'setOverlays') {
      methods.setOverlays = ((overlays?: AngularGridOverlaysOptions) => {
        const grid = requireLiveGrid();
        runOutsideAngular(() => {
          grid.setOverlays(adaptOverlays(overlays, mountRenderer));
        });
      }) as (...args: never[]) => unknown;
      continue;
    }
    methods[method] = (...args: never[]) => {
      const grid = requireLiveGrid();
      return runOutsideAngular(() =>
        (grid[method] as (...methodArgs: never[]) => unknown)(...args),
      );
    };
  }
  return methods as AngularLightFastGridHandle;
}
