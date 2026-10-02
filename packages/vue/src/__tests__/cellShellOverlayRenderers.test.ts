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
  VueCellShellOverlayRegistry,
  VueLightFastGridProps,
} from '../types';

import {
  BASE_GRID_PROPS,
  flushGridRenders,
  mountTestGrid,
} from './mountTestGrid';

vi.mock('@lightfastgrid/core', async () => import('../../../core/src/index'));

const APP_THEME = 'app-theme';
const LOCAL_THEME = 'local-theme';

const SHELL_COLUMN = {
  field: 'name',
  headerName: 'Name',
  cellShell: {
    kind: 'button' as const,
    overlay: { key: 'details' },
  },
};

function shellGridProps(
  patch: Partial<VueLightFastGridProps> = {},
): VueLightFastGridProps {
  return {
    ...BASE_GRID_PROPS,
    suppressRowVirtualization: true,
    suppressColumnVirtualization: true,
    columns: [SHELL_COLUMN],
    ...patch,
  };
}

function detailsRegistry(
  render: VueCellShellOverlayRegistry['details']['render'],
): VueCellShellOverlayRegistry {
  return {
    details: {
      kind: 'cell-shell-overlay',
      render,
    },
  };
}

function shellTrigger(root: HTMLElement): HTMLElement {
  const trigger = root.querySelector(
    '.lfg-cell-shell[data-overlay-key="details"]',
  ) as HTMLElement | null;
  if (trigger === null) {
    throw new Error('Missing cell-shell overlay trigger');
  }
  return trigger;
}

afterEach(() => {
  vi.restoreAllMocks();
  document.body.replaceChildren();
});

