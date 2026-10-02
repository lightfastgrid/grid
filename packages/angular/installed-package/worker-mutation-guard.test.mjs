import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  createMissingSortWorkerError,
  matchesMutationFailure,
  MISSING_SORT_WORKER_ERROR_CODE,
  wrapBrowserAcceptanceError,
} from './lib/worker-mutation-guard.mjs';

const expectation = { code: MISSING_SORT_WORKER_ERROR_CODE };

describe('installed-package sort-worker mutation guard', () => {
  it('accepts a missing sort-worker observation after browser error wrapping', () => {
    const observationError = createMissingSortWorkerError(
      'mutation-main-thread-sort',
      new Error('Timeout 20000ms exceeded'),
    );
    const wrapped = wrapBrowserAcceptanceError(
      'mutation-main-thread-sort',
      observationError,
      { workers: [] },
      [],
    );

    assert.equal(wrapped.code, MISSING_SORT_WORKER_ERROR_CODE);
    assert.equal(matchesMutationFailure(wrapped, expectation), true);
  });

  it('rejects an unrelated readiness timeout with the same duration', () => {
    const wrapped = wrapBrowserAcceptanceError(
      'mutation-main-thread-sort',
      new Error('page.waitForFunction: Timeout 20000ms exceeded while waiting for __lfgReady'),
      { ready: false },
      [],
    );

    assert.equal(wrapped.code, undefined);
    assert.equal(matchesMutationFailure(wrapped, expectation), false);
  });

  it('rejects an unrelated sorted-DOM timeout with the same duration', () => {
    const wrapped = wrapBrowserAcceptanceError(
      'mutation-main-thread-sort',
      new Error('page.waitForFunction: Timeout 20000ms exceeded while waiting for sorted DOM'),
      { workers: ['sortWorker.js'] },
      [],
    );

    assert.equal(wrapped.code, undefined);
    assert.equal(matchesMutationFailure(wrapped, expectation), false);
  });

  it('rejects a matching message without the dedicated code', () => {
    const wrapped = wrapBrowserAcceptanceError(
      'mutation-main-thread-sort',
      new Error('mutation-main-thread-sort sort worker was not observed'),
      { workers: [] },
      [],
    );

    assert.equal(wrapped.code, undefined);
    assert.match(wrapped.message, /sort worker was not observed/);
    assert.equal(matchesMutationFailure(wrapped, expectation), false);
  });
});
