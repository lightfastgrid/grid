// @vitest-environment jsdom

import { afterEach, describe, expect, it } from 'vitest';
import { h } from 'vue';

import { adaptCellRenderers } from '../adaptCellRenderers';
import { createRendererLeaseOwner } from '../createRendererLeaseOwner';
import type { VueRowActionRenderContext } from '../types';

afterEach(() => {
  document.body.replaceChildren();
});

describe('adaptCellRenderers', () => {
  it('passes action-menu mode through unchanged and adapts custom mode without host', () => {
    const { mountRenderer } = createRendererLeaseOwner({
      getAppContext: () => null,
      getGeneration: () => 0,
      isCurrent: () => true,
    });
    const menu = {
      kind: 'actions' as const,
      getActions: () => [{ id: 'edit', label: 'Edit' }],
      onAction: () => undefined,
    };
    const seen: unknown[] = [];
    const adapted = adaptCellRenderers(
      {
        menu,
        custom: {
          kind: 'actions',
          mode: 'custom',
          render: (ctx) => {
            seen.push(ctx);
            return h('button', { class: 'cmd', type: 'button' }, 'Go');
          },
        },
      },
      mountRenderer,
    );

    expect(adapted?.menu).toBe(menu);
    const renderer = adapted?.custom;
    expect(renderer?.mode).toBe('custom');
    if (renderer?.mode !== 'custom') {
      throw new Error('Expected a custom row-action renderer');
    }
    const host = document.createElement('div');
    const publicCtx: VueRowActionRenderContext = {
      row: { id: 'r1' },
      rowIndex: 0,
      rowId: 'r1',
      column: { field: 'actions' },
      grid: { getRows: () => [{ id: 'r1' }] },
      close: () => undefined,
    };
    const cleanup = renderer.render({
      host,
      ...publicCtx,
    });
    expect(host.querySelector('.cmd')?.textContent).toBe('Go');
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
    expect(adaptCellRenderers(undefined, mountRenderer)).toBeUndefined();
  });
});
