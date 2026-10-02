import { Component, signal } from '@angular/core';
import { LightFastGridComponent } from '@lightfastgrid/angular';

@Component({
  selector: 'hydration-parent',
  standalone: true,
  imports: [LightFastGridComponent],
  template: `
    <h1 id="hydration-title">packed-hydration-parent</h1>
    <button id="parent-increment" type="button" (click)="increment()">
      {{ clicks() }}
    </button>
    <light-fast-grid
      [rows]="rows"
      [columns]="columns"
      [height]="180"
      (gridReady)="onGridReady()"
    />
  `,
})
export class HydrationParent {
  readonly clicks = signal(0);
  readonly rows = [{ id: '1', value: 'hydrated' }];
  readonly columns = [{ field: 'value' }];

  increment(): void {
    this.clicks.update((value) => value + 1);
  }

  onGridReady(): void {
    globalThis.__lfgHydrationGridReady =
      (globalThis.__lfgHydrationGridReady ?? 0) + 1;
  }
}

declare global {
  var __lfgHydrationGridReady: number | undefined;
}
