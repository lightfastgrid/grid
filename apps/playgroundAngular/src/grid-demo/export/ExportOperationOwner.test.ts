import type { CsvExportResult, CsvExportTask } from '@lightfastgrid/core';
import assert from 'node:assert/strict';
import test from 'node:test';

import { type ExportGrid, ExportOperationOwner, type ExportState } from './ExportOperationOwner.ts';

function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason: unknown) => void;
  const promise = new Promise<T>((res, rej) => { resolve = res; reject = rej; });
  return { promise, resolve, reject };
}
const params = { rows: { mode: 'all' as const } };
const result = (taskId: number): CsvExportResult => ({ taskId, outputType: 'download', rowCount: 1, columnCount: 1, byteLength: 10, durationMs: 1 });

test('new download cancels old task and rejects stale terminal ownership', async () => {
  const states: ExportState[] = [];
  const owner = new ExportOperationOwner((state) => states.push(state));
  const first = deferred<CsvExportResult>();
  const second = deferred<CsvExportResult>();
  const cancelled: number[] = [];
  const tasks: CsvExportTask[] = [
    { id: 1, promise: first.promise, cancel: () => cancelled.push(1) },
    { id: 2, promise: second.promise, cancel: () => cancelled.push(2) },
  ];
  const grid: ExportGrid = { exportDataAsCsv: () => tasks.shift()!, getDataAsCsv: async () => '' };
  owner.startDownload(grid, params);
  owner.startDownload(grid, params);
  assert.deepEqual(cancelled, [1]);
  first.resolve(result(1));
  await first.promise;
  await Promise.resolve();
  assert.deepEqual(owner.current(), { kind: 'running', taskId: 2, progress: null });
  second.resolve(result(2));
  await second.promise;
  await Promise.resolve();
  assert.deepEqual(owner.current(), { kind: 'completed', result: result(2) });
  owner.cancel();
  assert.deepEqual(cancelled, [1]);
  assert.equal(states.filter((state) => state.kind === 'completed').length, 1);
});

test('cancel and replacement suppress late results; errors are presented', async () => {
  const pending = deferred<CsvExportResult>();
  let cancelled = 0;
  const grid: ExportGrid = {
    exportDataAsCsv: () => ({ id: 3, promise: pending.promise, cancel: () => { cancelled += 1; } }),
    getDataAsCsv: async () => '',
  };
  const owner = new ExportOperationOwner(() => {});
  owner.startDownload(grid, params);
  owner.cancel();
  assert.equal(cancelled, 1);
  pending.resolve(result(3));
  await pending.promise;
  await Promise.resolve();
  assert.deepEqual(owner.current(), { kind: 'cancelled' });
  const failed = deferred<CsvExportResult>();
  owner.startDownload({ ...grid, exportDataAsCsv: () => ({ id: 4, promise: failed.promise, cancel: () => {} }) }, params);
  failed.reject(new Error('export failed'));
  await failed.promise.catch(() => {});
  await Promise.resolve();
  assert.deepEqual(owner.current(), { kind: 'error', message: 'export failed' });
});

test('copy does not claim cancellation and stale clipboard completion cannot overwrite a successor', async () => {
  const csv = deferred<string>();
  const write = deferred<void>();
  const owner = new ExportOperationOwner(() => {});
  const grid: ExportGrid = { exportDataAsCsv: () => { throw Error('unexpected'); }, getDataAsCsv: () => csv.promise };
  const work = owner.copy(grid, params, () => write.promise);
  csv.resolve('name\nAda');
  await csv.promise;
  await Promise.resolve();
  assert.equal(owner.current().kind, 'copying');
  owner.invalidate();
  write.resolve();
  await work;
  assert.equal(owner.current().kind, 'copying');
});
