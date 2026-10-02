import type { OnChanges, OnDestroy, SimpleChanges } from '@angular/core';
import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  EventEmitter,
  HostListener,
  inject,
  Input,
  Output,
  signal,
  ViewChild,
} from '@angular/core';
import type { AngularLightFastGridHandle } from '@lightfastgrid/angular';
import type {
  ColumnFilterOperator,
  ColumnFilterType,
  GridThemeDensity,
  SortDirection,
  SortModel,
} from '@lightfastgrid/core';

import { GridDemoExportComponent } from '../export/grid-demo-export.component.ts';
import { DEMO_DENSITY_OPTIONS, densityOptionLabel } from '../foundations/densityOptions.ts';
import type { DemoOverlayKind, DemoThemePreference } from '../foundations/settingsPanelModel.ts';

import {
  buildSelectionFilter,
  buildToolbarFilter,
  createToolbarRow,
  filterToolbarColumns,
  firstFilterValue,
  listToolbarColumns,
  moveSortEntry,
  operatorNeedsValue,
  operatorsForType,
  readFilterSelectOptions,
  removeSortEntry,
  replaceSortEntry,
  type ToolbarColumn,
  type ToolbarFilterColumn,
} from './toolbarModels.ts';

type PanelId = 'rows' | 'columns' | 'filters' | 'sort' | 'density' | 'export' | 'settings';

interface FilterEditor {
  field: string;
  label: string;
  type: ColumnFilterType;
  operator: ColumnFilterOperator;
  value: string;
  chips: string[];
  selectOptions: string[];
}

