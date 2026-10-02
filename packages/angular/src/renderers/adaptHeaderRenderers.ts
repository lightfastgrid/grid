import type { HeaderActionRendererRegistry } from '@lightfastgrid/core';

import type { AngularHeaderRendererRegistry } from '../types';

import type { MountRenderer } from './createRendererLeaseOwner';

export function adaptHeaderRenderers(
  renderers: AngularHeaderRendererRegistry | undefined,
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
