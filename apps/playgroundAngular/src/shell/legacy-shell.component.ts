import { ChangeDetectionStrategy, Component } from '@angular/core';

@Component({
  selector: 'lfg-playground-root',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <main
      class="playground-stage-one-shell"
      data-playground-entry="legacy"
      data-entry-sentinel="lfg-angular-legacy-shell-v1"
    >
      <h1>LightFastGrid Angular playground</h1>
      <p>Legacy entry scaffold</p>
    </main>
  `,
})
export class LegacyShellComponent {}
