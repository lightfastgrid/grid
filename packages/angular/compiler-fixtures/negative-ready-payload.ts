import { Component } from '@angular/core';
import { LightFastGridComponent } from '@lightfastgrid/angular';

@Component({
  selector: 'negative-ready-payload',
  standalone: true,
  imports: [LightFastGridComponent],
  template: `<light-fast-grid (gridReady)="onReady($event)" />`,
})
export class NegativeReadyPayloadComponent {
  onReady(event: { required: true }): void {
    void event.required;
  }
}
