import { afterEach, describe, expect, it, vi } from 'vitest';

import type { AngularLightFastGridInputs } from '../../types';
import type { INITIAL_ONLY_INPUT_NAMES } from '../warnInitialOnlyChanges';
import { warnInitialOnlyChanges } from '../warnInitialOnlyChanges';

const previous: Pick<
  AngularLightFastGridInputs,
  (typeof INITIAL_ONLY_INPUT_NAMES)[number]
> = {
  getRowId: (row) => String(row.id),
};

function nextInputs(
  getRowId: AngularLightFastGridInputs['getRowId'],
): AngularLightFastGridInputs {
  return {
    columns: [{ field: 'name' }],
    rows: [{ id: 'r1', name: 'Alpha' }],
    getRowId,
  };
}

describe('warnInitialOnlyChanges', () => {
  const originalNodeEnv = process.env.NODE_ENV;

  afterEach(() => {
    process.env.NODE_ENV = originalNodeEnv;
    vi.restoreAllMocks();
  });

  it('warns once per changed initial-only key in development', () => {
    process.env.NODE_ENV = 'development';
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const warned = new Set<(typeof INITIAL_ONLY_INPUT_NAMES)[number]>();
    const first = (row: { id?: unknown }): string => `x-${String(row.id)}`;
    const second = (row: { id?: unknown }): string => `y-${String(row.id)}`;
    warnInitialOnlyChanges(previous, nextInputs(first), warned);
    warnInitialOnlyChanges(previous, nextInputs(second), warned);
    expect(warn).toHaveBeenCalledOnce();
    expect(String(warn.mock.calls[0]?.[0])).toContain('getRowId');
    expect(String(warn.mock.calls[0]?.[0])).not.toContain('Alpha');
  });

  it('stays silent in production without changing initial-only semantics', () => {
    process.env.NODE_ENV = 'production';
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const warned = new Set<(typeof INITIAL_ONLY_INPUT_NAMES)[number]>();
    warnInitialOnlyChanges(
      previous,
      nextInputs((row) => `prod-${String(row.id)}`),
      warned,
    );
    expect(warn).not.toHaveBeenCalled();
    expect(warned.has('getRowId')).toBe(true);
  });
});
