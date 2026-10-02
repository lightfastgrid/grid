// @vitest-environment jsdom

import { afterEach, describe, expect, it, vi } from 'vitest';
import { defineComponent, h, nextTick, onScopeDispose, ref, watchEffect } from 'vue';

import { adaptOverlays } from '../adaptOverlays';
import { createRendererLeaseOwner } from '../createRendererLeaseOwner';
import type { VueOverlayRenderContext } from '../types';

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

afterEach(() => {
  document.body.replaceChildren();
});

describe('adaptOverlays', () => {
  it('returns undefined when input is undefined', () => {
    const { mountRenderer } = createOwner();
    expect(adaptOverlays(undefined, mountRenderer)).toBeUndefined();
  });

  it('passes text and className through when render is omitted', () => {
    const { mountRenderer } = createOwner();
    const adapted = adaptOverlays(
      {
        loading: { text: 'Loading…', className: 'a b' },
        noRows: { text: 'Empty' },
        noMatchingRows: { className: 'none' },
      },
      mountRenderer,
    );
    expect(adapted?.loading).toEqual({
      text: 'Loading…',
      className: 'a b',
    });
    expect(adapted?.noRows).toEqual({ text: 'Empty', className: undefined });
    expect(adapted?.noMatchingRows).toEqual({
      text: undefined,
      className: 'none',
    });
    expect(adapted?.loading).not.toHaveProperty('render');
  });

  it('forwards kind and grid without the DOM host and unmounts before host reuse', () => {
    const { mountRenderer } = createOwner();
    const seen: unknown[] = [];
    const userCleanup = vi.fn();
    const adapted = adaptOverlays(
      {
        loading: {
          text: 'Wait',
          className: 'busy',
          render: (ctx) => {
            seen.push(ctx);
            return {
              node: h('div', { class: 'vue-overlay' }, ctx.kind),
              cleanup: userCleanup,
            };
          },
        },
      },
      mountRenderer,
    );
    const host = document.createElement('div');
    const publicCtx: VueOverlayRenderContext = {
      kind: 'loading',
      grid: null,
    };
    const cleanup = adapted?.loading?.render?.({
      host,
      ...publicCtx,
    });
    expect(host.querySelector('.vue-overlay')?.textContent).toBe('loading');
    expect(seen).toEqual([publicCtx]);
    expect(seen[0]).not.toHaveProperty('host');
    expect(adapted?.loading?.text).toBe('Wait');
    expect(adapted?.loading?.className).toBe('busy');
    cleanup?.();
    expect(userCleanup).toHaveBeenCalledOnce();
    expect(host.querySelector('.vue-overlay')).toBeNull();
    host.replaceChildren();
    expect(host.childNodes.length).toBe(0);
  });

  it('releases Vue scopes and effects when overlay setup throws', async () => {
    const { mountRenderer } = createOwner();
    const source = ref(0);
    const counts = { effectRuns: 0, disposeRuns: 0 };
    const boom = new Error('overlay setup boom');
    const Child = defineComponent({
      setup() {
        watchEffect(() => {
          void source.value;
          counts.effectRuns += 1;
        });
        onScopeDispose(() => {
          counts.disposeRuns += 1;
        });
        throw boom;
      },
    });
    const adapted = adaptOverlays(
      {
        loading: {
          render: () => h(Child),
        },
      },
      mountRenderer,
    );
    const host = document.createElement('div');
    expect(
      thrownValue(() =>
        adapted?.loading?.render?.({
          host,
          kind: 'loading',
          grid: null,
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
