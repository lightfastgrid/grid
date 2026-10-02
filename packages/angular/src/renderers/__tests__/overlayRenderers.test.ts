// @vitest-environment jsdom

import '@angular/compiler';

import type { ApplicationRef } from '@angular/core';
import {
  ChangeDetectorRef,
  Component,
  ErrorHandler,
  inject,
  InjectionToken,
  provideZonelessChangeDetection,
  ViewChild,
} from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { Grid } from '@lightfastgrid/core';
import { afterEach, describe, expect, it, vi } from 'vitest';

import {
  BASE_GRID_INPUTS,
  flushGridMount,
  flushInputCommit,
  mountTestGrid,
} from '../../__tests__/mountTestGrid';
import {
  LightFastGridCellShellOverlayDirective,
  LightFastGridHeaderActionDirective,
  LightFastGridOverlayDirective,
  LightFastGridRowActionDirective,
} from '../../directives';
import { LightFastGridComponent } from '../../LightFastGridComponent';
import type {
  AngularCellRendererRegistry,
  AngularCellShellOverlayRegistry,
  AngularGridOverlaysOptions,
  AngularHeaderRendererRegistry,
  AngularLightFastGridHandle,
  AngularLightFastGridInputs,
  AngularOverlayRenderContext,
} from '../../types';

vi.mock('@lightfastgrid/core', async () => import('../../../../core/src/index'));

const OVERLAY_THEME = new InjectionToken<string>('overlay-theme');

const ACTION_COLUMN = {
  field: 'actions',
  cellKind: 'actions' as const,
  actionsKey: 'row',
  actionTrigger: { icon: '⋯' },
};

const SHELL_COLUMN = {
  field: 'name',
  headerName: 'Name',
  headerActions: [{ id: 'inspect', rendererKey: 'inspect' }],
  cellShell: {
    kind: 'button' as const,
    overlay: { key: 'details' },
  },
};

function overlayGridInputs(
  patch: Partial<AngularLightFastGridInputs> = {},
): AngularLightFastGridInputs {
  return {
    ...BASE_GRID_INPUTS,
    suppressRowVirtualization: true,
    suppressColumnVirtualization: true,
    loading: true,
    height: 400,
    ...patch,
  };
}

function overlayHost(root: HTMLElement): HTMLElement {
  const host = root.querySelector('.lfg-overlay') as HTMLElement | null;
  if (host === null) {
    throw new Error('Missing overlay host');
  }
  return host;
}

@Component({
  selector: 'overlay-counter',
  standalone: true,
  template: `
    <button class="overlay-counter" type="button" (click)="bump()">
      {{ count }}
    </button>
  `,
})
class OverlayCounter {
  count = 0;

  bump(): void {
    this.count += 1;
  }
}

@Component({
  selector: 'overlay-theme-child',
  standalone: true,
  template: `<span class="overlay-theme">{{ theme }}</span>`,
})
class OverlayThemeChild {
  readonly theme = inject(OVERLAY_THEME, { optional: true }) ?? 'missing';
}

let pendingOverlayMount: {
  inputs: AngularLightFastGridInputs;
  onError?: (error: unknown) => void;
} | null = null;

@Component({
  selector: 'overlay-grid-host',
  standalone: true,
  imports: [LightFastGridComponent, LightFastGridOverlayDirective, OverlayThemeChild, OverlayCounter],
  providers: [{ provide: OVERLAY_THEME, useValue: 'from-host' }],
  template: `
    <ng-template lfgOverlay #overlay="lfgOverlay" let-ctx>
      <div [class]="'ng-' + ctx.kind">
        <span class="overlay-label">{{ overlayLabels[ctx.kind] }}</span>
        <overlay-counter />
        <overlay-theme-child />
      </div>
    </ng-template>
    <light-fast-grid
      [rows]="inputs.rows"
      [columns]="inputs.columns"
      [getRowId]="inputs.getRowId"
      [loading]="inputs.loading"
      [overlays]="overlays"
      [theme]="inputs.theme"
      [suppressRowVirtualization]="true"
      [suppressColumnVirtualization]="true"
      [height]="400"
    />
  `,
})
class OverlayGridHost {
  @ViewChild(LightFastGridComponent)
  grid?: LightFastGridComponent;
  @ViewChild('overlay', { static: true })
  overlay!: LightFastGridOverlayDirective;

