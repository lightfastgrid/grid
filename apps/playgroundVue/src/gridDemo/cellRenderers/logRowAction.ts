import { logEvent } from "../demoStatus/logEvent.ts";

import type { GridDemoRowActionDetail } from "./rowActions.ts";

/** Channel label written to the shared event log. */
export const GRID_DEMO_ROW_ACTION_LOG_SOURCE = "row-action";

/**
 * Log a row-action menu click into the shared event log.
 * Call from the cellRenderers folder (or anywhere) — no gridDemo wiring needed.
 */
export function logGridDemoRowAction(detail: GridDemoRowActionDetail): void {
  const customer =
    typeof detail.row.name === "string" ? detail.row.name : undefined;

  logEvent({
    source: GRID_DEMO_ROW_ACTION_LOG_SOURCE,
    summary: `${detail.label} · row ${detail.rowId}${customer ? ` · ${customer}` : ""}`,
    payload: detail,
  });
}
