import { logEvent } from "../../event-log/eventLogStore.ts";

import { snapshotEventPayload } from "./snapshotEventPayload.ts";

/**
 * Log a settled grid callback into the shared event log.
 * Object payloads are copied with zero-arg methods already invoked.
 */
export function logGridDemoEvent(
  source: string,
  summary: string,
  payload?: unknown,
): void {
  logEvent({
    source,
    summary,
    payload: payload === undefined ? {} : snapshotEventPayload(payload),
  });
}
