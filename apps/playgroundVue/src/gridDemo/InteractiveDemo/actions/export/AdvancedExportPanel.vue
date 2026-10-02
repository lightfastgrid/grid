<script setup lang="ts">
import { ref } from "vue";

import type { DemoGridGetter } from "../../runtime/types.ts";
import { preventToolbarFocusSteal } from "../../shell/preventToolbarFocusSteal.ts";
import PanelInfoFooter from "../../shell/ui/PanelInfoFooter.vue";
import PanelRadioRow from "../../shell/ui/PanelRadioRow.vue";
import PanelToggleRow from "../../shell/ui/PanelToggleRow.vue";

import {
  ADVANCED_EXPORT_DELIMITER_OPTIONS,
  ADVANCED_EXPORT_LINE_ENDING_OPTIONS,
  ADVANCED_EXPORT_SCOPE_OPTIONS,
  type AdvancedExportDelimiter,
  type AdvancedExportOptions,
  type AdvancedExportScope,
  DEFAULT_ADVANCED_EXPORT_OPTIONS,
} from "./advancedExportModel.ts";
import {
  copyAdvancedExportText,
  downloadAdvancedExportCsv,
} from "./exportDemoCsv.ts";
import {
  IconExportCopy,
  IconExportDownload,
  IconExportGear,
  IconExportHeaders,
  IconExportRows,
} from "./exportPanelIcons.ts";

type AdvancedExportPanelProps = {
  getGrid: DemoGridGetter;
  onClose: () => void;
  onCloseAdvanced: () => void;
};

/**
 * Right-side Advanced export flyout — customize scope/content/encoding/output.
 */
const props = defineProps<AdvancedExportPanelProps>();

const options = ref<AdvancedExportOptions>({
  ...DEFAULT_ADVANCED_EXPORT_OPTIONS,
});
const copyStatus = ref<string | null>(null);

function patch(partial: Partial<AdvancedExportOptions>) {
  options.value = { ...options.value, ...partial };
}

function finish() {
  props.onCloseAdvanced();
  props.onClose();
}

function onDownload() {
  downloadAdvancedExportCsv(props.getGrid, options.value);
  finish();
}

function onCopy() {
  void copyAdvancedExportText(props.getGrid, options.value)
    .then((ok) => {
      if (!ok) {
        copyStatus.value = "Grid is not ready.";
        return;
      }
      copyStatus.value = "Copied to clipboard.";
      window.setTimeout(() => finish(), 350);
    })
    .catch(() => {
      copyStatus.value = "Clipboard permission denied.";
    });
}

function onLineEndingChange(event: Event) {
  patch({
    lineEnding: (event.target as HTMLSelectElement)
      .value as AdvancedExportOptions["lineEnding"],
  });
}

function onFileNameInput(event: Event) {
  patch({ fileName: (event.target as HTMLInputElement).value });
}
</script>

