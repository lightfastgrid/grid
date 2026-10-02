import type { CellShellOverlayRenderer } from '@lightfastgrid/core';

import type { MountRenderer } from './createRendererLeaseOwner';
import type { VueCellShellOverlayRegistry } from './types';

export function adaptCellShellOverlays(
  overlays: VueCellShellOverlayRegistry | undefined,
  mountRenderer: MountRenderer,
): Record<string, CellShellOverlayRenderer> | undefined {
  if (overlays === undefined) {
    return undefined;
  }

  const adapted: Record<string, CellShellOverlayRenderer> = {};
  for (const [key, renderer] of Object.entries(overlays)) {
    adapted[key] = {
      kind: 'cell-shell-overlay',
      render: (ctx) => {
        const { host, ...publicCtx } = ctx;
        return mountRenderer(host, () => renderer.render(publicCtx));
      },
    };
  }
  return adapted;
}
