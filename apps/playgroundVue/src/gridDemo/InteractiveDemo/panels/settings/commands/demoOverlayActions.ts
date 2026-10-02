import type { DemoGridGetter } from "../../../runtime/types.ts";

import type { DemoOverlayKind } from "./settingsPanelModel.ts";

/** Apply a demo overlay selection via public handle methods. */
export function applyDemoOverlay(
  getGrid: DemoGridGetter,
  kind: DemoOverlayKind,
): void {
  const grid = getGrid();
  if (!grid) return;

  if (kind === "loading") {
    grid.showLoadingOverlay();
    return;
  }
  if (kind === "noRows") {
    grid.showNoRowsOverlay();
    return;
  }
  if (kind === "noMatchingRows") {
    grid.showNoMatchingRowsOverlay();
    return;
  }
  grid.hideOverlay();
}
