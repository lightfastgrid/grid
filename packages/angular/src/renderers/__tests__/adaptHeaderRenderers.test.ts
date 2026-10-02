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

import { LightFastGridHeaderActionDirective } from '../../directives';
import type { AngularHeaderActionRenderContext } from '../../types';
import { adaptHeaderRenderers } from '../adaptHeaderRenderers';
import { createRendererLeaseOwner } from '../createRendererLeaseOwner';

@Component({
  selector: 'header-adapter-host',
  standalone: true,
  imports: [LightFastGridHeaderActionDirective],
  template: `
    <ng-template lfgHeaderAction #headerAction="lfgHeaderAction" let-ctx>
      <button class="hdr" type="button">{{ ctx.field }}</button>
    </ng-template>
  `,
})
class HeaderAdapterHost {
  @ViewChild('headerAction', { static: true })
  headerAction!: LightFastGridHeaderActionDirective;
}

afterEach(() => {
  document.body.replaceChildren();
});

describe('adaptHeaderRenderers', () => {
  it('strips the core host and commits Angular content before render returns', async () => {
    document.body.innerHTML = '<header-adapter-host></header-adapter-host>';
    const appRef = await bootstrapApplication(HeaderAdapterHost, {
      providers: [provideZonelessChangeDetection()],
    });
    const hostComponent = appRef.components[0]!.instance as HeaderAdapterHost;
    const owner = createRendererLeaseOwner({
      environmentInjector: appRef.injector as EnvironmentInjector,
      applicationRef: appRef,
      ngZone: appRef.injector.get(NgZone),
      getGeneration: () => ({}),
      isCurrent: () => true,
    });
    const seen: unknown[] = [];
    const adapted = adaptHeaderRenderers(
      {
        inspect: {
          kind: 'header-action',
          mode: 'custom',
          render: (ctx) => {
            seen.push(ctx);
            return { template: hostComponent.headerAction.template };
          },
        },
      },
      owner.mountRenderer,
    );
    const renderer = adapted?.inspect;
    if (renderer === undefined) {
      throw new Error('Expected a header renderer');
    }
    const host = document.createElement('div');
    const publicCtx: AngularHeaderActionRenderContext = {
      field: 'name',
      column: { field: 'name' },
      columns: [{ field: 'name' }],
      selectedColumnIds: [],
      grid: {
        getColumns: () => [{ field: 'name' }],
        getSelectedColumnIds: () => [],
      } as AngularHeaderActionRenderContext['grid'],
      close: () => undefined,
    };
    const cleanup = renderer.render({
      host,
      ...publicCtx,
    });
    expect(host.querySelector('.hdr')?.textContent).toBe('name');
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
    expect(adaptHeaderRenderers(undefined, owner.mountRenderer)).toBeUndefined();
  });
});
