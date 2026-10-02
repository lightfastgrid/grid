// @vitest-environment jsdom

import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  type AppContext,
  createApp,
  defineComponent,
  getCurrentInstance,
  h,
  inject,
  nextTick,
  onBeforeUnmount,
  onScopeDispose,
  ref,
  watchEffect,
} from 'vue';

import { createRendererLeaseOwner } from '../createRendererLeaseOwner';

function thrownValue(work: () => void): unknown {
  try {
    work();
    return 'did-not-throw';
  } catch (error) {
    return error;
  }
}

function createOwner(options?: {
  getAppContext?: () => AppContext | null;
}): {
  owner: ReturnType<typeof createRendererLeaseOwner>;
  invalidate: () => void;
} {
  let generation = 0;
  let sessionActive = true;
  const owner = createRendererLeaseOwner({
    getAppContext: options?.getAppContext ?? (() => null),
    getGeneration: () => generation,
    isCurrent: (started) => sessionActive && started === generation,
  });
  return {
    owner,
    invalidate: () => {
      generation += 1;
      sessionActive = false;
    },
  };
}

function createThrowingChild(
  source: { value: number },
  counts: { effectRuns: number; disposeRuns: number },
  error: unknown,
  mode: 'setup' | 'render',
) {
  return defineComponent({
    setup() {
      watchEffect(() => {
        void source.value;
        counts.effectRuns += 1;
      });
      onScopeDispose(() => {
        counts.disposeRuns += 1;
      });
      if (mode === 'setup') {
        throw error;
      }
      return () => {
        throw error;
      };
    },
  });
}

function createAppContextHarness(): {
  appContext: AppContext;
  handled: unknown[];
  dispose: () => void;
} {
  const root = document.createElement('div');
  document.body.appendChild(root);
  const handled: unknown[] = [];
  const captured: { appContext: AppContext | null } = { appContext: null };
  const app = createApp({
    setup() {
      captured.appContext = getCurrentInstance()?.appContext ?? null;
      return () => h('div');
    },
  });
  app.config.errorHandler = (error) => {
    handled.push(error);
  };
  app.mount(root);
  if (captured.appContext === null) {
    app.unmount();
    root.remove();
    throw new Error('Missing appContext');
  }
  return {
    appContext: captured.appContext,
    handled,
    dispose: () => {
      app.unmount();
      root.remove();
    },
  };
}

afterEach(() => {
  vi.restoreAllMocks();
  document.body.replaceChildren();
});

