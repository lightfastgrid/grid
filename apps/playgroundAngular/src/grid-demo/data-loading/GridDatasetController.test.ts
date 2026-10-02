import type { LightFastGridColumnInput, RowData } from '@lightfastgrid/core';
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { createGridDatasetController } from './GridDatasetController.ts';
import type { GridDataset } from './loadGridDataset.ts';

function dataset(id: string): GridDataset {
  const rows: RowData[] = [{ id }];
  const columns: LightFastGridColumnInput[] = [{ field: 'id' }];
  return {
    metadata: {
      schema: 'test',
      rowCount: 1,
      columnCount: 1,
      seed: 1,
      referenceDate: '2026-09-18',
      description: 'test',
      dataPolicy: 'test',
    },
    rowData: rows,
    columnDefs: columns,
  };
}

function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (error: unknown) => void;
  const promise = new Promise<T>((resolvePromise, rejectPromise) => {
    resolve = resolvePromise;
    reject = rejectPromise;
  });
  return { promise, resolve, reject };
}

describe('GridDatasetController', () => {
  it('publishes loading and one successful immutable snapshot', async () => {
    const pending = deferred<GridDataset>();
    const notifications: string[] = [];
    const controller = createGridDatasetController({
      load: () => pending.promise,
    });
    controller.subscribe(() => notifications.push(controller.getSnapshot().url));

    const completion = controller.replace('/one.json');
    assert.deepEqual(controller.getSnapshot(), {
      url: '/one.json',
      rows: [],
      columns: [],
      loading: true,
      error: null,
    });

    const loaded = dataset('one');
    pending.resolve(loaded);
    await completion;
    assert.equal(controller.getSnapshot().rows, loaded.rowData);
    assert.equal(controller.getSnapshot().columns, loaded.columnDefs);
    assert.equal(controller.getSnapshot().loading, false);
    assert.deepEqual(notifications, ['/one.json', '/one.json']);
  });

  it('aborts replacement and rejects its late success as stale', async () => {
    const requests: Array<{
      pending: ReturnType<typeof deferred<GridDataset>>;
      signal: AbortSignal;
    }> = [];
    const controller = createGridDatasetController({
      load: (_url, { signal }) => {
        const pending = deferred<GridDataset>();
        requests.push({ pending, signal });
        return pending.promise;
      },
    });

    const first = controller.replace('/first.json');
    const second = controller.replace('/second.json');
    assert.equal(requests[0]?.signal.aborted, true);
    requests[1]!.pending.resolve(dataset('second'));
    await second;
    requests[0]!.pending.resolve(dataset('stale'));
    await first;

    assert.equal(controller.getSnapshot().url, '/second.json');
    assert.equal(controller.getSnapshot().rows[0]?.id, 'second');
  });

  it('publishes current failure and permits same-url retry', async () => {
    let attempt = 0;
    const controller = createGridDatasetController({
      load: async () => {
        attempt += 1;
        if (attempt === 1) throw new Error('network down');
        return dataset('retry');
      },
    });

    await controller.replace('/retry.json');
    assert.equal(controller.getSnapshot().error, 'network down');
    assert.deepEqual(controller.getSnapshot().rows, []);
    await controller.replace('/retry.json');
    assert.equal(controller.getSnapshot().error, null);
    assert.equal(controller.getSnapshot().rows[0]?.id, 'retry');
  });

  it('makes pending work inert after destroy', async () => {
    const pending = deferred<GridDataset>();
    let notifications = 0;
    let signal: AbortSignal | undefined;
    const controller = createGridDatasetController({
      load: (_url, options) => {
        signal = options.signal;
        return pending.promise;
      },
    });
    controller.subscribe(() => {
      notifications += 1;
    });

    const completion = controller.replace('/destroy.json');
    assert.equal(notifications, 1);
    controller.destroy();
    assert.equal(signal?.aborted, true);
    pending.resolve(dataset('late'));
    await completion;
    assert.equal(notifications, 1);
    assert.equal(controller.getSnapshot().loading, true);
    await assert.rejects(controller.replace('/after.json'), /destroyed/);
  });
});
