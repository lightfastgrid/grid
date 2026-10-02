import { Component } from '@angular/core';
import { LightFastGridRowActionDirective } from '@lightfastgrid/angular';

@Component({
  selector: 'negative-invalid-context',
  standalone: true,
  imports: [LightFastGridRowActionDirective],
  template: `
    <ng-template lfgRowAction let-ctx>
      {{ ctx.host.tagName }}
      {{ ctx.notAField }}
    </ng-template>
  `,
})
export class NegativeInvalidContextComponent {}
