<script setup lang="ts">
import { ref } from "vue";

import { densityOptionLabel } from "./actions/density/densityOptions.ts";
import { toggleDemoFullscreen } from "./actions/fullscreen/toggleDemoFullscreen.ts";
import DemoQuickSearch from "./actions/search/DemoQuickSearch.vue";
import type { OpenPanelId } from "./panels/panelRegistry.ts";
import { preventToolbarFocusSteal } from "./shell/preventToolbarFocusSteal.ts";
import {
  IconColumns,
  IconDensity,
  IconExport,
  IconFilters,
  IconFullscreen,
  IconPlus,
  IconSettings,
  IconSort,
} from "./shell/ToolbarIcons.ts";
import ToolbarNavButton from "./shell/ToolbarNavButton.vue";
import ToolbarNavItem from "./shell/ToolbarNavItem.vue";
import type {
  InteractiveDemoPanelId,
  InteractiveDemoToolbarProps,
} from "./types.ts";

import "./InteractiveDemoToolbar.css";

withDefaults(defineProps<InteractiveDemoToolbarProps>(), {
  activeFilterCount: 0,
  activeSortCount: 0,
});

const openPanel = ref<InteractiveDemoPanelId>(null);

function togglePanel(panel: OpenPanelId): void {
  openPanel.value = openPanel.value === panel ? null : panel;
}

function closePanel(): void {
  openPanel.value = null;
}
</script>

<template>
  <div class="interactive-demo-toolbar" role="toolbar" aria-label="Grid demo">
    <div class="interactive-demo-toolbar-left">
      <ToolbarNavItem
        panel-id="rows"
        :open-panel="openPanel"
        :get-grid="getGrid"
        :on-close="closePanel"
        :on-status="onStatus"
      >
        <ToolbarNavButton
          primary
          chevron
          label="Add Row"
          :active="openPanel === 'rows'"
          demo-anchor="rows"
          @click="togglePanel('rows')"
        >
          <template #icon>
            <IconPlus />
          </template>
        </ToolbarNavButton>
      </ToolbarNavItem>

      <span class="interactive-demo-separator" aria-hidden="true" />

      <ToolbarNavItem
        panel-id="columns"
        :open-panel="openPanel"
        :get-grid="getGrid"
        :on-close="closePanel"
      >
        <ToolbarNavButton
          chevron
          label="Columns"
          :active="openPanel === 'columns'"
          demo-anchor="columns"
          @click="togglePanel('columns')"
        >
          <template #icon>
            <IconColumns />
          </template>
        </ToolbarNavButton>
      </ToolbarNavItem>

      <ToolbarNavItem
        panel-id="filters"
        :open-panel="openPanel"
        :get-grid="getGrid"
        :on-close="closePanel"
        :floating-filters-enabled="floatingFiltersEnabled"
        :on-floating-filters-change="onFloatingFiltersChange"
        :on-status="onStatus"
      >
        <ToolbarNavButton
          label="Filters"
          :badge="activeFilterCount"
          :active="openPanel === 'filters'"
          demo-anchor="filters"
          @click="togglePanel('filters')"
        >
          <template #icon>
            <IconFilters />
          </template>
        </ToolbarNavButton>
      </ToolbarNavItem>

      <ToolbarNavItem
        panel-id="sort"
        :open-panel="openPanel"
        :get-grid="getGrid"
        :on-close="closePanel"
      >
        <ToolbarNavButton
          label="Sort"
          :badge="activeSortCount"
          :active="openPanel === 'sort'"
          demo-anchor="sort"
          @click="togglePanel('sort')"
        >
          <template #icon>
            <IconSort />
          </template>
        </ToolbarNavButton>
      </ToolbarNavItem>

      <ToolbarNavItem
        panel-id="density"
        :open-panel="openPanel"
        :get-grid="getGrid"
        :on-close="closePanel"
        :density="density"
        :on-density-change="onDensityChange"
      >
        <ToolbarNavButton
          chevron
          label="Density"
          :title="`Density: ${densityOptionLabel(density)}`"
          :active="openPanel === 'density'"
          demo-anchor="density"
          @click="togglePanel('density')"
        >
          <template #icon>
            <IconDensity />
          </template>
        </ToolbarNavButton>
      </ToolbarNavItem>

      <ToolbarNavItem
        panel-id="export"
        :open-panel="openPanel"
        :get-grid="getGrid"
        :on-close="closePanel"
        :on-status="onStatus"
      >
        <ToolbarNavButton
          chevron
          label="Export"
          :active="openPanel === 'export'"
          demo-anchor="export"
          @click="togglePanel('export')"
        >
          <template #icon>
            <IconExport />
          </template>
        </ToolbarNavButton>
      </ToolbarNavItem>
    </div>

    <div class="interactive-demo-toolbar-right">
      <DemoQuickSearch :get-grid="getGrid" />

      <ToolbarNavItem
        panel-id="settings"
        :open-panel="openPanel"
        :get-grid="getGrid"
        :on-close="closePanel"
        align="end"
        :floating-filters-enabled="floatingFiltersEnabled"
        :on-floating-filters-change="onFloatingFiltersChange"
        :grouped-headers-enabled="groupedHeadersEnabled"
        :on-grouped-headers-change="onGroupedHeadersChange"
        :pagination-enabled="paginationEnabled"
        :on-pagination-change="onPaginationChange"
        :theme-preference="themePreference"
        :on-theme-preference-change="onThemePreferenceChange"
        :on-status="onStatus"
      >
        <ToolbarNavButton
          label="Settings"
          :active="openPanel === 'settings'"
          demo-anchor="settings"
          @click="togglePanel('settings')"
        >
          <template #icon>
            <IconSettings />
          </template>
        </ToolbarNavButton>
      </ToolbarNavItem>

      <button
        type="button"
        class="interactive-demo-fullscreen-btn"
        aria-label="Fullscreen"
        @mousedown="preventToolbarFocusSteal"
        @click="toggleDemoFullscreen"
      >
        <IconFullscreen />
      </button>
    </div>
  </div>
</template>
