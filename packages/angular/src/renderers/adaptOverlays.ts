import type { GridOverlayOptions, GridOverlaysOptions } from '@lightfastgrid/core';

import type {
  AngularGridOverlaysOptions,
  AngularOverlayOptions,
} from '../types';

import type { MountRenderer } from './createRendererLeaseOwner';

function adaptOverlayOptions(
  options: AngularOverlayOptions,
  mountRenderer: MountRenderer,
): GridOverlayOptions {
  const { text, className, render } = options;
  if (render === undefined) {
    return { text, className };
  }
  return {
    text,
    className,
    render: ({ host, kind, grid }) => {
      const publicCtx = { kind, grid };
      return mountRenderer(host, () => {
        const result = render(publicCtx);
        if (result === null) {
          return null;
        }
        return {
          template: result.template,
          cleanup: result.cleanup,
          context: publicCtx,
        };
      });
    },
  };
}

export function adaptOverlays(
  overlays: AngularGridOverlaysOptions | undefined,
  mountRenderer: MountRenderer,
): GridOverlaysOptions | undefined {
  if (overlays === undefined) {
    return undefined;
  }

  const adapted: GridOverlaysOptions = {};
  if (overlays.loading !== undefined) {
    adapted.loading = adaptOverlayOptions(overlays.loading, mountRenderer);
  }
  if (overlays.noRows !== undefined) {
    adapted.noRows = adaptOverlayOptions(overlays.noRows, mountRenderer);
  }
  if (overlays.noMatchingRows !== undefined) {
    adapted.noMatchingRows = adaptOverlayOptions(
      overlays.noMatchingRows,
      mountRenderer,
    );
  }
  return adapted;
}
