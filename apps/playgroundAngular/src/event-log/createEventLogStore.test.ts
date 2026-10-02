/**
 * @vitest-environment node
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { createEventLogStore } from "./createEventLogStore.ts";

describe("createEventLogStore", () => {
  it("isolates subscribers and bounded history per surface", () => {
    const first = createEventLogStore({ capacity: 2 });
    const second = createEventLogStore({ capacity: 2 });
    let notifications = 0;
    const unsubscribe = first.subscribe(() => {
      notifications += 1;
    });

    first.record({ source: "callback", summary: "first" });
    first.record({ source: "callback", summary: "second" });
    first.record({ source: "callback", summary: "third" });

    assert.deepEqual(
      first.getSnapshot().map((entry) => entry.summary),
      ["third", "second"],
    );
    assert.equal(second.getSnapshot().length, 0);
    assert.equal(notifications, 3);

    first.clear();
    assert.equal(first.getSnapshot().length, 0);
    assert.equal(notifications, 4);
    unsubscribe();
  });

  it("rejects an invalid retention capacity", () => {
    assert.throws(
      () => createEventLogStore({ capacity: 0 }),
      /positive integer/,
    );
  });
});
