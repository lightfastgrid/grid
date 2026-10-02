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
} from '../../__tests__/mountTestGrid';
import { LightFastGridCellShellOverlayDirective } from '../../directives';
import { LightFastGridComponent } from '../../LightFastGridComponent';
import type {
  AngularCellShellOverlayRegistry,
  AngularCellShellOverlayRenderContext,
  AngularLightFastGridHandle,
  AngularLightFastGridInputs,
} from '../../types';

vi.mock('@lightfastgrid/core', async () => import('../../../../core/src/index'));

const SHELL_THEME = new InjectionToken<string>('shell-theme');

const SHELL_COLUMN = {
  field: 'name',
  headerName: 'Name',
  cellShell: {
    kind: 'button' as const,
    overlay: { key: 'details' },
  },
};

function shellGridInputs(
  patch: Partial<AngularLightFastGridInputs> = {},
): AngularLightFastGridInputs {
  return {
    ...BASE_GRID_INPUTS,
    suppressRowVirtualization: true,
    suppressColumnVirtualization: true,
    columns: [SHELL_COLUMN],
    height: 400,
    ...patch,
  };
}

function shellTrigger(root: HTMLElement): HTMLElement {
  const trigger = root.querySelector(
    '.lfg-cell-shell[data-overlay-key="details"]',
  ) as HTMLElement | null;
  if (trigger === null) {
    throw new Error('Missing cell-shell overlay trigger');
  }
  return trigger;
}

@Component({
  selector: 'shell-theme-child',
  standalone: true,
  template: `<span class="shell-theme">{{ theme }}</span>`,
})
class ShellThemeChild {
  readonly theme = inject(SHELL_THEME, { optional: true }) ?? 'missing';
}

let pendingShellMount: {
  inputs: AngularLightFastGridInputs;
  onError?: (error: unknown) => void;
} | null = null;

@Component({
  selector: 'shell-grid-host',
  standalone: true,
  imports: [
    LightFastGridComponent,
    LightFastGridCellShellOverlayDirective,
    ShellThemeChild,
  ],
  providers: [{ provide: SHELL_THEME, useValue: 'from-host' }],
  template: `
    <ng-template lfgCellShellOverlay #shell="lfgCellShellOverlay" let-ctx>
      <div class="shell-overlay">
        <span class="shell-value">{{ ctx.formattedValue }}</span>
        <span class="shell-key">{{ ctx.overlayKey }}</span>
        <button class="shell-counter" type="button" (click)="bump()">
          {{ count }}
        </button>
        <button class="shell-close" type="button" (click)="ctx.close()">Close</button>
        <shell-theme-child />
      </div>
    </ng-template>
    <light-fast-grid
      [rows]="inputs.rows"
      [columns]="inputs.columns"
      [getRowId]="inputs.getRowId"
      [cellShellOverlays]="cellShellOverlays"
      [suppressRowVirtualization]="true"
      [suppressColumnVirtualization]="true"
      [height]="400"
    />
  `,
})
class ShellGridHost {
  @ViewChild(LightFastGridComponent)
  grid?: LightFastGridComponent;
  @ViewChild('shell', { static: true })
  shell!: LightFastGridCellShellOverlayDirective;

  readonly cdr = inject(ChangeDetectorRef);
  readonly inputs: AngularLightFastGridInputs;
  cellShellOverlays: AngularCellShellOverlayRegistry | undefined;
  count = 0;
  closePopup: (() => void) | undefined;
  userCleanup = vi.fn();
  seen: AngularCellShellOverlayRenderContext[] = [];

  constructor() {
    const pending = pendingShellMount;
    if (pending === null) {
      throw new Error('shell grid host was created without mount configuration');
    }
    this.inputs = pending.inputs;
    this.cellShellOverlays =
      pending.inputs.cellShellOverlays ?? this.buildRegistry(this.userCleanup);
  }

  bump(): void {
    this.count += 1;
  }

