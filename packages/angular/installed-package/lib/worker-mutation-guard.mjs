export const MISSING_SORT_WORKER_ERROR_CODE =
  'LFG_ANGULAR_ACCEPTANCE_SORT_WORKER_NOT_OBSERVED';

export function createMissingSortWorkerError(id, cause) {
  const error = new Error(`${id} sort worker was not observed`, { cause });
  error.code = MISSING_SORT_WORKER_ERROR_CODE;
  return error;
}

export function wrapBrowserAcceptanceError(id, error, dump, logs) {
  const wrapped = new Error(
    `${id} failed: ${error instanceof Error ? error.message : error}; dump=${JSON.stringify(dump)}; logs=${logs.join(' | ')}`,
    { cause: error },
  );
  if (
    error !== null &&
    typeof error === 'object' &&
    'code' in error &&
    typeof error.code === 'string'
  ) {
    wrapped.code = error.code;
  }
  return wrapped;
}

export function matchesMutationFailure(error, expectation) {
  if ('code' in expectation) {
    return (
      error !== null &&
      typeof error === 'object' &&
      'code' in error &&
      error.code === expectation.code
    );
  }
  const message = error instanceof Error ? error.message : String(error);
  return message.includes(expectation.message);
}
