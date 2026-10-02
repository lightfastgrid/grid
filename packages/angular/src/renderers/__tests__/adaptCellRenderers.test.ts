// @vitest-environment jsdom

import '@angular/compiler';

import type { ApplicationRef, EnvironmentInjector } from '@angular/core';
import {
  Component,
  NgZone,
  provideZonelessChangeDetection,
  ViewChild,
} from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { afterEach, describe, expect, it } from 'vitest';

import { LightFastGridRowActionDirective } from '../../directives';
import type { AngularRowActionRenderContext } from '../../types';
import { adaptCellRenderers } from '../adaptCellRenderers';
import { createRendererLeaseOwner } from '../createRendererLeaseOwner';

@Component({
  selector: 'cell-adapter-host',
  standalone: true,
  imports: [LightFastGridRowActionDirective],
  template: `
    <ng-template lfgRowAction #rowAction="lfgRowAction" let-ctx>
      <button class="cmd" type="button">{{ ctx.rowId }}</button>
    </ng-template>
  `,
})
class CellAdapterHost {
  @ViewChild('rowAction', { static: true })
  rowAction!: LightFastGridRowActionDirective;
}

afterEach(() => {
  document.body.replaceChildren();
});

describe('adaptCellRenderers', () => {
  it('passes action-menu mode through unchanged and adapts custom mode without host', async () => {
    document.body.innerHTML = '<cell-adapter-host></cell-adapter-host>';
    const appRef = await bootstrapApplication(CellAdapterHost, {
      providers: [provideZonelessChangeDetection()],
    });
    const hostComponent = appRef.components[0]!.instance as CellAdapterHost;
    const owner = createRendererLeaseOwner({
      environmentInjector: appRef.injector as EnvironmentInjector,
      applicationRef: appRef,
      ngZone: appRef.injector.get(NgZone),
      getGeneration: () => ({}),
      isCurrent: () => true,
    });
    const menu = {
      kind: 'actions' as const,
      getActions: () => [{ id: 'edit', label: 'Edit' }],
      onAction: () => undefined,
    };
    const seen: unknown[] = [];
    const adapted = adaptCellRenderers(
      {
        menu,
        custom: {
          kind: 'actions',
          mode: 'custom',
          render: (ctx) => {
            seen.push(ctx);
            return { template: hostComponent.rowAction.template };
          },
        },
      },
      owner.mountRenderer,
    );

    expect(adapted?.menu).toBe(menu);
    const renderer = adapted?.custom;
    expect(renderer?.mode).toBe('custom');
    if (renderer?.mode !== 'custom') {
      throw new Error('Expected a custom row-action renderer');
    }
    const host = document.createElement('div');
    const publicCtx: AngularRowActionRenderContext = {
      row: { id: 'r1' },
      rowIndex: 0,
      rowId: 'r1',
      column: { field: 'actions' },
      grid: { getRows: () => [{ id: 'r1' }] } as AngularRowActionRenderContext['grid'],
      close: () => undefined,
    };
    const cleanup = renderer.render({
      host,
      ...publicCtx,
    });
    expect(host.querySelector('.cmd')?.textContent).toBe('r1');
    expect(seen).toEqual([publicCtx]);
    expect(seen[0]).not.toHaveProperty('host');
    cleanup?.();
    appRef.destroy();
  });

  it('clears by returning undefined', () => {
    const appRef = {
      injector: { get: () => ({ handleError: () => undefined }) },
    } as unknown as ApplicationRef;
    const owner = createRendererLeaseOwner({
      environmentInjector: {
        get: () => ({ handleError: () => undefined }),
      } as unknown as EnvironmentInjector,
      applicationRef: appRef,
      ngZone: { run: <T>(work: () => T) => work() } as unknown as NgZone,
      getGeneration: () => ({}),
      isCurrent: () => true,
    });
    expect(adaptCellRenderers(undefined, owner.mountRenderer)).toBeUndefined();
  });
});
