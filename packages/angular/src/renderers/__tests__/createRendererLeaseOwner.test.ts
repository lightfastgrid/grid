// @vitest-environment jsdom

import '@angular/compiler';

import type { ApplicationRef, EnvironmentInjector } from '@angular/core';
import {
  ErrorHandler,
  NgZone,
  provideZonelessChangeDetection,
  signal,
  type Type,
  type WritableSignal,
} from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { afterEach, describe, expect, it, vi } from 'vitest';

import {
  createRendererLeaseOwner,
  unwrapAngularError,
} from '../createRendererLeaseOwner';

import {
  ASYNC_VALUES,
  BaselineCtorFailHost,
  BOOM,
  CauseFailHost,
  ConstructorFailHost,
  COUNTS,
  createCounts,
  EffectFailHost,
  LaterErrorHost,
  ListenerBus,
  NESTED_MOUNT,
  NestedFailHost,
  NestedInvalidateHost,
  NgOnInitFailHost,
  REACTIVE_LABEL,
  RecordingErrorHandler,
  type ResourceCounts,
  SOURCE,
  SuccessHost,
  TemplateFailHost,
  THEME_TOKEN,
  TICKS,
  UndefinedFailHost,
  UNRELATED,
} from './leaseOwnerFixtures';

function thrownValue(work: () => void): unknown {
  try {
    work();
    return 'did-not-throw';
  } catch (error) {
    return error;
  }
}

async function flushNotifications(): Promise<void> {
  await Promise.resolve();
  await Promise.resolve();
  await new Promise<void>((resolve) => {
    setTimeout(resolve, 0);
  });
}

async function boot<T>(
  component: Type<T>,
  extra: {
    counts?: ResourceCounts;
    boom?: unknown;
    unrelated?: Error;
    source?: WritableSignal<number>;
    reactiveLabel?: WritableSignal<string>;
    ticks?: ListenerBus<number>;
    asyncValues?: ListenerBus<string>;
    nestedMount?: () => void;
    selector: string;
  },
): Promise<{
  appRef: ApplicationRef;
  instance: T;
  handler: RecordingErrorHandler;
  counts: ResourceCounts;
  source: WritableSignal<number>;
  boom: unknown;
  ticks: ListenerBus<number>;
  asyncValues: ListenerBus<string>;
  appHandle: ErrorHandler['handleError'];
}> {
    const handler = new RecordingErrorHandler();
  const counts = extra.counts ?? createCounts();
  const source = extra.source ?? signal(0);
  const boom = extra.boom ?? new Error('lease boom');
  const unrelated = extra.unrelated ?? new Error('unrelated boom');
  const reactiveLabel = extra.reactiveLabel ?? signal('ok');
  const ticks = extra.ticks ?? new ListenerBus<number>();
  const asyncValues = extra.asyncValues ?? new ListenerBus('async-1');
  document.querySelectorAll(extra.selector).forEach((node) => node.remove());
  const root = document.createElement(extra.selector);
  document.body.appendChild(root);
  const appRef = await bootstrapApplication(component, {
    providers: [
      provideZonelessChangeDetection(),
      { provide: ErrorHandler, useValue: handler },
      { provide: COUNTS, useValue: counts },
      { provide: SOURCE, useValue: source },
      { provide: BOOM, useValue: boom },
      { provide: UNRELATED, useValue: unrelated },
      { provide: THEME_TOKEN, useValue: 'dark' },
      { provide: REACTIVE_LABEL, useValue: reactiveLabel },
      { provide: TICKS, useValue: ticks },
      { provide: ASYNC_VALUES, useValue: asyncValues },
      { provide: NESTED_MOUNT, useValue: extra.nestedMount ?? (() => undefined) },
    ],
  });
  return {
    appRef,
    instance: appRef.components[0]!.instance as T,
    handler,
    counts,
    source,
    boom,
    ticks,
    asyncValues,
    appHandle: handler.handleError,
  };
}

