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

import { LightFastGridOverlayDirective } from '../../directives';
import type { AngularOverlayRenderContext } from '../../types';
import { adaptOverlays } from '../adaptOverlays';
import { createRendererLeaseOwner } from '../createRendererLeaseOwner';

@Component({
  selector: 'overlay-adapter-host',
  standalone: true,
  imports: [LightFastGridOverlayDirective],
  template: `
    <ng-template lfgOverlay #overlay="lfgOverlay" let-ctx>
      <div class="ng-overlay">{{ ctx.kind }}</div>
    </ng-template>
  `,
})
class OverlayAdapterHost {
  @ViewChild('overlay', { static: true })
  overlay!: LightFastGridOverlayDirective;
}

afterEach(() => {
  document.body.replaceChildren();
});

describe('adaptOverlays', () => {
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
    expect(adaptOverlays(undefined, owner.mountRenderer)).toBeUndefined();
  });

  it('passes text and className through when render is omitted', () => {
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
    const overlays = {
      loading: { text: 'Loading…', className: 'a b' },
      noRows: { text: 'Empty' },
      noMatchingRows: { className: 'none' },
    };
    const adapted = adaptOverlays(overlays, owner.mountRenderer);
    expect(adapted?.loading).toEqual({
      text: 'Loading…',
      className: 'a b',
    });
    expect(adapted?.noRows).toEqual({ text: 'Empty', className: undefined });
    expect(adapted?.noMatchingRows).toEqual({
      text: undefined,
      className: 'none',
    });
    expect(adapted?.loading).not.toHaveProperty('render');
    expect(overlays.loading).toEqual({ text: 'Loading…', className: 'a b' });
  });

  it('forwards kind and grid without the DOM host and unmounts before host reuse', async () => {
    document.body.innerHTML = '<overlay-adapter-host></overlay-adapter-host>';
    const appRef = await bootstrapApplication(OverlayAdapterHost, {
      providers: [provideZonelessChangeDetection()],
    });
    const hostComponent = appRef.components[0]!.instance as OverlayAdapterHost;
    const owner = createRendererLeaseOwner({
      environmentInjector: appRef.injector as EnvironmentInjector,
      applicationRef: appRef,
      ngZone: appRef.injector.get(NgZone),
      getGeneration: () => ({}),
      isCurrent: () => true,
    });
    const seen: unknown[] = [];
    const userCleanup = vi.fn();
    const adapted = adaptOverlays(
      {
        loading: {
          text: 'Wait',
          className: 'busy',
          render: (ctx) => {
            seen.push(ctx);
            return {
              template: hostComponent.overlay.template,
              cleanup: userCleanup,
            };
          },
        },
      },
      owner.mountRenderer,
    );
    const host = document.createElement('div');
    const publicCtx: AngularOverlayRenderContext = {
      kind: 'loading',
      grid: null,
    };
    const cleanup = adapted?.loading?.render?.({
      host,
      ...publicCtx,
    });
    expect(host.querySelector('.ng-overlay')?.textContent).toBe('loading');
    expect(seen).toEqual([publicCtx]);
    expect(seen[0]).not.toHaveProperty('host');
    expect(adapted?.loading?.text).toBe('Wait');
    expect(adapted?.loading?.className).toBe('busy');
    cleanup?.();
    expect(userCleanup).toHaveBeenCalledOnce();
    expect(host.querySelector('.ng-overlay')).toBeNull();
    host.replaceChildren();
    expect(host.childNodes.length).toBe(0);
    appRef.destroy();
  });

  it('propagates factory failures unchanged and leaves the host empty', async () => {
    document.body.innerHTML = '<overlay-adapter-host></overlay-adapter-host>';
    const appRef = await bootstrapApplication(OverlayAdapterHost, {
      providers: [provideZonelessChangeDetection()],
    });
    const owner = createRendererLeaseOwner({
      environmentInjector: appRef.injector as EnvironmentInjector,
      applicationRef: appRef,
      ngZone: appRef.injector.get(NgZone),
      getGeneration: () => ({}),
      isCurrent: () => true,
    });
    const boom = new Error('overlay factory boom');
    const adapted = adaptOverlays(
      {
        loading: {
          render: () => {
            throw boom;
          },
        },
      },
      owner.mountRenderer,
    );
    const host = document.createElement('div');
    let thrown: unknown = 'did-not-throw';
    try {
      adapted?.loading?.render?.({
        host,
        kind: 'loading',
        grid: null,
      });
    } catch (error) {
      thrown = error;
    }
    expect(thrown).toBe(boom);
    expect(host.childNodes.length).toBe(0);
    appRef.destroy();
  });

  it('returns null renderer results without a lease', async () => {
    document.body.innerHTML = '<overlay-adapter-host></overlay-adapter-host>';
    const appRef = await bootstrapApplication(OverlayAdapterHost, {
      providers: [provideZonelessChangeDetection()],
    });
    const owner = createRendererLeaseOwner({
      environmentInjector: appRef.injector as EnvironmentInjector,
      applicationRef: appRef,
      ngZone: appRef.injector.get(NgZone),
      getGeneration: () => ({}),
      isCurrent: () => true,
    });
    const adapted = adaptOverlays(
      {
        loading: {
          render: () => null,
        },
      },
      owner.mountRenderer,
    );
    const host = document.createElement('div');
    const cleanup = adapted?.loading?.render?.({
      host,
      kind: 'loading',
      grid: null,
    });
    expect(host.childNodes.length).toBe(0);
    cleanup?.();
    appRef.destroy();
  });
});
