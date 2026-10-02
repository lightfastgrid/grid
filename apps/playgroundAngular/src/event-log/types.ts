/** One recorded event shown in the event log panel. */
export type EventLogEntry = {
  /** Stable unique id for list keys. */
  id: string;
  /** When the event was recorded (epoch ms). */
  at: number;
  /** Caller-defined channel label (e.g. `"row-action"`). */
  source: string;
  /** Short human summary — one line in the list. */
  summary: string;
  /** Structured payload for expand / inspect (objects, arrays, nested detail). */
  payload: unknown;
};
