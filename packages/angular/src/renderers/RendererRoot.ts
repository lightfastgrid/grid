import {
  ChangeDetectionStrategy,
  Component,
  type TemplateRef,
  ViewChild,
  ViewContainerRef,
} from '@angular/core';

import type { AngularTemplateContext } from '../types';

@Component({
  selector: 'lfg-renderer-root',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Default,
  template: '<ng-container #host></ng-container>',
  styles: `
    :host {
      display: contents;
    }
  `,
})
export class RendererRoot {
  @ViewChild('host', { read: ViewContainerRef, static: true })
  viewport!: ViewContainerRef;

  render(
    template: TemplateRef<AngularTemplateContext<unknown>>,
    context: AngularTemplateContext<unknown>,
  ): void {
    this.viewport.clear();
    this.viewport.createEmbeddedView(template, context);
  }

  clear(): void {
    this.viewport.clear();
  }
}
