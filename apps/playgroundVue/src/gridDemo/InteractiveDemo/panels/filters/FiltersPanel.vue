<script setup lang="ts">
import type { ColumnFilterOperator } from "@lightfastgrid/core";
import { computed, onWatcherCleanup, ref, useId, watch } from "vue";

import type { InteractiveDemoPanelProps } from "../../runtime/types.ts";
import PanelDivider from "../../shell/ui/PanelDivider.vue";
import PanelHeader from "../../shell/ui/PanelHeader.vue";
import PanelInfoFooter from "../../shell/ui/PanelInfoFooter.vue";
import PanelMenuItem from "../../shell/ui/PanelMenuItem.vue";
import PanelToggleRow from "../../shell/ui/PanelToggleRow.vue";

import {
  clearAllDemoFilters,
  clearDemoColumnFilter,
  listFilterableColumns,
  readDemoFilterRows,
  writeDemoColumnFilter,
} from "./commands/filterPanelActions.ts";
import {
  buildCommitModel,
  createDemoFilterDraft,
  type DemoFilterDraft,
  type DemoFilterEditorRow,
  type DemoFilterRow,
  mergeFilterEditorRows,
  nextAvailableFilterColumn,
  operatorLabel,
  operatorNeedsValue,
  operatorsForFilterType,
} from "./commands/filterPanelModel.ts";
import {
  IconClearFilters,
  IconFilterDrag,
  IconFloatingFilters,
} from "./filterPanelIcons.ts";

export type FiltersPanelProps = InteractiveDemoPanelProps & {
  floatingFiltersEnabled?: boolean;
  onFloatingFiltersChange?: (enabled: boolean) => void;
};

/**
 * Filters panel — filter model + floating filters only (architecture §5.3).
 * Add filter creates a local draft; the grid only stores valid models.
 * Drag handles are visual-only in V1.
 */
const props = withDefaults(defineProps<FiltersPanelProps>(), {
  floatingFiltersEnabled: true,
});

const draftIdPrefix = useId();
const draftSeqRef = ref(0);
const committed = ref<DemoFilterRow[]>([]);
const drafts = ref<DemoFilterDraft[]>([]);

watch(
  () => props.getGrid,
  (getGrid) => {
    const sync = () => {
      committed.value = readDemoFilterRows(getGrid);
    };
    sync();
    const timer = window.setInterval(sync, 250);
    onWatcherCleanup(() => window.clearInterval(timer));
  },
  { immediate: true },
);

const filterable = computed(() => {
  void committed.value;
  return listFilterableColumns(props.getGrid);
});
const editorRows = computed(() =>
  mergeFilterEditorRows({
    committed: committed.value,
    drafts: drafts.value,
    columns: filterable.value,
  }),
);
const usedFields = computed(
  () => new Set(editorRows.value.map((row) => row.field)),
);
const canAdd = computed(
  () => nextAvailableFilterColumn(filterable.value, usedFields.value) !== null,
);

function refreshCommitted() {
  committed.value = readDemoFilterRows(props.getGrid);
}

function nextDraftId() {
  const id = `${draftIdPrefix}-${draftSeqRef.value}`;
  draftSeqRef.value += 1;
  return id;
}

