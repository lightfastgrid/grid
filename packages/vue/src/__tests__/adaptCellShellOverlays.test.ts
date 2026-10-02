// @vitest-environment jsdom

import { afterEach, describe, expect, it, vi } from 'vitest';
import { defineComponent, h, nextTick, onScopeDispose, ref, watchEffect } from 'vue';

import { adaptCellShellOverlays } from '../adaptCellShellOverlays';
import { createRendererLeaseOwner } from '../createRendererLeaseOwner';
import type {
  VueCellShellOverlayRegistry,
  VueCellShellOverlayRenderContext,
} from '../types';

function thrownValue(work: () => void): unknown {
  try {
    work();
    return 'did-not-throw';
  } catch (error) {
    return error;
  }
}

function createOwner() {
  return createRendererLeaseOwner({
    getAppContext: () => null,
    getGeneration: () => 0,
    isCurrent: () => true,
  });
}

function publicCtx(
  overrides?: Partial<VueCellShellOverlayRenderContext>,
): VueCellShellOverlayRenderContext {
  return {
    overlayKey: 'details',
    rowId: 'r1',
    rowIndex: 0,
    field: 'name',
    column: { field: 'name' },
    row: { id: 'r1' },
    value: 'Alpha',
    formattedValue: 'Alpha',
    anchor: document.createElement('div'),
    originalEvent: new MouseEvent('click'),
    close: () => undefined,
    ...overrides,
  };
}

afterEach(() => {
  document.body.replaceChildren();
});

describe('adaptCellShellOverlays', () => {
  it('returns undefined when input is undefined', () => {
    const { mountRenderer } = createOwner();
    expect(adaptCellShellOverlays(undefined, mountRenderer)).toBeUndefined();
  });

  it('preserves registry keys and strips host from the render context', () => {
    const { mountRenderer } = createOwner();
    const seen: unknown[] = [];
    const registry: VueCellShellOverlayRegistry = {
      details: {
        kind: 'cell-shell-overlay',
        render: (ctx) => {
          seen.push(ctx);
          return h('div', { class: 'shell-overlay' }, ctx.formattedValue);
        },
      },
      extra: {
        kind: 'cell-shell-overlay',
        render: () => h('span'),
      },
    };
    const adapted = adaptCellShellOverlays(registry, mountRenderer);
    expect(Object.keys(adapted ?? {})).toEqual(['details', 'extra']);
    const details = adapted?.details;
    if (details === undefined) {
      throw new Error('Expected a details overlay renderer');
    }
    expect(details.kind).toBe('cell-shell-overlay');
    const host = document.createElement('div');
    const ctx = publicCtx({ formattedValue: 'Pac-Man' });
    const cleanup = details.render({
      host,
      ...ctx,
    });
    expect(host.querySelector('.shell-overlay')?.textContent).toBe('Pac-Man');
    expect(seen).toEqual([ctx]);
    expect(seen[0]).not.toHaveProperty('host');
    cleanup?.();
    expect(host.querySelector('.shell-overlay')).toBeNull();
  });

  it('runs user cleanup once and leaves the host empty', () => {
    const { mountRenderer } = createOwner();
    const userCleanup = vi.fn();
    const adapted = adaptCellShellOverlays(
      {
        details: {
          kind: 'cell-shell-overlay',
          render: (ctx) => ({
            node: h(
              'div',
              { class: 'shell-overlay' },
              [
                h('span', ctx.formattedValue),
                h(
                  'button',
                  { class: 'close', type: 'button', onClick: ctx.close },
                  'Close',
                ),
              ],
            ),
            cleanup: userCleanup,
          }),
        },
      },
      mountRenderer,
    );
    const details = adapted?.details;
    if (details === undefined) {
      throw new Error('Expected a details overlay renderer');
    }
    const host = document.createElement('div');
    const close = vi.fn();
    const cleanup = details.render({
      host,
      ...publicCtx({ close }),
    });
    expect(host.querySelector('.shell-overlay')).not.toBeNull();
    (host.querySelector('.close') as HTMLButtonElement).click();
    expect(close).toHaveBeenCalledOnce();
    cleanup?.();
    expect(userCleanup).toHaveBeenCalledOnce();
    expect(host.innerHTML).toBe('');
    cleanup?.();
    expect(userCleanup).toHaveBeenCalledOnce();
  });

  it('releases Vue scopes and effects when overlay render throws', async () => {
    const { mountRenderer } = createOwner();
    const source = ref(0);
    const counts = { effectRuns: 0, disposeRuns: 0 };
    const boom = new Error('shell render boom');
    const Child = defineComponent({
      setup() {
        watchEffect(() => {
          void source.value;
          counts.effectRuns += 1;
        });
        onScopeDispose(() => {
          counts.disposeRuns += 1;
        });
        return () => {
          throw boom;
        };
      },
    });
    const adapted = adaptCellShellOverlays(
      {
        details: {
          kind: 'cell-shell-overlay',
          render: () => h(Child),
        },
      },
      mountRenderer,
    );
    const details = adapted?.details;
    if (details === undefined) {
      throw new Error('Expected a details overlay renderer');
    }
    const host = document.createElement('div');
    expect(
      thrownValue(() =>
        details.render({
          host,
          ...publicCtx(),
        }),
      ),
    ).toBe(boom);
    expect(counts.disposeRuns).toBe(1);
    expect(host.childNodes.length).toBe(0);
    const effectRunsAfterDispose = counts.effectRuns;
    source.value += 1;
    await nextTick();
    expect(counts.effectRuns).toBe(effectRunsAfterDispose);
  });
});