  readonly cdr = inject(ChangeDetectorRef);
  readonly inputs: AngularLightFastGridInputs;
  overlays: AngularGridOverlaysOptions | undefined;
  overlayLabels: Record<AngularOverlayRenderContext['kind'], string> = {
    loading: 'Busy',
    noRows: 'None',
    noMatchingRows: 'No match',
  };
  closeCleanup = vi.fn();
  seen: AngularOverlayRenderContext[] = [];

  constructor() {
    const pending = pendingOverlayMount;
    if (pending === null) {
      throw new Error('overlay grid host was created without mount configuration');
    }
    this.inputs = pending.inputs;
    this.overlays = pending.inputs.overlays ?? this.buildOverlays(this.closeCleanup);
  }

  buildOverlays(
    cleanup: () => void,
    render?: (
      ctx: AngularOverlayRenderContext,
    ) => { template: LightFastGridOverlayDirective['template']; cleanup?: () => void } | null,
  ): AngularGridOverlaysOptions {
    const make = (): AngularGridOverlaysOptions['loading'] => ({
      render: (ctx) => {
        this.seen.push(ctx);
        if (render !== undefined) {
          return render(ctx);
        }
        return {
          template: this.overlay.template,
          cleanup,
        };
      },
    });
    return {
      loading: make(),
      noRows: make(),
      noMatchingRows: make(),
    };
  }
}

interface MountedOverlayGrid {
  readonly appRef: ApplicationRef;
  readonly root: HTMLElement;
  readonly host: OverlayGridHost;
  readonly handle: AngularLightFastGridHandle;
  update(patch: Partial<AngularLightFastGridInputs> & {
    overlays?: AngularGridOverlaysOptions | undefined;
  }): Promise<void>;
  unmount(): void;
}

async function mountOverlayGrid(
  inputs: AngularLightFastGridInputs = overlayGridInputs(),
  options: { onError?: (error: unknown) => void } = {},
): Promise<MountedOverlayGrid> {
  const root = document.createElement('div');
  Object.assign(root.style, { width: '600px', height: '400px' });
  document.body.appendChild(root);
  const hostElement = document.createElement('overlay-grid-host');
  root.appendChild(hostElement);
  pendingOverlayMount = { inputs, onError: options.onError };
  const providers = [
    provideZonelessChangeDetection(),
    ...(options.onError === undefined
      ? []
      : [
          {
            provide: ErrorHandler,
            useValue: {
              handleError(error: unknown) {
                options.onError?.(error);
              },
            },
          },
        ]),
  ];
  const appRef = await bootstrapApplication(OverlayGridHost, { providers });
  await flushGridMount();
  const host = appRef.components[0]!.instance as OverlayGridHost;
  return {
    appRef,
    root: document.querySelector('light-fast-grid') as HTMLElement,
    host,
    handle: host.grid!.api,
    async update(patch) {
      Object.assign(host.inputs, patch);
      if ('overlays' in patch) {
        host.overlays = patch.overlays;
      }
      host.cdr.detectChanges();
      await flushInputCommit();
      await flushGridMount();
    },
    unmount() {
      appRef.destroy();
      root.remove();
      pendingOverlayMount = null;
    },
  };
}

let pendingFourSurfaceMount: {
  inputs: AngularLightFastGridInputs;
  onError?: (error: unknown) => void;
} | null = null;

