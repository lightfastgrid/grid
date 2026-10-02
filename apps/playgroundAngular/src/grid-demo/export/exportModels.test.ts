import assert from 'node:assert/strict';
import test from 'node:test';

import { buildExportParams, DEFAULT_EXPORT_OPTIONS } from './exportModels.ts';

test('advanced fields, scope and CSV safety defaults match the reference', () => {
  const columns = [
    { field: '__rowNumber', visible: true },
    { field: 'name', visible: true },
    { field: 'privateNote', visible: false },
  ];
  const defaults = buildExportParams(DEFAULT_EXPORT_OPTIONS, columns);
  assert.deepEqual(defaults.rows, { mode: 'filteredAndSorted' });
  assert.deepEqual(defaults.columns, { mode: 'fields', fields: ['__rowNumber', 'name'] });
  assert.equal(defaults.utf8Bom, true);
  assert.equal(defaults.includeRowNumbers, false);
  assert.equal(defaults.fileName, 'lightfastgrid-export.csv');
  const all = buildExportParams({ ...DEFAULT_EXPORT_OPTIONS, scope: 'allColumns', includeRowNumbers: false, fileName: 'report' }, columns);
  assert.deepEqual(all.columns, { mode: 'fields', fields: ['name', 'privateNote'] });
  assert.equal(all.fileName, 'report.csv');
  assert.deepEqual(buildExportParams({ ...DEFAULT_EXPORT_OPTIONS, scope: 'allRows' }, columns).rows, { mode: 'all' });
});
