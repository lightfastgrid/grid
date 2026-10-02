<script lang="ts">
import type { RowData } from "@lightfastgrid/core";

export type CustomRowDropdownProps = {
  row: RowData;
  rowIndex: number;
  rowId: string;
  close: () => void;
  onView: () => void;
};
</script>

<script setup lang="ts">
import { computed, Fragment, h } from "vue";

import { logEvent } from "../demoStatus/logEvent.ts";

import "./CustomRowDropdown.css";

/**
 * Demo panel for `cellRenderers` custom mode
 * (apps/docs/features/row-action-cell-renderers.md — Custom Dropdown Mode).
 *
 * Shows that each row’s ▣ trigger can open a Vue panel with nested
 * components (status chip) and real links — mounted only when opened.
 */

const props = defineProps<CustomRowDropdownProps>();

function statusTone(status: string): "active" | "pending" | "danger" | "neutral" {
  const key = status.toLowerCase();
  if (key === "active") return "active";
  if (key === "pending") return "pending";
  if (key === "suspended" || key === "inactive") return "danger";
  return "neutral";
}

const name = computed(() =>
  typeof props.row.name === "string" ? props.row.name : "—",
);
const status = computed(() =>
  typeof props.row.status === "string" ? props.row.status : "—",
);
const email = computed(() =>
  typeof props.row.email === "string" ? props.row.email : "—",
);
const country = computed(() =>
  typeof props.row.country === "string" ? props.row.country : "—",
);
const profileHref = computed(
  () => `#/demo/people/${encodeURIComponent(props.rowId)}`,
);
const hasEmail = computed(() => email.value.includes("@"));

/** Same children as React `Email {name}` (fragment, not a wrapper span). */
function EmailLinkText(linkProps: { name: string }) {
  return h(Fragment, ["Email ", linkProps.name]);
}
EmailLinkText.props = ["name"];

function onMailtoClick(): void {
  logEvent({
    source: "custom-dropdown",
    summary: `mailto · ${email.value}`,
    payload: { rowId: props.rowId, rowIndex: props.rowIndex, email: email.value },
  });
}

function onProfileClick(event: MouseEvent): void {
  event.preventDefault();
  logEvent({
    source: "custom-dropdown",
    summary: `Open profile link · ${name.value}`,
    payload: { rowId: props.rowId, rowIndex: props.rowIndex, href: profileHref.value },
  });
  props.close();
}

function onDocsClick(): void {
  logEvent({
    source: "custom-dropdown",
    summary: "External docs link",
    payload: { rowId: props.rowId, rowIndex: props.rowIndex },
  });
}

function onCopyId(): void {
  void navigator.clipboard.writeText(props.rowId);
  logEvent({
    source: "custom-dropdown",
    summary: `Copied row id · ${props.rowId}`,
    payload: { rowId: props.rowId, rowIndex: props.rowIndex },
  });
}

function onViewRow(): void {
  logEvent({
    source: "custom-dropdown",
    summary: `View from custom panel · ${name.value}`,
    payload: { rowId: props.rowId, rowIndex: props.rowIndex, name: name.value },
  });
  props.onView();
}
</script>

<template>
  <div class="custom-row-dropdown">
    <header class="custom-row-dropdown-header">
      <div>
        <p class="custom-row-dropdown-kicker">Per-cell dropdown</p>
        <h3>{{ name }}</h3>
        <div class="custom-row-dropdown-subtitle">
          <span
            :class="`custom-row-dropdown-chip custom-row-dropdown-chip-${statusTone(status)}`"
          >{{ status }}</span>
          <span class="custom-row-dropdown-muted">{{ country }}</span>
        </div>
      </div>
      <button
        type="button"
        class="custom-row-dropdown-icon-btn"
        aria-label="Close"
        @click="close"
      >
        ×
      </button>
    </header>

    <section class="custom-row-dropdown-links" aria-label="Row links">
      <p class="custom-row-dropdown-section-label">Links</p>
      <ul>
        <li>
          <a
            v-if="hasEmail"
            :href="`mailto:${email}`"
            @click="onMailtoClick"
          >
            <EmailLinkText :name="name" />
          </a>
          <span v-else class="custom-row-dropdown-link-disabled">No email</span>
        </li>
        <li>
          <a
            :href="profileHref"
            @click="onProfileClick"
          >
            View profile
          </a>
        </li>
        <li>
          <a
            href="https://github.com/lightfastai/lightfastgrid"
            target="_blank"
            rel="noreferrer"
            @click="onDocsClick"
          >
            Grid docs ↗
          </a>
        </li>
      </ul>
    </section>

    <dl class="custom-row-dropdown-meta">
      <div>
        <dt>Row id</dt>
        <dd>{{ rowId }}</dd>
      </div>
      <div>
        <dt>Index</dt>
        <dd>{{ rowIndex }}</dd>
      </div>
      <div class="custom-row-dropdown-meta-span">
        <dt>Email</dt>
        <dd>{{ email }}</dd>
      </div>
    </dl>

    <footer class="custom-row-dropdown-footer">
      <button type="button" @click="onCopyId">
        Copy id
      </button>
      <button
        type="button"
        class="custom-row-dropdown-primary"
        @click="onViewRow"
      >
        View row
      </button>
    </footer>
  </div>
</template>
