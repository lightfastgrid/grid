import type { OnChanges, OnDestroy,SimpleChanges } from '@angular/core';
import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output, signal } from '@angular/core';
import type { AngularLightFastGridHandle } from '@lightfastgrid/angular';
import type { CsvExportParams } from '@lightfastgrid/core';

import { buildExportParams, DEFAULT_EXPORT_OPTIONS, type ExportOptions, type ExportScope } from './exportModels.ts';
import { ExportOperationOwner, type ExportState } from './ExportOperationOwner.ts';

@Component({
  selector: 'lfg-grid-demo-export',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (open) {
      <div class="interactive-demo-panel interactive-demo-export-panel" role="dialog" aria-modal="false" aria-label="Export">
        <div class="interactive-demo-export-root">
          <div class="interactive-demo-panel-heading"><strong>Export</strong><button type="button" aria-label="Close export" (click)="close.emit()">×</button></div>
          <div class="interactive-demo-panel-actions">
            <button type="button" [disabled]="!ready" (click)="quick('filteredAndSorted', 'visible')"><strong>Download filtered and sorted rows</strong></button>
            <button type="button" [disabled]="!ready || rowCount === 0" (click)="quick('selected', 'visible')"><strong>Download selected rows</strong><small>{{ rowCount ? rowCount + (rowCount === 1 ? ' row selected' : ' rows selected') : 'No rows selected' }}</small></button>
            <button type="button" [disabled]="!ready || columnCount === 0" (click)="quick('filteredAndSorted', 'selected')"><strong>Download selected columns</strong><small>{{ columnCount ? columnCount + (columnCount === 1 ? ' column selected' : ' columns selected') : 'No columns selected' }}</small></button>
            <button type="button" [disabled]="!ready" (click)="quick('currentPage', 'visible')"><strong>Download current page</strong></button>
          </div>
          <hr>
          <div class="interactive-demo-panel-actions"><button type="button" (click)="advanced.set(!advanced())"><strong>Advanced export...</strong></button></div>
          <p class="interactive-demo-panel-info">Selected options require an active selection.</p>
        </div>
        @if (advanced()) {
          <div class="interactive-demo-export-advanced" role="dialog" aria-label="Advanced export">
            <div class="interactive-demo-export-advanced-panel">
              <div class="interactive-demo-export-advanced-header">
                <div class="interactive-demo-export-advanced-header-text"><strong class="interactive-demo-export-advanced-title">Advanced export</strong><p class="interactive-demo-export-advanced-subtitle">Customize what and how your data is exported.</p></div>
                <button type="button" aria-label="Close advanced export" (click)="advanced.set(false)">×</button>
              </div>
              <div class="interactive-demo-export-advanced-grid">
              <section class="interactive-demo-export-section"><h3>Scope</h3><div role="radiogroup" aria-label="Export scope">
                @for (scope of scopes; track scope.value) {
                  <button type="button" role="radio" [attr.aria-checked]="options().scope === scope.value" (click)="patch({scope: scope.value})"><strong>{{ scope.label }}</strong><small>{{ scope.description }}</small></button>
                }
              </div></section>
              <section class="interactive-demo-export-section"><h3>Content toggles</h3>
                <label>Include column headers <input type="checkbox" [checked]="options().includeColumnHeaders" (change)="patch({includeColumnHeaders: checked($event)})"></label>
                <label>Include row numbers <input type="checkbox" [checked]="options().includeRowNumbers" (change)="patch({includeRowNumbers: checked($event)})"></label>
                <label>Include utility / action columns <input type="checkbox" [checked]="options().includeUtilityColumns" (change)="patch({includeUtilityColumns: checked($event)})"></label>
                <label>Use formatted values <input type="checkbox" [checked]="options().useValueFormatter" (change)="patch({useValueFormatter: checked($event)})"></label>
              </section>
              <section class="interactive-demo-export-section"><h3>Encoding</h3><span>Delimiter</span><div class="interactive-demo-export-segmented" role="group" aria-label="CSV delimiter">
                @for (delimiter of delimiters; track delimiter.value) {
                  <button type="button" [class.is-selected]="options().delimiter === delimiter.value" (click)="patch({delimiter: delimiter.value})">{{ delimiter.label }}</button>
                }
              </div>
                <label>UTF-8 BOM <input type="checkbox" [checked]="options().utf8Bom" (change)="patch({utf8Bom: checked($event)})"></label>
                <label>Line ending <select [value]="options().lineEnding" (change)="patch({lineEnding: selectedLineEnding($event)})"><option value="\r\n">CRLF (\r\n)</option><option value="\n">LF (\n)</option></select></label>
              </section>
              <section class="interactive-demo-export-section"><h3>Output</h3><div role="radiogroup" aria-label="Export output">
                <button type="button" role="radio" [attr.aria-checked]="options().output === 'download'" (click)="patch({output: 'download'})"><strong>Download CSV</strong><small>Save as a .csv file.</small></button>
                <button type="button" role="radio" [attr.aria-checked]="options().output === 'copy'" (click)="patch({output: 'copy'})"><strong>Copy as text</strong><small>Copy to clipboard as plain text.</small></button>
              </div></section>
              </div>
              <div class="interactive-demo-export-advanced-footer">
                <label>File name <input [value]="options().fileName" (input)="patch({fileName: value($event)})"></label>
              <p class="interactive-demo-panel-info">Advanced export applies the selected scope and content options to generate your file.</p>
              </div>
              <div class="interactive-demo-export-advanced-actions">
                <button type="button" [disabled]="!ready" (click)="copy()">Copy as text</button>
                <button type="button" [disabled]="!ready" (click)="download()">Download CSV</button>
              </div>
            </div>
          </div>
        }
      </div>
    }
    @if (state().kind !== 'idle') {
      <div class="interactive-demo-export-status" role="status">
        @switch (state().kind) {
          @case ('running') { Exporting CSV… {{ progressText() }} }
          @case ('copying') { Preparing clipboard… }
          @case ('completed') { CSV export complete. {{ completionText() }} }
          @case ('copied') { Copied to clipboard. }
          @case ('cancelled') { Export cancelled. }
          @case ('error') { Export failed: {{ errorMessage() }} }
        }
        @if (state().kind === 'running') { <button type="button" (click)="owner.cancel()">Cancel export</button> }
      </div>
    }
  `,
})
export class GridDemoExportComponent implements OnChanges, OnDestroy {
  @Input({ required: true }) getGrid!: () => AngularLightFastGridHandle | null;
  @Input() generation = 0;
  @Input() open = false;
  @Input() ready = false;
  @Input() rowCount = 0;
  @Input() columnCount = 0;
  @Output() close = new EventEmitter<void>();

  readonly advanced = signal(false);
  readonly options = signal<ExportOptions>({ ...DEFAULT_EXPORT_OPTIONS });
  readonly state = signal<ExportState>({ kind: 'idle' });
  readonly owner = new ExportOperationOwner((state) => this.state.set(state));
  readonly scopes: readonly { value: ExportScope; label: string; description: string }[] = [
    { value: 'allRows', label: 'All source rows', description: 'Ignore filter, sort, and page.' },
    { value: 'allColumns', label: 'All columns including hidden', description: 'Export every leaf column.' },
    { value: 'visibleColumns', label: 'Visible columns only', description: 'Pinned + center columns currently shown.' },
  ];
  readonly delimiters: readonly { value: ExportOptions['delimiter']; label: string }[] = [
    { value: ',', label: 'comma (,)' }, { value: ';', label: 'semicolon (;)' },
    { value: '|', label: 'pipe (|)' }, { value: '\t', label: 'tab' },
  ];

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['generation'] && !changes['generation'].firstChange) {
      this.owner.invalidate();
      this.state.set({ kind: 'idle' });
      this.advanced.set(false);
    }
    if (changes['open'] && !this.open) this.advanced.set(false);
  }
  ngOnDestroy(): void { this.owner.invalidate(); }
  patch(partial: Partial<ExportOptions>): void { this.options.update((current) => ({ ...current, ...partial })); }
  checked(event: Event): boolean { return (event.target as HTMLInputElement).checked; }
  value(event: Event): string { return (event.target as HTMLInputElement).value; }
  selectedLineEnding(event: Event): ExportOptions['lineEnding'] {
    return (event.target as HTMLSelectElement).value === '\n' ? '\n' : '\r\n';
  }
  errorMessage(): string { const current = this.state(); return current.kind === 'error' ? current.message : ''; }
  progressText(): string {
    const current = this.state();
    if (current.kind !== 'running' || !current.progress) return '';
    return `${current.progress.phase} · ${current.progress.processedRows} / ${current.progress.totalRows} rows`;
  }
  completionText(): string {
    const current = this.state();
    return current.kind === 'completed' ? `${current.result.rowCount} rows · ${current.result.byteLength} bytes` : '';
  }

  quick(rows: 'filteredAndSorted' | 'selected' | 'currentPage', columns: 'visible' | 'selected'): void {
    const grid = this.getGrid();
    if (!grid) return;
    this.owner.startDownload(grid, { fileName: 'lightfastgrid-demo.csv', rows: { mode: rows }, columns: { mode: columns } });
    this.close.emit();
  }
  download(): void {
    const grid = this.getGrid();
    if (!grid) return;
    this.owner.startDownload(grid, this.params(grid));
    this.close.emit();
  }
  copy(): void {
    const grid = this.getGrid();
    if (!grid) return;
    void this.owner.copy(grid, this.params(grid), (text) => navigator.clipboard.writeText(text));
  }
  private params(grid: AngularLightFastGridHandle): CsvExportParams {
    const visibility = new Map(grid.getColumnVisibilityState().map((entry) => [entry.field, entry.visible]));
    return buildExportParams(this.options(), grid.getColumns().map((column) => ({
      field: column.field, visible: visibility.get(column.field) ?? column.visible !== false,
    })));
  }
}