<template>
  <div class="interactive-demo-export-advanced-panel">
    <div class="interactive-demo-export-advanced-header">
      <div class="interactive-demo-export-advanced-header-text">
        <strong class="interactive-demo-export-advanced-title">
          Advanced export
        </strong>
        <p class="interactive-demo-export-advanced-subtitle">
          Customize what and how your data is exported.
        </p>
      </div>
      <button
        type="button"
        class="interactive-demo-panel-heading-close"
        aria-label="Close advanced export"
        @mousedown="preventToolbarFocusSteal"
        @click="onCloseAdvanced"
      >
        ×
      </button>
    </div>

    <div class="interactive-demo-export-advanced-grid">
      <section class="interactive-demo-export-section">
        <h3 class="interactive-demo-export-section-title">Scope</h3>
        <div
          class="interactive-demo-density-list"
          role="radiogroup"
          aria-label="Export scope"
        >
          <PanelRadioRow
            v-for="option in ADVANCED_EXPORT_SCOPE_OPTIONS"
            :key="option.value"
            :title="option.label"
            :description="option.description"
            :badge="option.value === 'visibleColumns' ? 'Recommended' : undefined"
            :selected="options.scope === option.value"
            @select="patch({ scope: option.value as AdvancedExportScope })"
          />
        </div>
      </section>

      <section class="interactive-demo-export-section">
        <h3 class="interactive-demo-export-section-title">
          Content toggles
        </h3>
        <div class="interactive-demo-export-toggles">
          <PanelToggleRow
            label="Include column headers"
            :checked="options.includeColumnHeaders"
            @change="(includeColumnHeaders) => patch({ includeColumnHeaders })"
          >
            <template #icon>
              <IconExportHeaders />
            </template>
          </PanelToggleRow>
          <PanelToggleRow
            label="Include row numbers"
            description="Include the ID column."
            :checked="options.includeRowNumbers"
            @change="(includeRowNumbers) => patch({ includeRowNumbers })"
          >
            <template #icon>
              <IconExportRows />
            </template>
          </PanelToggleRow>
          <PanelToggleRow
            label="Include utility / action columns"
            description="This demo has Actions."
            :checked="options.includeUtilityColumns"
            @change="(includeUtilityColumns) => patch({ includeUtilityColumns })"
          >
            <template #icon>
              <IconExportGear />
            </template>
          </PanelToggleRow>
          <PanelToggleRow
            label="Use formatted values"
            description="Currency, dates, etc."
            :checked="options.useValueFormatter"
            @change="(useValueFormatter) => patch({ useValueFormatter })"
          >
            <template #icon>
              <IconExportGear />
            </template>
          </PanelToggleRow>
        </div>
      </section>

      <section class="interactive-demo-export-section">
        <h3 class="interactive-demo-export-section-title">Encoding</h3>
        <div class="interactive-demo-export-field">
          <span class="interactive-demo-export-field-label">Delimiter</span>
          <div
            class="interactive-demo-export-segmented"
            role="group"
            aria-label="CSV delimiter"
          >
            <button
              v-for="option in ADVANCED_EXPORT_DELIMITER_OPTIONS"
              :key="option.label"
              type="button"
              :class="`interactive-demo-export-segment${
                options.delimiter === option.value ? ' is-selected' : ''
              }`"
              @mousedown="preventToolbarFocusSteal"
              @click="patch({ delimiter: option.value as AdvancedExportDelimiter })"
            >
              {{ option.label }}
            </button>
          </div>
        </div>

        <PanelToggleRow
          label="UTF-8 BOM"
          description="Excel-friendly."
          :checked="options.utf8Bom"
          @change="(utf8Bom) => patch({ utf8Bom })"
        />

        <label class="interactive-demo-export-field">
          <span class="interactive-demo-export-field-label">
            Line ending
          </span>
          <select
            class="interactive-demo-export-select"
            :value="options.lineEnding"
            @change="onLineEndingChange"
          >
            <option
              v-for="option in ADVANCED_EXPORT_LINE_ENDING_OPTIONS"
              :key="option.label"
              :value="option.value"
            >
              {{ option.label }}
            </option>
          </select>
        </label>
      </section>

      <section class="interactive-demo-export-section">
        <h3 class="interactive-demo-export-section-title">Output</h3>
        <div
          class="interactive-demo-density-list"
          role="radiogroup"
          aria-label="Export output"
        >
          <PanelRadioRow
            title="Download CSV"
            description="Save as a .csv file."
            :selected="options.output === 'download'"
            @select="patch({ output: 'download' })"
          />
          <PanelRadioRow
            title="Copy as text"
            description="Copy to clipboard as plain text."
            :selected="options.output === 'copy'"
            @select="patch({ output: 'copy' })"
          />
        </div>
      </section>
    </div>

    <div class="interactive-demo-export-advanced-footer">
      <label class="interactive-demo-export-field interactive-demo-export-filename">
        <span class="interactive-demo-export-field-label">File name</span>
        <input
          class="interactive-demo-export-input"
          :value="options.fileName"
          :spellcheck="false"
          @input="onFileNameInput"
        />
      </label>
      <PanelInfoFooter>
        Advanced export applies the selected scope and content options to
        generate your file.
      </PanelInfoFooter>
    </div>

    <p v-if="copyStatus" class="interactive-demo-export-status" role="status">
      {{ copyStatus }}
    </p>

    <div class="interactive-demo-export-advanced-actions">
      <button
        type="button"
        :class="`interactive-demo-export-cta${
          options.output === 'copy' ? ' is-primary' : ''
        }`"
        @mousedown="preventToolbarFocusSteal"
        @click="onCopy"
      >
        <IconExportCopy />
        <span class="interactive-demo-export-cta-text">
          <span class="interactive-demo-export-cta-title">Copy as text</span>
          <span class="interactive-demo-export-cta-desc">
            Copies to clipboard
          </span>
        </span>
      </button>
      <button
        type="button"
        :class="`interactive-demo-export-cta${
          options.output === 'download' ? ' is-primary' : ''
        }`"
        @mousedown="preventToolbarFocusSteal"
        @click="onDownload"
      >
        <IconExportDownload />
        <span class="interactive-demo-export-cta-text">
          <span class="interactive-demo-export-cta-title">Download CSV</span>
          <span class="interactive-demo-export-cta-desc">Primary action</span>
        </span>
      </button>
    </div>
  </div>
</template>
