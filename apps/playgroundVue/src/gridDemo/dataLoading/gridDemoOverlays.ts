import type { VueGridOverlaysOptions } from "@lightfastgrid/vue";
import { h, type VNode } from "vue";

import GridErrorOverlay from "./GridErrorOverlay.vue";
import GridLoadingSkeleton from "./GridLoadingSkeleton.vue";

/**
 * React's overlay adaptor mounts user content into an extra child `div`
 * (`packages/react/src/overlayReactRoot.ts`). Vue's adaptor renders into
 * `.lfg-overlay` itself, so the skeleton/error roots become flex children of
 * the host and fill it. The extra block wrapper keeps the flex chain the same
 * as React without changing `packages/vue`.
 */
function wrapOverlayContent(node: VNode): VNode {
  return h("div", [node]);
}

/**
 * gridDemo overlay options — apps/docs/features/overlays.md
 * ("Loading remote data", "Customization").
 *
 * Fetch errors use the automatic `noRows` overlay (empty rows, not loading).
 */
export function createGridDemoOverlays(
  error: string | null,
): VueGridOverlaysOptions {
  return {
    loading: {
      text: "Loading data…",
      className: "grid-demo-loading-skeleton",
      render: () => wrapOverlayContent(h(GridLoadingSkeleton)),
    },
    noRows: error
      ? {
          text: error,
          className: "grid-demo-error-overlay",
          render: () =>
            wrapOverlayContent(h(GridErrorOverlay, { message: error })),
        }
      : {
          text: "No rows to show.",
        },
  };
}
