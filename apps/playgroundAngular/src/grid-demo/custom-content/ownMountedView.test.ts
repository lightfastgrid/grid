import assert from 'node:assert/strict';
import test from 'node:test';

import { ownMountedView } from './ownMountedView.ts';

test('mounted cell-menu view detaches and destroys exactly once', () => {
  const calls: string[] = [];
  const view = {};
  const dispose = ownMountedView(view, {
    attachView: (value) => { assert.equal(value, view); calls.push('attach'); },
    detachView: (value) => { assert.equal(value, view); calls.push('detach'); },
  }, () => calls.push('detect'), () => calls.push('destroy'));
  dispose();
  dispose();
  assert.deepEqual(calls, ['attach', 'detect', 'detach', 'destroy']);
});

test('initial detection failure releases the attached view and keeps the original error', () => {
  const calls: string[] = [];
  const problem = new Error('detect failed');
  assert.throws(() => ownMountedView({}, {
    attachView: () => calls.push('attach'),
    detachView: () => calls.push('detach'),
  }, () => { throw problem; }, () => calls.push('destroy')), (error) => error === problem);
  assert.deepEqual(calls, ['attach', 'detach', 'destroy']);
});
