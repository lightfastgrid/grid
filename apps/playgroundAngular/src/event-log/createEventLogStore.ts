import {
  createEventLogEntry,
  type CreateEventLogEntryInput,
  EVENT_LOG_CAPACITY,
  prependEventLogEntry,
} from "./createEventLogEntry.ts";
import type { EventLogEntry } from "./types.ts";

export type EventLogStore = {
  clear: () => void;
  getSnapshot: () => readonly EventLogEntry[];
  record: (input: CreateEventLogEntryInput) => void;
  subscribe: (listener: () => void) => () => void;
};

export type EventLogStoreOptions = {
  capacity?: number;
};

/** Create an isolated newest-first event store for one instrumentation surface. */
export function createEventLogStore(
  options: EventLogStoreOptions = {},
): EventLogStore {
  const capacity = options.capacity ?? EVENT_LOG_CAPACITY;
  let entries: readonly EventLogEntry[] = [];
  const listeners = new Set<() => void>();

  if (!Number.isInteger(capacity) || capacity < 1) {
    throw new Error("Event log capacity must be a positive integer");
  }

  function publish() {
    for (const listener of listeners) listener();
  }

  return {
    clear() {
      if (entries.length === 0) return;
      entries = [];
      publish();
    },
    getSnapshot: () => entries,
    record(input) {
      entries = prependEventLogEntry(
        entries,
        createEventLogEntry(input),
        capacity,
      );
      publish();
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
}
