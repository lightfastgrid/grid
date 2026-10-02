import type {
  CellMenuActionContext,
  CellMenuContext,
  CellMenuOptions,
} from "@lightfastgrid/core";
import { h, render } from "vue";

import { logEvent } from "../demoStatus/logEvent.ts";

import CellMenuCustomPanel from "./CellMenuCustomPanel.vue";

/**
 * Per-cell menu demo: built-in actions + Vue panel (links + status chip).
 * Hover ⋮ or right-click a body cell.
 */
export function createGridDemoCellMenu(): CellMenuOptions {
  return {
    enabled: true,
    trigger: "contextmenu-and-button",
    placement: "bottom-end",
    triggerButton: {
      icon: "⋮",
      ariaLabel: "Open cell menu",
      className: "grid-demo-cell-menu-trigger",
      placement: "right-center",
    },
    getActions: (ctx: CellMenuContext) => [
      {
        id: "copy-cell",
        label: "Copy cell",
        icon: "⧉",
      },
      {
        id: "copy-row",
        label: "Copy row JSON",
        icon: "{}",
      },
      {
        id: "log-cell",
        label: `Log ${ctx.field}`,
        icon: "⌕",
      },
    ],
    onAction: ({
      actionId,
      row,
      rowId,
      rowIndex,
      field,
      value,
      close,
    }: CellMenuActionContext) => {
      switch (actionId) {
        case "copy-cell":
          void navigator.clipboard.writeText(String(value ?? ""));
          logEvent({
            source: "cell-menu",
            summary: `Copied cell · ${field}`,
            payload: { rowId, rowIndex, field, value },
          });
          break;
        case "copy-row":
          void navigator.clipboard.writeText(JSON.stringify(row));
          logEvent({
            source: "cell-menu",
            summary: `Copied row · ${rowId}`,
            payload: { rowId, rowIndex },
          });
          break;
        case "log-cell":
          logEvent({
            source: "cell-menu",
            summary: `Log ${field}`,
            payload: { rowId, rowIndex, field, value },
          });
          break;
      }
      close();
    },
    renderPanel: (host, ctx) => {
      render(h(CellMenuCustomPanel, ctx), host);
      return () => {
        render(null, host);
      };
    },
  };
}