@Component({
  selector: 'lfg-grid-demo-toolbar',
  standalone: true,
  imports: [GridDemoExportComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="interactive-demo-toolbar" role="toolbar" aria-label="Grid demo">
      <div class="interactive-demo-toolbar-left">
        <div class="interactive-demo-nav-item">
          <button #rowsTrigger type="button" class="interactive-demo-btn interactive-demo-btn-primary"
            data-demo-anchor="rows" aria-haspopup="dialog" [attr.aria-expanded]="openPanel() === 'rows'"
            (click)="togglePanel('rows', rowsTrigger)"><span aria-hidden="true">＋</span><span>Add Row</span><span aria-hidden="true">⌄</span></button>
          @if (openPanel() === 'rows') {
            <div class="interactive-demo-panel" role="dialog" aria-modal="false" aria-label="Rows">
              <div class="interactive-demo-panel-actions">
                <button type="button" [disabled]="!ready" (click)="addRows(1)"><strong>Add one row</strong><small>Insert a single row</small></button>
                <button type="button" [disabled]="!ready" (click)="addRows(100)"><strong>Add 100 rows</strong><small>Insert 100 rows</small></button>
              </div><hr>
              <div class="interactive-demo-panel-actions">
                <button type="button" [disabled]="!ready || selectedRowCount !== 1" (click)="updateSelected()"><strong>Update selected row</strong><small>Edit values of selected row</small></button>
                <button type="button" [disabled]="!ready || selectedRowCount === 0" (click)="removeSelected()"><strong>Remove selected rows</strong><small>Delete all selected rows</small></button>
                <button type="button" [disabled]="!ready" (click)="applyAsyncBatch()"><strong>Apply async batch</strong><small>Apply batched transactions</small></button>
              </div>
              <p class="interactive-demo-panel-info">Update and Remove actions are disabled when no rows are selected.</p>
            </div>
          }
        </div>
        <span class="interactive-demo-separator" aria-hidden="true"></span>

        <div class="interactive-demo-nav-item">
          <button #columnsTrigger type="button" class="interactive-demo-btn" data-demo-anchor="columns"
            aria-haspopup="dialog" [attr.aria-expanded]="openPanel() === 'columns'" (click)="togglePanel('columns', columnsTrigger)">▥ <span>Columns</span>⌄</button>
          @if (openPanel() === 'columns') {
            <div class="interactive-demo-panel" role="dialog" aria-modal="false" aria-label="Columns">
              <label class="interactive-demo-panel-search"><span aria-hidden="true">⌕</span><input type="search" placeholder="Search columns..." [value]="columnQuery()" (input)="columnQuery.set(readValue($event))" /></label>
              <div class="interactive-demo-column-list" role="list">
                @for (column of visibleColumns(); track column.field) {
                  <div class="interactive-demo-column-row" role="listitem">
                    <label><input type="checkbox" [checked]="column.visible" [disabled]="!ready" (change)="setColumnVisible(column.field, readChecked($event))" /> {{ column.label }}</label>
                    <select [value]="column.pinned || 'none'" [disabled]="!ready || !column.pinnable" [attr.aria-label]="'Pin ' + column.label" (change)="setColumnPin(column.field, readValue($event))">
                      <option value="left">Left</option><option value="none">None</option><option value="right">Right</option>
                    </select>
                  </div>
                } @empty { <p>No columns match.</p> }
              </div>
              <p class="interactive-demo-column-summary">{{ hiddenColumnCount() }} of {{ columns().length }} columns hidden</p><hr>
              <div class="interactive-demo-panel-menu">
                <button type="button" [disabled]="!ready" (click)="columnCommand('show')">Show all columns</button>
                <button type="button" [disabled]="!ready || selectedColumnCount === 0" (click)="columnCommand('hideSelected')">Hide selected columns</button>
                <button type="button" [disabled]="!ready" (click)="columnCommand('auto')">Auto-size visible columns</button>
                <button type="button" [disabled]="!ready" (click)="columnCommand('fit')">Fit columns to grid</button>
                <button type="button" [disabled]="!ready" (click)="columnCommand('reset')">Reset column widths</button>
                <button type="button" [disabled]="!ready" (click)="columnCommand('unpin')">Clear all pinning</button>
              </div>
              <p class="interactive-demo-panel-info">Pinning keeps columns visible while scrolling.</p>
            </div>
          }
        </div>

        <div class="interactive-demo-nav-item">
          <button #filtersTrigger type="button" class="interactive-demo-btn" data-demo-anchor="filters"
            aria-haspopup="dialog" [attr.aria-expanded]="openPanel() === 'filters'" (click)="togglePanel('filters', filtersTrigger)">⌁ <span>Filters</span>@if (activeFilterCount > 0) {<span class="interactive-demo-badge">{{ activeFilterCount }}</span>}</button>
          @if (openPanel() === 'filters') {
            <div class="interactive-demo-panel interactive-demo-panel-wide" role="dialog" aria-modal="false" aria-label="Filters">
              <div class="interactive-demo-panel-heading"><strong>Current filters ({{ filterEditors().length }})</strong><button type="button" aria-label="Close filters" (click)="closePanel(true)">×</button></div>
              <div class="interactive-demo-filter-list">
                @for (editor of filterEditors(); track editor.field; let index = $index) {
                  <div class="interactive-demo-filter-row">
                    <select aria-label="Filter column" [value]="editor.field" (change)="changeFilterField(index, readValue($event))">
                      @for (column of filterableColumns(); track column.field) {<option [value]="column.field">{{ column.label }}</option>}
                    </select>
                    @if (editor.selectOptions.length === 0) {
                      <select aria-label="Filter operator" [value]="editor.operator" (change)="changeFilterOperator(index, readValue($event))">
                        @for (operator of filterOperators(editor.type); track operator) {<option [value]="operator">{{ operator }}</option>}
                      </select>
                    } @else {
                      <select [attr.aria-label]="editor.label + ' value'" value="" (change)="addFilterChip(index, readValue($event))">
                        <option value="" disabled>Add value…</option>
                        @for (option of editor.selectOptions; track option) {<option [value]="option" [disabled]="editor.chips.includes(option)">{{ option }}</option>}
                      </select>
                    }
                    @if (editor.selectOptions.length === 0 && needsFilterValue(editor.operator)) {
                      <input [type]="editor.type === 'number' ? 'number' : editor.type === 'date' ? 'date' : 'text'" placeholder="Value" [value]="editor.value" (input)="changeFilterValue(index, readValue($event))" />
                    } @else if (editor.selectOptions.length > 0) {
                      <div class="interactive-demo-filter-chips">
                        @for (chip of editor.chips; track chip) {<button type="button" (click)="removeFilterChip(index, chip)">{{ chip }} ×</button>}
                      </div>
                    }
                    <button type="button" [attr.aria-label]="'Remove ' + editor.label + ' filter'" (click)="removeFilter(index)">×</button>
                  </div>
                } @empty { <p>No active filters. Add one below or use floating filters.</p> }
              </div>
              <button type="button" class="interactive-demo-add" [disabled]="!ready || !canAddFilter()" (click)="addFilter()">+ Add filter</button><hr>
              <button type="button" [disabled]="!ready || filterEditors().length === 0" (click)="clearFilters()">Clear all filters</button>
              <label class="interactive-demo-toggle"><span>Floating filters</span><input type="checkbox" [checked]="floatingFiltersEnabled" (change)="floatingFiltersChange.emit(readChecked($event))" /></label>
              <p class="interactive-demo-panel-info">Filters are combined using AND logic.</p>
            </div>
          }
        </div>

        <div class="interactive-demo-nav-item">
          <button #sortTrigger type="button" class="interactive-demo-btn" data-demo-anchor="sort"
            aria-haspopup="dialog" [attr.aria-expanded]="openPanel() === 'sort'" (click)="togglePanel('sort', sortTrigger)">⇅ <span>Sort</span>@if (activeSortCount > 0) {<span class="interactive-demo-badge">{{ activeSortCount }}</span>}</button>
          @if (openPanel() === 'sort') {
            <div class="interactive-demo-panel interactive-demo-panel-wide" role="dialog" aria-modal="false" aria-label="Sort">
              <div class="interactive-demo-panel-heading"><strong>Sort by ({{ sortModel().length }})</strong><button type="button" aria-label="Close sort" (click)="closePanel(true)">×</button></div>
              @for (entry of sortModel(); track entry.field; let index = $index) {
                <div class="interactive-demo-sort-row" draggable="true" (dragstart)="sortDragIndex = index" (dragover)="$event.preventDefault()" (drop)="dropSort(index)">
                  <span>{{ index + 1 }}</span>
                  <select [attr.aria-label]="'Sort column ' + (index + 1)" [value]="entry.field" (change)="changeSort(index, readValue($event), undefined)">
                    @for (column of sortableColumns(); track column.field) {<option [value]="column.field">{{ column.label }}</option>}
                  </select>
                  <select [attr.aria-label]="entry.field + ' direction'" [value]="entry.sort" (change)="changeSort(index, undefined, readValue($event))"><option value="asc">Asc</option><option value="desc">Desc</option></select>
                  <button type="button" [attr.aria-label]="'Remove ' + entry.field + ' sort'" (click)="removeSort(index)">×</button>
                </div>
              } @empty {<p>No active sorts.</p><button type="button" [disabled]="!ready" (click)="applySortExample()">Apply Status → Balance</button>}
              <button type="button" class="interactive-demo-add" [disabled]="!ready || !canAddSort()" (click)="addSort()">+ Add sort</button><hr>
              <button type="button" [disabled]="!ready || sortModel().length === 0" (click)="clearSort()">Clear sorting</button>
              <p class="interactive-demo-panel-info">Priority is top to bottom. Drag rows to reorder.</p>
            </div>
          }
        </div>

        <div class="interactive-demo-nav-item">
          <button #densityTrigger type="button" class="interactive-demo-btn" data-demo-anchor="density" [title]="'Density: ' + densityLabel"
            aria-haspopup="dialog" [attr.aria-expanded]="openPanel() === 'density'" (click)="togglePanel('density', densityTrigger)">↕ <span>Density</span>⌄</button>
          @if (openPanel() === 'density') {
            <div class="interactive-demo-panel" role="dialog" aria-modal="false" aria-label="Density">
              <div class="interactive-demo-panel-heading"><strong>Density</strong><button type="button" aria-label="Close density" (click)="closePanel(true)">×</button></div>
              <div role="radiogroup" aria-label="Grid density">
                @for (option of densityOptions; track option.value) {
                  <button type="button" role="radio" [attr.aria-checked]="density === option.value" class="interactive-demo-radio" [class.is-selected]="density === option.value" (click)="densityChange.emit(option.value)"><strong>{{ option.label }}</strong><small>{{ option.description }}</small></button>
                }
              </div><p class="interactive-demo-panel-info">Density changes are saved to your browser.</p>
            </div>
          }
        </div>
        <div class="interactive-demo-nav-item">
          <button #exportTrigger type="button" class="interactive-demo-btn" data-demo-anchor="export"
            aria-haspopup="dialog" [attr.aria-expanded]="openPanel() === 'export'" (click)="togglePanel('export', exportTrigger)">⇩ <span>Export</span>⌄</button>
          <lfg-grid-demo-export [getGrid]="getGrid" [generation]="generation" [open]="openPanel() === 'export'"
            [ready]="ready" [rowCount]="selectedRowCount" [columnCount]="selectedColumnCount"
            (close)="closePanel(false)" />
        </div>
      </div>

      <div class="interactive-demo-toolbar-right">
        <label class="interactive-demo-search"><span aria-hidden="true">⌕</span><input #searchInput type="search" data-demo-anchor="search" placeholder="Search..." autocomplete="off" [value]="searchText" (input)="onSearchInput(readValue($event), searchInput)" /><kbd>⌘K</kbd></label>
        <div class="interactive-demo-nav-item">
          <button #settingsTrigger type="button" class="interactive-demo-btn" data-demo-anchor="settings" aria-haspopup="dialog" [attr.aria-expanded]="openPanel() === 'settings'" (click)="togglePanel('settings', settingsTrigger)">⚙ <span>Settings</span></button>
          @if (openPanel() === 'settings') {
            <div class="interactive-demo-panel" data-align="end" role="dialog" aria-modal="false" aria-label="Settings">
              <div class="interactive-demo-panel-heading"><strong>Settings</strong><button type="button" aria-label="Close settings" (click)="closePanel(true)">×</button></div>
              <label class="interactive-demo-toggle"><span>Grouped headers</span><input type="checkbox" [checked]="groupedHeadersEnabled" (change)="groupedHeadersChange.emit(readChecked($event))" /></label>
              <label class="interactive-demo-toggle"><span>Floating filters</span><input type="checkbox" [checked]="floatingFiltersEnabled" (change)="floatingFiltersChange.emit(readChecked($event))" /></label>
              <label class="interactive-demo-toggle"><span>Pagination</span><input type="checkbox" [checked]="paginationEnabled" (change)="paginationChange.emit(readChecked($event))" /></label><hr>
              <h3>Theme</h3><div class="interactive-demo-theme" role="radiogroup" aria-label="Theme">
                @for (preference of themeOptions; track preference) {<button type="button" role="radio" [attr.aria-checked]="themePreference === preference" [class.is-selected]="themePreference === preference" (click)="themePreferenceChange.emit(preference)">{{ preference }}</button>}
              </div><hr>
              <h3>Demo overlays</h3><div class="interactive-demo-panel-menu">
                <button type="button" [disabled]="!ready" (click)="overlayChange.emit('loading')">Show loading overlay</button>
                <button type="button" [disabled]="!ready" (click)="overlayChange.emit('noRows')">Show no-rows overlay</button>
                <button type="button" [disabled]="!ready" (click)="overlayChange.emit('noMatchingRows')">Show no-matching rows overlay</button>
                <button type="button" [disabled]="!ready" (click)="overlayChange.emit(null)">Hide overlay</button>
              </div><hr>
              <button type="button" class="interactive-demo-reset" (click)="reset.emit()">Reset complete demo</button>
              <p class="interactive-demo-panel-info">Settings affect the demo only and are not saved to your data.</p>
            </div>
          }
        </div>
        <button type="button" class="interactive-demo-fullscreen-btn" [attr.aria-pressed]="fullscreen" [attr.aria-label]="fullscreen ? 'Exit fullscreen' : 'Fullscreen'" (click)="toggleFullscreen()">⛶</button>
      </div>
    </div>
  `,
})
export class GridDemoToolbarComponent implements OnChanges, OnDestroy {
  @Input({ required: true }) getGrid!: () => AngularLightFastGridHandle | null;
  @Input({ required: true }) generation = 0;
  @Input() stateRevision = 0;
  @Input() ready = false;
  @Input() selectedRowCount = 0;
  @Input() selectedColumnCount = 0;
  @Input() activeFilterCount = 0;
  @Input() activeSortCount = 0;
  @Input() density: GridThemeDensity = 'standard';
  @Input() floatingFiltersEnabled = true;
  @Input() groupedHeadersEnabled = false;
  @Input() paginationEnabled = true;
  @Input() themePreference: DemoThemePreference = 'dark';

  @Output() densityChange = new EventEmitter<GridThemeDensity>();
  @Output() floatingFiltersChange = new EventEmitter<boolean>();
  @Output() groupedHeadersChange = new EventEmitter<boolean>();
  @Output() paginationChange = new EventEmitter<boolean>();
  @Output() themePreferenceChange = new EventEmitter<DemoThemePreference>();
  @Output() overlayChange = new EventEmitter<DemoOverlayKind>();
  @Output() reset = new EventEmitter<void>();

  readonly openPanel = signal<PanelId | null>(null);
  readonly columns = signal<ToolbarColumn[]>([]);
  readonly filterableColumns = signal<ToolbarFilterColumn[]>([]);
  readonly filterEditors = signal<FilterEditor[]>([]);
  readonly sortModel = signal<SortModel>([]);
  readonly columnQuery = signal('');
  readonly densityOptions = DEMO_DENSITY_OPTIONS;
  readonly themeOptions: readonly DemoThemePreference[] = ['light', 'dark', 'system'];
  sortDragIndex: number | null = null;
  searchText = '';
  fullscreen = false;
  private searchTimer: number | null = null;
  private trigger: HTMLButtonElement | null = null;
  @ViewChild('searchInput') private searchInputElement?: ElementRef<HTMLInputElement>;

  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef);

  get densityLabel(): string { return densityOptionLabel(this.density); }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['generation']) this.cancelSearch();
    if (this.openPanel()) this.refreshPanelState();
  }

  ngOnDestroy(): void { this.cancelSearch(); }

  visibleColumns(): ToolbarColumn[] { return filterToolbarColumns(this.columns(), this.columnQuery()); }
  hiddenColumnCount(): number { return this.columns().reduce((count, column) => count + (column.visible ? 0 : 1), 0); }
  filterOperators(type: ColumnFilterType): ColumnFilterOperator[] { return operatorsForType(type); }
  needsFilterValue(operator: ColumnFilterOperator): boolean { return operatorNeedsValue(operator); }
  readValue(event: Event): string { return (event.target as HTMLInputElement | HTMLSelectElement).value; }
  readChecked(event: Event): boolean { return (event.target as HTMLInputElement).checked; }

  togglePanel(panel: PanelId, trigger: HTMLButtonElement): void {
    if (this.openPanel() === panel) { this.closePanel(false); return; }
    this.trigger = trigger;
    this.openPanel.set(panel);
    this.refreshPanelState();
  }

  closePanel(restoreFocus: boolean): void {
    this.openPanel.set(null);
    if (restoreFocus) queueMicrotask(() => this.trigger?.focus());
  }

  @HostListener('document:pointerdown', ['$event'])
  onDocumentPointerDown(event: PointerEvent): void {
    if (!this.openPanel() || this.element.nativeElement.contains(event.target as Node)) return;
    this.closePanel(false);
  }

  @HostListener('document:keydown', ['$event'])
  onDocumentKeyDown(event: KeyboardEvent): void {
    if (event.key === 'Escape' && this.openPanel()) {
      event.preventDefault(); this.closePanel(true); return;
    }
    if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
      event.preventDefault(); this.searchInputElement?.nativeElement.focus();
    }
  }

  @HostListener('document:fullscreenchange')
  onFullscreenChange(): void { this.fullscreen = document.fullscreenElement !== null; }

  onSearchInput(value: string, input: HTMLInputElement): void {
    this.searchText = value;
    this.cancelSearch();
    const generation = this.generation;
    const handle = this.getGrid();
    if (!handle) return;
    this.searchTimer = window.setTimeout(() => {
      this.searchTimer = null;
      if (generation !== this.generation || handle !== this.getGrid()) return;
      const keepFocus = document.activeElement === input;
      handle.setQuickFilterText(value);
      if (keepFocus) input.focus({ preventScroll: true });
    }, 120);
  }

  addRows(count: number): void {
    const grid = this.getGrid(); if (!grid) return;
    const seed = Date.now();
    grid.applyTransaction({ add: Array.from({ length: count }, (_, index) => createToolbarRow(seed + index)), addIndex: 0 });
    this.closePanel(false);
  }

  updateSelected(): void {
    const grid = this.getGrid(); if (!grid || grid.getSelectedRowIds().length !== 1) return;
    const row = grid.getSelectedRows()[0]; if (!row) return;
    const name = `${String(row['name'] ?? 'Customer')} (updated)`;
    grid.applyTransaction({ update: [{ ...row, name, nameText: name }] });
    this.closePanel(false);
  }

  removeSelected(): void {
    const grid = this.getGrid(); if (!grid) return;
    const ids = grid.getSelectedRowIds(); if (ids.length) grid.applyTransaction({ removeIds: ids });
    this.closePanel(false);
  }

  applyAsyncBatch(): void {
    const grid = this.getGrid(); if (!grid) return;
    const seed = Date.now();
    grid.applyTransactionAsync({ add: [createToolbarRow(seed), createToolbarRow(seed + 1)], addIndex: 0 });
    const id = grid.getSelectedRowIds()[0];
    if (id) grid.applyTransactionAsync({ removeIds: [id] });
    this.closePanel(false);
  }

  setColumnVisible(field: string, visible: boolean): void { this.getGrid()?.setColumnVisible(field, visible, 'api'); this.refreshPanelState(); }
  setColumnPin(field: string, value: string): void { this.getGrid()?.pinColumn(field, value === 'left' || value === 'right' ? value : false, 'api'); this.refreshPanelState(); }

  columnCommand(command: 'show' | 'hideSelected' | 'auto' | 'fit' | 'reset' | 'unpin'): void {
    const grid = this.getGrid(); if (!grid) return;
    if (command === 'show') grid.showAllColumns('api');
    if (command === 'hideSelected') grid.hideColumns(grid.getSelectedColumnIds(), 'api');
    if (command === 'auto') grid.autoSizeColumns(this.columns().filter((item) => item.visible).map((item) => item.field), 'api');
    if (command === 'fit') grid.sizeColumnsToFit('api');
    if (command === 'reset') grid.resetColumnWidths('api');
    if (command === 'unpin') grid.clearColumnPinning('api');
    this.refreshPanelState();
  }

  addFilter(): void {
    const used = new Set(this.filterEditors().map((item) => item.field));
    const column = this.filterableColumns().find((item) => !used.has(item.field));
    if (!column) return;
    this.filterEditors.update((items) => [
      ...items,
      { ...column, operator: column.defaultOperator, value: '', chips: [] },
    ]);
  }

  canAddFilter(): boolean { return this.filterEditors().length < this.filterableColumns().length; }

  changeFilterField(index: number, field: string): void {
    const column = this.filterableColumns().find((item) => item.field === field); if (!column) return;
    const old = this.filterEditors()[index]; if (old && old.field !== field) this.getGrid()?.clearColumnFilter(old.field, 'api');
    this.filterEditors.update((items) => items.map((item, i) => i === index
      ? { ...column, operator: column.defaultOperator, value: '', chips: [] }
      : item));
  }

  changeFilterOperator(index: number, value: string): void {
    this.filterEditors.update((items) => items.map((item, i) => i === index ? { ...item, operator: value as ColumnFilterOperator } : item));
    this.commitFilter(index);
  }

  changeFilterValue(index: number, value: string): void {
    this.filterEditors.update((items) => items.map((item, i) => i === index ? { ...item, value } : item));
    this.commitFilter(index);
  }

  addFilterChip(index: number, value: string): void {
    if (!value) return;
    this.filterEditors.update((items) => items.map((item, i) =>
      i === index && !item.chips.includes(value)
        ? { ...item, chips: [...item.chips, value] }
        : item,
    ));
    this.commitFilter(index);
  }

  removeFilterChip(index: number, chip: string): void {
    this.filterEditors.update((items) => items.map((item, i) =>
      i === index
        ? { ...item, chips: item.chips.filter((value) => value !== chip) }
        : item,
    ));
    this.commitFilter(index);
  }

  removeFilter(index: number): void { const item = this.filterEditors()[index]; if (item) this.getGrid()?.clearColumnFilter(item.field, 'api'); this.filterEditors.update((items) => items.filter((_, i) => i !== index)); }
  clearFilters(): void { this.getGrid()?.clearFilters('api'); this.filterEditors.set([]); }

  sortableColumns(): Array<{ field: string; label: string }> {
    return this.columns().map(({ field, label }) => ({ field, label }));
  }
  canAddSort(): boolean { return this.sortModel().length < this.sortableColumns().length; }
  addSort(): void { const used = new Set(this.sortModel().map((item) => item.field)); const next = this.sortableColumns().find((item) => !used.has(item.field)); if (next) this.writeSort([...this.sortModel(), { field: next.field, sort: 'asc' }]); }
  changeSort(index: number, field?: string, direction?: string): void { this.writeSort(replaceSortEntry(this.sortModel(), index, { field, sort: direction as SortDirection | undefined })); }
  removeSort(index: number): void { this.writeSort(removeSortEntry(this.sortModel(), index)); }
  clearSort(): void { this.getGrid()?.clearSort('api'); this.sortModel.set([]); }
  applySortExample(): void { this.writeSort([{ field: 'status', sort: 'asc' }, { field: 'bankBalance', sort: 'desc' }]); }
  dropSort(index: number): void { if (this.sortDragIndex !== null) this.writeSort(moveSortEntry(this.sortModel(), this.sortDragIndex, index)); this.sortDragIndex = null; }

  async toggleFullscreen(): Promise<void> {
    const root = this.element.nativeElement.closest('.grid-demo');
    if (!(root instanceof HTMLElement)) return;
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await root.requestFullscreen();
    } catch { this.fullscreen = document.fullscreenElement !== null; }
  }

  private writeSort(model: SortModel): void { this.getGrid()?.setSortModel(model, 'api'); this.sortModel.set(model); }

  private commitFilter(index: number): void {
    const editor = this.filterEditors()[index]; if (!editor) return;
    const model = editor.selectOptions.length > 0
      ? buildSelectionFilter(editor.type, editor.chips)
      : buildToolbarFilter(editor.type, editor.operator, editor.value);
    if (model) this.getGrid()?.setColumnFilterModel(editor.field, model, 'api');
    else this.getGrid()?.clearColumnFilter(editor.field, 'api');
  }

  private refreshPanelState(): void {
    const grid = this.getGrid();
    if (!grid) { this.columns.set([]); this.filterableColumns.set([]); this.filterEditors.set([]); this.sortModel.set([]); return; }
    const columns = listToolbarColumns(grid.getColumns(), grid.getColumnVisibilityState(), grid.getColumnPinState());
    this.columns.set(columns);
    const filterable: ToolbarFilterColumn[] = [];
    for (const column of grid.getColumns()) {
      if (column.internal) continue;
      const config = grid.getColumnFilterConfig(column.field);
      if (config) {
        filterable.push({
          field: column.field,
          label: column.headerName?.trim() || column.field,
          type: config.type,
          defaultOperator: config.defaultOperator,
          selectOptions: readFilterSelectOptions(column.floatingFilter),
        });
      }
    }
    this.filterableColumns.set(filterable);
    const current = grid.getFilterModel();
    this.filterEditors.set(Object.entries(current).map(([field, model]) => {
      const column = filterable.find((item) => item.field === field);
      return {
        field,
        label: column?.label ?? field,
        type: model.type,
        operator: model.conditions[0]?.operator ?? column?.defaultOperator ?? 'contains',
        value: firstFilterValue(model),
        chips: model.selection?.values.map(String) ?? [],
        selectOptions: column?.selectOptions ?? [],
      };
    }));
    this.sortModel.set(grid.getSortModel().map((item) => ({ ...item })));
  }

  private cancelSearch(): void { if (this.searchTimer !== null) { window.clearTimeout(this.searchTimer); this.searchTimer = null; } }
}
