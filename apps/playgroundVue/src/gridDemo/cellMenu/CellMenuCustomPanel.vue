<script setup lang="ts">
import type { CellMenuPanelRenderContext } from "@lightfastgrid/core";
import { computed, h } from "vue";

import { logEvent } from "../demoStatus/logEvent.ts";

import "./CellMenuCustomPanel.css";

/**
 * Vue card mounted in `cellMenu.renderPanel` — matches the product mock:
 * avatar + name + status, large cell value, then icon links.
 */

const props = defineProps<CellMenuPanelRenderContext>();

function statusTone(
  status: string,
): "active" | "pending" | "danger" | "neutral" {
  const key = status.toLowerCase();
  if (key === "active") return "active";
  if (key === "pending") return "pending";
  if (key === "suspended" || key === "inactive") return "danger";
  return "neutral";
}

function initialsFromName(name: string): string {
  const parts = name
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0]!.slice(0, 2).toUpperCase();
  return `${parts[0]![0] ?? ""}${parts[1]![0] ?? ""}`.toUpperCase();
}

const name = computed(() =>
  typeof props.row.name === "string" ? props.row.name : "—",
);
const status = computed(() =>
  typeof props.row.status === "string" ? props.row.status : "—",
);
const email = computed(() =>
  typeof props.row.email === "string" ? props.row.email : "",
);
const avatar = computed(() =>
  typeof props.row.avatar === "string" ? props.row.avatar : "",
);
const profileHref = computed(
  () => `#/demo/people/${encodeURIComponent(props.rowId)}`,
);
const valueText = computed(() => {
  const { value } = props;
  return value === null || value === undefined || value === "" ? "—" : String(value);
});
const initials = computed(() =>
  initialsFromName(name.value === "—" ? props.rowId : name.value),
);

/** Same children as React `Cell links <span>·</span> {field}`. */
function CellMenuKicker(kickerProps: { field: string }) {
  return h("p", { class: "cell-menu-custom-panel-kicker" }, [
    "Cell links ",
    h("span", { "aria-hidden": "true" }, "·"),
    " ",
    kickerProps.field,
  ]);
}
CellMenuKicker.props = ["field"];

/** Same children as React `Email {name}`. */
function EmailLinkText(linkProps: { name: string }) {
  return h("span", ["Email ", linkProps.name]);
}
EmailLinkText.props = ["name"];

function onMailtoClick(): void {
  logEvent({
    source: "cell-menu",
    summary: `mailto · ${email.value}`,
    payload: {
      rowId: props.rowId,
      rowIndex: props.rowIndex,
      field: props.field,
      email: email.value,
    },
  });
}

function onProfileClick(event: MouseEvent): void {
  event.preventDefault();
  logEvent({
    source: "cell-menu",
    summary: `Profile link · ${name.value}`,
    payload: {
      rowId: props.rowId,
      rowIndex: props.rowIndex,
      field: props.field,
      href: profileHref.value,
    },
  });
  props.close();
}

function onDocsClick(): void {
  logEvent({
    source: "cell-menu",
    summary: "External docs from cell menu",
    payload: {
      rowId: props.rowId,
      rowIndex: props.rowIndex,
      field: props.field,
    },
  });
}
</script>

<template>
  <div class="cell-menu-custom-panel">
    <CellMenuKicker :field="field" />

    <div class="cell-menu-custom-card">
      <div class="cell-menu-custom-card-header">
        <div class="cell-menu-custom-identity">
          <img
            v-if="avatar"
            class="cell-menu-custom-avatar"
            :src="avatar"
            alt=""
            width="28"
            height="28"
          >
          <span
            v-else
            class="cell-menu-custom-avatar cell-menu-custom-avatar-fallback"
          >{{ initials }}</span>
          <span class="cell-menu-custom-name">{{ name }}</span>
        </div>
        <span
          :class="`cell-menu-custom-chip cell-menu-custom-chip-${statusTone(status)}`"
        >{{ status }}</span>
      </div>

      <p class="cell-menu-custom-value" :title="valueText">{{ valueText }}</p>

      <div class="cell-menu-custom-divider" role="separator" />

      <ul class="cell-menu-custom-links">
        <li v-if="email.includes('@')">
          <a
            :href="`mailto:${email}`"
            @click="onMailtoClick"
          >
            <span class="cell-menu-custom-link-icon">
              <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
                <path
                  fill="currentColor"
                  d="M2.5 3.5h11a1 1 0 0 1 1 1v7a1 1 0 0 1-1 1h-11a1 1 0 0 1-1-1v-7a1 1 0 0 1 1-1Zm.5 1.2 5.1 3.4a.8.8 0 0 0 .9 0L13.5 4.7V4.5h-10.5v.2Zm10.5 1.5-4.6 3a2.2 2.2 0 0 1-2.4 0l-4.6-3V11.5h11.6V6.2Z"
                />
              </svg>
            </span>
            <EmailLinkText :name="name" />
          </a>
        </li>
        <li>
          <a
            :href="profileHref"
            @click="onProfileClick"
          >
            <span class="cell-menu-custom-link-icon">
              <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
                <path
                  fill="currentColor"
                  d="M8 8a3 3 0 1 0 0-6 3 3 0 0 0 0 6Zm0 1.5c-2.7 0-5 1.5-5 3.3 0 .7.6 1.2 1.3 1.2h7.4c.7 0 1.3-.5 1.3-1.2 0-1.8-2.3-3.3-5-3.3Z"
                />
              </svg>
            </span>
            <span>Open profile</span>
          </a>
        </li>
        <li>
          <a
            href="https://github.com/lightfastai/lightfastgrid"
            target="_blank"
            rel="noreferrer"
            @click="onDocsClick"
          >
            <span class="cell-menu-custom-link-icon">
              <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
                <path
                  fill="currentColor"
                  d="M4.5 1.5h5.2L13.5 5.3V13a1.5 1.5 0 0 1-1.5 1.5h-7A1.5 1.5 0 0 1 3.5 13V3A1.5 1.5 0 0 1 4.5 1.5Zm4.8 1.2v2.8h2.8L9.3 2.7ZM5 6.5h6v1.2H5V6.5Zm0 2.5h6v1.2H5V9Zm0 2.5h4v1.2H5V11.5Z"
                />
              </svg>
            </span>
            <span>Grid docs</span>
            <span class="cell-menu-custom-external" aria-hidden="true">↗</span>
          </a>
        </li>
      </ul>
    </div>
  </div>
</template>