@Component({
  selector: 'four-surface-host',
  standalone: true,
  imports: [
    LightFastGridComponent,
    LightFastGridOverlayDirective,
    LightFastGridCellShellOverlayDirective,
    LightFastGridRowActionDirective,
    LightFastGridHeaderActionDirective,
  ],
  template: `
    <ng-template lfgOverlay #overlay="lfgOverlay" let-ctx>
      <div class="four-overlay">{{ ctx.kind }}</div>
    </ng-template>
    <ng-template lfgCellShellOverlay #shell="lfgCellShellOverlay" let-ctx>
      <div class="four-shell">{{ ctx.formattedValue }}</div>
    </ng-template>
    <ng-template lfgRowAction #rowAction="lfgRowAction" let-ctx>
      <button class="four-row" type="button">{{ ctx.rowId }}</button>
    </ng-template>
    <ng-template lfgHeaderAction #headerAction="lfgHeaderAction" let-ctx>
      <button class="four-header" type="button">{{ ctx.field }}</button>
    </ng-template>
    <light-fast-grid
      [rows]="inputs.rows"
      [columns]="inputs.columns"
      [getRowId]="inputs.getRowId"
      [loading]="inputs.loading"
      [overlays]="overlays"
      [cellShellOverlays]="cellShellOverlays"
      [cellRenderers]="cellRenderers"
      [headerRenderers]="headerRenderers"
      [suppressRowVirtualization]="true"
      [suppressColumnVirtualization]="true"
      [height]="400"
    />
  `,
})
class FourSurfaceHost {
  @ViewChild(LightFastGridComponent)
  grid?: LightFastGridComponent;
  @ViewChild('overlay', { static: true })
  overlay!: LightFastGridOverlayDirective;
  @ViewChild('shell', { static: true })
  shell!: LightFastGridCellShellOverlayDirective;
  @ViewChild('rowAction', { static: true })
  rowAction!: LightFastGridRowActionDirective;
  @ViewChild('headerAction', { static: true })
  headerAction!: LightFastGridHeaderActionDirective;

  readonly cdr = inject(ChangeDetectorRef);
  readonly inputs: AngularLightFastGridInputs;
  overlays: AngularGridOverlaysOptions;
  cellShellOverlays: AngularCellShellOverlayRegistry;
  cellRenderers: AngularCellRendererRegistry;
  headerRenderers: AngularHeaderRendererRegistry;
  overlayCleanup = vi.fn();
  shellCleanup = vi.fn();
  rowCleanup = vi.fn();
  headerCleanup = vi.fn();

  constructor() {
    const pending = pendingFourSurfaceMount;
    if (pending === null) {
      throw new Error('four-surface host was created without mount configuration');
    }
    this.inputs = pending.inputs;
    this.overlays = {
      loading: {
        render: () => ({
          template: this.overlay.template,
          cleanup: this.overlayCleanup,
        }),
      },
    };
    this.cellShellOverlays = {
      details: {
        kind: 'cell-shell-overlay',
        render: () => ({
          template: this.shell.template,
          cleanup: this.shellCleanup,
        }),
      },
    };
    this.cellRenderers = {
      row: {
        kind: 'actions',
        mode: 'custom',
        render: () => ({
          template: this.rowAction.template,
          cleanup: this.rowCleanup,
        }),
      },
    };
    this.headerRenderers = {
      inspect: {
        kind: 'header-action',
        mode: 'custom',
        render: () => ({
          template: this.headerAction.template,
          cleanup: this.headerCleanup,
        }),
      },
    };
  }
}

async function mountFourSurfaceGrid(
  options: { onError?: (error: unknown) => void } = {},
): Promise<{
  appRef: ApplicationRef;
  root: HTMLElement;
  host: FourSurfaceHost;
  handle: AngularLightFastGridHandle;
  update(patch: Partial<AngularLightFastGridInputs>): Promise<void>;
  unmount(): void;
}> {
  const root = document.createElement('div');
  Object.assign(root.style, { width: '600px', height: '400px' });
  document.body.appendChild(root);
  const hostElement = document.createElement('four-surface-host');
  root.appendChild(hostElement);
  pendingFourSurfaceMount = {
    inputs: overlayGridInputs({
      loading: false,
      columns: [SHELL_COLUMN, ACTION_COLUMN],
    }),
    onError: options.onError,
  };
  const providers = [
    provideZonelessChangeDetection(),
    ...(options.onError === undefined
      ? []
      : [
          {
            provide: ErrorHandler,
            useValue: {
              handleError(error: unknown) {
                options.onError?.(error);
              },
            },
          },
        ]),
  ];
  const appRef = await bootstrapApplication(FourSurfaceHost, { providers });
  await flushGridMount();
  const host = appRef.components[0]!.instance as FourSurfaceHost;
  return {
    appRef,
    root: document.querySelector('light-fast-grid') as HTMLElement,
    host,
    handle: host.grid!.api,
    async update(patch) {
      Object.assign(host.inputs, patch);
      host.cdr.detectChanges();
      await flushInputCommit();
      await flushGridMount();
    },
    unmount() {
      appRef.destroy();
      root.remove();
      pendingFourSurfaceMount = null;
    },
  };
}