describe('createRendererLeaseOwner', () => {
  it('finishes initial Vue DOM before mountRenderer returns', () => {
    const { owner } = createOwner();
    const host = document.createElement('div');
    const cleanup = owner.mountRenderer(host, () =>
      h('button', { class: 'cmd', type: 'button' }, 'Go'),
    );
    expect(host.querySelector('.cmd')?.textContent).toBe('Go');
    expect(owner.getActiveLeaseCount()).toBe(1);
    cleanup();
    expect(host.querySelector('.cmd')).toBeNull();
    expect(owner.getActiveLeaseCount()).toBe(0);
  });

  it('normalizes VNodeChild and { node, cleanup } results and runs user cleanup once', () => {
    const { owner } = createOwner();
    const host = document.createElement('div');
    const userCleanup = vi.fn();
    const cleanup = owner.mountRenderer(host, () => ({
      node: ['Hello', h('span', { class: 'n' }, 'World')],
      cleanup: userCleanup,
    }));
    expect(host.textContent).toContain('Hello');
    expect(host.querySelector('.n')?.textContent).toBe('World');
    cleanup();
    cleanup();
    expect(userCleanup).toHaveBeenCalledOnce();
    expect(host.textContent).toBe('');
  });

  it('attempts user cleanup and Vue unmount even when user cleanup throws and preserves the first failure', () => {
    const { owner } = createOwner();
    const host = document.createElement('div');
    const first = new Error('user cleanup failed');
    const cleanup = owner.mountRenderer(host, () => ({
      node: h('span', { class: 'n' }, 'x'),
      cleanup: () => {
        throw first;
      },
    }));
    expect(host.querySelector('.n')?.textContent).toBe('x');
    expect(thrownValue(cleanup)).toBe(first);
    expect(host.querySelector('.n')).toBeNull();
    expect(thrownValue(cleanup)).toBe('did-not-throw');
  });

  it('does not retain a lease when renderer construction fails', () => {
    const { owner } = createOwner();
    const host = document.createElement('div');
    expect(
      thrownValue(() =>
        owner.mountRenderer(host, () => {
          throw new Error('produce failed');
        }),
      ),
    ).toEqual(expect.objectContaining({ message: 'produce failed' }));
    expect(owner.getActiveLeaseCount()).toBe(0);
    expect(host.childNodes.length).toBe(0);
  });

  it('releases Vue scopes and effects when a child setup throws before the root is registered', async () => {
    const { owner } = createOwner();
    const host = document.createElement('div');
    const source = ref(0);
    const counts = { effectRuns: 0, disposeRuns: 0 };
    const boom = new Error('setup boom');
    const Child = createThrowingChild(source, counts, boom, 'setup');
    const userCleanup = vi.fn();
    expect(
      thrownValue(() =>
        owner.mountRenderer(host, () => ({
          node: h(Child),
          cleanup: userCleanup,
        })),
      ),
    ).toBe(boom);
    expect(owner.getActiveLeaseCount()).toBe(0);
    expect(userCleanup).toHaveBeenCalledOnce();
    expect(counts.disposeRuns).toBe(1);
    expect(host.childNodes.length).toBe(0);
    const effectRunsAfterDispose = counts.effectRuns;
    source.value += 1;
    await nextTick();
    expect(counts.effectRuns).toBe(effectRunsAfterDispose);
    expect(counts.disposeRuns).toBe(1);
    owner.drainLeases();
    expect(userCleanup).toHaveBeenCalledOnce();
    expect(counts.disposeRuns).toBe(1);
  });

  it('releases Vue scopes and effects when a child render function throws', async () => {
    const { owner } = createOwner();
    const host = document.createElement('div');
    const source = ref(0);
    const counts = { effectRuns: 0, disposeRuns: 0 };
    const boom = new Error('render boom');
    const Child = createThrowingChild(source, counts, boom, 'render');
    expect(
      thrownValue(() => owner.mountRenderer(host, () => h(Child))),
    ).toBe(boom);
    expect(owner.getActiveLeaseCount()).toBe(0);
    expect(counts.disposeRuns).toBe(1);
    expect(host.childNodes.length).toBe(0);
    const effectRunsAfterDispose = counts.effectRuns;
    source.value += 1;
    await nextTick();
    expect(counts.effectRuns).toBe(effectRunsAfterDispose);
    expect(counts.disposeRuns).toBe(1);
  });

  it('drains remaining leases after a partial-setup failure', async () => {
    const { owner } = createOwner();
    const liveHost = document.createElement('div');
    const failHost = document.createElement('div');
    const source = ref(0);
    const counts = { effectRuns: 0, disposeRuns: 0 };
    const boom = new Error('setup boom');
    const Child = createThrowingChild(source, counts, boom, 'setup');
    const liveCleanup = vi.fn();
    owner.mountRenderer(liveHost, () => ({
      node: h('span', { class: 'live' }, 'open'),
      cleanup: liveCleanup,
    }));
    expect(
      thrownValue(() => owner.mountRenderer(failHost, () => h(Child))),
    ).toBe(boom);
    expect(owner.getActiveLeaseCount()).toBe(1);
    expect(counts.disposeRuns).toBe(1);
    expect(liveHost.querySelector('.live')?.textContent).toBe('open');
    owner.drainLeases();
    expect(liveCleanup).toHaveBeenCalledOnce();
    expect(liveHost.querySelector('.live')).toBeNull();
    expect(owner.getActiveLeaseCount()).toBe(0);
    const effectRunsAfterDispose = counts.effectRuns;
    source.value += 1;
    await nextTick();
    expect(counts.effectRuns).toBe(effectRunsAfterDispose);
    expect(counts.disposeRuns).toBe(1);
  });

  it('rejects stale work after generation invalidation and drains remaining leases', () => {
    const { owner, invalidate } = createOwner();
    const host = document.createElement('div');
    const userCleanup = vi.fn();
    owner.mountRenderer(host, () => ({
      node: h('span', { class: 'live' }, 'open'),
      cleanup: userCleanup,
    }));
    expect(owner.getActiveLeaseCount()).toBe(1);
    invalidate();
    const staleHost = document.createElement('div');
    const staleCleanup = owner.mountRenderer(staleHost, () =>
      h('span', { class: 'stale' }, 'nope'),
    );
    expect(staleHost.querySelector('.stale')).toBeNull();
    staleCleanup();
    expect(owner.getActiveLeaseCount()).toBe(1);
    owner.drainLeases();
    expect(userCleanup).toHaveBeenCalledOnce();
    expect(owner.getActiveLeaseCount()).toBe(0);
    expect(host.querySelector('.live')).toBeNull();
  });

  it('runs user cleanup when produce returns after invalidation and does not mount', () => {
    const { owner, invalidate } = createOwner();
    const host = document.createElement('div');
    const userCleanup = vi.fn();
    const cleanup = owner.mountRenderer(host, () => {
      invalidate();
      return {
        node: h('span', { class: 'late' }, 'nope'),
        cleanup: userCleanup,
      };
    });
    expect(userCleanup).toHaveBeenCalledOnce();
    expect(host.querySelector('.late')).toBeNull();
    expect(owner.getActiveLeaseCount()).toBe(0);
    cleanup();
    expect(userCleanup).toHaveBeenCalledOnce();
  });

  it('drains remaining leases when one cleanup throws, including undefined', () => {
    const { owner } = createOwner();
    const firstHost = document.createElement('div');
    const secondHost = document.createElement('div');
    const secondCleanup = vi.fn();
    owner.mountRenderer(firstHost, () => ({
      node: h('span', { class: 'a' }, 'a'),
      cleanup: () => {
        throw undefined;
      },
    }));
    owner.mountRenderer(secondHost, () => ({
      node: h('span', { class: 'b' }, 'b'),
      cleanup: secondCleanup,
    }));
    expect(thrownValue(() => owner.drainLeases())).toBeUndefined();
    expect(secondCleanup).toHaveBeenCalledOnce();
    expect(firstHost.querySelector('.a')).toBeNull();
    expect(secondHost.querySelector('.b')).toBeNull();
    expect(owner.getActiveLeaseCount()).toBe(0);
  });

  it('propagates a button handler throw after successful mount to app.config.errorHandler', () => {
    const harness = createAppContextHarness();
    const boom = new Error('click boom');
    const { owner } = createOwner({
      getAppContext: () => harness.appContext,
    });
    const host = document.createElement('div');
    const Child = defineComponent({
      setup() {
        return () =>
          h(
            'button',
            {
              class: 'cmd',
              type: 'button',
              onClick: () => {
                throw boom;
              },
            },
            'Go',
          );
      },
    });
    const cleanup = owner.mountRenderer(host, () => h(Child));
    expect(host.querySelector('.cmd')?.textContent).toBe('Go');
    (host.querySelector('.cmd') as HTMLButtonElement).click();
    expect(harness.handled).toEqual([boom]);
    expect(owner.getActiveLeaseCount()).toBe(1);
    expect(host.querySelector('.cmd')?.textContent).toBe('Go');
    cleanup();
    harness.dispose();
  });

  it('propagates a reactive render throw after successful mount to app.config.errorHandler', async () => {
    const harness = createAppContextHarness();
    const boom = new Error('reactive render boom');
    const source = ref(0);
    const { owner } = createOwner({
      getAppContext: () => harness.appContext,
    });
    const host = document.createElement('div');
    const Child = defineComponent({
      setup() {
        return () => {
          if (source.value > 0) {
            throw boom;
          }
          return h('span', { class: 'ok' }, 'ok');
        };
      },
    });
    const cleanup = owner.mountRenderer(host, () => h(Child));
    expect(host.querySelector('.ok')?.textContent).toBe('ok');
    source.value += 1;
    await nextTick();
    expect(harness.handled).toEqual([boom]);
    expect(owner.getActiveLeaseCount()).toBe(1);
    cleanup();
    harness.dispose();
  });

  it('keeps teardown errors observable while cleanup still completes', () => {
    const harness = createAppContextHarness();
    const unmountError = new Error('unmount boom');
    const userError = new Error('user cleanup failed');
    const { owner } = createOwner({
      getAppContext: () => harness.appContext,
    });
    const host = document.createElement('div');
    const userCleanup = vi.fn(() => {
      throw userError;
    });
    const Child = defineComponent({
      setup() {
        onBeforeUnmount(() => {
          throw unmountError;
        });
        return () => h('span', { class: 'n' }, 'x');
      },
    });
    const cleanup = owner.mountRenderer(host, () => ({
      node: h(Child),
      cleanup: userCleanup,
    }));
    expect(host.querySelector('.n')?.textContent).toBe('x');
    expect(thrownValue(cleanup)).toBe(userError);
    expect(userCleanup).toHaveBeenCalledOnce();
    expect(host.querySelector('.n')).toBeNull();
    expect(harness.handled).toEqual([unmountError]);
    expect(thrownValue(cleanup)).toBe('did-not-throw');
    harness.dispose();
  });

  it('copies appContext so independently mounted children see app provides', () => {
    const root = document.createElement('div');
    document.body.appendChild(root);
    let appContext: AppContext | null = null;
    const Child = defineComponent({
      setup() {
        const theme = inject('theme', 'missing');
        return () => h('span', { class: 'theme' }, String(theme));
      },
    });
    const app = createApp({
      setup() {
        appContext = getCurrentInstance()?.appContext ?? null;
        return () => h('div');
      },
    });
    app.provide('theme', 'dark');
    app.mount(root);
    const { owner } = createOwner({
      getAppContext: () => appContext,
    });
    const host = document.createElement('div');
    owner.mountRenderer(host, () => h(Child));
    expect(host.querySelector('.theme')?.textContent).toBe('dark');
    owner.drainLeases();
    app.unmount();
  });
});
