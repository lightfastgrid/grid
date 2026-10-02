import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const here = dirname(fileURLToPath(import.meta.url));
const pkgRoot = join(here, '../..');
const readme = readFileSync(join(pkgRoot, 'README.md'), 'utf8');

describe('Vue README', () => {
  it('documents all 23 emit names', () => {
    const emitNames = [
      'gridReady',
      'columnResized',
      'sortChanged',
      'filterChanged',
      'selectionChanged',
      'columnSelectionChanged',
      'columnOrderChanged',
      'columnPinChanged',
      'rowPinChanged',
      'columnVisibilityChanged',
      'rowOrderChanged',
      'cellValueChanged',
      'paginationChanged',
      'focusedCellChanged',
      'cellShellAction',
      'rowDataUpdated',
      'quickFilterChanged',
      'quickSearchPendingChanged',
      'asyncTransactionsFlushed',
      'csvExportProgress',
      'csvExportCompleted',
      'csvExportCancelled',
      'csvExportError',
    ];
    expect(emitNames).toHaveLength(23);
    for (const name of emitNames) {
      expect(readme).toContain(`\`${name}\``);
    }
  });
});
