/**
 * Copy an event callback argument for the log: every own data field, plus
 * the return value of every zero-arg method (`getSelectedRowIds`, etc.).
 * Methods that need arguments are omitted.
 */
export function snapshotEventPayload(value: unknown): unknown {
  if (value === null || typeof value !== "object" || Array.isArray(value)) {
    return value;
  }

  const record = value as Record<string, unknown>;
  const snapshot: Record<string, unknown> = {};

  for (const key of Object.keys(record)) {
    const item = record[key];
    if (typeof item !== "function") {
      snapshot[key] = item;
      continue;
    }
    if (item.length !== 0) continue;
    try {
      snapshot[key] = item.call(value);
    } catch (error) {
      snapshot[key] =
        error instanceof Error ? `[Error ${error.message}]` : "[Error]";
    }
  }

  return snapshot;
}
