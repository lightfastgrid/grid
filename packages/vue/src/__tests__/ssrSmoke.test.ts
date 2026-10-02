// @vitest-environment jsdom

import { afterEach, describe, expect, it, vi } from 'vitest';
import { createApp, createSSRApp, h } from 'vue';
import { renderToString } from 'vue/server-renderer';

import { LightFastGrid } from '../LightFastGrid';

import { BASE_GRID_PROPS, flushGridRenders, mountTestGrid } from './mountTestGrid';

let gridConstructs = 0;

vi.mock('@lightfastgrid/core', async () => {
  const actual = await import('../../../core/src/index');
  class InstrumentedGrid extends actual.Grid {
    constructor(...args: ConstructorParameters<typeof actual.Grid>) {
      super(...args);
      gridConstructs += 1;
    }
  }
  return { ...actual, Grid: InstrumentedGrid };
});

afterEach(() => {
  vi.restoreAllMocks();
  document.body.replaceChildren();
  gridConstructs = 0;
});

describe('Vue SSR smoke', () => {
  it('renderToString emits the host and does not construct Grid', async () => {
    const app = createSSRApp({
      setup() {
        return () =>
          h(LightFastGrid, {
            class: 'ssr-host',
            rows: BASE_GRID_PROPS.rows,
            columns: BASE_GRID_PROPS.columns,
            height: 420,
          });
      },
    });

    const html = await renderToString(app);

    expect(gridConstructs).toBe(0);
    expect(html).toContain('ssr-host');
    expect(html).toContain('<div');
    expect(html).not.toContain('lfg-grid-surface');
  });

  it('client mount constructs one Grid and unmount releases it', async () => {
    const mounted = await mountTestGrid();
    expect(gridConstructs).toBe(1);
    expect(mounted.root.querySelector('.lfg-grid-surface')).not.toBeNull();

    mounted.unmount();
    expect(mounted.root.querySelector('.lfg-grid-surface')).toBeNull();
  });

  it('createApp mount after renderToString still constructs exactly one Grid', async () => {
    const ssrApp = createSSRApp({
      setup() {
        return () => h(LightFastGrid, BASE_GRID_PROPS);
      },
    });
    await renderToString(ssrApp);
    expect(gridConstructs).toBe(0);

    const root = document.createElement('div');
    document.body.appendChild(root);
    const app = createApp({
      setup() {
        return () => h(LightFastGrid, BASE_GRID_PROPS);
      },
    });
    app.mount(root);
    await flushGridRenders();
    expect(gridConstructs).toBe(1);
    expect(root.querySelector('.lfg-grid-surface')).not.toBeNull();
    app.unmount();
    expect(root.querySelector('.lfg-grid-surface')).toBeNull();
  });
});
