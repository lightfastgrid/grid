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
import type { VNodeChild } from 'vue';

export type VueRenderResult =
  | VNodeChild
  | {
      node: VNodeChild;
      cleanup?: () => void;
    };

export type VueRowActionRenderContext = Omit<RowActionRenderContext, 'host'>;
export type VueHeaderActionRenderContext = Omit<
  HeaderActionRenderContext,
  'host'
>;
export type VueOverlayRenderContext = Omit<GridOverlayRenderContext, 'host'>;
export type VueCellShellOverlayRenderContext = Omit<
  CellShellOverlayRenderContext,
  'host'
>;

export type VueCellRendererRegistry = Record<
  string,
  | ActionMenuCellRenderer
  | {
      kind: 'actions';
      mode: 'custom';
      render(ctx: VueRowActionRenderContext): VueRenderResult;
    }
>;

export type VueHeaderRendererRegistry = Record<
  string,
  {
    kind: 'header-action';
    mode: 'custom';
    render(ctx: VueHeaderActionRenderContext): VueRenderResult;
  }
>;

export type VueCellShellOverlayRenderer = {
  kind: 'cell-shell-overlay';
  render(ctx: VueCellShellOverlayRenderContext): VueRenderResult;
};

export type VueCellShellOverlayRegistry = Record<
  string,
  VueCellShellOverlayRenderer
>;

export interface VueOverlayOptions {
  text?: string;
  className?: string;
  render?: (ctx: VueOverlayRenderContext) => VueRenderResult;
}

export interface VueGridOverlaysOptions {
  loading?: VueOverlayOptions;
  noRows?: VueOverlayOptions;
  noMatchingRows?: VueOverlayOptions;
}

export type VueLightFastGridHandle = Omit<GridApi, 'setOverlays'> & {
  setOverlays(overlays?: VueGridOverlaysOptions): void;
};

export type VueLightFastGridProps = Omit<
  GridOptions,
  'cellRenderers' | 'headerRenderers' | 'overlays' | 'cellShellOverlays'
> &
  GridHooks & {
    height?: number | string;
    immutableRows?: boolean;
    cellRenderers?: VueCellRendererRegistry;
    headerRenderers?: VueHeaderRendererRegistry;
    overlays?: VueGridOverlaysOptions;
    cellShellOverlays?: VueCellShellOverlayRegistry;
  };

export type VueLightFastGridEvents = {
  [K in keyof GridEventCallbacks as K extends `on${infer S}`
    ? Uncapitalize<S>
    : never]-?: Parameters<NonNullable<GridEventCallbacks[K]>>;
};
