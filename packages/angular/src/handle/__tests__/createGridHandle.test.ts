// @vitest-environment jsdom

import '@angular/compiler';

import { Grid } from '@lightfastgrid/core';
import { afterEach, describe, expect, it, vi } from 'vitest';

import {
  BASE_GRID_INPUTS,
  flushGridMount,
  mountTestGrid,
} from '../../__tests__/mountTestGrid';
import { ANGULAR_GRID_NOT_READY } from '../../types';

vi.mock('@lightfastgrid/core', async () => import('../../../../core/src/index'));

afterEach(() => {
  vi.restoreAllMocks();
  document.body.replaceChildren();
});

describe('Angular grid runtime handle', () => {
  it('returns core results, errors, and task identities through a stable facade', async () => {
    const mounted = await mountTestGrid({
      ...BASE_GRID_INPUTS,
      csvExport: true,
    });
    const handle = mounted.handle;
    expect(handle.getRows()[0]).toMatchObject({ id: 'r1', name: 'Alpha' });

    const result = handle.applyTransaction({
      update: [{ id: 'r1', name: 'Updated' }],
    });
    expect(result.updateCount).toBe(1);
    expect(handle.getRows()[0]).toMatchObject({ name: 'Updated' });

    const originalExport = Grid.prototype.exportDataAsCsv;
    let coreTask: ReturnType<Grid['exportDataAsCsv']> | undefined;
    vi.spyOn(Grid.prototype, 'exportDataAsCsv').mockImplementation(function (
      this: Grid,
      params,
    ) {
      coreTask = originalExport.call(this, params);
      return coreTask;
    });
    const returned = handle.exportDataAsCsv({ output: { type: 'text' } });
    expect(returned).toBe(coreTask);
    await returned.promise;

    handle.setLoading(true);
    handle.setOverlays({ loading: { text: 'Wait' } });
    await flushGridMount();
    expect(mounted.root.querySelector('.lfg-overlay')?.textContent).toBe('Wait');
    expect('getInstance' in handle).toBe(false);

    mounted.unmount();
    expect(handle).toBe(mounted.handle);
    expect(() => handle.getRows()).toThrowError(
      expect.objectContaining({ code: ANGULAR_GRID_NOT_READY }),
    );
    expect(() => handle.setOverlays({ loading: { text: 'Later' } })).toThrowError(
      expect.objectContaining({ code: ANGULAR_GRID_NOT_READY }),
    );
  });

  it('propagates core method errors unchanged', async () => {
    const mounted = await mountTestGrid();
    const coreError = new Error('core boom');
    vi.spyOn(Grid.prototype, 'getRows').mockImplementation(() => {
      throw coreError;
    });
    expect(() => mounted.handle.getRows()).toThrow(coreError);
    mounted.unmount();
  });
});
