import type { EventLogEntry } from "./types.ts";

let sequence = 0;

function nextEventId(at: number): string {
  sequence += 1;
  return `evt-${at}-${sequence}`;
}

/** Cap retained events so the panel cannot grow without bound. */
export const EVENT_LOG_CAPACITY = 100;

export type CreateEventLogEntryInput = {
  source: string;
  summary: string;
  payload?: unknown;
  at?: number;
};

/** Build a log entry. Pure aside from monotonic id allocation. */
export function createEventLogEntry(
  input: CreateEventLogEntryInput,
): EventLogEntry {
  const at = input.at ?? Date.now();
  return {
    id: nextEventId(at),
    at,
    source: input.source,
    summary: input.summary,
    payload: input.payload ?? {},
  };
}

/** Prepend an entry and drop overflow beyond capacity (newest-first). */
export function prependEventLogEntry(
  entries: readonly EventLogEntry[],
  entry: EventLogEntry,
  capacity = EVENT_LOG_CAPACITY,
): EventLogEntry[] {
  const next = [entry, ...entries];
  if (next.length <= capacity) return next;
  return next.slice(0, capacity);
}

const timeFormatter = new Intl.DateTimeFormat(undefined, {
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  hour12: false,
});

export function formatEventLogTime(at: number): string {
  const date = new Date(at);
  const base = timeFormatter.format(date);
  const ms = String(date.getMilliseconds()).padStart(3, "0");
  return `${base}.${ms}`;
}
