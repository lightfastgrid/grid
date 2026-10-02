import type { GridOverlayOptions, GridOverlaysOptions } from '@lightfastgrid/core';

import type { MountRenderer } from './createRendererLeaseOwner';
import type { VueGridOverlaysOptions, VueOverlayOptions } from './types';

function adaptOverlayOptions(
  options: VueOverlayOptions,
  mountRenderer: MountRenderer,
): GridOverlayOptions {
  const { text, className, render } = options;
  if (render === undefined) {
    return { text, className };
  }
  return {
    text,
    className,
    render: ({ host, kind, grid }) =>
      mountRenderer(host, () => render({ kind, grid })),
  };
}

export function adaptOverlays(
  overlays: VueGridOverlaysOptions | undefined,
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
