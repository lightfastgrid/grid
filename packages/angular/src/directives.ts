import { Directive, inject, TemplateRef } from '@angular/core';

import type {
  AngularCellShellOverlayRenderContext,
  AngularHeaderActionRenderContext,
  AngularOverlayRenderContext,
  AngularRowActionRenderContext,
  AngularTemplateContext,
} from './types';

@Directive({
  selector: 'ng-template[lfgRowAction]',
  exportAs: 'lfgRowAction',
  standalone: true,
})
export class LightFastGridRowActionDirective {
  readonly template =
    inject<TemplateRef<AngularTemplateContext<AngularRowActionRenderContext>>>(
      TemplateRef,
    );

  static ngTemplateContextGuard(
    _directive: LightFastGridRowActionDirective,
    _context: unknown,
  ): _context is AngularTemplateContext<AngularRowActionRenderContext> {
    return true;
  }
}

@Directive({
  selector: 'ng-template[lfgHeaderAction]',
  exportAs: 'lfgHeaderAction',
  standalone: true,
})
export class LightFastGridHeaderActionDirective {
  readonly template =
    inject<
      TemplateRef<AngularTemplateContext<AngularHeaderActionRenderContext>>
    >(TemplateRef);

  static ngTemplateContextGuard(
    _directive: LightFastGridHeaderActionDirective,
    _context: unknown,
  ): _context is AngularTemplateContext<AngularHeaderActionRenderContext> {
    return true;
  }
}

@Directive({
  selector: 'ng-template[lfgOverlay]',
  exportAs: 'lfgOverlay',
  standalone: true,
})
export class LightFastGridOverlayDirective {
  readonly template =
    inject<TemplateRef<AngularTemplateContext<AngularOverlayRenderContext>>>(
      TemplateRef,
    );

  static ngTemplateContextGuard(
    _directive: LightFastGridOverlayDirective,
    _context: unknown,
  ): _context is AngularTemplateContext<AngularOverlayRenderContext> {
    return true;
  }
}

@Directive({
  selector: 'ng-template[lfgCellShellOverlay]',
  exportAs: 'lfgCellShellOverlay',
  standalone: true,
})
export class LightFastGridCellShellOverlayDirective {
  readonly template =
    inject<
      TemplateRef<AngularTemplateContext<AngularCellShellOverlayRenderContext>>
    >(TemplateRef);

  static ngTemplateContextGuard(
    _directive: LightFastGridCellShellOverlayDirective,
    _context: unknown,
  ): _context is AngularTemplateContext<AngularCellShellOverlayRenderContext> {
    return true;
  }
}
