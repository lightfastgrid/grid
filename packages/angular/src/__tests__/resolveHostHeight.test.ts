import { describe, expect, it } from 'vitest';

import { resolveHostHeight } from '../resolveHostHeight';

describe('resolveHostHeight', () => {
  it('defaults omitted height to 100%', () => {
    expect(resolveHostHeight(undefined)).toBe('100%');
  });

  it('treats a numeric height as CSS pixels', () => {
    expect(resolveHostHeight(420)).toBe('420px');
  });

  it('keeps explicit CSS strings', () => {
    expect(resolveHostHeight('12rem')).toBe('12rem');
  });
});
