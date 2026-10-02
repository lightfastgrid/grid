<script setup lang="ts">
/**
 * Full-grid loading skeleton for gridDemo.
 *
 * Built with overlays `render` (apps/docs/features/overlays.md). The overlay
 * host is styled full-bleed via `className` on the loading overlay options.
 *
 * Website: `DemoGridMount` also renders this as the Next `dynamic()` loading
 * fallback (`playground-react/grid-demo/loading-skeleton`) so the marketing
 * frame shows the same skeleton before GridDemo’s JS chunk mounts.
 */
import "./loadingSkeleton.css";

const SKELETON_ROWS = 20;
const SKELETON_COLUMNS = 9;

const HEADER_GROUPS = [
  { span: 3 },
  { span: 2 },
  { span: 3 },
  { span: 1 },
] as const;

const headerCells = Array.from({ length: SKELETON_COLUMNS }, (_, index) => index);
const bodyRows = Array.from({ length: SKELETON_ROWS }, (_, rowIndex) => rowIndex);
const footerPages = Array.from({ length: 4 }, (_, index) => index);
</script>

<template>
  <div class="grid-loading-skeleton">

    <div class="grid-loading-skeleton-table">
      <div class="grid-loading-skeleton-row grid-loading-skeleton-group-row">
        <div
          v-for="(group, index) in HEADER_GROUPS"
          :key="index"
          class="grid-loading-skeleton-group"
          :style="{ flex: group.span }"
        >
          <span class="grid-loading-skeleton-bar grid-loading-skeleton-bar-wide" />
        </div>
      </div>

      <div class="grid-loading-skeleton-row grid-loading-skeleton-header-row">
        <div
          v-for="index in headerCells"
          :key="index"
          class="grid-loading-skeleton-cell"
        >
          <span class="grid-loading-skeleton-bar" />
        </div>
      </div>

      <div
        v-for="rowIndex in bodyRows"
        :key="rowIndex"
        class="grid-loading-skeleton-row grid-loading-skeleton-body-row"
      >
        <div
          v-for="colIndex in headerCells"
          :key="colIndex"
          class="grid-loading-skeleton-cell"
        >
          <span
            :class="[
              'grid-loading-skeleton-bar',
              colIndex === 0 ? 'grid-loading-skeleton-bar-wide' : '',
            ]"
          />
        </div>
      </div>
    </div>

    <div class="grid-loading-skeleton-footer">
      <span class="grid-loading-skeleton-bar grid-loading-skeleton-bar-wide" />
      <div class="grid-loading-skeleton-footer-pages">
        <span
          v-for="index in footerPages"
          :key="index"
          class="grid-loading-skeleton-page"
        />
      </div>
      <span class="grid-loading-skeleton-bar" />
    </div>
  </div>
</template>