  buildRegistry(
    cleanup: () => void,
    render?: (
      ctx: AngularCellShellOverlayRenderContext,
    ) => {
      template: LightFastGridCellShellOverlayDirective['template'];
      cleanup?: () => void;
    } | null,
  ): AngularCellShellOverlayRegistry {
    return {
      details: {
        kind: 'cell-shell-overlay',
        render: (ctx) => {
          this.closePopup = ctx.close;
          this.seen.push(ctx);
          if (render !== undefined) {
            return render(ctx);
          }
          return {
            template: this.shell.template,
            cleanup,
          };
        },
      },
    };
  }
}

interface MountedShellGrid {
  readonly appRef: ApplicationRef;
  readonly root: HTMLElement;
  readonly host: ShellGridHost;
  readonly handle: AngularLightFastGridHandle;
  update(
    patch: Partial<AngularLightFastGridInputs> & {
      cellShellOverlays?: AngularCellShellOverlayRegistry | undefined;
    },
  ): Promise<void>;
  unmount(): void;
}

async function mountShellGrid(
  inputs: AngularLightFastGridInputs = shellGridInputs(),
  options: { onError?: (error: unknown) => void } = {},
): Promise<MountedShellGrid> {
  const root = document.createElement('div');
  Object.assign(root.style, { width: '600px', height: '400px' });
  document.body.appendChild(root);
  const hostElement = document.createElement('shell-grid-host');
  root.appendChild(hostElement);
  pendingShellMount = { inputs, onError: options.onError };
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
  const appRef = await bootstrapApplication(ShellGridHost, { providers });
  await flushGridMount();
  const host = appRef.components[0]!.instance as ShellGridHost;
  return {
    appRef,
    root: document.querySelector('light-fast-grid') as HTMLElement,
    host,
    handle: host.grid!.api,
    async update(patch) {
      Object.assign(host.inputs, patch);
      if ('cellShellOverlays' in patch) {
        host.cellShellOverlays = patch.cellShellOverlays;
      }
      host.cdr.detectChanges();
      await flushInputCommit();
      await flushGridMount();
    },
    unmount() {
      appRef.destroy();
      root.remove();
      pendingShellMount = null;
    },
  };
}

afterEach(() => {
  vi.restoreAllMocks();
  document.body.replaceChildren();
  pendingShellMount = null;
});

