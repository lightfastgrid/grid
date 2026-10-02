import type {
  ActionCellRenderer,
  CellRendererRegistry,
} from '@lightfastgrid/core';

import type { MountRenderer } from './createRendererLeaseOwner';
import type { VueCellRendererRegistry } from './types';

export function adaptCellRenderers(
  renderers: VueCellRendererRegistry | undefined,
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
        return mountRenderer(host, () => renderer.render(publicCtx));
      },
    };
    adapted[key] = coreRenderer;
  }
  return adapted;
}
