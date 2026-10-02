import { Component } from '@angular/core';
import { LightFastGridComponent } from '@lightfastgrid/angular';

@Component({
  selector: 'negative-invalid-rows',
  standalone: true,
  imports: [LightFastGridComponent],
  template: `<light-fast-grid [rows]="badRows" />`,
})
export class NegativeInvalidRowsComponent {
  readonly badRows = 42;
}
