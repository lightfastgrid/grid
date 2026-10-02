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

import { adaptCellRenderers } from '../adaptCellRenderers';
import { createRendererLeaseOwner } from '../createRendererLeaseOwner';
import { LightFastGrid } from '../LightFastGrid';
import type {
  VueCellRendererRegistry,
  VueHeaderRendererRegistry,
  VueLightFastGridProps,
  VueRenderResult,
  VueRowActionRenderContext,
} from '../types';

import {
  BASE_GRID_PROPS,
  flushGridRenders,
  mountTestGrid,
} from './mountTestGrid';

vi.mock('@lightfastgrid/core', async () => import('../../../core/src/index'));

const APP_THEME = 'app-theme';
const LOCAL_THEME = 'local-theme';

const ACTION_COLUMN = {
  field: 'actions',
  cellKind: 'actions' as const,
  actionsKey: 'row',
  actionTrigger: { icon: '⋯' },
};

function actionGridProps(
  patch: Partial<VueLightFastGridProps> = {},
): VueLightFastGridProps {
  return {
    ...BASE_GRID_PROPS,
    suppressRowVirtualization: true,
    suppressColumnVirtualization: true,
    columns: [
      {
        field: 'name',
        headerName: 'Name',
        headerActions: [{ id: 'inspect', rendererKey: 'inspect' }],
      },
      ACTION_COLUMN,
    ],
    ...patch,
  };
}

function customRowRenderers(
  render: (ctx: VueRowActionRenderContext) => VueRenderResult,
): VueCellRendererRegistry {
  return {
    row: {
      kind: 'actions',
      mode: 'custom',
      render,
    },
  };
}

function customHeaderRenderers(
  render: VueHeaderRendererRegistry[string]['render'],
): VueHeaderRendererRegistry {
  return {
    inspect: {
      kind: 'header-action',
      mode: 'custom',
      render,
    },
  };
}

function rowTrigger(root: HTMLElement): HTMLButtonElement {
  const trigger = root.querySelector(
    '.lfg-action-trigger',
  ) as HTMLButtonElement | null;
  if (trigger === null) {
    throw new Error('Missing row action trigger');
  }
  return trigger;
}

function headerTrigger(root: HTMLElement): HTMLButtonElement {
  const trigger = root.querySelector(
    '.lfg-header-action-trigger',
  ) as HTMLButtonElement | null;
  if (trigger === null) {
    throw new Error('Missing header action trigger');
  }
  return trigger;
}

afterEach(() => {
  vi.restoreAllMocks();
  document.body.replaceChildren();
});

