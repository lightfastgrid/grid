import type { LightFastGridSelectionChangedEvent } from "@lightfastgrid/core";

/**
 * Same object LegacyGrid logs with `console.warn("Selection:", …)`.
 * Select-all omits eager `selectedRowIds`; this calls the lazy resolvers.
 */
export function snapshotSelectionChangedPayload(
  event: LightFastGridSelectionChangedEvent,
) {
  return {
    selectionType: event.selectionType,
    selectedCount: event.selectedCount,
    changeKind: event.changeKind,
    changedRowIdsLength: event.changedRowIds.length,
    selectedRowIds: event.getSelectedRowIds(),
    selectedRows: event.getSelectedRows(),
  };
}
