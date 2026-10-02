// @vitest-environment jsdom

import { afterEach, describe, expect, it } from 'vitest';
import { h } from 'vue';

import { adaptHeaderRenderers } from '../adaptHeaderRenderers';
import { createRendererLeaseOwner } from '../createRendererLeaseOwner';
import type { VueHeaderActionRenderContext } from '../types';

afterEach(() => {
  document.body.replaceChildren();
});

describe('adaptHeaderRenderers', () => {
  it('strips the core host and commits Vue content before render returns', () => {
    const { mountRenderer } = createRendererLeaseOwner({
      getAppContext: () => null,
      getGeneration: () => 0,
      isCurrent: () => true,
    });
    const seen: unknown[] = [];
    const adapted = adaptHeaderRenderers(
      {
        inspect: {
          kind: 'header-action',
          mode: 'custom',
          render: (ctx) => {
            seen.push(ctx);
            return h('button', { class: 'hdr', type: 'button' }, 'Inspect');
          },
        },
      },
      mountRenderer,
    );
    const renderer = adapted?.inspect;
    if (renderer === undefined) {
      throw new Error('Expected a header renderer');
    }
    const host = document.createElement('div');
    const publicCtx: VueHeaderActionRenderContext = {
      field: 'name',
      column: { field: 'name' },
      columns: [{ field: 'name' }],
      selectedColumnIds: [],
      grid: {
        getColumns: () => [{ field: 'name' }],
        getSelectedColumnIds: () => [],
      },
      close: () => undefined,
    };
    const cleanup = renderer.render({
      host,
      ...publicCtx,
    });
    expect(host.querySelector('.hdr')?.textContent).toBe('Inspect');
    expect(seen).toEqual([publicCtx]);
    expect(seen[0]).not.toHaveProperty('host');
    cleanup?.();
  });

  it('clears by returning undefined', () => {
    const { mountRenderer } = createRendererLeaseOwner({
      getAppContext: () => null,
      getGeneration: () => 0,
      isCurrent: () => true,
    });
    expect(adaptHeaderRenderers(undefined, mountRenderer)).toBeUndefined();
  });
});
