import { Component } from '@angular/core';
import { LightFastGridComponent } from '@lightfastgrid/angular';

@Component({
  selector: 'negative-wrong-output',
  standalone: true,
  imports: [LightFastGridComponent],
  template: `<light-fast-grid (selectionChanged)="onSelection($event)" />`,
})
export class NegativeWrongOutputComponent {
  onSelection(event: string): void {
    void event;
  }
}
