import type { CreateEventLogEntryInput } from "./createEventLogEntry.ts";
import { createEventLogStore } from "./createEventLogStore.ts";
import type { EventLogEntry } from "./types.ts";

const eventLogStore = createEventLogStore();

/** Current newest-first snapshot (immutable array reference). */
export function getEventLogEntries(): readonly EventLogEntry[] {
  return eventLogStore.getSnapshot();
}

/** Subscribe to entry changes. Returns unsubscribe. */
export function subscribeEventLog(listener: () => void): () => void {
  return eventLogStore.subscribe(listener);
}

/**
 * Record an event from anywhere (React or not).
 * Prefer this over prop-drilling `record` through the tree.
 */
export function logEvent(input: CreateEventLogEntryInput): void {
  eventLogStore.record(input);
}

/** Clear all retained events. */
export function clearEventLog(): void {
  eventLogStore.clear();
}
