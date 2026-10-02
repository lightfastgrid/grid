/**
 * @vitest-environment node
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { snapshotSelectionChangedPayload } from "./snapshotSelectionChangedPayload.ts";

describe("snapshotSelectionChangedPayload", () => {
  it("matches the LegacyGrid Selection console payload", () => {
    const ids = ["emp-0000000", "emp-0000001"];
    const rows = [{ id: ids[0] }, { id: ids[1] }];

    assert.deepEqual(
      snapshotSelectionChangedPayload({
        selectionType: "all",
        selectedCount: 2,
        selectedRowIds: undefined,
        changeKind: "selectAll",
        changedRowIds: [],
        changedRows: [],
        source: "click",
        isRowSelected: () => true,
        getSelectedRowIds: () => ids,
        getSelectedRows: () => rows,
        forEachSelectedRow: () => undefined,
      }),
      {
        selectionType: "all",
        selectedCount: 2,
        changeKind: "selectAll",
        changedRowIdsLength: 0,
        selectedRowIds: ids,
        selectedRows: rows,
      },
    );
  });
});
