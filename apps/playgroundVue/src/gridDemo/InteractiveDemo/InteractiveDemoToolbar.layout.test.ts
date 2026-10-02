import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { describe, it } from "node:test";
import { fileURLToPath } from "node:url";

const css = readFileSync(
  join(dirname(fileURLToPath(import.meta.url)), "InteractiveDemoToolbar.css"),
  "utf8",
);

describe("InteractiveDemoToolbar layout", () => {
  it("keeps Add Row through Export on one row", () => {
    assert.match(
      css,
      /\.interactive-demo-toolbar-left,[\s\S]*?flex-wrap:\s*nowrap;/,
    );
    assert.match(css, /\.interactive-demo-toolbar-left \{[\s\S]*?flex:\s*0 1 auto;/);
  });
});
