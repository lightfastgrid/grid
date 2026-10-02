import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { renderEventLogValue } from './renderEventLogValue.ts';

describe('renderEventLogValue', () => {
  it('caps arrays through the shared Stage 2 value formatter', () => {
    const rendered = renderEventLogValue(Array.from({ length: 100 }, (_, index) => index));
    assert.match(rendered, /49: 49/);
    assert.match(rendered, /…: "50 more items"/);
    assert.doesNotMatch(rendered, /50: 50/);
  });

  it('stops circular and deeply nested traversal', () => {
    const circular: { self?: unknown } = {};
    circular.self = circular;
    assert.match(renderEventLogValue(circular), /self: \[Circular\]/);

    let value: unknown = 'leaf';
    for (let index = 0; index < 12; index += 1) value = { child: value };
    assert.ok(renderEventLogValue(value).split('\n').length <= 9);
  });
});
