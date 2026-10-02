import {
  Component,
  provideZoneChangeDetection,
  provideZonelessChangeDetection,
  signal,
  ViewChild,
} from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import {
  type AngularCellRendererRegistry,
  type AngularCellShellOverlayRegistry,
  type AngularGridOverlaysOptions,
  type AngularHeaderRendererRegistry,
  LightFastGridCellShellOverlayDirective,
  LightFastGridComponent,
  LightFastGridHeaderActionDirective,
  LightFastGridOverlayDirective,
  LightFastGridRowActionDirective,
} from '@lightfastgrid/angular';

@Component({
  selector: 'renderer-app',
  standalone: true,
  imports: [
    LightFastGridComponent,
    LightFastGridRowActionDirective,
    LightFastGridHeaderActionDirective,
    LightFastGridOverlayDirective,
    LightFastGridCellShellOverlayDirective,
  ],
  template: `
    <ng-template lfgRowAction #rowAction="lfgRowAction" let-ctx>
      <button class="row-cmd" type="button">Row</button>
    </ng-template>
    <ng-template lfgHeaderAction #headerAction="lfgHeaderAction" let-ctx>
      <button class="header-cmd" type="button">Header</button>
    </ng-template>
    <ng-template lfgOverlay #overlay="lfgOverlay" let-ctx>
      <div class="overlay-fill overlay-grid-a">
        <button class="overlay-cmd" type="button" (click)="bumpOverlay()">
          {{ overlayCount() }}
        </button>
      </div>
      <div class="overlay-grid-b"></div>
    </ng-template>
    <ng-template lfgCellShellOverlay #shell="lfgCellShellOverlay" let-ctx>
      <div class="shell-overlay">
        <span class="shell-value">{{ ctx.formattedValue }}</span>
        <button class="shell-cmd" type="button" (click)="ctx.close()">Close</button>
      </div>
    </ng-template>
    <button class="show-overlay" type="button" (click)="loading.set(true)">
      Show overlay
    </button>
    <button class="hide-overlay" type="button" (click)="loading.set(false)">
      Hide overlay
    </button>
    <light-fast-grid
      [rows]="rows"
      [columns]="columns"
      [getRowId]="getRowId"
      [loading]="loading()"
      [overlays]="overlays"
      [cellRenderers]="cellRenderers"
      [headerRenderers]="headerRenderers"
      [cellShellOverlays]="cellShellOverlays"
      [suppressRowVirtualization]="true"
      [suppressColumnVirtualization]="true"
      [height]="240"
      (gridReady)="onReady()"
    />
  `,
})
export class RendererApp {
  @ViewChild('rowAction', { static: true })
  rowAction!: LightFastGridRowActionDirective;
  @ViewChild('headerAction', { static: true })
  headerAction!: LightFastGridHeaderActionDirective;
  @ViewChild('overlay', { static: true })
  overlay!: LightFastGridOverlayDirective;
  @ViewChild('shell', { static: true })
  shell!: LightFastGridCellShellOverlayDirective;

  readonly rows = [{ id: 'r1', name: 'Alpha' }];
  readonly columns = [
    {
      field: 'name',
      headerName: 'Name',
      headerActions: [{ id: 'inspect', rendererKey: 'inspect' }],
      cellShell: {
        kind: 'button' as const,
        overlay: { key: 'details' },
      },
    },
    {
      field: 'actions',
      cellKind: 'actions' as const,
      actionsKey: 'row',
      actionTrigger: { icon: '⋯' },
    },
  ];
  readonly getRowId = (row: { id?: unknown }) => String(row.id);
  readonly loading = signal(false);
  readonly overlayCount = signal(0);

  readonly cellRenderers: AngularCellRendererRegistry = {
    row: {
      kind: 'actions',
      mode: 'custom',
      render: () => ({ template: this.rowAction.template }),
    },
  };

  readonly headerRenderers: AngularHeaderRendererRegistry = {
    inspect: {
      kind: 'header-action',
      mode: 'custom',
      render: () => ({ template: this.headerAction.template }),
    },
  };

  readonly overlays: AngularGridOverlaysOptions = {
    loading: {
      className: 'overlay-layout-host',
      render: () => ({ template: this.overlay.template }),
    },
  };

  readonly cellShellOverlays: AngularCellShellOverlayRegistry = {
    details: {
      kind: 'cell-shell-overlay',
      render: () => ({ template: this.shell.template }),
    },
  };

  bumpOverlay(): void {
    this.overlayCount.update((value) => value + 1);
  }

  onReady(): void {
    Object.assign(globalThis, { __lfgGridReady: true });
  }
}

export async function bootRendererApp(zoneless: boolean): Promise<void> {
  await bootstrapApplication(RendererApp, {
    providers: [
      zoneless
        ? provideZonelessChangeDetection()
        : provideZoneChangeDetection(),
    ],
  });
}
