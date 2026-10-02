/**
 * @vitest-environment node
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  createEventLogEntry,
  EVENT_LOG_CAPACITY,
  prependEventLogEntry,
} from "./createEventLogEntry.ts";

function payloadRecord(payload: unknown): Record<string, unknown> {
  if (payload === null || typeof payload !== "object" || Array.isArray(payload)) {
    throw new Error("expected object payload");
  }
  return payload as Record<string, unknown>;
}

describe("eventLog", () => {
  it("creates an entry from caller input", () => {
    const entry = createEventLogEntry({
      source: "row-action",
      summary: "Edit · row-3",
      payload: { actionId: "edit" },
      at: 1_700_000_000_000,
    });
    assert.equal(entry.source, "row-action");
    assert.equal(entry.summary, "Edit · row-3");
    assert.equal(payloadRecord(entry.payload).actionId, "edit");
    assert.equal(entry.at, 1_700_000_000_000);
  });

  it("prepends newest-first and respects capacity", () => {
    const first = createEventLogEntry({
      source: "test",
      summary: "A",
      payload: { id: "a" },
      at: 1,
    });
    const second = createEventLogEntry({
      source: "test",
      summary: "B",
      payload: { id: "b" },
      at: 2,
    });
    let entries = prependEventLogEntry([], first, 2);
    entries = prependEventLogEntry(entries, second, 2);
    assert.equal(payloadRecord(entries[0]?.payload).id, "b");
    assert.equal(payloadRecord(entries[1]?.payload).id, "a");

    const third = createEventLogEntry({
      source: "test",
      summary: "C",
      payload: { id: "c" },
      at: 3,
    });
    entries = prependEventLogEntry(entries, third, 2);
    assert.equal(entries.length, 2);
    assert.equal(payloadRecord(entries[0]?.payload).id, "c");
    assert.equal(payloadRecord(entries[1]?.payload).id, "b");
  });

  it("exports the default capacity", () => {
    assert.equal(EVENT_LOG_CAPACITY, 100);
  });
});
