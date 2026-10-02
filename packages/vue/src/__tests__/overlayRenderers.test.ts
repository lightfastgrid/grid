// @vitest-environment jsdom

import { Grid } from '@lightfastgrid/core';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  createApp,
  defineComponent,
  h,
  inject,
  nextTick,
  provide,
  ref,
  resolveComponent,
} from 'vue';

import { LightFastGrid } from '../LightFastGrid';
import type {
  VueGridOverlaysOptions,
  VueLightFastGridProps,
  VueOverlayRenderContext,
} from '../types';

import {
  BASE_GRID_PROPS,
  flushGridRenders,
  mountTestGrid,
} from './mountTestGrid';

vi.mock('@lightfastgrid/core', async () => import('../../../core/src/index'));

const APP_THEME = 'app-theme';
const LOCAL_THEME = 'local-theme';

function overlayGridProps(
  patch: Partial<VueLightFastGridProps> = {},
): VueLightFastGridProps {
  return {
    ...BASE_GRID_PROPS,
    suppressRowVirtualization: true,
    suppressColumnVirtualization: true,
    loading: true,
    ...patch,
  };
}

function overlayHost(root: HTMLElement): HTMLElement {
  const host = root.querySelector('.lfg-overlay') as HTMLElement | null;
  if (host === null) {
    throw new Error('Missing overlay host');
  }
  return host;
}

afterEach(() => {
  vi.restoreAllMocks();
  document.body.replaceChildren();
});

