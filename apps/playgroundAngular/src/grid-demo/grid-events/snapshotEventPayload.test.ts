/**
 * @vitest-environment node
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { snapshotEventPayload } from "./snapshotEventPayload.ts";

describe("snapshotEventPayload", () => {
  it("keeps every data field and materializes zero-arg methods", () => {
    const ids = ["emp-0000000", "emp-0000001"];
    const rows = [{ id: ids[0] }, { id: ids[1] }];

    const payload = snapshotEventPayload({
      selectionType: "all",
      selectedCount: 2,
      selectedRowIds: undefined,
      changeKind: "selectAll",
      changedRowIds: [],
      changedRows: [],
      source: "click",
      isRowSelected(_id: string) {
        return true;
      },
      getSelectedRowIds() {
        return ids;
      },
      getSelectedRows() {
        return rows;
      },
      forEachSelectedRow(_callback: (row: unknown) => void) {
        return undefined;
      },
    });

    assert.deepEqual(payload, {
      selectionType: "all",
      selectedCount: 2,
      selectedRowIds: undefined,
      changeKind: "selectAll",
      changedRowIds: [],
      changedRows: [],
      source: "click",
      getSelectedRowIds: ids,
      getSelectedRows: rows,
    });
  });

  it("passes through primitives and arrays", () => {
    assert.equal(snapshotEventPayload("ready"), "ready");
    assert.deepEqual(snapshotEventPayload([1, 2]), [1, 2]);
  });
});
