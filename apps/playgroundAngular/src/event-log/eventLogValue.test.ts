/**
 * @vitest-environment node
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  formatEventLogPrimitive,
  getEventLogCollectionEntries,
  getEventLogCollectionPreview,
  getEventLogValueKind,
  isExpandableEventLogKind,
  MAX_EVENT_LOG_ARRAY_ENTRIES,
  summarizeEventLogPayload,
} from "./eventLogValue.ts";

describe("eventLogValue", () => {
  it("classifies primitives and collections", () => {
    const seen = new Set<object>();
    assert.equal(getEventLogValueKind(null, seen), "null");
    assert.equal(getEventLogValueKind("hi", seen), "string");
    assert.equal(getEventLogValueKind([1], seen), "array");
    assert.equal(getEventLogValueKind({ a: 1 }, seen), "object");
  });

  it("detects circular references", () => {
    const obj: { self?: unknown } = {};
    obj.self = obj;
    const seen = new Set<object>([obj]);
    assert.equal(getEventLogValueKind(obj, seen), "circular");
    assert.equal(formatEventLogPrimitive(obj, "circular"), "[Circular]");
  });

  it("lists object and array entries for expansion", () => {
    assert.equal(isExpandableEventLogKind("object"), true);
    assert.equal(getEventLogCollectionPreview({ a: 1, b: 2 }, "object"), "Object(2)");
    assert.equal(getEventLogCollectionPreview([1, 2, 3], "array"), "Array(3)");
    assert.deepEqual(getEventLogCollectionEntries({ a: 1 }, "object"), [
      { key: "a", value: 1 },
    ]);
    assert.deepEqual(getEventLogCollectionEntries(["x"], "array"), [
      { key: "0", value: "x" },
    ]);
  });

  it("invokes zero-arg methods so select-all payloads show resolved ids", () => {
    const event = {
      selectionType: "all",
      selectedCount: 3,
      selectedRowIds: undefined,
      getSelectedRowIds() {
        return ["a", "b", "c"];
      },
      isRowSelected(_id: string) {
        return true;
      },
    };

    assert.deepEqual(getEventLogCollectionEntries(event, "object"), [
      { key: "selectionType", value: "all" },
      { key: "selectedCount", value: 3 },
      { key: "selectedRowIds", value: undefined },
      { key: "getSelectedRowIds()", value: ["a", "b", "c"] },
    ]);
  });

  it("surfaces method errors instead of throwing while expanding", () => {
    const event = {
      getSelectedRows() {
        throw new Error("scan failed");
      },
    };

    assert.deepEqual(getEventLogCollectionEntries(event, "object"), [
      { key: "getSelectedRows()", value: "[Error scan failed]" },
    ]);
  });

  it("caps expanded array children", () => {
    const items = Array.from({ length: MAX_EVENT_LOG_ARRAY_ENTRIES + 5 }, (_, i) => i);
    const entries = getEventLogCollectionEntries(items, "array");
    assert.equal(entries.length, MAX_EVENT_LOG_ARRAY_ENTRIES + 1);
    assert.deepEqual(entries[MAX_EVENT_LOG_ARRAY_ENTRIES], {
      key: "…",
      value: "5 more items",
    });
  });

  it("summarizes whether a payload is expandable", () => {
    assert.deepEqual(summarizeEventLogPayload(undefined), {
      expandable: false,
      badge: null,
    });
    assert.deepEqual(summarizeEventLogPayload({}), {
      expandable: false,
      badge: null,
    });
    assert.deepEqual(summarizeEventLogPayload({ a: 1, b: 2 }), {
      expandable: true,
      badge: "Object(2)",
    });
    assert.deepEqual(summarizeEventLogPayload([1, 2, 3]), {
      expandable: true,
      badge: "Array(3)",
    });
    assert.deepEqual(summarizeEventLogPayload([]), {
      expandable: false,
      badge: "Array(0)",
    });
  });
});