function applyEditorState(
  row: DemoFilterEditorRow,
  next: {
    field?: string;
    operator?: ColumnFilterOperator;
    valueText?: string;
    chips?: string[];
    kind?: DemoFilterEditorRow["kind"];
  },
) {
  const field = next.field ?? row.field;
  const column = filterable.value.find((entry) => entry.field === field);
  if (!column) return;

  const fieldChanged = field !== row.field;
  const kind =
    next.kind ??
    (fieldChanged
      ? column.selectOptions.length > 0
        ? "selection"
        : "condition"
      : row.kind);
  const operator =
    next.operator ??
    (fieldChanged
      ? kind === "selection"
        ? "in"
        : column.defaultOperator
      : (row.operator ??
        (kind === "selection" ? "in" : column.defaultOperator)));
  const valueText = fieldChanged
    ? (next.valueText ?? "")
    : (next.valueText ?? row.valueText);
  const chips = fieldChanged ? (next.chips ?? []) : (next.chips ?? row.chips);

  const model = buildCommitModel({
    type: column.type,
    kind,
    operator,
    valueText,
    chips,
  });

  if (row.field !== field) {
    clearDemoColumnFilter(props.getGrid, row.field);
  }

  if (model) {
    writeDemoColumnFilter(props.getGrid, field, model);
    // Keep a draft mirror while typing so the row identity stays stable
    // (grid commits are valid, but remounting draft→committed stole focus).
    const draft: DemoFilterDraft = {
      id: row.draftId ?? nextDraftId(),
      field,
      kind,
      operator,
      valueText,
      chips,
    };
    drafts.value = (() => {
      const without = drafts.value.filter(
        (entry) => entry.id !== draft.id && entry.field !== field,
      );
      return [...without, draft];
    })();
    refreshCommitted();
    return;
  }

  clearDemoColumnFilter(props.getGrid, field);
  const draft: DemoFilterDraft = {
    id: row.draftId ?? nextDraftId(),
    field,
    kind,
    operator,
    valueText,
    chips,
  };
  drafts.value = (() => {
    const without = drafts.value.filter(
      (entry) => entry.id !== draft.id && entry.field !== field,
    );
    if (row.draftId && row.draftId !== draft.id) {
      return [...without.filter((entry) => entry.id !== row.draftId), draft];
    }
    return [...without, draft];
  })();
  refreshCommitted();
}

function removeRow(row: DemoFilterEditorRow) {
  if (row.draftId) {
    drafts.value = drafts.value.filter((draft) => draft.id !== row.draftId);
    return;
  }
  clearDemoColumnFilter(props.getGrid, row.field);
  refreshCommitted();
}

function addFilter() {
  const column = nextAvailableFilterColumn(filterable.value, usedFields.value);
  if (!column) return;
  drafts.value = [
    ...drafts.value,
    createDemoFilterDraft(column, nextDraftId()),
  ];
}

function clearFilters() {
  drafts.value = [];
  clearAllDemoFilters(props.getGrid);
  refreshCommitted();
}

function showOperator(row: DemoFilterEditorRow) {
  return row.kind === "condition" && row.operator !== null;
}

function needsValue(row: DemoFilterEditorRow) {
  return (
    row.kind === "condition" &&
    row.operator !== null &&
    operatorNeedsValue(row.operator)
  );
}

function valueInputType(row: DemoFilterEditorRow) {
  return row.type === "number" ? "number" : row.type === "date" ? "date" : "text";
}

function onFieldChange(row: DemoFilterEditorRow, event: Event) {
  applyEditorState(row, { field: (event.target as HTMLSelectElement).value });
}

function onOperatorChange(row: DemoFilterEditorRow, event: Event) {
  applyEditorState(row, {
    operator: (event.target as HTMLSelectElement).value as ColumnFilterOperator,
  });
}

function onValueChange(row: DemoFilterEditorRow, event: Event) {
  applyEditorState(row, {
    valueText: (event.target as HTMLInputElement).value,
  });
}

function onChipAdd(row: DemoFilterEditorRow, event: Event) {
  const value = (event.target as HTMLSelectElement).value;
  if (!value || row.chips.includes(value)) return;
  applyEditorState(row, { chips: [...row.chips, value] });
}

function onChipRemove(row: DemoFilterEditorRow, chip: string) {
  applyEditorState(row, {
    chips: row.chips.filter((value) => value !== chip),
  });
}

function isColumnDisabled(row: DemoFilterEditorRow, field: string) {
  return field !== row.field && usedFields.value.has(field);
}
</script>

