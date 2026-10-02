export type EventLogValueKind =
  | "null"
  | "undefined"
  | "boolean"
  | "number"
  | "string"
  | "bigint"
  | "symbol"
  | "function"
  | "array"
  | "object"
  | "circular";

export function getEventLogValueKind(
  value: unknown,
  seen: ReadonlySet<object>,
): EventLogValueKind {
  if (value === null) return "null";
  if (value === undefined) return "undefined";
  const type = typeof value;
  if (type === "boolean") return "boolean";
  if (type === "number") return "number";
  if (type === "string") return "string";
  if (type === "bigint") return "bigint";
  if (type === "symbol") return "symbol";
  if (type === "function") return "function";
  if (type === "object") {
    if (seen.has(value as object)) return "circular";
    return Array.isArray(value) ? "array" : "object";
  }
  return "object";
}

export function isExpandableEventLogKind(
  kind: EventLogValueKind,
): kind is "array" | "object" {
  return kind === "array" || kind === "object";
}

export function formatEventLogPrimitive(value: unknown, kind: EventLogValueKind): string {
  switch (kind) {
    case "null":
      return "null";
    case "undefined":
      return "undefined";
    case "string":
      return JSON.stringify(value);
    case "boolean":
    case "number":
    case "bigint":
      return String(value);
    case "symbol":
      return (value as symbol).toString();
    case "function":
      return `[Function ${(value as { name?: string }).name || "anonymous"}]`;
    case "circular":
      return "[Circular]";
    default:
      return String(value);
  }
}

/** Cap expanded array children so a 100k select-all payload cannot mount that many nodes. */
export const MAX_EVENT_LOG_ARRAY_ENTRIES = 50;

export function getEventLogCollectionPreview(
  value: object,
  kind: "array" | "object",
): string {
  if (kind === "array") {
    return `Array(${(value as unknown[]).length})`;
  }
  const keys = Object.keys(value as Record<string, unknown>);
  return `Object(${keys.length})`;
}

function isZeroArgFunction(value: unknown): value is () => unknown {
  return typeof value === "function" && value.length === 0;
}

function invokeZeroArgFunction(fn: () => unknown, receiver: object): unknown {
  try {
    return fn.call(receiver);
  } catch (error) {
    return error instanceof Error
      ? `[Error ${error.message}]`
      : "[Error]";
  }
}

export function getEventLogCollectionEntries(
  value: object,
  kind: "array" | "object",
): Array<{ key: string; value: unknown }> {
  if (kind === "array") {
    const items = value as unknown[];
    const shown = items.slice(0, MAX_EVENT_LOG_ARRAY_ENTRIES);
    const entries = shown.map((item, index) => ({
      key: String(index),
      value: item,
    }));
    if (items.length > MAX_EVENT_LOG_ARRAY_ENTRIES) {
      entries.push({
        key: "…",
        value: `${items.length - MAX_EVENT_LOG_ARRAY_ENTRIES} more items`,
      });
    }
    return entries;
  }

  const record = value as Record<string, unknown>;
  const entries: Array<{ key: string; value: unknown }> = [];

  for (const key of Object.keys(record)) {
    const item = record[key];
    if (typeof item !== "function") {
      entries.push({ key, value: item });
      continue;
    }
    if (!isZeroArgFunction(item)) continue;
    entries.push({
      key: `${key}()`,
      value: invokeZeroArgFunction(item, value),
    });
  }

  return entries;
}

/** Row-level hint: does this payload expand, and what badge to show. */
export type EventLogPayloadSummary = {
  expandable: boolean;
  /** e.g. `Object(5)`, `Array(2)` — null when there is nothing useful to inspect. */
  badge: string | null;
};

/**
 * Empty `{}` / omitted payloads are not expandable.
 * Non-empty objects and arrays get a visible badge and can open the tree.
 */
export function summarizeEventLogPayload(
  payload: unknown,
): EventLogPayloadSummary {
  const kind = getEventLogValueKind(payload, new Set());
  if (kind === "object") {
    const count = Object.keys(payload as Record<string, unknown>).length;
    if (count === 0) return { expandable: false, badge: null };
    return { expandable: true, badge: `Object(${count})` };
  }
  if (kind === "array") {
    const count = (payload as unknown[]).length;
    if (count === 0) return { expandable: false, badge: "Array(0)" };
    return { expandable: true, badge: `Array(${count})` };
  }
  return { expandable: false, badge: null };
}
