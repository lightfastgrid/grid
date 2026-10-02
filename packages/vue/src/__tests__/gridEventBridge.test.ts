// @vitest-environment jsdom

import { Grid } from '@lightfastgrid/core';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { nextTick } from 'vue';

import {
  BASE_GRID_PROPS,
  flushGridRenders,
  mountTestGrid,
} from './mountTestGrid';

vi.mock('@lightfastgrid/core', async () => import('../../../core/src/index'));

afterEach(() => {
  vi.restoreAllMocks();
  document.body.replaceChildren();
});

function cellEl(
  container: HTMLElement,
  rowId: string,
  field: string,
): HTMLElement | null {
  return container.querySelector(
    `[data-row-id="${rowId}"] .lfg-cell[data-col-id="${field}"]`,
  );
}

describe('Vue grid event bridge', () => {
  it('uses latest listeners without resubscription and drops removed listeners', async () => {
    const onMethod = vi.spyOn(Grid.prototype, 'on');
    const first = vi.fn();
    const second = vi.fn();
    const mounted = await mountTestGrid(BASE_GRID_PROPS, {
      listeners: { quickFilterChanged: first },
    });
    const subscriptionCount = onMethod.mock.calls.length;
    mounted.handle.setQuickFilterText('first');
    expect(first).toHaveBeenCalledOnce();

    mounted.listeners.quickFilterChanged = second;
    await nextTick();
    expect(onMethod).toHaveBeenCalledTimes(subscriptionCount);
    mounted.handle.setQuickFilterText('second');
    expect(first).toHaveBeenCalledOnce();
    expect(second).toHaveBeenCalledOnce();

    mounted.listeners.quickFilterChanged = undefined;
    await nextTick();
    expect(onMethod).toHaveBeenCalledTimes(subscriptionCount);
    mounted.handle.setQuickFilterText('cleared');
    expect(second).toHaveBeenCalledOnce();
    mounted.unmount();
  });

  it('keeps onBeforeCellEditCommit synchronous and distinct from emits', async () => {
    const hookOrder: string[] = [];
    const cellValueChanged = vi.fn(() => {
      hookOrder.push('cellValueChanged');
    });
    const hook = vi.fn(() => {
      hookOrder.push('hook');
    });
    const mounted = await mountTestGrid(
      {
        ...BASE_GRID_PROPS,
        suppressRowVirtualization: true,
        height: 400,
        columns: [{ field: 'name', headerName: 'Name', editable: true }],
        onBeforeCellEditCommit: hook,
      },
      { listeners: { cellValueChanged } },
    );
    await flushGridRenders();
    const cell = cellEl(mounted.root, 'r1', 'name');
    expect(cell).not.toBeNull();
    cell?.dispatchEvent(
      new MouseEvent('dblclick', { bubbles: true, cancelable: true }),
    );
    const input = mounted.root.querySelector<HTMLInputElement>(
      '.lfg-cell-editor-host input',
    );
    expect(input).not.toBeNull();
    if (input !== null) {
      input.value = 'Alicia';
      input.dispatchEvent(
        new KeyboardEvent('keydown', {
          key: 'Enter',
          bubbles: true,
          cancelable: true,
        }),
      );
    }
    expect(hookOrder[0]).toBe('hook');
    expect(hook).toHaveBeenCalledOnce();
    expect(cellValueChanged).toHaveBeenCalledOnce();
    expect(hook.mock.invocationCallOrder[0]).toBeLessThan(
      cellValueChanged.mock.invocationCallOrder[0]!,
    );

    const setHook = vi.spyOn(Grid.prototype, 'setBeforeCellEditCommitHook');
    await mounted.update({ onBeforeCellEditCommit: undefined });
    expect(setHook).toHaveBeenLastCalledWith(undefined);
    mounted.unmount();
  });
});
