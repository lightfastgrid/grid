import type { CellShellOverlayRenderer } from '@lightfastgrid/core';

import type { AngularCellShellOverlayRegistry } from '../types';

import type { MountRenderer } from './createRendererLeaseOwner';

export function adaptCellShellOverlays(
  overlays: AngularCellShellOverlayRegistry | undefined,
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
        return mountRenderer(host, () => {
          const result = renderer.render(publicCtx);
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
  return adapted;
}
