import assert from 'node:assert/strict';
import test from 'node:test';

import { duplicateRow, fieldsFromRow, updatedRow } from './rowRecords.ts';

test('dialog fields and accepted edit payload preserve source identity without mutating the row', () => {
  const source = { id: 'row-7', name: 'Ada', email: 'ada@example.test', status: 'Active', country: 'Ireland', balance: 42 };
  const fields = fieldsFromRow(source);
  assert.deepEqual(fields, { name: 'Ada', email: 'ada@example.test', status: 'Active', country: 'Ireland' });
  const next = updatedRow(source, { ...fields, name: 'Ada Updated' });
  assert.equal(next.id, 'row-7');
  assert.equal(next.balance, 42);
  assert.equal(next.nameText, 'Ada Updated');
  assert.equal(source.name, 'Ada');
});

test('duplicate keeps display data but allocates distinct stable IDs', () => {
  const source = { id: 'row-7', name: 'Ada', balance: 42 };
  const first = duplicateRow(source, 'row-7');
  const second = duplicateRow(source, 'row-7');
  assert.notEqual(first.id, source.id);
  assert.notEqual(first.id, second.id);
  assert.equal(first.name, 'Ada (copy)');
  assert.equal(first.balance, 42);
});
