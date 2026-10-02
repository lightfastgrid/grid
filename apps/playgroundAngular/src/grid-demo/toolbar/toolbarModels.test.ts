import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  buildSelectionFilter,
  buildToolbarFilter,
  filterToolbarColumns,
  moveSortEntry,
  operatorsForType,
  replaceSortEntry,
} from './toolbarModels.ts';

describe('toolbarModels', () => {
  it('filters column labels and fields without mutating the source', () => {
    const columns = [
      { field: 'bankBalance', label: 'Balance', visible: true, pinned: false as const, pinnable: true },
      { field: 'status', label: 'Status', visible: true, pinned: false as const, pinnable: true },
    ];
    assert.deepEqual(filterToolbarColumns(columns, 'bank'), [columns[0]]);
    assert.equal(columns.length, 2);
  });

  it('reorders and edits sort priority immutably', () => {
    const model = [{ field: 'status', sort: 'asc' as const }, { field: 'bankBalance', sort: 'desc' as const }];
    assert.deepEqual(moveSortEntry(model, 1, 0), [model[1], model[0]]);
    assert.deepEqual(replaceSortEntry(model, 0, { sort: 'desc' }), [
      { field: 'status', sort: 'desc' }, model[1],
    ]);
    assert.deepEqual(model[0], { field: 'status', sort: 'asc' });
  });

  it('builds only valid Core filter models', () => {
    assert.equal(buildToolbarFilter('number', 'gt', ''), null);
    assert.deepEqual(buildToolbarFilter('number', 'gt', '50'), {
      type: 'number', operator: 'and', conditions: [{ operator: 'gt', value: 50 }],
    });
    assert.deepEqual(buildToolbarFilter('text', 'isEmpty', ''), {
      type: 'text', operator: 'and', conditions: [{ operator: 'isEmpty' }],
    });
    assert.ok(operatorsForType('text').includes('contains'));
    assert.deepEqual(buildSelectionFilter('text', ['Active', 'Pending']), {
      type: 'text',
      operator: 'and',
      conditions: [],
      selection: { operator: 'in', values: ['Active', 'Pending'] },
    });
  });
});
