// @vitest-environment jsdom

import '@angular/compiler';

import type { ApplicationRef, EnvironmentInjector } from '@angular/core';
import {
  ChangeDetectorRef,
  Component,
  ErrorHandler,
  inject,
  NgZone,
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
import {
  LightFastGridHeaderActionDirective,
  LightFastGridRowActionDirective,
} from '../../directives';
import { LightFastGridComponent } from '../../LightFastGridComponent';
import type {
  AngularCellRendererRegistry,
  AngularHeaderRendererRegistry,
  AngularLightFastGridHandle,
  AngularLightFastGridInputs,
  AngularRowActionRenderContext,
} from '../../types';
import { adaptCellRenderers } from '../adaptCellRenderers';
import { createRendererLeaseOwner } from '../createRendererLeaseOwner';

vi.mock('@lightfastgrid/core', async () => import('../../../../core/src/index'));

const ACTION_COLUMN = {
  field: 'actions',
  cellKind: 'actions' as const,
  actionsKey: 'row',
  actionTrigger: { icon: '⋯' },
};

function actionGridInputs(
  patch: Partial<AngularLightFastGridInputs> = {},
): AngularLightFastGridInputs {
  return {
    ...BASE_GRID_INPUTS,
    suppressRowVirtualization: true,
    suppressColumnVirtualization: true,
    columns: [
      {
        field: 'name',
        headerName: 'Name',
        headerActions: [{ id: 'inspect', rendererKey: 'inspect' }],
      },
      ACTION_COLUMN,
    ],
    ...patch,
  };
}

function rowTrigger(root: HTMLElement): HTMLButtonElement {
  const trigger = root.querySelector(
    '.lfg-action-trigger',
  ) as HTMLButtonElement | null;
  if (trigger === null) {
    throw new Error('Missing row action trigger');
  }
  return trigger;
}

function headerTrigger(root: HTMLElement): HTMLButtonElement {
  const trigger = root.querySelector(
    '.lfg-header-action-trigger',
  ) as HTMLButtonElement | null;
  if (trigger === null) {
    throw new Error('Missing header action trigger');
  }
  return trigger;
}

let pendingActionMount: {
  inputs: AngularLightFastGridInputs;
  onError?: (error: unknown) => void;
} | null = null;

@Component({
  selector: 'action-grid-host',
  standalone: true,
  imports: [
    LightFastGridComponent,
    LightFastGridRowActionDirective,
    LightFastGridHeaderActionDirective,
  ],
  template: `
    <ng-template lfgRowAction #rowAction="lfgRowAction" let-ctx>
      <button class="row-cmd" type="button" (click)="bump()">
        {{ label }} {{ ctx.rowId }} {{ count }}
      </button>
    </ng-template>
    <ng-template lfgHeaderAction #headerAction="lfgHeaderAction" let-ctx>
      <button class="header-cmd" type="button">{{ ctx.field }}</button>
    </ng-template>
    <light-fast-grid
      [rows]="inputs.rows"
      [columns]="inputs.columns"
      [getRowId]="inputs.getRowId"
      [cellRenderers]="cellRenderers"
      [headerRenderers]="headerRenderers"
      [suppressRowVirtualization]="true"
      [suppressColumnVirtualization]="true"
      [height]="400"
    />
  `,
})
class ActionGridHost {
  @ViewChild(LightFastGridComponent)
  grid?: LightFastGridComponent;
  @ViewChild('rowAction', { static: true })
  rowAction!: LightFastGridRowActionDirective;
  @ViewChild('headerAction', { static: true })
  headerAction!: LightFastGridHeaderActionDirective;

  readonly cdr = inject(ChangeDetectorRef);
  readonly inputs: AngularLightFastGridInputs;
  label = 'Row';
  count = 0;
  cellRenderers: AngularCellRendererRegistry | undefined;
  headerRenderers: AngularHeaderRendererRegistry | undefined;
  closePopup: (() => void) | undefined;
  rowCleanup = vi.fn();
  headerCleanup = vi.fn();

  constructor() {
    const pending = pendingActionMount;
    if (pending === null) {
      throw new Error('action grid host was created without mount configuration');
    }
    this.inputs = pending.inputs;
    this.cellRenderers =
      pending.inputs.cellRenderers ?? this.buildRowRenderers(this.rowCleanup);
    this.headerRenderers =
      pending.inputs.headerRenderers ?? this.buildHeaderRenderers(this.headerCleanup);
  }

  bump(): void {
    this.count += 1;
  }

  buildRowRenderers(
    cleanup: () => void,
    render?: (ctx: AngularRowActionRenderContext) => {
      template: LightFastGridRowActionDirective['template'];
      cleanup?: () => void;
    } | null,
  ): AngularCellRendererRegistry {
    return {
      row: {
        kind: 'actions',
        mode: 'custom',
        render: (ctx) => {
          this.closePopup = ctx.close;
          if (render !== undefined) {
            return render(ctx);
          }
          return {
            template: this.rowAction.template,
            cleanup,
          };
        },
      },
    };
  }

  buildHeaderRenderers(
    cleanup: () => void,
  ): AngularHeaderRendererRegistry {
    return {
      inspect: {
        kind: 'header-action',
        mode: 'custom',
        render: () => ({
          template: this.headerAction.template,
          cleanup,
        }),
      },
    };
  }
}

interface MountedActionGrid {
  readonly appRef: ApplicationRef;
  readonly root: HTMLElement;
  readonly host: ActionGridHost;
  readonly handle: AngularLightFastGridHandle;
  update(patch: Partial<AngularLightFastGridInputs> & {
    cellRenderers?: AngularCellRendererRegistry;
    headerRenderers?: AngularHeaderRendererRegistry | undefined;
  }): Promise<void>;
  unmount(): void;
}

async function mountActionGrid(
  inputs: AngularLightFastGridInputs = actionGridInputs(),
  options: { onError?: (error: unknown) => void } = {},
): Promise<MountedActionGrid> {
  const root = document.createElement('div');
  Object.assign(root.style, { width: '600px', height: '400px' });
  document.body.appendChild(root);
  const hostElement = document.createElement('action-grid-host');
  root.appendChild(hostElement);
  pendingActionMount = { inputs, onError: options.onError };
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
  const appRef = await bootstrapApplication(ActionGridHost, { providers });
  await flushGridMount();
  const host = appRef.components[0]!.instance as ActionGridHost;
  const gridRoot = document.querySelector('light-fast-grid') as HTMLElement;
  return {
    appRef,
    root: gridRoot,
    host,
    handle: host.grid!.api,
    async update(patch) {
      Object.assign(host.inputs, patch);
      if ('cellRenderers' in patch) {
        host.cellRenderers = patch.cellRenderers as AngularCellRendererRegistry;
      }
      if ('headerRenderers' in patch) {
        host.headerRenderers = patch.headerRenderers;
      }
      host.cdr.detectChanges();
      await flushInputCommit();
    },
    unmount() {
      appRef.destroy();
      root.remove();
      pendingActionMount = null;
    },
  };
}

afterEach(() => {
  vi.restoreAllMocks();
  document.body.replaceChildren();
  pendingActionMount = null;
});

describe('Angular row and header action renderers', () => {
  it('mounts and unmounts Angular content on row and header surfaces and runs user cleanup once', async () => {
    const mounted = await mountActionGrid();
    rowTrigger(mounted.root).click();
    const counter = mounted.root.querySelector('.row-cmd');
    expect(counter?.textContent).toContain('r1');
    expect(counter?.textContent).toContain('0');
    (counter as HTMLButtonElement).click();
    await Promise.resolve();
    await new Promise<void>((resolve) => {
      setTimeout(resolve, 0);
    });
    expect(mounted.root.querySelector('.row-cmd')?.textContent).toContain('1');
    rowTrigger(mounted.root).click();
    expect(mounted.root.querySelector('.row-cmd')).toBeNull();
    expect(mounted.host.rowCleanup).toHaveBeenCalledOnce();
    rowTrigger(mounted.root).click();
    rowTrigger(mounted.root).click();
    expect(mounted.host.rowCleanup).toHaveBeenCalledTimes(2);

    headerTrigger(mounted.root).click();
    expect(mounted.root.querySelector('.header-cmd')?.textContent).toBe('name');
    headerTrigger(mounted.root).click();
    expect(mounted.root.querySelector('.header-cmd')).toBeNull();
    expect(mounted.host.headerCleanup).toHaveBeenCalledOnce();
    mounted.unmount();
  });

  it('reuses hosts across open/close, ignores registry replacement for open content, and clears', async () => {
    const mounted = await mountActionGrid();
    const firstRender = vi.fn((_ctx: AngularRowActionRenderContext) => ({
      template: mounted.host.rowAction.template,
      cleanup: mounted.host.rowCleanup,
    }));
    await mounted.update({
      cellRenderers: mounted.host.buildRowRenderers(
        mounted.host.rowCleanup,
        firstRender,
      ),
    });
    rowTrigger(mounted.root).click();
    expect(mounted.root.querySelector('.row-cmd')?.textContent).toContain('r1');
    const openHost = mounted.root.querySelector('.lfg-action-custom-panel');
    const secondRender = vi.fn((_ctx: AngularRowActionRenderContext) => ({
      template: mounted.host.rowAction.template,
    }));
    await mounted.update({
      cellRenderers: mounted.host.buildRowRenderers(
        mounted.host.rowCleanup,
        secondRender,
      ),
    });
    expect(mounted.root.querySelector('.row-cmd')?.textContent).toContain('r1');
    expect(mounted.root.querySelector('.lfg-action-custom-panel')).toBe(
      openHost,
    );
    expect(secondRender).not.toHaveBeenCalled();

    rowTrigger(mounted.root).click();
    expect(mounted.root.querySelector('.row-cmd')).toBeNull();
    rowTrigger(mounted.root).click();
    expect(secondRender).toHaveBeenCalledOnce();
    expect(mounted.root.querySelector('.row-cmd')).not.toBeNull();
    rowTrigger(mounted.root).click();

    await mounted.update({ cellRenderers: undefined });
    rowTrigger(mounted.root).click();
    expect(mounted.root.querySelector('.row-cmd')).toBeNull();
    expect(mounted.root.querySelector('.lfg-action-custom-panel')).toBeNull();
    mounted.unmount();
  });

  it('passes built-in action-menu mode through without Angular adaptation', async () => {
    const onAction = vi.fn();
    const mounted = await mountActionGrid(
      actionGridInputs({
        cellRenderers: {
          row: {
            kind: 'actions',
            getActions: () => [{ id: 'edit', label: 'Edit row' }],
            onAction,
          },
        },
        headerRenderers: undefined,
      }),
    );
    rowTrigger(mounted.root).click();
    const item = mounted.root.querySelector(
      '.lfg-action-menu-item',
    ) as HTMLButtonElement | null;
    expect(item?.textContent).toContain('Edit row');
    expect(mounted.root.querySelector('.lfg-action-custom-panel')).toBeNull();
    item?.click();
    expect(onAction).toHaveBeenCalledOnce();
    mounted.unmount();
  });

  it('does not retain leases after renderer, cleanup, or Grid.destroy failures', async () => {
    const failingHost = document.createElement('div');
    const mountedForFactory = await mountActionGrid();
    const boom = new Error('render boom');
    const owner = createRendererLeaseOwner({
      environmentInjector: mountedForFactory.appRef.injector as EnvironmentInjector,
      applicationRef: mountedForFactory.appRef,
      ngZone: mountedForFactory.appRef.injector.get(NgZone),
      getGeneration: () => ({}),
      isCurrent: () => true,
    });
    const adapted = adaptCellRenderers(
      mountedForFactory.host.buildRowRenderers(() => undefined, () => {
        throw boom;
      }),
      owner.mountRenderer,
    );
    const renderer = adapted?.row;
    if (renderer?.mode !== 'custom') {
      throw new Error('Expected a custom renderer');
    }
    expect(() =>
      renderer.render({
        host: failingHost,
        row: { id: 'r1' },
        rowIndex: 0,
        rowId: 'r1',
        column: ACTION_COLUMN,
        grid: mountedForFactory.handle,
        close: () => undefined,
      }),
    ).toThrow(boom);
    expect(failingHost.childNodes.length).toBe(0);
    mountedForFactory.unmount();

    const userCleanup = vi.fn(() => {
      throw new Error('cleanup boom');
    });
    const cleanupMounted = await mountActionGrid();
    cleanupMounted.host.rowCleanup.mockImplementation(userCleanup);
    rowTrigger(cleanupMounted.root).click();
    expect(cleanupMounted.host.closePopup).toEqual(expect.any(Function));
    expect(() => cleanupMounted.host.closePopup?.()).toThrowError('cleanup boom');
    expect(userCleanup).toHaveBeenCalledOnce();
    expect(cleanupMounted.root.querySelector('.row-cmd')).toBeNull();
    cleanupMounted.unmount();

    const openMounted = await mountActionGrid();
    rowTrigger(openMounted.root).click();
    expect(openMounted.root.querySelector('.row-cmd')).not.toBeNull();
    openMounted.unmount();
    expect(document.querySelector('.row-cmd')).toBeNull();

    let destroyError: unknown;
    const destroyMounted = await mountActionGrid(actionGridInputs(), {
      onError(error) {
        destroyError = error;
      },
    });
    rowTrigger(destroyMounted.root).click();
    vi.spyOn(Grid.prototype, 'destroy').mockImplementation(() => {
      throw new Error('destroy failed');
    });
    try {
      destroyMounted.unmount();
    } catch (error) {
      destroyError ??= error;
    }
    expect(document.querySelector('.row-cmd')).toBeNull();
    expect(destroyError).toEqual(
      expect.objectContaining({ message: 'destroy failed' }),
    );
  });
});
