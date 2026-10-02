/**
 * @vitest-environment node
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  clearEventLog,
  getEventLogEntries,
  logEvent,
  subscribeEventLog,
} from "./eventLogStore.ts";

describe("eventLogStore", () => {
  it("logEvent notifies subscribers and prepends entries", () => {
    clearEventLog();
    let ticks = 0;
    const stop = subscribeEventLog(() => {
      ticks += 1;
    });

    logEvent({ source: "test", summary: "first", payload: { n: 1 } });
    logEvent({ source: "test", summary: "second", payload: { n: 2 } });

    const entries = getEventLogEntries();
    assert.equal(entries[0]?.summary, "second");
    assert.equal(entries[1]?.summary, "first");
    assert.ok(ticks >= 2);

    clearEventLog();
    assert.equal(getEventLogEntries().length, 0);
    stop();
  });
});