describe('Vue row and header action renderers', () => {
  it('mounts and unmounts Vue content on row and header surfaces and runs user cleanup once', async () => {
    const rowCleanup = vi.fn();
    const headerCleanup = vi.fn();
    const Counter = defineComponent({
      setup() {
        const count = ref(0);
        return () =>
          h(
            'button',
            {
              class: 'row-counter',
              type: 'button',
              onClick: () => {
                count.value += 1;
              },
            },
            String(count.value),
          );
      },
    });
    const mounted = await mountTestGrid(
      actionGridProps({
        cellRenderers: customRowRenderers(() => ({
          node: h(Counter),
          cleanup: rowCleanup,
        })),
        headerRenderers: customHeaderRenderers(() => ({
          node: h('button', { class: 'header-cmd', type: 'button' }, 'Inspect'),
          cleanup: headerCleanup,
        })),
      }),
    );
    await flushGridRenders();

    rowTrigger(mounted.root).click();
    const counter = mounted.root.querySelector('.row-counter');
    expect(counter?.textContent).toBe('0');
    (counter as HTMLButtonElement).click();
    await nextTick();
    expect(counter?.textContent).toBe('1');
    rowTrigger(mounted.root).click();
    expect(mounted.root.querySelector('.row-counter')).toBeNull();
    expect(rowCleanup).toHaveBeenCalledOnce();
    rowTrigger(mounted.root).click();
    rowTrigger(mounted.root).click();
    expect(rowCleanup).toHaveBeenCalledTimes(2);

    headerTrigger(mounted.root).click();
    expect(mounted.root.querySelector('.header-cmd')?.textContent).toBe(
      'Inspect',
    );
    headerTrigger(mounted.root).click();
    expect(mounted.root.querySelector('.header-cmd')).toBeNull();
    expect(headerCleanup).toHaveBeenCalledOnce();
    mounted.unmount();
  });

  it('preserves app-level provide, global components, and parent-setup closures without ancestor inject', async () => {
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
            ...actionGridProps({
              cellRenderers: customRowRenderers(() =>
                h('div', [
                  h(Child),
                  h('span', { class: 'closure' }, closedOver.value),
                ]),
              ),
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
    rowTrigger(root).click();
    expect(root.querySelector('.ctx')?.textContent).toBe(
      'from-app|missing-local',
    );
    expect(root.querySelector('.closure')?.textContent).toBe('from-app');
    expect(root.querySelector('.global-badge')?.textContent).toBe('badge');
    app.unmount();
    root.remove();
  });

  it('passes built-in action-menu mode through without Vue adaptation', async () => {
    const onAction = vi.fn();
    const mounted = await mountTestGrid(
      actionGridProps({
        cellRenderers: {
          row: {
            kind: 'actions',
            getActions: () => [{ id: 'edit', label: 'Edit row' }],
            onAction,
          },
        },
      }),
    );
    await flushGridRenders();
    rowTrigger(mounted.root).click();
    const item = mounted.root.querySelector(
      '.lfg-action-menu-item',
    ) as HTMLButtonElement | null;
    expect(item?.textContent).toContain('Edit row');
    expect(mounted.root.querySelector('.lfg-action-custom-panel')).toBeNull();
    item?.click();
    expect(onAction).toHaveBeenCalledOnce();
    mounted.unmount();
  });

  it('reuses hosts across open/close, ignores registry replacement for open content, and clears', async () => {
    const firstRender = vi.fn(() =>
      h('button', { class: 'row-cmd', type: 'button' }, 'First'),
    );
    const secondRender = vi.fn(() =>
      h('button', { class: 'row-cmd', type: 'button' }, 'Second'),
    );
    const firstRegistry = customRowRenderers(firstRender);
    const mounted = await mountTestGrid(
      actionGridProps({
        cellRenderers: firstRegistry,
        headerRenderers: customHeaderRenderers(() =>
          h('button', { class: 'header-cmd', type: 'button' }, 'Inspect'),
        ),
      }),
    );
    await flushGridRenders();

    rowTrigger(mounted.root).click();
    expect(mounted.root.querySelector('.row-cmd')?.textContent).toBe('First');
    const openHost = mounted.root.querySelector('.lfg-action-custom-panel');
    await mounted.update({
      cellRenderers: customRowRenderers(secondRender),
    });
    expect(mounted.root.querySelector('.row-cmd')?.textContent).toBe('First');
    expect(mounted.root.querySelector('.lfg-action-custom-panel')).toBe(
      openHost,
    );
    expect(secondRender).not.toHaveBeenCalled();

    rowTrigger(mounted.root).click();
    expect(mounted.root.querySelector('.row-cmd')).toBeNull();
    rowTrigger(mounted.root).click();
    expect(mounted.root.querySelector('.row-cmd')?.textContent).toBe('Second');
    rowTrigger(mounted.root).click();

    await mounted.update({ cellRenderers: undefined });
    rowTrigger(mounted.root).click();
    expect(mounted.root.querySelector('.row-cmd')).toBeNull();
    expect(mounted.root.querySelector('.lfg-action-custom-panel')).toBeNull();
    mounted.unmount();
  });

  it('does not retain leases after renderer, cleanup, or teardown failures', async () => {
    const working = customRowRenderers(() =>
      h('button', { class: 'row-cmd', type: 'button' }, 'Ok'),
    );
    const failingHost = document.createElement('div');
    const { mountRenderer } = createRendererLeaseOwner({
      getAppContext: () => null,
      getGeneration: () => 0,
      isCurrent: () => true,
    });
    const adapted = adaptCellRenderers(
      customRowRenderers(() => {
        throw new Error('render boom');
      }),
      mountRenderer,
    );
    const renderer = adapted?.row;
    if (renderer?.mode !== 'custom') {
      throw new Error('Expected a custom renderer');
    }
    expect(() =>
      renderer.render({
        host: failingHost,
        row: { id: 'r1' },
        rowIndex: 0,
        rowId: 'r1',
        column: ACTION_COLUMN,
        grid: { getRows: () => [{ id: 'r1' }] },
        close: () => undefined,
      }),
    ).toThrowError('render boom');
    expect(failingHost.childNodes.length).toBe(0);

    const userCleanup = vi.fn(() => {
      throw new Error('cleanup boom');
    });
    let closePopup: (() => void) | undefined;
    const cleanupMounted = await mountTestGrid(
      actionGridProps({
        cellRenderers: customRowRenderers((ctx) => {
          closePopup = ctx.close;
          return {
            node: h('button', { class: 'row-cmd', type: 'button' }, 'Open'),
            cleanup: userCleanup,
          };
        }),
      }),
    );
    await flushGridRenders();
    rowTrigger(cleanupMounted.root).click();
    expect(closePopup).toEqual(expect.any(Function));
    expect(() => closePopup?.()).toThrowError('cleanup boom');
    expect(userCleanup).toHaveBeenCalledOnce();
    expect(cleanupMounted.root.querySelector('.row-cmd')).toBeNull();
    cleanupMounted.unmount();

    const openMounted = await mountTestGrid(
      actionGridProps({
        cellRenderers: working,
      }),
    );
    await flushGridRenders();
    rowTrigger(openMounted.root).click();
    expect(openMounted.root.querySelector('.row-cmd')).not.toBeNull();
    openMounted.unmount();
    expect(document.querySelector('.row-cmd')).toBeNull();

    let destroyError: unknown;
    const destroyMounted = await mountTestGrid(
      actionGridProps({
        cellRenderers: working,
      }),
      {
        onError(error) {
          destroyError = error;
        },
      },
    );
    await flushGridRenders();
    rowTrigger(destroyMounted.root).click();
    vi.spyOn(Grid.prototype, 'destroy').mockImplementation(() => {
      throw new Error('destroy failed');
    });
    destroyMounted.unmount();
    expect(document.querySelector('.row-cmd')).toBeNull();
    expect(destroyError).toEqual(
      expect.objectContaining({ message: 'destroy failed' }),
    );
  });
});
