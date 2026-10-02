/**
 * @vitest-environment node
 */
import type { RowDataTransactionResult } from "@lightfastgrid/core";
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { createAsyncTransactionEventLogCoalescer } from "./asyncTransactionEventLogCoalescer.ts";

function result(
  updateCount: number,
  skippedCount = 0,
): RowDataTransactionResult {
  const updated = Array.from({ length: updateCount }, (_, index) => ({
    id: `row-${index}`,
  }));
  const skipped = Array.from({ length: skippedCount }, (_, index) => ({
    id: `skipped-${index}`,
    reason: "notFound" as const,
  }));
  return {
    rows: [...updated, ...skipped],
    added: [],
    updated,
    removed: [],
    skipped,
    addCount: 0,
    updateCount,
    removeCount: 0,
    skippedCount,
  };
}

describe("createAsyncTransactionEventLogCoalescer", () => {
  it("publishes at most once per interval and aggregates primitive counts", () => {
    let now = 0;
    const coalescer = createAsyncTransactionEventLogCoalescer({
      intervalMs: 1_000,
      now: () => now,
    });

    assert.deepEqual(coalescer.record([result(2)]), {
      flushCount: 1,
      transactionCount: 1,
      addCount: 0,
      updateCount: 2,
      removeCount: 0,
      skippedCount: 0,
    });

    now = 100;
    assert.equal(coalescer.record([result(3)]), null);
    now = 500;
    assert.equal(coalescer.record([result(4, 1), result(2)]), null);
    now = 1_000;
    const summary = coalescer.record([result(1)]);

    assert.deepEqual(summary, {
      flushCount: 3,
      transactionCount: 4,
      addCount: 0,
      updateCount: 10,
      removeCount: 0,
      skippedCount: 1,
    });
    assert.equal(Object.isFrozen(summary), true);
    assert.equal(JSON.stringify(summary).includes("row-"), false);
  });

  it("rejects invalid intervals before accepting events", () => {
    for (const intervalMs of [0, -1, Number.NaN, Number.POSITIVE_INFINITY]) {
      assert.throws(
        () => createAsyncTransactionEventLogCoalescer({ intervalMs }),
        /interval must be positive/,
      );
    }
  });
});
