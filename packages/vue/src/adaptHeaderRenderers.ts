import type { HeaderActionRendererRegistry } from '@lightfastgrid/core';

import type { MountRenderer } from './createRendererLeaseOwner';
import type { VueHeaderRendererRegistry } from './types';

export function adaptHeaderRenderers(
  renderers: VueHeaderRendererRegistry | undefined,
  mountRenderer: MountRenderer,
): HeaderActionRendererRegistry | undefined {
  if (renderers === undefined) {
    return undefined;
  }

  const adapted: HeaderActionRendererRegistry = {};
  for (const [key, renderer] of Object.entries(renderers)) {
    adapted[key] = {
      kind: 'header-action',
      mode: 'custom',
      render: (ctx) => {
        const { host, ...publicCtx } = ctx;
        return mountRenderer(host, () => renderer.render(publicCtx));
      },
    };
  }
  return adapted;
}
