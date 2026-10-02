// @vitest-environment jsdom

import { afterEach, describe, expect, it } from 'vitest';
import { createApp, h, nextTick } from 'vue';

import {
  LFG_VUE_GRID_NOT_READY,
  UNREADY_HANDLE_METHODS,
} from '../createUnreadyHandle';
import { GRID_EMIT_NAMES, GRID_PROP_NAMES } from '../gridRuntimeContract';
import { LightFastGrid } from '../LightFastGrid';
import type { VueLightFastGridHandle } from '../types';

afterEach(() => {
  document.body.replaceChildren();
});

describe('LightFastGrid host', () => {
  it('declares runtime props as a name list without Boolean constructors', () => {
    expect(GRID_PROP_NAMES).toContain('pagination');
    expect(GRID_PROP_NAMES).toContain('loading');
    expect(GRID_PROP_NAMES).toContain('floatingFilters');
    const runtimeProps = (LightFastGrid as unknown as { props: unknown }).props;
    expect(runtimeProps).toEqual([...GRID_PROP_NAMES]);
    expect(Array.isArray(runtimeProps)).toBe(true);
  });

  it('declares all 23 emits by name without Boolean constructors', () => {
    const runtimeEmits = (LightFastGrid as unknown as { emits: unknown }).emits;
    expect(runtimeEmits).toEqual(
      Object.fromEntries(GRID_EMIT_NAMES.map((name) => [name, expect.any(Function)])),
    );
    expect(Array.isArray(runtimeEmits)).toBe(false);
    expect(GRID_EMIT_NAMES).toHaveLength(23);
  });

  it('renders one host with default height and fallthrough attrs', async () => {
    const root = document.createElement('div');
    document.body.appendChild(root);

    const app = createApp({
      setup() {
        return () =>
          h(LightFastGrid, {
            class: 'orders-grid',
            id: 'orders',
            'data-testid': 'orders-grid',
            style: { backgroundColor: 'rgb(1, 2, 3)' },
            rows: [],
            columns: [],
          });
      },
    });
    app.mount(root);
    await nextTick();

    const host = root.firstElementChild as HTMLElement | null;
    expect(host).toBeInstanceOf(HTMLDivElement);
    expect(root.childElementCount).toBe(1);
    expect(host?.style.height).toBe('100%');
    expect(host?.style.width).toBe('100%');
    expect(host?.classList.contains('orders-grid')).toBe(true);
    expect(host?.id).toBe('orders');
    expect(host?.getAttribute('data-testid')).toBe('orders-grid');
    expect(host?.style.backgroundColor).toBe('rgb(1, 2, 3)');
    expect(host?.querySelector('.lfg-grid-surface')).not.toBeNull();

    app.unmount();
  });

  it('treats a numeric height as CSS pixels', async () => {
    const root = document.createElement('div');
    document.body.appendChild(root);

    const app = createApp({
      setup() {
        return () => h(LightFastGrid, { height: 420, rows: [], columns: [] });
      },
    });
    app.mount(root);
    await nextTick();

    const host = root.firstElementChild as HTMLElement | null;
    expect(host?.style.height).toBe('420px');
    app.unmount();
  });

  it('leaves omitted optional booleans undefined', async () => {
    const root = document.createElement('div');
    document.body.appendChild(root);

    const app = createApp({
      setup() {
        return () => h(LightFastGrid, { rows: [], columns: [] });
      },
    });
    const vm = app.mount(root);
    await nextTick();

    const childProps = (
      vm as unknown as {
        $: { subTree: { component: { props: Record<string, unknown> } } };
      }
    ).$.subTree.component.props;

    expect(childProps.pagination).toBeUndefined();
    expect(childProps.loading).toBeUndefined();
    expect(childProps.floatingFilters).toBeUndefined();
    expect(childProps.columnGroupHeaders).toBeUndefined();
    expect(childProps.suppressRowVirtualization).toBeUndefined();

    app.unmount();
  });

  it('exposes a live handle after mount and throws after unmount', async () => {
    const root = document.createElement('div');
    document.body.appendChild(root);
    let handle: VueLightFastGridHandle | null = null;

    const app = createApp({
      setup() {
        return () =>
          h(LightFastGrid, {
            rows: [{ id: 'r1', name: 'Alpha' }],
            columns: [{ field: 'name' }],
            getRowId: (row) => String(row.id),
            ref: (instance) => {
              handle = instance as VueLightFastGridHandle | null;
            },
          });
      },
    });
    app.mount(root);
    await nextTick();

    expect(handle).not.toBeNull();
    const exposed = handle as unknown as VueLightFastGridHandle;
    expect(exposed.getRows()).toEqual(
      expect.arrayContaining([expect.objectContaining({ id: 'r1' })]),
    );
    exposed.setOverlays({ loading: { text: 'Wait' } });
    exposed.setLoading(true);
    await nextTick();

    app.unmount();
    for (const method of UNREADY_HANDLE_METHODS) {
      try {
        (exposed[method] as () => never)();
        throw new Error(`expected ${method} to throw`);
      } catch (error) {
        expect(error).toBeInstanceOf(Error);
        expect((error as Error & { code?: string }).code).toBe(
          LFG_VUE_GRID_NOT_READY,
        );
      }
    }
  });
});