describe('Vue grid overlay renderers', () => {
  it('mounts and unmounts Vue overlay content once across loading, noRows, and noMatchingRows', async () => {
    const cleanups = {
      loading: vi.fn(),
      noRows: vi.fn(),
      noMatchingRows: vi.fn(),
    };
    const overlays: VueGridOverlaysOptions = {
      loading: {
        render: () => ({
          node: h('div', { class: 'vue-loading' }, 'Busy'),
          cleanup: cleanups.loading,
        }),
      },
      noRows: {
        render: () => ({
          node: h('div', { class: 'vue-empty' }, 'None'),
          cleanup: cleanups.noRows,
        }),
      },
      noMatchingRows: {
        render: () => ({
          node: h('div', { class: 'vue-none' }, 'No match'),
          cleanup: cleanups.noMatchingRows,
        }),
      },
    };
    const mounted = await mountTestGrid(
      overlayGridProps({
        overlays,
      }),
    );
    await flushGridRenders();
    expect(overlayHost(mounted.root).getAttribute('data-overlay-kind')).toBe(
      'loading',
    );
    expect(mounted.root.querySelector('.vue-loading')?.textContent).toBe('Busy');

    mounted.handle.setLoading(false);
    await mounted.update({ rows: [] });
    await flushGridRenders();
    expect(overlayHost(mounted.root).getAttribute('data-overlay-kind')).toBe(
      'noRows',
    );
    expect(mounted.root.querySelector('.vue-empty')?.textContent).toBe('None');
    expect(cleanups.loading).toHaveBeenCalledOnce();
    expect(mounted.root.querySelector('.vue-loading')).toBeNull();

    mounted.handle.showNoMatchingRowsOverlay();
    await flushGridRenders();
    expect(overlayHost(mounted.root).getAttribute('data-overlay-kind')).toBe(
      'noMatchingRows',
    );
    expect(mounted.root.querySelector('.vue-none')?.textContent).toBe('No match');
    expect(cleanups.noRows).toHaveBeenCalledOnce();

    mounted.handle.hideOverlay();
    await mounted.update({ rows: BASE_GRID_PROPS.rows });
    await flushGridRenders();
    expect(mounted.root.querySelector('.vue-none')).toBeNull();
    expect(cleanups.noMatchingRows).toHaveBeenCalledOnce();
    mounted.unmount();
    expect(cleanups.loading).toHaveBeenCalledOnce();
    expect(cleanups.noRows).toHaveBeenCalledOnce();
    expect(cleanups.noMatchingRows).toHaveBeenCalledOnce();
  });

  it('preserves text-only options, className, and loading-over-empty precedence', async () => {
    const mounted = await mountTestGrid(
      overlayGridProps({
        rows: [],
        overlays: {
          loading: { text: 'Please wait', className: 'busy-overlay' },
          noRows: { text: 'Nothing here' },
        },
      }),
    );
    await flushGridRenders();
    const host = overlayHost(mounted.root);
    expect(host.getAttribute('data-overlay-kind')).toBe('loading');
    expect(host.textContent).toBe('Please wait');
    expect(host.classList.contains('busy-overlay')).toBe(true);
    expect(host.closest('.lfg-viewport')).toBeNull();

    await mounted.update({ loading: false });
    await flushGridRenders();
    expect(overlayHost(mounted.root).getAttribute('data-overlay-kind')).toBe(
      'noRows',
    );
    expect(overlayHost(mounted.root).textContent).toBe('Nothing here');
    expect(overlayHost(mounted.root).classList.contains('busy-overlay')).toBe(
      false,
    );
    mounted.unmount();
  });

  it('replaces custom with text, text with custom, and restores defaults on clear', async () => {
    const mounted = await mountTestGrid(
      overlayGridProps({
        overlays: {
          loading: {
            render: () => h('div', { class: 'vue-loading' }, 'Custom'),
          },
        },
      }),
    );
    await flushGridRenders();
    expect(mounted.root.querySelector('.vue-loading')?.textContent).toBe(
      'Custom',
    );

    await mounted.update({
      overlays: { loading: { text: 'Just text' } },
    });
    await flushGridRenders();
    expect(mounted.root.querySelector('.vue-loading')).toBeNull();
    expect(overlayHost(mounted.root).textContent).toBe('Just text');

    await mounted.update({
      overlays: {
        loading: {
          render: () => h('div', { class: 'vue-loading' }, 'Again'),
        },
      },
    });
    await flushGridRenders();
    expect(mounted.root.querySelector('.vue-loading')?.textContent).toBe(
      'Again',
    );

    await mounted.update({ overlays: undefined });
    await flushGridRenders();
    expect(mounted.root.querySelector('.vue-loading')).toBeNull();
    expect(overlayHost(mounted.root).textContent).toBe('Loading...');
    mounted.unmount();
  });

  it('applies imperative setOverlays without unchanged props undoing it, then reuses the host', async () => {
    const first = { loading: { text: 'From prop' } };
    const mounted = await mountTestGrid(
      overlayGridProps({
        overlays: first,
      }),
    );
    await flushGridRenders();
    const host = overlayHost(mounted.root);
    expect(host.textContent).toBe('From prop');

    mounted.handle.setOverlays({
      loading: {
        render: () => h('div', { class: 'vue-loading' }, 'From handle'),
      },
    });
    await flushGridRenders();
    expect(mounted.root.querySelector('.vue-loading')?.textContent).toBe(
      'From handle',
    );

    await mounted.update({ theme: 'dark' });
    await flushGridRenders();
    expect(mounted.root.querySelector('.vue-loading')?.textContent).toBe(
      'From handle',
    );
    expect(overlayHost(mounted.root)).toBe(host);

    mounted.handle.hideOverlay();
    mounted.handle.setLoading(true);
    await flushGridRenders();
    expect(overlayHost(mounted.root)).toBe(host);
    expect(mounted.root.querySelector('.vue-loading')?.textContent).toBe(
      'From handle',
    );

    await mounted.update({
      overlays: { loading: { text: 'Prop again' } },
    });
    await flushGridRenders();
    expect(mounted.root.querySelector('.vue-loading')).toBeNull();
    expect(overlayHost(mounted.root).textContent).toBe('Prop again');
    mounted.unmount();
  });

  it('preserves app-level provide, global components, and parent-setup closures', async () => {
    const Child = defineComponent({
      setup() {
        const appTheme = inject(APP_THEME, 'missing-app');
        const localTheme = inject(LOCAL_THEME, 'missing-local');
        const Badge = resolveComponent('GlobalBadge');
        return () =>
          h('div', { class: 'ctx-root' }, [
            h('div', { class: 'ctx' }, `${String(appTheme)}|${String(localTheme)}`),
            h(Badge),
          ]);
      },
    });
    const root = document.createElement('div');
    Object.assign(root.style, { width: '600px', height: '400px' });
    document.body.appendChild(root);
    const closedOver: { value: string } = { value: 'unset' };
    const app = createApp({
      setup() {
        provide(LOCAL_THEME, 'from-parent');
        closedOver.value = String(inject(APP_THEME, 'missing-closed'));
        return () =>
          h(LightFastGrid, {
            ...overlayGridProps({
              overlays: {
                loading: {
                  render: () =>
                    h('div', [
                      h(Child),
                      h('span', { class: 'closure' }, closedOver.value),
                    ]),
                },
              },
            }),
          });
      },
    });
    app.provide(APP_THEME, 'from-app');
    app.component('GlobalBadge', {
      setup() {
        return () => h('span', { class: 'global-badge' }, 'badge');
      },
    });
    app.mount(root);
    await nextTick();
    await flushGridRenders();
    expect(root.querySelector('.ctx')?.textContent).toBe(
      'from-app|missing-local',
    );
    expect(root.querySelector('.closure')?.textContent).toBe('from-app');
    expect(root.querySelector('.global-badge')?.textContent).toBe('badge');
    app.unmount();
    root.remove();
  });

  it('updates reactive overlay content and unmounts Vue before core can reuse the host', async () => {
    const Counter = defineComponent({
      setup() {
        const count = ref(0);
        return () =>
          h(
            'button',
            {
              class: 'overlay-counter',
              type: 'button',
              onClick: () => {
                count.value += 1;
              },
            },
            String(count.value),
          );
      },
    });
    let sawNodeDuringUserCleanup = false;
    const overlayBox: { host: HTMLElement | null } = { host: null };
    const mounted = await mountTestGrid(
      overlayGridProps({
        overlays: {
          loading: {
            render: () => ({
              node: h(Counter),
              cleanup: () => {
                sawNodeDuringUserCleanup =
                  overlayBox.host?.querySelector('.overlay-counter') !== null;
              },
            }),
          },
        },
      }),
    );
    await flushGridRenders();
    const host = overlayHost(mounted.root);
    overlayBox.host = host;
    const counter = host.querySelector('.overlay-counter') as HTMLButtonElement;
    expect(counter.textContent).toBe('0');
    counter.click();
    await nextTick();
    expect(counter.textContent).toBe('1');

    mounted.handle.setLoading(false);
    await flushGridRenders();
    expect(sawNodeDuringUserCleanup).toBe(true);
    expect(host.querySelector('.overlay-counter')).toBeNull();
    mounted.handle.setLoading(true);
    await flushGridRenders();
    expect(overlayHost(mounted.root)).toBe(host);
    expect(host.querySelector('.overlay-counter')?.textContent).toBe('0');
    mounted.unmount();
  });

  it('forwards overlay context without host and drains leases when destroy throws', async () => {
    const seen: VueOverlayRenderContext[] = [];
    const userCleanup = vi.fn();
    let destroyError: unknown;
    const mounted = await mountTestGrid(
      overlayGridProps({
        overlays: {
          loading: {
            render: (ctx) => {
              seen.push(ctx);
              return {
                node: h('div', { class: 'vue-loading' }, ctx.kind),
                cleanup: userCleanup,
              };
            },
          },
        },
      }),
      {
        onError(error) {
          destroyError = error;
        },
      },
    );
    await flushGridRenders();
    expect(seen).toHaveLength(1);
    expect(seen[0]).not.toHaveProperty('host');
    expect(seen[0]?.kind).toBe('loading');
    expect(seen[0]?.grid).not.toBeNull();

    vi.spyOn(Grid.prototype, 'destroy').mockImplementation(() => {
      throw new Error('destroy failed');
    });
    mounted.unmount();
    expect(document.querySelector('.vue-loading')).toBeNull();
    expect(userCleanup).toHaveBeenCalledOnce();
    expect(destroyError).toEqual(
      expect.objectContaining({ message: 'destroy failed' }),
    );
  });

  it('keeps overlay cleanup errors observable while Vue unmount still completes', async () => {
    const userCleanup = vi.fn(() => {
      throw new Error('overlay cleanup boom');
    });
    let unmountError: unknown;
    const mounted = await mountTestGrid(
      overlayGridProps({
        overlays: {
          loading: {
            render: () => ({
              node: h('div', { class: 'vue-loading' }, 'Busy'),
              cleanup: userCleanup,
            }),
          },
        },
      }),
      {
        onError(error) {
          unmountError = error;
        },
      },
    );
    await flushGridRenders();
    mounted.unmount();
    expect(document.querySelector('.vue-loading')).toBeNull();
    expect(userCleanup).toHaveBeenCalledOnce();
    expect(unmountError).toEqual(
      expect.objectContaining({ message: 'overlay cleanup boom' }),
    );
  });
});
