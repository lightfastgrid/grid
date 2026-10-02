<script lang="ts">
import type {
  GridDemoRowEditFields,
  GridDemoRowRecord,
} from "./rowActionTransactions.ts";

export type RowRecordDialogMode = "view" | "edit";

export type RowRecordDialogProps = {
  mode: RowRecordDialogMode;
  record: GridDemoRowRecord;
  onClose: () => void;
  onSave?: (fields: GridDemoRowEditFields) => void;
};
</script>

<script setup lang="ts">
import { onMounted, onUnmounted, ref, useId } from "vue";

import {
  GRID_DEMO_EDIT_COUNTRIES,
  GRID_DEMO_EDIT_STATUSES,
} from "./rowActionTransactions.ts";

import "./RowRecordDialog.css";

/**
 * Lightweight View / Edit dialog for the row-actions transaction demo.
 * Edit Save is expected to call `applyTransaction({ update })`.
 * Remount via `key` when opening a different row/mode so fields reset.
 */

const props = defineProps<RowRecordDialogProps>();

const titleId = useId();
const readOnly = props.mode === "view";
const fields = ref({
  name: props.record.name,
  email: props.record.email,
  status: props.record.status,
  country: props.record.country,
});
const title = readOnly ? "View row" : "Edit row";

function onKeyDown(event: KeyboardEvent): void {
  if (event.key === "Escape") props.onClose();
}

onMounted(() => {
  window.addEventListener("keydown", onKeyDown);
});
onUnmounted(() => {
  window.removeEventListener("keydown", onKeyDown);
});

function onBackdropMouseDown(event: MouseEvent): void {
  if (event.target === event.currentTarget) props.onClose();
}

function onSubmit(event: Event): void {
  event.preventDefault();
  if (readOnly) {
    props.onClose();
    return;
  }
  props.onSave?.(fields.value);
}
</script>

<template>
  <div
    class="row-record-dialog-backdrop"
    role="presentation"
    @mousedown="onBackdropMouseDown"
  >
    <div
      class="row-record-dialog"
      role="dialog"
      aria-modal="true"
      :aria-labelledby="titleId"
    >
      <header class="row-record-dialog-header">
        <div>
          <h2 :id="titleId">{{ title }}</h2>
          <p class="row-record-dialog-sub">{{ record.rowId }}</p>
        </div>
        <button
          type="button"
          class="row-record-dialog-icon-btn"
          aria-label="Close"
          @click="onClose"
        >
          ×
        </button>
      </header>

      <form
        class="row-record-dialog-form"
        @submit="onSubmit"
      >
        <label class="row-record-dialog-field">
          <span>Customer</span>
          <input
            v-model="fields.name"
            :readonly="readOnly"
            :required="!readOnly"
          >
        </label>

        <label class="row-record-dialog-field">
          <span>Email</span>
          <input
            v-model="fields.email"
            type="email"
            :readonly="readOnly"
            :required="!readOnly"
          >
        </label>

        <label class="row-record-dialog-field">
          <span>Status</span>
          <select
            v-model="fields.status"
            :disabled="readOnly"
          >
            <option
              v-for="statusOption in GRID_DEMO_EDIT_STATUSES"
              :key="statusOption"
              :value="statusOption"
            >
              {{ statusOption }}
            </option>
          </select>
        </label>

        <label class="row-record-dialog-field">
          <span>Country</span>
          <select
            v-model="fields.country"
            :disabled="readOnly"
          >
            <option
              v-for="countryOption in GRID_DEMO_EDIT_COUNTRIES"
              :key="countryOption"
              :value="countryOption"
            >
              {{ countryOption }}
            </option>
          </select>
        </label>

        <footer class="row-record-dialog-footer">
          <button type="button" @click="onClose">
            {{ readOnly ? "Close" : "Cancel" }}
          </button>
          <button
            v-if="!readOnly"
            type="submit"
            class="row-record-dialog-primary"
          >
            Save
          </button>
        </footer>
      </form>
    </div>
  </div>
</template>
