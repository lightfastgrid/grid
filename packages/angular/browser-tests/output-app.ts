import {
  Component,
  provideZoneChangeDetection,
  provideZonelessChangeDetection,
  signal,
  ViewChild,
} from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import type { AngularLightFastGridEvents } from '@lightfastgrid/angular';
import { LightFastGridComponent } from '@lightfastgrid/angular';

@Component({
  selector: 'output-app',
  standalone: true,
  imports: [LightFastGridComponent],
  template: `
    <span class="ready">{{ ready() ? 'yes' : 'no' }}</span>
    <span class="count">{{ count() }}</span>
    <button
      class="select-two"
      type="button"
      (click)="selectTwo()"
      data-testid="select-two"
    >
      select
    </button>
    <light-fast-grid
      #grid="lightFastGrid"
      [rows]="rows"
      [columns]="columns"
      [getRowId]="getRowId"
      [rowSelection]="'multiple'"
      [height]="240"
      (gridReady)="onReady()"
      (selectionChanged)="onSelection($event)"
    />
  `,
})
export class OutputApp {
  @ViewChild(LightFastGridComponent, { static: true })
  grid!: LightFastGridComponent;

  readonly ready = signal(false);
  readonly count = signal(0);
  readonly rows = [
    { id: 'r1', name: 'Alpha' },
    { id: 'r2', name: 'Beta' },
  ];
  readonly columns = [{ field: 'name', headerName: 'Name' }];
  readonly getRowId = (row: { id?: unknown }) => String(row.id);

  onReady(): void {
    this.ready.set(true);
  }

  onSelection(event: AngularLightFastGridEvents['selectionChanged']): void {
    this.count.set(event.getSelectedRowIds().length);
  }

  selectTwo(): void {
    this.grid.api.setSelectedRowIds(['r1', 'r2']);
  }
}

export async function bootOutputApp(zoneless: boolean): Promise<void> {
  await bootstrapApplication(OutputApp, {
    providers: [
      zoneless
        ? provideZonelessChangeDetection()
        : provideZoneChangeDetection(),
    ],
  });
}
