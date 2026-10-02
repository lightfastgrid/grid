import { ChangeDetectionStrategy, Component } from '@angular/core';

import { GridDemoComponent } from '../grid-demo/grid-demo.component.ts';

@Component({
  selector: 'lfg-playground-root',
  standalone: true,
  imports: [GridDemoComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<lfg-grid-demo />`,
})
export class DefaultShellComponent {}