function createOwner(appRef: ApplicationRef): {
  owner: ReturnType<typeof createRendererLeaseOwner>;
  invalidate: () => void;
} {
  let generation: object = {};
  let sessionActive = true;
  const owner = createRendererLeaseOwner({
    environmentInjector: appRef.injector as EnvironmentInjector,
    applicationRef: appRef,
    ngZone: appRef.injector.get(NgZone),
    getGeneration: () => generation,
    isCurrent: (started) => sessionActive && started === generation,
  });
  return {
    owner,
    invalidate: () => {
      generation = {};
      sessionActive = false;
    },
  };
}

afterEach(() => {
  vi.restoreAllMocks();
  document.body.replaceChildren();
});

describe('createRendererLeaseOwner', () => {
  it('finishes initial Angular DOM before mountRenderer returns and runs user cleanup once', async () => {
    const { appRef, instance } = await boot(SuccessHost, {
      selector: 'success-host',
    });
    const { owner } = createOwner(appRef);
    const host = document.createElement('div');
    document.body.appendChild(host);
    const userCleanup = vi.fn();
    const cleanup = owner.mountRenderer(host, () => ({
      template: instance.plain.template,
      cleanup: userCleanup,
      context: { rowId: 'r1' },
    }));
    const button = host.querySelector('.cmd');
    expect(button?.textContent).toBe('Go');
    expect(host.contains(button)).toBe(true);
    const mountHost = host.querySelector('lfg-renderer-root') as HTMLElement | null;
    expect(mountHost).not.toBeNull();
    expect(mountHost?.style.display).toBe('contents');
    expect(host.contains(mountHost)).toBe(true);
    const parent = button?.parentElement;
    expect(
      parent === host ||
        parent === mountHost ||
        parent?.tagName.toLowerCase() === 'success-tree',
    ).toBe(true);
    expect(owner.getActiveLeaseCount()).toBe(1);
    expect(owner.getAttachedViewCount()).toBe(1);
    cleanup();
    cleanup();
    expect(userCleanup).toHaveBeenCalledOnce();
    expect(host.querySelector('.cmd')).toBeNull();
    expect(host.querySelector('lfg-renderer-root')).toBeNull();
    expect(host.isConnected).toBe(true);
    expect(owner.getActiveLeaseCount()).toBe(0);
    expect(owner.getAttachedViewCount()).toBe(0);
    appRef.destroy();
  });

  it('preserves declaration bindings, parent DI, nested Default/OnPush, click, and AsyncPipe without forced detectChanges', async () => {
    const asyncValues = new ListenerBus('async-1');
    const { appRef, instance } = await boot(SuccessHost, {
      selector: 'success-host',
      asyncValues,
    });
    const { owner } = createOwner(appRef);
    const host = document.createElement('div');
    document.body.appendChild(host);
    const cleanup = owner.mountRenderer(host, () => ({
      template: instance.rowAction.template,
      context: { rowId: 'row-9' },
    }));
    expect(host.querySelector('.decl')?.textContent).toBe('from-parent');
    expect(host.querySelector('.theme')?.textContent).toBe('dark');
    expect(host.querySelector('.row')?.textContent).toBe('row-9');
    expect(host.querySelector('.default')?.textContent).toBe('from-parent');
    expect(host.querySelector('.onpush')?.textContent).toBe('signal-a');
    expect(host.querySelector('.async')?.textContent).toBe('async-1');
    expect(host.querySelector('.sig')?.textContent).toBe('0');
    (host.querySelector('.inc') as HTMLButtonElement).click();
    await flushNotifications();
    expect(host.querySelector('.sig')?.textContent).toBe('1');
    asyncValues.next('async-2');
    await flushNotifications();
    expect(host.querySelector('.async')?.textContent).toBe('async-2');
    cleanup();
    appRef.destroy();
  });

  it('does not retain a lease when produce throws', async () => {
    const { appRef } = await boot(SuccessHost, { selector: 'success-host' });
    const { owner } = createOwner(appRef);
    const host = document.createElement('div');
    const boom = new Error('produce failed');
    expect(
      thrownValue(() =>
        owner.mountRenderer(host, () => {
          throw boom;
        }),
      ),
    ).toBe(boom);
    expect(owner.getActiveLeaseCount()).toBe(0);
    expect(owner.getAttachedViewCount()).toBe(0);
    expect(host.childNodes.length).toBe(0);
    appRef.destroy();
  });

  it('returns no lease when produce returns null', async () => {
    const { appRef } = await boot(SuccessHost, { selector: 'success-host' });
    const { owner } = createOwner(appRef);
    const host = document.createElement('div');
    const cleanup = owner.mountRenderer(host, () => null);
    expect(owner.getActiveLeaseCount()).toBe(0);
    expect(host.childNodes.length).toBe(0);
    cleanup();
    appRef.destroy();
  });

  it('runs user cleanup when produce returns after invalidation and does not mount', async () => {
    const { appRef, instance } = await boot(SuccessHost, {
      selector: 'success-host',
    });
    const { owner, invalidate } = createOwner(appRef);
    const host = document.createElement('div');
    const userCleanup = vi.fn();
    const cleanup = owner.mountRenderer(host, () => {
      invalidate();
      return {
        template: instance.plain.template,
        cleanup: userCleanup,
        context: { rowId: 'late' },
      };
    });
    expect(userCleanup).toHaveBeenCalledOnce();
    expect(host.querySelector('.cmd')).toBeNull();
    expect(owner.getActiveLeaseCount()).toBe(0);
    cleanup();
    expect(userCleanup).toHaveBeenCalledOnce();
    appRef.destroy();
  });

  it('rejects new mounts after generation invalidation and drains remaining leases', async () => {
    const { appRef, instance } = await boot(SuccessHost, {
      selector: 'success-host',
    });
    const { owner, invalidate } = createOwner(appRef);
    const host = document.createElement('div');
    const userCleanup = vi.fn();
    owner.mountRenderer(host, () => ({
      template: instance.plain.template,
      cleanup: userCleanup,
      context: { rowId: 'live' },
    }));
    expect(owner.getActiveLeaseCount()).toBe(1);
    invalidate();
    const staleHost = document.createElement('div');
    const staleCleanup = owner.mountRenderer(staleHost, () => ({
      template: instance.plain.template,
      context: { rowId: 'stale' },
    }));
    expect(staleHost.querySelector('.cmd')).toBeNull();
    staleCleanup();
    expect(owner.getActiveLeaseCount()).toBe(1);
    owner.drainLeases();
    expect(userCleanup).toHaveBeenCalledOnce();
    expect(owner.getActiveLeaseCount()).toBe(0);
    expect(host.querySelector('.cmd')).toBeNull();
    appRef.destroy();
  });

  it('releases the provisional tree when rendering synchronously invalidates the generation', async () => {
    let generation: object = {};
    const box = {
      invalidate: () => {
        generation = {};
      },
    };
    const nested = await boot(NestedInvalidateHost, {
      selector: 'nested-invalidate-host',
      nestedMount: () => {
        box.invalidate();
      },
    });
    const owner = createRendererLeaseOwner({
      environmentInjector: nested.appRef.injector as EnvironmentInjector,
      applicationRef: nested.appRef,
      ngZone: nested.appRef.injector.get(NgZone),
      getGeneration: () => generation,
      isCurrent: (started) => started === generation,
    });
    const neighborHost = document.createElement('div');
    const failHost = document.createElement('div');
    document.body.append(neighborHost, failHost);
    const neighborCleanup = vi.fn();
    owner.mountRenderer(neighborHost, () => ({
      template: nested.instance.plain.template,
      cleanup: neighborCleanup,
      context: { rowId: 'neighbor' },
    }));
    expect(neighborHost.querySelector('.cmd')).not.toBeNull();
    expect(owner.getActiveLeaseCount()).toBe(1);
    expect(owner.getAttachedViewCount()).toBe(1);

    const userCleanup = vi.fn();
    const cleanup = owner.mountRenderer(failHost, () => ({
      template: nested.instance.rowAction.template,
      cleanup: userCleanup,
      context: { rowId: 'provisional' },
    }));
    expect(userCleanup).toHaveBeenCalledOnce();
    expect(owner.getActiveLeaseCount()).toBe(1);
    expect(owner.getAttachedViewCount()).toBe(1);
    expect(failHost.querySelector('.nested')).toBeNull();
    expect(neighborHost.querySelector('.cmd')).not.toBeNull();
    cleanup();
    expect(userCleanup).toHaveBeenCalledOnce();

    const cleanupError = new Error('provisional cleanup failed');
    const errorCleanup = vi.fn(() => {
      throw cleanupError;
    });
    expect(
      thrownValue(() =>
        owner.mountRenderer(failHost, () => ({
          template: nested.instance.rowAction.template,
          cleanup: errorCleanup,
          context: { rowId: 'provisional-error' },
        })),
      ),
    ).toBe(cleanupError);
    expect(errorCleanup).toHaveBeenCalledOnce();
    expect(owner.getActiveLeaseCount()).toBe(1);
    expect(owner.getAttachedViewCount()).toBe(1);
    expect(failHost.querySelector('.nested')).toBeNull();
    expect(neighborHost.querySelector('.cmd')).not.toBeNull();

    const undefinedCleanup = vi.fn(() => {
      throw undefined;
    });
    expect(
      thrownValue(() =>
        owner.mountRenderer(failHost, () => ({
          template: nested.instance.rowAction.template,
          cleanup: undefinedCleanup,
          context: { rowId: 'provisional-undefined' },
        })),
      ),
    ).toBeUndefined();
    expect(undefinedCleanup).toHaveBeenCalledOnce();
    expect(owner.getActiveLeaseCount()).toBe(1);
    expect(owner.getAttachedViewCount()).toBe(1);
    expect(failHost.querySelector('.nested')).toBeNull();
    expect(neighborHost.querySelector('.cmd')).not.toBeNull();

    owner.drainLeases();
    expect(neighborCleanup).toHaveBeenCalledOnce();
    expect(errorCleanup).toHaveBeenCalledOnce();
    expect(undefinedCleanup).toHaveBeenCalledOnce();
    expect(owner.getActiveLeaseCount()).toBe(0);
    expect(owner.getAttachedViewCount()).toBe(0);
    expect(neighborHost.querySelector('.cmd')).toBeNull();
    nested.appRef.destroy();
  });

  it('attempts user cleanup and view teardown even when user cleanup throws, including undefined', async () => {
    const { appRef, instance } = await boot(SuccessHost, {
      selector: 'success-host',
    });
    const { owner } = createOwner(appRef);
    const host = document.createElement('div');
    const first = new Error('user cleanup failed');
    const cleanup = owner.mountRenderer(host, () => ({
      template: instance.plain.template,
      cleanup: () => {
        throw first;
      },
      context: { rowId: 'x' },
    }));
    expect(host.querySelector('.cmd')?.textContent).toBe('Go');
    expect(thrownValue(cleanup)).toBe(first);
    expect(host.querySelector('.cmd')).toBeNull();
    expect(thrownValue(cleanup)).toBe('did-not-throw');

    const undefinedHost = document.createElement('div');
    const undefinedCleanup = owner.mountRenderer(undefinedHost, () => ({
      template: instance.plain.template,
      cleanup: () => {
        throw undefined;
      },
      context: { rowId: 'u' },
    }));
    expect(thrownValue(undefinedCleanup)).toBeUndefined();
    expect(undefinedHost.querySelector('.cmd')).toBeNull();
    appRef.destroy();
  });

  it('drains remaining leases when one cleanup throws, including undefined', async () => {
    const { appRef, instance } = await boot(SuccessHost, {
      selector: 'success-host',
    });
    const { owner } = createOwner(appRef);
    const firstHost = document.createElement('div');
    const secondHost = document.createElement('div');
    const secondCleanup = vi.fn();
    owner.mountRenderer(firstHost, () => ({
      template: instance.plain.template,
      cleanup: () => {
        throw undefined;
      },
      context: { rowId: 'a' },
    }));
    owner.mountRenderer(secondHost, () => ({
      template: instance.plain.template,
      cleanup: secondCleanup,
      context: { rowId: 'b' },
    }));
    expect(owner.getActiveLeaseCount()).toBe(2);
    expect(thrownValue(() => owner.drainLeases())).toBeUndefined();
    expect(secondCleanup).toHaveBeenCalledOnce();
    expect(firstHost.querySelector('.cmd')).toBeNull();
    expect(secondHost.querySelector('.cmd')).toBeNull();
    expect(owner.getActiveLeaseCount()).toBe(0);
    expect(owner.getAttachedViewCount()).toBe(0);
    appRef.destroy();
  });

  it('matches ordinary Angular constructor-abort DestroyRef behavior as a separate baseline', async () => {
    const counts = createCounts();
    const boom = new Error('baseline boom');
    const handler = new RecordingErrorHandler();
    document.querySelectorAll('baseline-ctor-fail').forEach((node) => node.remove());
    const root = document.createElement('baseline-ctor-fail');
    document.body.appendChild(root);
    const thrown = await (async () => {
      try {
        await bootstrapApplication(BaselineCtorFailHost, {
          providers: [
            provideZonelessChangeDetection(),
            { provide: ErrorHandler, useValue: handler },
            { provide: COUNTS, useValue: counts },
            { provide: SOURCE, useValue: signal(0) },
            { provide: BOOM, useValue: boom },
            { provide: TICKS, useValue: new ListenerBus<number>() },
          ],
        });
        return 'did-not-throw';
      } catch (error) {
        return error;
      }
    })();
    expect(
      thrown === boom || unwrapAngularError(thrown) === boom,
    ).toBe(true);
    expect(counts.children.resource?.destroyRef ?? 0).toBe(0);
    expect(counts.children.resource?.constructorRuns ?? 0).toBeGreaterThanOrEqual(
      1,
    );
    (globalThis as { __lfgBaselineDestroyRef?: number }).__lfgBaselineDestroyRef =
      counts.children.resource?.destroyRef ?? 0;
  });

  const failureCases: Array<{
    name: 'constructor' | 'template' | 'ngOnInit' | 'effect';
    selector: string;
    component: Type<
      | ConstructorFailHost
      | TemplateFailHost
      | NgOnInitFailHost
      | EffectFailHost
    >;
  }> = [
    {
      name: 'constructor',
      selector: 'ctor-fail-host',
      component: ConstructorFailHost,
    },
    {
      name: 'template',
      selector: 'template-fail-host',
      component: TemplateFailHost,
    },
    {
      name: 'ngOnInit',
      selector: 'init-fail-host',
      component: NgOnInitFailHost,
    },
    {
      name: 'effect',
      selector: 'effect-fail-host',
      component: EffectFailHost,
    },
  ];

  for (const failure of failureCases) {
    it(`releases adaptor-owned resources on ${failure.name} failure and leaves neighbors drainable`, async () => {
      const boom = new Error(`${failure.name} boom`);
      const { appRef, instance, handler, counts, source, ticks, appHandle } =
        await boot(failure.component, {
          boom,
          selector: failure.selector,
        });
      const { owner } = createOwner(appRef);
      const failHost = document.createElement('div');
      const neighborHost = document.createElement('div');
      document.body.append(failHost, neighborHost);
      const liveCleanup = vi.fn();
      owner.mountRenderer(neighborHost, () => ({
        template: instance.plain.template,
        cleanup: liveCleanup,
        context: { rowId: 'live' },
      }));
      expect(neighborHost.querySelector('.cmd')).not.toBeNull();
      const attachedBefore = owner.getAttachedViewCount();
      const userCleanup = vi.fn();
      const thrown = thrownValue(() =>
        owner.mountRenderer(failHost, () => ({
          template: instance.rowAction.template,
          cleanup: userCleanup,
          context: { rowId: 'fail' },
        })),
      );
      expect(thrown).toBe(boom);
      expect(handler.handleError).toBe(appHandle);
      expect(userCleanup).toHaveBeenCalledOnce();
      expect(owner.getActiveLeaseCount()).toBe(1);
      expect(owner.getAttachedViewCount()).toBe(attachedBefore);
      expect(failHost.querySelector('.resource')).toBeNull();
      expect(neighborHost.querySelector('.cmd')).not.toBeNull();

      const resource = counts.children.resource ?? createCounts();
      if (failure.name === 'constructor') {
        const baseline = (globalThis as { __lfgBaselineDestroyRef?: number })
          .__lfgBaselineDestroyRef;
        expect(typeof baseline).toBe('number');
        expect(resource.destroyRef).toBe(baseline);
        expect(resource.constructorRuns).toBeGreaterThanOrEqual(1);
        expect(resource.destroyRef).toBe(0);
        const ticksBefore = counts.subscriptionTicks;
        ticks.next(1);
        await flushNotifications();
        expect(counts.subscriptionTicks).toBeGreaterThan(ticksBefore);
      } else {
        expect(resource.destroyRef).toBeGreaterThanOrEqual(1);
        const ticksAfterCleanup = counts.subscriptionTicks;
        ticks.next(1);
        await flushNotifications();
        expect(counts.subscriptionTicks).toBe(ticksAfterCleanup);
      }

      const destroyBefore = counts.destroyRef;
      source.update((value) => value + 1);
      await flushNotifications();
      expect(counts.destroyRef).toBe(destroyBefore);
      const effectAfter = counts.effectRuns;
      source.update((value) => value + 1);
      await flushNotifications();
      expect(counts.effectRuns).toBe(effectAfter);

      owner.drainLeases();
      expect(liveCleanup).toHaveBeenCalledOnce();
      expect(neighborHost.querySelector('.cmd')).toBeNull();
      expect(owner.getActiveLeaseCount()).toBe(0);
      appRef.destroy();
    });
  }

  it('preserves thrown undefined and Error-with-cause without unwrapping cause', async () => {
    const undefinedApp = await boot(UndefinedFailHost, {
      selector: 'undefined-fail-host',
    });
    const { owner } = createOwner(undefinedApp.appRef);
    const host = document.createElement('div');
    const thrown = thrownValue(() =>
      owner.mountRenderer(host, () => ({
        template: undefinedApp.instance.rowAction.template,
        context: { rowId: 'fail' },
      })),
    );
    expect(thrown).toBeUndefined();
    expect(undefinedApp.handler.handleError).toBe(undefinedApp.appHandle);
    expect(owner.getActiveLeaseCount()).toBe(0);
    undefinedApp.appRef.destroy();

    const inner = new Error('inner');
    const outer = new Error('outer');
    (outer as Error & { cause: Error }).cause = inner;
    const causeApp = await boot(CauseFailHost, {
      boom: outer,
      selector: 'cause-fail-host',
    });
    const causeOwner = createOwner(causeApp.appRef).owner;
    const causeHost = document.createElement('div');
    const causeThrown = thrownValue(() =>
      causeOwner.mountRenderer(causeHost, () => ({
        template: causeApp.instance.rowAction.template,
        context: { rowId: 'fail' },
      })),
    );
    expect(causeThrown).toBe(outer);
    expect((causeThrown as Error & { cause: Error }).cause).toBe(inner);
    causeApp.appRef.destroy();
  });

  it('forwards later handler and reactive errors to the application ErrorHandler', async () => {
    const boom = new Error('click boom');
    const { appRef, instance, handler, appHandle } = await boot(LaterErrorHost, {
      boom,
      selector: 'later-error-host',
    });
    const { owner } = createOwner(appRef);
    const host = document.createElement('div');
    document.body.appendChild(host);
    const cleanup = owner.mountRenderer(host, () => ({
      template: instance.clickTpl.template,
      context: { rowId: 'x' },
    }));
    (host.querySelector('.cmd') as HTMLButtonElement).click();
    await flushNotifications();
    expect(
      handler.errors.some(
        (error) => error === boom || unwrapAngularError(error) === boom,
      ),
    ).toBe(true);
    expect(handler.handleError).toBe(appHandle);
    expect(owner.getActiveLeaseCount()).toBe(1);
    expect(host.querySelector('.cmd')).not.toBeNull();
    cleanup();
    appRef.destroy();
  });

  it('forwards later reactive errors without destroying the lease', async () => {
    const boom = new Error('reactive boom');
    const reactiveLabel = signal('ok');
    const { appRef, instance, handler, appHandle } = await boot(LaterErrorHost, {
      boom,
      reactiveLabel,
      selector: 'later-error-host',
    });
    const { owner } = createOwner(appRef);
    const host = document.createElement('div');
    document.body.appendChild(host);
    const cleanup = owner.mountRenderer(host, () => ({
      template: instance.reactiveTpl.template,
      context: { rowId: 'x' },
    }));
    expect(host.querySelector('.ok')?.textContent).toBe('ok');
    reactiveLabel.set('boom');
    appRef.injector.get(NgZone).run(() => undefined);
    await flushNotifications();
    expect(
      handler.errors.some(
        (error) => error === boom || unwrapAngularError(error) === boom,
      ),
    ).toBe(true);
    expect(handler.handleError).toBe(appHandle);
    expect(owner.getActiveLeaseCount()).toBe(1);
    cleanup();
    appRef.destroy();
  });

  it('keeps two leases independent in one application', async () => {
    const boom = new Error('click boom');
    const { appRef, instance, handler, appHandle } = await boot(LaterErrorHost, {
      boom,
      selector: 'later-error-host',
    });
    const { owner } = createOwner(appRef);
    const hostA = document.createElement('div');
    const hostB = document.createElement('div');
    document.body.append(hostA, hostB);
    owner.mountRenderer(hostA, () => ({
      template: instance.clickTpl.template,
      context: { rowId: 'a' },
    }));
    owner.mountRenderer(hostB, () => ({
      template: instance.reactiveTpl.template,
      context: { rowId: 'b' },
    }));
    expect(owner.getActiveLeaseCount()).toBe(2);
    expect(owner.getAttachedViewCount()).toBe(2);
    (hostA.querySelector('.cmd') as HTMLButtonElement).click();
    await flushNotifications();
    expect(
      handler.errors.some(
        (error) => error === boom || unwrapAngularError(error) === boom,
      ),
    ).toBe(true);
    expect(hostB.querySelector('.ok')).not.toBeNull();
    expect(handler.handleError).toBe(appHandle);
    owner.drainLeases();
    expect(owner.getAttachedViewCount()).toBe(0);
    appRef.destroy();
  });

  it('allows a nested mount during capture and does not swallow unrelated application errors', async () => {
    const boom = new Error('nested boom');
    const unrelated = new Error('unrelated during mount');
    const nestedHost = document.createElement('div');
    document.body.appendChild(nestedHost);
    const nestedState: {
      owner?: ReturnType<typeof createRendererLeaseOwner>;
      handler?: RecordingErrorHandler;
      plain?: NestedFailHost['plain'];
    } = {};
    const nested = await boot(NestedFailHost, {
      boom,
      unrelated,
      selector: 'nested-fail-host',
      nestedMount: () => {
        nestedState.handler?.handleError(unrelated);
        const template = nestedState.plain?.template;
        if (template === undefined) {
          throw new Error('expected nested plain template');
        }
        nestedState.owner?.mountRenderer(nestedHost, () => ({
          template,
          context: { rowId: 'nested' },
        }));
      },
    });
    const { owner } = createOwner(nested.appRef);
    nestedState.owner = owner;
    nestedState.handler = nested.handler;
    nestedState.plain = nested.instance.plain;
    const failHost = document.createElement('div');
    document.body.appendChild(failHost);
    const thrown = thrownValue(() =>
      owner.mountRenderer(failHost, () => ({
        template: nested.instance.rowAction.template,
        context: { rowId: 'fail' },
      })),
    );
    expect(thrown).toBe(boom);
    expect(nested.handler.errors.includes(unrelated)).toBe(true);
    expect(nested.handler.handleError).toBe(nested.appHandle);
    expect(nestedHost.querySelector('.cmd')).not.toBeNull();
    expect(failHost.querySelector('.nested')).toBeNull();
    owner.drainLeases();
    nested.appRef.destroy();
  });
});
