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
import { afterEach, describe, expect, it, vi } from 'vitest';

import { LightFastGridCellShellOverlayDirective } from '../../directives';
import type {
  AngularCellShellOverlayRegistry,
  AngularCellShellOverlayRenderContext,
} from '../../types';
import { adaptCellShellOverlays } from '../adaptCellShellOverlays';
import { createRendererLeaseOwner } from '../createRendererLeaseOwner';

@Component({
  selector: 'shell-adapter-host',
  standalone: true,
  imports: [LightFastGridCellShellOverlayDirective],
  template: `
    <ng-template lfgCellShellOverlay #shell="lfgCellShellOverlay" let-ctx>
      <div class="shell-overlay">
        <span class="shell-value">{{ ctx.formattedValue }}</span>
        <button class="close" type="button" (click)="ctx.close()">Close</button>
      </div>
    </ng-template>
  `,
})
class ShellAdapterHost {
  @ViewChild('shell', { static: true })
  shell!: LightFastGridCellShellOverlayDirective;
}

function publicCtx(
  overrides?: Partial<AngularCellShellOverlayRenderContext>,
): AngularCellShellOverlayRenderContext {
  return {
    overlayKey: 'details',
    rowId: 'r1',
    rowIndex: 0,
    field: 'name',
    column: { field: 'name' },
    row: { id: 'r1' },
    value: 'Alpha',
    formattedValue: 'Alpha',
    anchor: document.createElement('div'),
    originalEvent: new MouseEvent('click'),
    close: () => undefined,
    ...overrides,
  };
}

afterEach(() => {
  document.body.replaceChildren();
});

describe('adaptCellShellOverlays', () => {
  it('returns undefined when input is undefined', () => {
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
    expect(adaptCellShellOverlays(undefined, owner.mountRenderer)).toBeUndefined();
  });

  it('preserves registry keys and strips host from the render context', async () => {
    document.body.innerHTML = '<shell-adapter-host></shell-adapter-host>';
    const appRef = await bootstrapApplication(ShellAdapterHost, {
      providers: [provideZonelessChangeDetection()],
    });
    const hostComponent = appRef.components[0]!.instance as ShellAdapterHost;
    const owner = createRendererLeaseOwner({
      environmentInjector: appRef.injector as EnvironmentInjector,
      applicationRef: appRef,
      ngZone: appRef.injector.get(NgZone),
      getGeneration: () => ({}),
      isCurrent: () => true,
    });
    const seen: unknown[] = [];
    const registry: AngularCellShellOverlayRegistry = {
      details: {
        kind: 'cell-shell-overlay',
        render: (ctx) => {
          seen.push(ctx);
          return { template: hostComponent.shell.template };
        },
      },
      extra: {
        kind: 'cell-shell-overlay',
        render: () => null,
      },
    };
    const adapted = adaptCellShellOverlays(registry, owner.mountRenderer);
    expect(Object.keys(adapted ?? {})).toEqual(['details', 'extra']);
    const details = adapted?.details;
    if (details === undefined) {
      throw new Error('Expected a details overlay renderer');
    }
    expect(details.kind).toBe('cell-shell-overlay');
    const host = document.createElement('div');
    const ctx = publicCtx({ formattedValue: 'Pac-Man' });
    const cleanup = details.render({
      host,
      ...ctx,
    });
    expect(host.querySelector('.shell-overlay')?.textContent).toContain('Pac-Man');
    expect(seen).toEqual([ctx]);
    expect(seen[0]).not.toHaveProperty('host');
    cleanup?.();
    expect(host.querySelector('.shell-overlay')).toBeNull();
    appRef.destroy();
  });

  it('runs user cleanup once and leaves the host empty', async () => {
    document.body.innerHTML = '<shell-adapter-host></shell-adapter-host>';
    const appRef = await bootstrapApplication(ShellAdapterHost, {
      providers: [provideZonelessChangeDetection()],
    });
    const hostComponent = appRef.components[0]!.instance as ShellAdapterHost;
    const owner = createRendererLeaseOwner({
      environmentInjector: appRef.injector as EnvironmentInjector,
      applicationRef: appRef,
      ngZone: appRef.injector.get(NgZone),
      getGeneration: () => ({}),
      isCurrent: () => true,
    });
    const userCleanup = vi.fn();
    const adapted = adaptCellShellOverlays(
      {
        details: {
          kind: 'cell-shell-overlay',
          render: () => ({
            template: hostComponent.shell.template,
            cleanup: userCleanup,
          }),
        },
      },
      owner.mountRenderer,
    );
    const details = adapted?.details;
    if (details === undefined) {
      throw new Error('Expected a details overlay renderer');
    }
    const host = document.createElement('div');
    const close = vi.fn();
    const cleanup = details.render({
      host,
      ...publicCtx({ close }),
    });
    expect(host.querySelector('.shell-overlay')).not.toBeNull();
    (host.querySelector('.close') as HTMLButtonElement).click();
    expect(close).toHaveBeenCalledOnce();
    cleanup?.();
    expect(userCleanup).toHaveBeenCalledOnce();
    expect(host.querySelector('.shell-overlay')).toBeNull();
    cleanup?.();
    expect(userCleanup).toHaveBeenCalledOnce();
    appRef.destroy();
  });
});
