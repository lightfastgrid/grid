import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  DEMO_COMPACT_COLUMN_PIN_QUERY,
  unpinDemoColumnTree,
} from "./unpinDemoColumnTree.ts";

describe("unpinDemoColumnTree", () => {
  it("uses the compact header breakpoint", () => {
    assert.equal(DEMO_COMPACT_COLUMN_PIN_QUERY, "(max-width: 959px)");
  });

  it("unpins locked ID, actions, and grouped leaves", () => {
    const next = unpinDemoColumnTree([
      { field: "__rowNumber", pinned: "left", pinnable: false },
      { field: "name", pinned: "left" },
      {
        headerName: "Actions",
        groupId: "actions",
        children: [
          { field: "customPanel", pinned: "right", pinnable: false },
          { field: "actions", pinned: "right", pinnable: false },
        ],
      },
    ]);

    assert.deepEqual(next, [
      { field: "__rowNumber", pinned: false, pinnable: false },
      { field: "name", pinned: false },
      {
        headerName: "Actions",
        groupId: "actions",
        children: [
          { field: "customPanel", pinned: false, pinnable: false },
          { field: "actions", pinned: false, pinnable: false },
        ],
      },
    ]);
  });
});
