import type {
  ActionCellRenderer,
  CellRendererRegistry,
} from '@lightfastgrid/core';

import type { AngularCellRendererRegistry } from '../types';

import type { MountRenderer } from './createRendererLeaseOwner';

export function adaptCellRenderers(
  renderers: AngularCellRendererRegistry | undefined,
  mountRenderer: MountRenderer,
): CellRendererRegistry | undefined {
  if (renderers === undefined) {
    return undefined;
  }

  const adapted: CellRendererRegistry = {};
  for (const [key, renderer] of Object.entries(renderers)) {
    if (renderer.mode !== 'custom') {
      adapted[key] = renderer;
      continue;
    }

    const coreRenderer: ActionCellRenderer = {
      kind: 'actions',
      mode: 'custom',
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
    adapted[key] = coreRenderer;
  }
  return adapted;
}
