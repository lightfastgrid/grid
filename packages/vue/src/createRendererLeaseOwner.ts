import {
  type AppContext,
  h,
  isVNode,
  onErrorCaptured,
  render,
  type VNode,
  type VNodeChild,
} from 'vue';

import type { VueRenderResult } from './types';

export type MountRenderer = (
  host: HTMLElement,
  produce: () => VueRenderResult,
) => () => void;

export function isVueRenderResultObject(
  value: VueRenderResult,
): value is { node: VNodeChild; cleanup?: () => void } {
  return (
    typeof value === 'object' &&
    value !== null &&
    !Array.isArray(value) &&
    !isVNode(value) &&
    'node' in value
  );
}

function createRendererVNode(
  child: VNodeChild,
  appContext: AppContext | null,
): {
  vnode: VNode;
  descendantFailure: {
    capturing: boolean;
    failed: boolean;
    error: unknown;
  };
} {
  const descendantFailure = {
    capturing: true,
    failed: false,
    error: undefined as unknown,
  };
  const vnode = h({
    name: 'LightFastGridRendererRoot',
    setup() {
      onErrorCaptured((error) => {
        if (!descendantFailure.capturing) {
          return;
        }
        if (!descendantFailure.failed) {
          descendantFailure.failed = true;
          descendantFailure.error = error;
        }
        return false;
      });
      return () => child;
    },
  });
  if (appContext !== null) {
    vnode.appContext = appContext;
  }
  return { vnode, descendantFailure };
}

function teardownLease(
  userCleanup: (() => void) | undefined,
  host: HTMLElement,
  userCleanupRan: { value: boolean },
): void {
  let failed = false;
  let firstError: unknown;
  if (!userCleanupRan.value) {
    userCleanupRan.value = true;
    if (userCleanup !== undefined) {
      try {
        userCleanup();
      } catch (error) {
        failed = true;
        firstError = error;
      }
    }
  }
  try {
    render(null, host);
  } catch (error) {
    if (!failed) {
      failed = true;
      firstError = error;
    }
  }
  if (failed) {
    throw firstError;
  }
}

function abandonPartialMount(
  userCleanup: (() => void) | undefined,
  host: HTMLElement,
  userCleanupRan: { value: boolean },
  primaryError: unknown,
): never {
  try {
    teardownLease(userCleanup, host, userCleanupRan);
  } catch {
    // Preserve the renderer construction/mount failure.
  }
  throw primaryError;
}

export function createRendererLeaseOwner(options: {
  getAppContext: () => AppContext | null;
  getGeneration: () => number;
  isCurrent: (generation: number) => boolean;
}): {
  mountRenderer: MountRenderer;
  drainLeases: () => void;
  getActiveLeaseCount: () => number;
} {
  const leases = new Set<() => void>();

  const mountRenderer: MountRenderer = (host, produce) => {
    const generation = options.getGeneration();
    if (!options.isCurrent(generation)) {
      return () => undefined;
    }

    const produced = produce();

    const userCleanup = isVueRenderResultObject(produced)
      ? produced.cleanup
      : undefined;
    const child = isVueRenderResultObject(produced) ? produced.node : produced;

    if (!options.isCurrent(generation)) {
      if (userCleanup !== undefined) {
        userCleanup();
      }
      return () => undefined;
    }

    const { vnode, descendantFailure } = createRendererVNode(
      child,
      options.getAppContext(),
    );

    const userCleanupRan = { value: false };
    try {
      render(vnode, host);
    } catch (error) {
      descendantFailure.capturing = false;
      abandonPartialMount(userCleanup, host, userCleanupRan, error);
    }
    descendantFailure.capturing = false;

    if (descendantFailure.failed) {
      abandonPartialMount(
        userCleanup,
        host,
        userCleanupRan,
        descendantFailure.error,
      );
    }

    if (!options.isCurrent(generation)) {
      try {
        teardownLease(userCleanup, host, userCleanupRan);
      } catch {
        // Stale work is rejected; do not retain a lease.
      }
      return () => undefined;
    }

    let released = false;
    const release = (): void => {
      if (released) {
        return;
      }
      released = true;
      leases.delete(release);
      teardownLease(userCleanup, host, userCleanupRan);
    };
    leases.add(release);
    return release;
  };

  const drainLeases = (): void => {
    const remaining = [...leases];
    leases.clear();
    let failed = false;
    let firstError: unknown;
    for (const release of remaining) {
      try {
        release();
      } catch (error) {
        if (!failed) {
          failed = true;
          firstError = error;
        }
      }
    }
    if (failed) {
      throw firstError;
    }
  };

  return {
    mountRenderer,
    drainLeases,
    getActiveLeaseCount: () => leases.size,
  };
}
