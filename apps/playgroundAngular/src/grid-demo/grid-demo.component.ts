import type { OnChanges, OnDestroy, OnInit, SimpleChanges } from '@angular/core';
import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  inject,
  Input,
  signal,
} from '@angular/core';
import type { AngularLightFastGridHandle } from '@lightfastgrid/angular';
import type { GridThemeBase, GridThemeDensity, GridThemeOptions } from '@lightfastgrid/core';

import { logEvent } from '../event-log/eventLogStore.ts';

import {
  gridDemoCompactRowSelection,
  gridDemoRowSelection,
} from './config/rowSelection.ts';
import { GridDemoRowDialogComponent } from './custom-content/grid-demo-row-dialog.component.ts';
import { type RowDialogState, type RowEditFields,updatedRow } from './custom-content/rowRecords.ts';
import {
  createGridDatasetController,
  type GridDatasetSnapshot,
} from './data-loading/GridDatasetController.ts';
import { resolveGridDatasetUrl } from './data-loading/loadGridDataset.ts';
import { readStoredDemoDensity } from './foundations/demoDensityStorage.ts';
import { writeStoredDemoDensity } from './foundations/demoDensityStorage.ts';
import { resolveDemoColumns } from './foundations/groupDemoColumns.ts';
import {
  DEFAULT_DEMO_SETTINGS,
  type DemoOverlayKind,
  type DemoThemePreference,
  resolveDemoThemeBase,
} from './foundations/settingsPanelModel.ts';
import {
  DEMO_COMPACT_COLUMN_PIN_QUERY,
  unpinDemoColumnTree,
} from './foundations/unpinDemoColumnTree.ts';
import { GridDemoToolbarComponent } from './toolbar/grid-demo-toolbar.component.ts';
import { GridDemoSurfaceComponent } from './grid-demo-surface.component.ts';

interface GridSurfaceGeneration {
  readonly id: number;
}