<template>
  <div class="interactive-demo-panel-stack">
    <PanelHeader
      :title="`Current filters (${editorRows.length})`"
      @close="onClose"
    />

    <p
      v-if="editorRows.length === 0"
      class="interactive-demo-panel-placeholder"
    >
      No active filters. Add one below or use floating filters.
    </p>
    <div v-else class="interactive-demo-filter-list">
      <!-- Stable by field so draft → commit does not remount the value input. -->
      <div
        v-for="row in editorRows"
        :key="row.field"
        class="interactive-demo-filter-row"
      >
        <span
          class="interactive-demo-filter-drag"
          aria-hidden="true"
          title="Reorder not available yet"
        >
          <IconFilterDrag />
        </span>

        <div class="interactive-demo-filter-body">
          <div class="interactive-demo-filter-top">
            <select
              class="interactive-demo-filter-select"
              aria-label="Filter column"
              :value="row.field"
              @change="onFieldChange(row, $event)"
            >
              <option
                v-for="column in filterable"
                :key="column.field"
                :value="column.field"
                :disabled="isColumnDisabled(row, column.field)"
              >
                {{ column.label }}
              </option>
            </select>

            <select
              v-if="showOperator(row)"
              class="interactive-demo-filter-select interactive-demo-filter-op"
              aria-label="Filter operator"
              :value="row.operator ?? undefined"
              @change="onOperatorChange(row, $event)"
            >
              <option
                v-for="operator in operatorsForFilterType(row.type)"
                :key="operator"
                :value="operator"
              >
                {{ operatorLabel(operator) }}
              </option>
            </select>

            <button
              type="button"
              class="interactive-demo-filter-remove"
              :aria-label="`Remove ${row.label} filter`"
              @click="removeRow(row)"
            >
              ×
            </button>
          </div>

          <div
            v-if="row.kind === 'selection'"
            class="interactive-demo-filter-selection"
          >
            <div
              v-if="row.chips.length > 0"
              class="interactive-demo-filter-chips"
            >
              <button
                v-for="chip in row.chips"
                :key="chip"
                type="button"
                class="interactive-demo-filter-chip"
                @click="onChipRemove(row, chip)"
              >
                {{ chip }}
                <span aria-hidden="true">×</span>
              </button>
            </div>
            <select
              class="interactive-demo-filter-select interactive-demo-filter-value-select"
              :aria-label="`${row.label} value`"
              :value="''"
              @change="onChipAdd(row, $event)"
            >
              <option value="" disabled>
                {{ row.chips.length === 0 ? "Select value…" : "Add value…" }}
              </option>
              <option
                v-for="option in row.selectOptions.filter(
                  (entry) => !row.chips.includes(entry),
                )"
                :key="option"
                :value="option"
              >
                {{ option }}
              </option>
            </select>
          </div>
          <select
            v-else-if="needsValue(row) && row.type === 'boolean'"
            class="interactive-demo-filter-select interactive-demo-filter-value-select"
            :aria-label="`${row.label} value`"
            :value="row.valueText"
            @change="onValueChange(row, $event)"
          >
            <option value="" disabled>Select value…</option>
            <option value="true">true</option>
            <option value="false">false</option>
          </select>
          <input
            v-else-if="needsValue(row)"
            class="interactive-demo-filter-value"
            :type="valueInputType(row)"
            :value="row.valueText"
            placeholder="Value"
            @input="onValueChange(row, $event)"
          />
        </div>
      </div>
    </div>

    <button
      type="button"
      class="interactive-demo-filter-add"
      :disabled="!canAdd"
      @click="addFilter"
    >
      <span aria-hidden="true">+</span>
      Add filter
    </button>

    <PanelDivider />

    <div class="interactive-demo-panel-menu">
      <PanelMenuItem
        title="Clear all filters"
        :disabled="editorRows.length === 0"
        @click="clearFilters"
      >
        <template #icon>
          <IconClearFilters />
        </template>
      </PanelMenuItem>
      <PanelToggleRow
        label="Floating filters"
        :checked="floatingFiltersEnabled"
        @change="(enabled) => onFloatingFiltersChange?.(enabled)"
      >
        <template #icon>
          <IconFloatingFilters />
        </template>
      </PanelToggleRow>
    </div>

    <PanelInfoFooter>
      Filters are combined using AND logic. All conditions must match.
    </PanelInfoFooter>
  </div>
</template>
