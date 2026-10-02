import {
  formatEventLogPrimitive,
  getEventLogCollectionEntries,
  getEventLogCollectionPreview,
  getEventLogValueKind,
  isExpandableEventLogKind,
} from '../../event-log/eventLogValue.ts';

export const MAX_EVENT_LOG_RENDER_DEPTH = 8;

function renderValue(
  value: unknown,
  depth: number,
  seen: ReadonlySet<object>,
  lines: string[],
  name?: string,
): void {
  const kind = getEventLogValueKind(value, seen);
  const indent = '  '.repeat(depth);
  const label = name === undefined ? '' : `${name}: `;
  if (!isExpandableEventLogKind(kind) || depth >= MAX_EVENT_LOG_RENDER_DEPTH) {
    lines.push(`${indent}${label}${formatEventLogPrimitive(value, kind)}`);
    return;
  }

  const objectValue = value as object;
  lines.push(`${indent}${label}${getEventLogCollectionPreview(objectValue, kind)}`);
  const nextSeen = new Set(seen);
  nextSeen.add(objectValue);
  for (const entry of getEventLogCollectionEntries(objectValue, kind)) {
    renderValue(entry.value, depth + 1, nextSeen, lines, entry.key);
  }
}

/** Bounded text projection for the Angular event inspector. */
export function renderEventLogValue(value: unknown): string {
  const lines: string[] = [];
  renderValue(value, 0, new Set(), lines);
  return lines.join('\n');
}