afterEach(() => {
  vi.restoreAllMocks();
  document.body.replaceChildren();
  pendingOverlayMount = null;
  pendingFourSurfaceMount = null;
});

describe('Angular grid overlay renderers', () => {
  it('mounts and unmounts Angular overlay content once across loading, noRows, and noMatchingRows', async () => {
    const mounted = await mountOverlayGrid();
    expect(overlayHost(mounted.root).getAttribute('data-overlay-kind')).toBe(
      'loading',
    );
    expect(mounted.root.querySelector('.ng-loading .overlay-label')?.textContent).toBe(
      'Busy',
    );

    mounted.handle.setLoading(false);
    await mounted.update({ loading: false, rows: [] });
    expect(overlayHost(mounted.root).getAttribute('data-overlay-kind')).toBe(
      'noRows',
    );
    expect(mounted.root.querySelector('.ng-noRows .overlay-label')?.textContent).toBe(
      'None',
    );
    expect(mounted.host.closeCleanup).toHaveBeenCalledOnce();
    expect(mounted.root.querySelector('.ng-loading')).toBeNull();

    mounted.handle.showNoMatchingRowsOverlay();
    await flushGridMount();
    expect(overlayHost(mounted.root).getAttribute('data-overlay-kind')).toBe(
      'noMatchingRows',
    );
    expect(
      mounted.root.querySelector('.ng-noMatchingRows .overlay-label')?.textContent,
    ).toBe('No match');
    expect(mounted.host.closeCleanup).toHaveBeenCalledTimes(2);

    mounted.handle.hideOverlay();
    await mounted.update({ loading: false, rows: BASE_GRID_INPUTS.rows });
    expect(mounted.root.querySelector('.ng-noMatchingRows')).toBeNull();
    expect(mounted.host.closeCleanup).toHaveBeenCalledTimes(3);
    mounted.unmount();
    expect(mounted.host.closeCleanup).toHaveBeenCalledTimes(3);
  });

  it('preserves text-only options, className, and loading-over-empty precedence', async () => {
    const mounted = await mountTestGrid(
      overlayGridInputs({
        rows: [],
        overlays: {
          loading: { text: 'Please wait', className: 'busy-overlay' },
          noRows: { text: 'Nothing here' },
        },
      }),
    );
    const host = overlayHost(mounted.root);
    expect(host.getAttribute('data-overlay-kind')).toBe('loading');
    expect(host.textContent).toBe('Please wait');
    expect(host.classList.contains('busy-overlay')).toBe(true);
    expect(host.closest('.lfg-viewport')).toBeNull();

    await mounted.update({ loading: false });
    await flushGridMount();
    expect(overlayHost(mounted.root).getAttribute('data-overlay-kind')).toBe(
      'noRows',
    );
    expect(overlayHost(mounted.root).textContent).toBe('Nothing here');
    expect(overlayHost(mounted.root).classList.contains('busy-overlay')).toBe(
      false,
    );
    mounted.unmount();
  });

  it('replaces custom with text, text with custom, restores defaults, and accepts null results', async () => {
    const mounted = await mountOverlayGrid();
    expect(mounted.root.querySelector('.ng-loading .overlay-label')?.textContent).toBe(
      'Busy',
    );

    await mounted.update({
      overlays: { loading: { text: 'Just text' } },
    });
    expect(mounted.root.querySelector('.ng-loading')).toBeNull();
    expect(overlayHost(mounted.root).textContent).toBe('Just text');

    await mounted.update({
      overlays: mounted.host.buildOverlays(mounted.host.closeCleanup),
    });
    expect(mounted.root.querySelector('.ng-loading .overlay-label')?.textContent).toBe(
      'Busy',
    );

    await mounted.update({ overlays: undefined });
    expect(mounted.root.querySelector('.ng-loading')).toBeNull();
    expect(overlayHost(mounted.root).textContent).toBe('Loading...');

    await mounted.update({
      overlays: {
        loading: {
          render: () => null,
        },
      },
    });
    expect(overlayHost(mounted.root).getAttribute('data-overlay-kind')).toBe(
      'loading',
    );
    expect(mounted.root.querySelector('.ng-loading')).toBeNull();
    mounted.unmount();
  });

  it('applies imperative setOverlays without unchanged inputs undoing it, then reuses the host', async () => {
    const first: AngularGridOverlaysOptions = { loading: { text: 'From prop' } };
    const mounted = await mountTestGrid(
      overlayGridInputs({
        overlays: first,
      }),
    );
    const host = overlayHost(mounted.root);
    expect(host.textContent).toBe('From prop');

    mounted.handle.setOverlays({
      loading: { text: 'From handle' },
    });
    await flushGridMount();
    expect(overlayHost(mounted.root).textContent).toBe('From handle');

    await mounted.update({ theme: 'dark' });
    await flushGridMount();
    expect(overlayHost(mounted.root).textContent).toBe('From handle');
    expect(overlayHost(mounted.root)).toBe(host);

    mounted.handle.hideOverlay();
    mounted.handle.setLoading(true);
    await flushGridMount();
    expect(overlayHost(mounted.root)).toBe(host);
    expect(overlayHost(mounted.root).textContent).toBe('From handle');

    await mounted.update({
      overlays: { loading: { text: 'Prop again' } },
    });
    await flushGridMount();
    expect(overlayHost(mounted.root).textContent).toBe('Prop again');
    mounted.unmount();
  });

  it('preserves declaration injector context and updates overlay content from template events', async () => {
    const mounted = await mountOverlayGrid();
    expect(mounted.root.querySelector('.overlay-theme')?.textContent).toBe(
      'from-host',
    );
    const counter = mounted.root.querySelector(
      '.overlay-counter',
    ) as HTMLButtonElement;
    expect(counter.textContent.trim()).toBe('0');
    counter.click();
    await Promise.resolve();
    await new Promise<void>((resolve) => {
      setTimeout(resolve, 0);
    });
    expect(
      (mounted.root.querySelector('.overlay-counter')?.textContent ?? '').trim(),
    ).toBe('1');

    let sawNodeDuringUserCleanup = false;
    mounted.host.closeCleanup.mockImplementation(() => {
      sawNodeDuringUserCleanup =
        overlayHost(mounted.root).querySelector('.overlay-counter') !== null;
    });
    const host = overlayHost(mounted.root);
    mounted.handle.setLoading(false);
    await flushGridMount();
    expect(sawNodeDuringUserCleanup).toBe(true);
    expect(mounted.root.querySelector('.overlay-counter')).toBeNull();
    mounted.handle.setLoading(true);
    await flushGridMount();
    expect(overlayHost(mounted.root)).toBe(host);
    expect(
      (mounted.root.querySelector('.overlay-counter')?.textContent ?? '').trim(),
    ).toBe('0');
    mounted.unmount();
  });

  it('forwards overlay context without host and drains leases when destroy throws', async () => {
    let destroyError: unknown;
    const mounted = await mountOverlayGrid(overlayGridInputs(), {
      onError(error) {
        destroyError = error;
      },
    });
    expect(mounted.host.seen).toHaveLength(1);
    expect(mounted.host.seen[0]).not.toHaveProperty('host');
    expect(mounted.host.seen[0]?.kind).toBe('loading');
    expect(mounted.host.seen[0]?.grid).not.toBeNull();

    vi.spyOn(Grid.prototype, 'destroy').mockImplementation(() => {
      throw new Error('destroy failed');
    });
    try {
      mounted.unmount();
    } catch (error) {
      destroyError ??= error;
    }
    expect(document.querySelector('.ng-loading')).toBeNull();
    expect(mounted.host.closeCleanup).toHaveBeenCalledOnce();
    expect(destroyError).toEqual(
      expect.objectContaining({ message: 'destroy failed' }),
    );
  });

  it('keeps overlay cleanup errors observable, including undefined, while Angular unmount still completes', async () => {
    const boom = new Error('overlay cleanup boom');
    let unmountError: unknown = 'unset';
    const cleanupMounted = await mountOverlayGrid(overlayGridInputs(), {
      onError(error) {
        unmountError = error;
      },
    });
    cleanupMounted.host.closeCleanup.mockImplementation(() => {
      throw boom;
    });
    try {
      cleanupMounted.unmount();
    } catch (error) {
      if (unmountError === 'unset') {
        unmountError = error;
      }
    }
    expect(document.querySelector('.ng-loading')).toBeNull();
    expect(cleanupMounted.host.closeCleanup).toHaveBeenCalledOnce();
    expect(unmountError).toBe(boom);

    const undefinedCleanup = vi.fn(() => {
      throw undefined;
    });
    let undefinedError: unknown = 'unset';
    const undefinedMounted = await mountOverlayGrid(overlayGridInputs(), {
      onError(error) {
        undefinedError = error;
      },
    });
    undefinedMounted.host.closeCleanup.mockImplementation(undefinedCleanup);
    try {
      undefinedMounted.unmount();
    } catch (error) {
      if (undefinedError === 'unset') {
        undefinedError = error;
      }
    }
    expect(document.querySelector('.ng-loading')).toBeNull();
    expect(undefinedCleanup).toHaveBeenCalledOnce();
    expect(undefinedError).toBeUndefined();
  });

  it('mounts and releases all four renderer surfaces through one lease owner', async () => {
    const mounted = await mountFourSurfaceGrid();
    await mounted.update({ loading: true });
    expect(mounted.root.querySelector('.four-overlay')?.textContent).toBe('loading');
    await mounted.update({ loading: false });
    expect(mounted.root.querySelector('.four-overlay')).toBeNull();
    expect(mounted.host.overlayCleanup).toHaveBeenCalledOnce();

    const rowTrigger = mounted.root.querySelector(
      '.lfg-action-trigger',
    ) as HTMLButtonElement;
    rowTrigger.click();
    expect(mounted.root.querySelector('.four-row')?.textContent).toBe('r1');
    rowTrigger.click();
    expect(mounted.root.querySelector('.four-row')).toBeNull();
    expect(mounted.host.rowCleanup).toHaveBeenCalledOnce();

    const headerTrigger = mounted.root.querySelector(
      '.lfg-header-action-trigger',
    ) as HTMLButtonElement;
    headerTrigger.click();
    expect(mounted.root.querySelector('.four-header')?.textContent).toBe('name');
    headerTrigger.click();
    expect(mounted.root.querySelector('.four-header')).toBeNull();
    expect(mounted.host.headerCleanup).toHaveBeenCalledOnce();

    const shellTrigger = mounted.root.querySelector(
      '.lfg-cell-shell[data-overlay-key="details"]',
    ) as HTMLElement;
    shellTrigger.click();
    expect(mounted.root.querySelector('.four-shell')?.textContent).toBe('Alpha');

    await mounted.update({ loading: true });
    expect(mounted.root.querySelector('.four-overlay')?.textContent).toBe('loading');
    mounted.unmount();
    expect(document.querySelector('.four-overlay')).toBeNull();
    expect(document.querySelector('.four-shell')).toBeNull();
    expect(mounted.host.shellCleanup).toHaveBeenCalled();
    expect(mounted.host.overlayCleanup).toHaveBeenCalledTimes(2);
  });
});