describe('Vue cell-shell overlay renderers', () => {
  it('mounts Vue popup content, preserves close, and runs user cleanup once', async () => {
    const userCleanup = vi.fn();
    let closePopup: (() => void) | undefined;
    const Counter = defineComponent({
      setup() {
        const count = ref(0);
        return () =>
          h(
            'button',
            {
              class: 'shell-counter',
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
      shellGridProps({
        cellShellOverlays: detailsRegistry((ctx) => {
          closePopup = ctx.close;
          return {
            node: h('div', { class: 'shell-overlay' }, [
              h('span', { class: 'shell-value' }, ctx.formattedValue),
              h(Counter),
              h(
                'button',
                { class: 'shell-close', type: 'button', onClick: ctx.close },
                'Close',
              ),
            ]),
            cleanup: userCleanup,
          };
        }),
      }),
    );
    await flushGridRenders();
    shellTrigger(mounted.root).click();
    expect(mounted.root.querySelector('.shell-value')?.textContent).toBe(
      'Alpha',
    );
    const counter = mounted.root.querySelector(
      '.shell-counter',
    ) as HTMLButtonElement;
    expect(counter.textContent).toBe('0');
    counter.click();
    await nextTick();
    expect(counter.textContent).toBe('1');

    (mounted.root.querySelector('.shell-close') as HTMLButtonElement).click();
    expect(mounted.root.querySelector('.shell-overlay')).toBeNull();
    expect(userCleanup).toHaveBeenCalledOnce();

    shellTrigger(mounted.root).click();
    expect(closePopup).toEqual(expect.any(Function));
    closePopup?.();
    expect(userCleanup).toHaveBeenCalledTimes(2);
    expect(mounted.root.querySelector('.shell-overlay')).toBeNull();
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
            ...shellGridProps({
              cellShellOverlays: detailsRegistry(() =>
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
    shellTrigger(root).click();
    expect(root.querySelector('.ctx')?.textContent).toBe(
      'from-app|missing-local',
    );
    expect(root.querySelector('.closure')?.textContent).toBe('from-app');
    expect(root.querySelector('.global-badge')?.textContent).toBe('badge');
    app.unmount();
    root.remove();
  });

  it('ignores registry replacement for already-open content, then clears', async () => {
    const firstRender = vi.fn(() =>
      h('div', { class: 'shell-overlay' }, 'First'),
    );
    const secondRender = vi.fn(() =>
      h('div', { class: 'shell-overlay' }, 'Second'),
    );
    let closePopup: (() => void) | undefined;
    const mounted = await mountTestGrid(
      shellGridProps({
        cellShellOverlays: detailsRegistry((ctx) => {
          closePopup = ctx.close;
          return firstRender();
        }),
      }),
    );
    await flushGridRenders();
    shellTrigger(mounted.root).click();
    expect(mounted.root.querySelector('.shell-overlay')?.textContent).toBe(
      'First',
    );
    const openHost = mounted.root.querySelector('.lfg-floating');

    await mounted.update({
      cellShellOverlays: detailsRegistry((ctx) => {
        closePopup = ctx.close;
        return secondRender();
      }),
    });
    expect(mounted.root.querySelector('.shell-overlay')?.textContent).toBe(
      'First',
    );
    expect(mounted.root.querySelector('.lfg-floating')).toBe(openHost);
    expect(secondRender).not.toHaveBeenCalled();

    closePopup?.();
    expect(mounted.root.querySelector('.shell-overlay')).toBeNull();
    shellTrigger(mounted.root).click();
    expect(mounted.root.querySelector('.shell-overlay')?.textContent).toBe(
      'Second',
    );
    closePopup?.();

    await mounted.update({ cellShellOverlays: undefined });
    shellTrigger(mounted.root).click();
    expect(mounted.root.querySelector('.shell-overlay')).toBeNull();
    mounted.unmount();
  });

  it('reuses the floating host across open/close and unmounts Vue before core clear', async () => {
    let sawNodeDuringUserCleanup = false;
    let closePopup: (() => void) | undefined;
    const mounted = await mountTestGrid(
      shellGridProps({
        cellShellOverlays: detailsRegistry((ctx) => {
          closePopup = ctx.close;
          return {
            node: h('div', { class: 'shell-overlay' }, 'Open'),
            cleanup: () => {
              sawNodeDuringUserCleanup =
                mounted.root.querySelector('.shell-overlay') !== null;
            },
          };
        }),
      }),
    );
    await flushGridRenders();
    shellTrigger(mounted.root).click();
    const host = mounted.root.querySelector('.lfg-floating');
    expect(mounted.root.querySelector('.shell-overlay')?.textContent).toBe(
      'Open',
    );
    closePopup?.();
    expect(sawNodeDuringUserCleanup).toBe(true);
    expect(mounted.root.querySelector('.shell-overlay')).toBeNull();
    shellTrigger(mounted.root).click();
    expect(mounted.root.querySelector('.lfg-floating')).toBe(host);
    expect(mounted.root.querySelector('.shell-overlay')?.textContent).toBe(
      'Open',
    );
    mounted.unmount();
    expect(document.querySelector('.shell-overlay')).toBeNull();
  });

  it('does not retain leases after cleanup or destroy failures', async () => {
    const userCleanup = vi.fn(() => {
      throw new Error('cleanup boom');
    });
    let closePopup: (() => void) | undefined;
    const cleanupMounted = await mountTestGrid(
      shellGridProps({
        cellShellOverlays: detailsRegistry((ctx) => {
          closePopup = ctx.close;
          return {
            node: h('div', { class: 'shell-overlay' }, 'Open'),
            cleanup: userCleanup,
          };
        }),
      }),
    );
    await flushGridRenders();
    shellTrigger(cleanupMounted.root).click();
    expect(closePopup).toEqual(expect.any(Function));
    expect(() => closePopup?.()).toThrowError('cleanup boom');
    expect(userCleanup).toHaveBeenCalledOnce();
    expect(cleanupMounted.root.querySelector('.shell-overlay')).toBeNull();
    cleanupMounted.unmount();

    let destroyError: unknown;
    const destroyMounted = await mountTestGrid(
      shellGridProps({
        cellShellOverlays: detailsRegistry(() =>
          h('div', { class: 'shell-overlay' }, 'Open'),
        ),
      }),
      {
        onError(error) {
          destroyError = error;
        },
      },
    );
    await flushGridRenders();
    shellTrigger(destroyMounted.root).click();
    vi.spyOn(Grid.prototype, 'destroy').mockImplementation(() => {
      throw new Error('destroy failed');
    });
    destroyMounted.unmount();
    expect(document.querySelector('.shell-overlay')).toBeNull();
    expect(destroyError).toEqual(
      expect.objectContaining({ message: 'destroy failed' }),
    );
  });
});