@Component({
  selector: 'lfg-grid-demo',
  standalone: true,
  imports: [GridDemoSurfaceComponent, GridDemoToolbarComponent, GridDemoRowDialogComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div
      class="grid-demo"
      [class.grid-demo--light]="theme().base === 'light'"
      [attr.data-demo-theme]="theme().base"
      data-playground-entry="default"
      data-entry-sentinel="lfg-angular-default-shell-v1"
    >
      <lfg-grid-demo-toolbar
        [getGrid]="getGrid"
        [generation]="generation"
        [stateRevision]="toolbarStateRevision()"
        [ready]="liveGrid !== null"
        [selectedRowCount]="selectedRowCount()"
        [selectedColumnCount]="selectedColumnCount()"
        [activeFilterCount]="activeFilterCount()"
        [activeSortCount]="activeSortCount()"
        [density]="density"
        [floatingFiltersEnabled]="floatingFiltersEnabled()"
        [groupedHeadersEnabled]="groupedHeadersEnabled()"
        [paginationEnabled]="paginationEnabled()"
        [themePreference]="themePreference"
        (densityChange)="setDensity($event)"
        (floatingFiltersChange)="setFloatingFilters($event)"
        (groupedHeadersChange)="setGroupedHeaders($event)"
        (paginationChange)="setPagination($event)"
        (themePreferenceChange)="setThemePreference($event)"
        (overlayChange)="setOverlay($event)"
        (reset)="resetSettings()"
      />
      <div class="grid-demo-surface" data-demo-anchor="viewport">
        @for (generation of surfaceGenerations(); track generation.id) {
          <lfg-grid-demo-surface
            [attr.data-grid-generation]="generation.id"
            [snapshot]="snapshot()"
            [columns]="displayColumns()"
            [theme]="theme()"
            [rowSelection]="rowSelection()"
            [groupedHeadersEnabled]="groupedHeadersEnabled()"
            [floatingFiltersEnabled]="floatingFiltersEnabled()"
            [paginationEnabled]="paginationEnabled()"
            (ready)="acceptReadyHandle(generation.id, $event)"
            (stateChanged)="markToolbarStateChanged()"
            (selectedRowCountChanged)="selectedRowCount.set($event)"
            (selectedColumnCountChanged)="selectedColumnCount.set($event)"
            (filterCountChanged)="activeFilterCount.set($event)"
            (sortCountChanged)="activeSortCount.set($event)"
            (openDialog)="showRowDialog($event)"
          />
        }
      </div>
      @if (rowDialog()) {
        <lfg-grid-demo-row-dialog [state]="rowDialog()!" (close)="closeRowDialog()" (save)="saveRowDialog($event)" />
      }
    </div>
  `,
})
export class GridDemoComponent implements OnChanges, OnInit, OnDestroy {
  @Input() datasetFile?: string;

  private readonly destroyRef = inject(DestroyRef);
  private readonly datasetController = createGridDatasetController();
  private readonly unsubscribeDataset: () => void;
  private started = false;
  generation = 0;
  private compactViewport = false;
  private systemPrefersDark = false;
  density: GridThemeDensity = 'standard';
  themePreference: DemoThemePreference = DEFAULT_DEMO_SETTINGS.themePreference;
  liveGrid: AngularLightFastGridHandle | null = null;

  readonly snapshot = signal<GridDatasetSnapshot>(
    this.datasetController.getSnapshot(),
  );
  readonly surfaceGenerations = signal<readonly GridSurfaceGeneration[]>([]);
  readonly groupedHeadersEnabled = signal(DEFAULT_DEMO_SETTINGS.groupedHeadersEnabled);
  readonly floatingFiltersEnabled = signal(DEFAULT_DEMO_SETTINGS.floatingFiltersEnabled);
  readonly paginationEnabled = signal(DEFAULT_DEMO_SETTINGS.paginationEnabled);
  readonly displayColumns = signal(this.resolveColumns(this.snapshot()));
  readonly rowSelection = signal(gridDemoRowSelection);
  readonly theme = signal<GridThemeOptions>({
    base: 'dark',
    density: 'standard',
  });
  readonly selectedRowCount = signal(0);
  readonly selectedColumnCount = signal(0);
  readonly activeFilterCount = signal(0);
  readonly activeSortCount = signal(0);
  readonly toolbarStateRevision = signal(0);
  readonly rowDialog = signal<RowDialogState | null>(null);
  private rowDialogGeneration = 0;
  private dialogReturnFocus: HTMLElement | null = null;
  readonly getGrid = (): AngularLightFastGridHandle | null => this.liveGrid;

  constructor() {
    this.unsubscribeDataset = this.datasetController.subscribe(() => {
      const next = this.datasetController.getSnapshot();
      this.snapshot.set(next);
      this.displayColumns.set(this.resolveColumns(next));
    });

    afterNextRender(() => {
      this.installPresentationFoundations();
    });

    this.destroyRef.onDestroy(() => {
      this.liveGrid = null;
    });
  }

  ngOnInit(): void {
    this.started = true;
    this.requestDataset();
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (this.started && changes['datasetFile']) {
      this.requestDataset();
    }
  }

  ngOnDestroy(): void {
    this.liveGrid = null;
    this.unsubscribeDataset();
    this.datasetController.destroy();
  }

  /** Replaces the keyed Grid generation even when retrying the same URL. */
  retry(): void {
    this.requestDataset();
  }

  /** Current generation handle; null until its gridReady output arrives. */
  acceptReadyHandle(
    generation: number,
    handle: AngularLightFastGridHandle,
  ): void {
    if (generation !== this.generation) return;
    this.liveGrid = handle;
    this.selectedRowCount.set(handle.getSelectedRowIds().length);
    this.selectedColumnCount.set(handle.getSelectedColumnIds().length);
    this.activeFilterCount.set(Object.keys(handle.getFilterModel()).length);
    this.activeSortCount.set(handle.getSortModel().length);
    this.toolbarStateRevision.update((value) => value + 1);
  }

  markToolbarStateChanged(): void {
    this.toolbarStateRevision.update((value) => value + 1);
  }

  setDensity(density: GridThemeDensity): void {
    this.density = density;
    writeStoredDemoDensity(density);
    this.replaceTheme(resolveDemoThemeBase(this.themePreference, this.systemPrefersDark), density);
  }

  setFloatingFilters(enabled: boolean): void {
    this.floatingFiltersEnabled.set(enabled);
  }

  setGroupedHeaders(enabled: boolean): void {
    this.groupedHeadersEnabled.set(enabled);
    this.displayColumns.set(this.resolveColumns(this.snapshot()));
  }

  setPagination(enabled: boolean): void {
    this.paginationEnabled.set(enabled);
  }

  setThemePreference(preference: DemoThemePreference): void {
    this.themePreference = preference;
    this.replaceTheme(resolveDemoThemeBase(preference, this.systemPrefersDark), this.density);
  }

  setOverlay(kind: DemoOverlayKind): void {
    const grid = this.liveGrid;
    if (!grid) return;
    if (kind === 'loading') grid.showLoadingOverlay();
    else if (kind === 'noRows') grid.showNoRowsOverlay();
    else if (kind === 'noMatchingRows') grid.showNoMatchingRowsOverlay();
    else grid.hideOverlay();
  }

  resetSettings(): void {
    this.setGroupedHeaders(DEFAULT_DEMO_SETTINGS.groupedHeadersEnabled);
    this.setFloatingFilters(DEFAULT_DEMO_SETTINGS.floatingFiltersEnabled);
    this.setPagination(DEFAULT_DEMO_SETTINGS.paginationEnabled);
    this.setThemePreference(DEFAULT_DEMO_SETTINGS.themePreference);
    this.setOverlay(null);
    this.liveGrid?.clearFilters();
    this.liveGrid?.clearSort();
    this.liveGrid?.clearQuickFilter();
  }

  showRowDialog(state: RowDialogState): void {
    this.rowDialogGeneration = this.generation;
    this.dialogReturnFocus =
      document.querySelector<HTMLButtonElement>('.lfg-action-trigger[aria-expanded="true"]') ??
      (document.activeElement instanceof HTMLElement ? document.activeElement : null);
    this.rowDialog.set(state);
  }

  closeRowDialog(): void {
    this.rowDialog.set(null);
    const target = this.dialogReturnFocus;
    this.dialogReturnFocus = null;
    queueMicrotask(() => {
      if (target?.isConnected) target.focus({ preventScroll: true });
    });
  }

  saveRowDialog(fields: RowEditFields): void {
    const state = this.rowDialog();
    const grid = this.liveGrid;
    if (!state || state.mode !== 'edit' || !grid || this.rowDialogGeneration !== this.generation) return;
    const result = grid.applyTransaction({ update: [updatedRow(state.row, fields)] });
    logEvent({ source: 'transaction', summary: `update · +${result.addCount} ~${result.updateCount} −${result.removeCount}`, payload: { action: 'update', addCount: result.addCount, updateCount: result.updateCount, removeCount: result.removeCount, skippedCount: result.skippedCount } });
    if (result.updateCount > 0) this.closeRowDialog();
  }

  private requestDataset(): void {
    this.rowDialog.set(null);
    this.dialogReturnFocus = null;
    this.liveGrid = null;
    this.selectedRowCount.set(0);
    this.selectedColumnCount.set(0);
    this.activeFilterCount.set(0);
    this.activeSortCount.set(0);
    this.generation += 1;
    this.surfaceGenerations.set([{ id: this.generation }]);
    void this.datasetController.replace(resolveGridDatasetUrl(this.datasetFile));
  }

  private resolveColumns(snapshot: GridDatasetSnapshot) {
    const grouped = resolveDemoColumns(
      snapshot.columns,
      this.groupedHeadersEnabled(),
    );
    return this.compactViewport ? unpinDemoColumnTree(grouped) : grouped;
  }

  private installPresentationFoundations(): void {
    this.density = readStoredDemoDensity() ?? 'standard';
    const compactMedia = window.matchMedia(DEMO_COMPACT_COLUMN_PIN_QUERY);
    const themeMedia = window.matchMedia('(prefers-color-scheme: dark)');

    const syncCompact = (): void => {
      const compact = compactMedia.matches;
      if (compact === this.compactViewport) return;
      this.compactViewport = compact;
      this.rowSelection.set(
        compact ? gridDemoCompactRowSelection : gridDemoRowSelection,
      );
      this.displayColumns.set(this.resolveColumns(this.snapshot()));
    };
    const syncTheme = (): void => {
      this.systemPrefersDark = themeMedia.matches;
      this.replaceTheme(
        resolveDemoThemeBase(this.themePreference, this.systemPrefersDark),
        this.density,
      );
    };

    syncCompact();
    syncTheme();
    compactMedia.addEventListener('change', syncCompact);
    themeMedia.addEventListener('change', syncTheme);
    this.destroyRef.onDestroy(() => {
      compactMedia.removeEventListener('change', syncCompact);
      themeMedia.removeEventListener('change', syncTheme);
    });
  }

  private replaceTheme(base: GridThemeBase, density: GridThemeDensity): void {
    const current = this.theme();
    if (current.base === base && current.density === density) return;
    this.theme.set({ base, density });
  }
}