describe('Angular cell-shell overlay renderers', () => {
  it('mounts Angular popup content, preserves close and identity, and runs user cleanup once', async () => {
    const mounted = await mountShellGrid();
    shellTrigger(mounted.root).click();
    expect(mounted.root.querySelector('.shell-value')?.textContent).toBe('Alpha');
    expect(mounted.root.querySelector('.shell-key')?.textContent).toBe('details');
    expect(mounted.host.seen[0]).not.toHaveProperty('host');
    expect(mounted.host.seen[0]?.rowId).toBe('r1');
    expect(mounted.host.seen[0]?.close).toEqual(expect.any(Function));
    const counter = mounted.root.querySelector(
      '.shell-counter',
    ) as HTMLButtonElement;
    expect(counter.textContent.trim()).toBe('0');
    counter.click();
    await Promise.resolve();
    await new Promise<void>((resolve) => {
      setTimeout(resolve, 0);
    });
    expect(
      (mounted.root.querySelector('.shell-counter')?.textContent ?? '').trim(),
    ).toBe('1');
    expect(mounted.root.querySelector('.shell-theme')?.textContent).toBe(
      'from-host',
    );

    (mounted.root.querySelector('.shell-close') as HTMLButtonElement).click();
    expect(mounted.root.querySelector('.shell-overlay')).toBeNull();
    expect(mounted.host.userCleanup).toHaveBeenCalledOnce();

    shellTrigger(mounted.root).click();
    expect(mounted.host.closePopup).toEqual(expect.any(Function));
    mounted.host.closePopup?.();
    expect(mounted.host.userCleanup).toHaveBeenCalledTimes(2);
    expect(mounted.root.querySelector('.shell-overlay')).toBeNull();
    mounted.unmount();
  });

  it('ignores registry replacement for already-open content, then clears', async () => {
    const mounted = await mountShellGrid();
    const firstRender = vi.fn(() => ({
      template: mounted.host.shell.template,
      cleanup: mounted.host.userCleanup,
    }));
    await mounted.update({
      cellShellOverlays: mounted.host.buildRegistry(
        mounted.host.userCleanup,
        firstRender,
      ),
    });
    shellTrigger(mounted.root).click();
    expect(mounted.root.querySelector('.shell-overlay')?.textContent).toContain(
      'Alpha',
    );
    const openHost = mounted.root.querySelector('.lfg-floating');
    const secondRender = vi.fn(() => ({
      template: mounted.host.shell.template,
    }));
    await mounted.update({
      cellShellOverlays: mounted.host.buildRegistry(
        mounted.host.userCleanup,
        secondRender,
      ),
    });
    expect(mounted.root.querySelector('.shell-overlay')?.textContent).toContain(
      'Alpha',
    );
    expect(mounted.root.querySelector('.lfg-floating')).toBe(openHost);
    expect(secondRender).not.toHaveBeenCalled();

    mounted.host.closePopup?.();
    expect(mounted.root.querySelector('.shell-overlay')).toBeNull();
    await flushGridMount();
    shellTrigger(mounted.root).click();
    expect(secondRender).toHaveBeenCalledOnce();
    expect(mounted.root.querySelector('.shell-overlay')).not.toBeNull();
    mounted.host.closePopup?.();

    await mounted.update({ cellShellOverlays: undefined });
    shellTrigger(mounted.root).click();
    expect(mounted.root.querySelector('.shell-overlay')).toBeNull();
    mounted.unmount();
  });

  it('reuses the floating host across open/close and unmounts Angular before core clear', async () => {
    let sawNodeDuringUserCleanup = false;
    const mounted = await mountShellGrid();
    mounted.host.userCleanup.mockImplementation(() => {
      sawNodeDuringUserCleanup =
        mounted.root.querySelector('.shell-overlay') !== null;
    });
    shellTrigger(mounted.root).click();
    const host = mounted.root.querySelector('.lfg-floating');
    expect(mounted.root.querySelector('.shell-overlay')).not.toBeNull();
    mounted.host.closePopup?.();
    expect(sawNodeDuringUserCleanup).toBe(true);
    expect(mounted.root.querySelector('.shell-overlay')).toBeNull();
    await flushGridMount();
    shellTrigger(mounted.root).click();
    expect(mounted.root.querySelector('.lfg-floating')).toBe(host);
    expect(mounted.root.querySelector('.shell-overlay')).not.toBeNull();
    mounted.unmount();
    expect(document.querySelector('.shell-overlay')).toBeNull();
  });

  it('does not retain leases after cleanup or destroy failures, including undefined', async () => {
    const boom = new Error('cleanup boom');
    const cleanupMounted = await mountShellGrid();
    cleanupMounted.host.userCleanup.mockImplementation(() => {
      throw boom;
    });
    shellTrigger(cleanupMounted.root).click();
    expect(cleanupMounted.host.closePopup).toEqual(expect.any(Function));
    expect(() => cleanupMounted.host.closePopup?.()).toThrow(boom);
    expect(cleanupMounted.host.userCleanup).toHaveBeenCalledOnce();
    expect(cleanupMounted.root.querySelector('.shell-overlay')).toBeNull();
    cleanupMounted.unmount();

    const undefinedCleanup = vi.fn(() => {
      throw undefined;
    });
    const undefinedMounted = await mountShellGrid();
    undefinedMounted.host.userCleanup.mockImplementation(undefinedCleanup);
    shellTrigger(undefinedMounted.root).click();
    undefinedMounted.host.closePopup?.();
    expect(undefinedCleanup).toHaveBeenCalledOnce();
    expect(undefinedMounted.root.querySelector('.shell-overlay')).toBeNull();
    undefinedMounted.unmount();

    let destroyError: unknown;
    const destroyMounted = await mountShellGrid(shellGridInputs(), {
      onError(error) {
        destroyError = error;
      },
    });
    shellTrigger(destroyMounted.root).click();
    vi.spyOn(Grid.prototype, 'destroy').mockImplementation(() => {
      throw new Error('destroy failed');
    });
    try {
      destroyMounted.unmount();
    } catch (error) {
      destroyError ??= error;
    }
    expect(document.querySelector('.shell-overlay')).toBeNull();
    expect(destroyError).toEqual(
      expect.objectContaining({ message: 'destroy failed' }),
    );
  });
});
