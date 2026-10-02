import type { TemplateRef } from '@angular/core';
import type {
  ActionMenuCellRenderer,
  CellShellOverlayRenderContext,
  GridApi,
  GridEventCallbacks,
  GridHooks,
  GridOptions,
  GridOverlayRenderContext,
  HeaderActionRenderContext,
  RowActionRenderContext,
} from '@lightfastgrid/core';

export type AngularLightFastGridHandle = Omit<GridApi, 'setOverlays'> & {
  setOverlays(overlays?: AngularGridOverlaysOptions): void;
};

export type AngularLightFastGridInputs = Omit<
  GridOptions,
  'cellRenderers' | 'headerRenderers' | 'cellShellOverlays' | 'overlays'
> &
  GridHooks & {
    height?: number | string;
    immutableRows?: boolean;
    cellRenderers?: AngularCellRendererRegistry;
    headerRenderers?: AngularHeaderRendererRegistry;
    cellShellOverlays?: AngularCellShellOverlayRegistry;
    overlays?: AngularGridOverlaysOptions;
  };

type AngularEventParameters = {
  [K in keyof GridEventCallbacks as K extends `on${infer S}`
    ? Uncapitalize<S>
    : never]-?: Parameters<NonNullable<GridEventCallbacks[K]>>;
};

export type AngularLightFastGridEvents = {
  [K in keyof AngularEventParameters]: AngularEventParameters[K] extends []
    ? undefined
    : AngularEventParameters[K] extends [infer Payload, ...unknown[]]
      ? Payload
      : never;
};

export type AngularRowActionRenderContext = Omit<RowActionRenderContext, 'host'>;
export type AngularHeaderActionRenderContext = Omit<
  HeaderActionRenderContext,
  'host'
>;
export type AngularOverlayRenderContext = Omit<GridOverlayRenderContext, 'host'>;
export type AngularCellShellOverlayRenderContext = Omit<
  CellShellOverlayRenderContext,
  'host'
>;

export interface AngularTemplateContext<C> {
  $implicit: C;
}

export type AngularRenderResult<C> = {
  template: TemplateRef<AngularTemplateContext<C>>;
  cleanup?: () => void;
} | null;

export type AngularCellRendererRegistry = Record<
  string,
  | ActionMenuCellRenderer
  | {
      kind: 'actions';
      mode: 'custom';
      render(
        ctx: AngularRowActionRenderContext,
      ): AngularRenderResult<AngularRowActionRenderContext>;
    }
>;

export type AngularHeaderRendererRegistry = Record<
  string,
  {
    kind: 'header-action';
    mode: 'custom';
    render(
      ctx: AngularHeaderActionRenderContext,
    ): AngularRenderResult<AngularHeaderActionRenderContext>;
  }
>;

export interface AngularCellShellOverlayRenderer {
  kind: 'cell-shell-overlay';
  render(
    ctx: AngularCellShellOverlayRenderContext,
  ): AngularRenderResult<AngularCellShellOverlayRenderContext>;
}

export type AngularCellShellOverlayRegistry = Record<
  string,
  AngularCellShellOverlayRenderer
>;

export interface AngularOverlayOptions {
  text?: string;
  className?: string;
  render?: (
    ctx: AngularOverlayRenderContext,
  ) => AngularRenderResult<AngularOverlayRenderContext>;
}

export interface AngularGridOverlaysOptions {
  loading?: AngularOverlayOptions;
  noRows?: AngularOverlayOptions;
  noMatchingRows?: AngularOverlayOptions;
}

export const ANGULAR_GRID_NOT_READY = 'LFG_ANGULAR_GRID_NOT_READY' as const;
