import type {
  ApplicationRef,
  ComponentRef,
  EnvironmentInjector,
  NgZone,
  TemplateRef,
} from '@angular/core';
import {
  createComponent,
  createEnvironmentInjector,
  ErrorHandler,
} from '@angular/core';

import type { AngularTemplateContext } from '../types';

import { RendererRoot } from './RendererRoot';

export interface RendererLeaseContent {
  template: TemplateRef<AngularTemplateContext<unknown>>;
  cleanup?: () => void;
  context: unknown;
}

export type MountRenderer = (
  host: HTMLElement,
  produce: () => RendererLeaseContent | null,
) => () => void;

export interface RendererLeaseOwnerOptions {
  environmentInjector: EnvironmentInjector;
  applicationRef: ApplicationRef;
  ngZone: NgZone;
  getGeneration: () => object;
  isCurrent: (generation: object) => boolean;
}

/**
 * Angular sometimes wraps a thrown value in an object that carries
 * `ngOriginalError`. Unwrap that one Angular-specific field once.
 * Do not walk `Error.cause` or `rejection`; those belong to the thrown value.
 */
export function unwrapAngularError(error: unknown): unknown {
  if (
    error instanceof Error &&
    Object.prototype.hasOwnProperty.call(error, 'ngOriginalError')
  ) {
    return (error as Error & { ngOriginalError: unknown }).ngOriginalError;
  }
  return error;
}

class LeaseErrorHandler implements ErrorHandler {
  capturing = true;
  failed = false;
  error: unknown;

  constructor(private readonly parent: ErrorHandler) {}

  handleError(error: unknown): void {
    if (this.capturing) {
      if (!this.failed) {
        this.failed = true;
        this.error = error;
      }
      return;
    }
    this.parent.handleError(error);
  }
}

function runCleanupStep(
  work: () => void,
  state: { failed: boolean; firstError: unknown },
): void {
  try {
    work();
  } catch (error) {
    if (!state.failed) {
      state.failed = true;
      state.firstError = error;
    }
  }
}

const RENDERER_MOUNT_HOST_TAG = 'lfg-renderer-root';

function createLayoutNeutralMountHost(): HTMLElement {
  const mountHost = document.createElement(RENDERER_MOUNT_HOST_TAG);
  mountHost.style.display = 'contents';
  return mountHost;
}

function abandonPartialMount(
  teardown: () => void,
  primaryError: unknown,
): never {
  try {
    teardown();
  } catch {
    // Preserve the renderer construction/mount failure.
  }
  throw primaryError;
}

export function createRendererLeaseOwner(options: RendererLeaseOwnerOptions): {
  mountRenderer: MountRenderer;
  drainLeases: () => void;
  getActiveLeaseCount: () => number;
  getAttachedViewCount: () => number;
} {
  const leases = new Set<() => void>();
  let attachedViews = 0;

  const mountRenderer: MountRenderer = (host, produce) => {
    return options.ngZone.run(() => {
      const generation = options.getGeneration();
      if (!options.isCurrent(generation)) {
        return () => undefined;
      }

      const produced = produce();
      const userCleanup = produced?.cleanup;
      const userCleanupRan = { value: false };

      if (!options.isCurrent(generation)) {
        if (userCleanup !== undefined) {
          userCleanup();
        }
        return () => undefined;
      }

      if (produced === null) {
        return () => undefined;
      }

      const appHandler = options.environmentInjector.get(ErrorHandler);
      const appHandle = appHandler.handleError;
      const leaseHandler = new LeaseErrorHandler(appHandler);

      let leaseInjector: EnvironmentInjector | undefined;
      let rootRef: ComponentRef<RendererRoot> | undefined;
      let mountHost: HTMLElement | undefined;
      let attached = false;

      const teardown = (): void => {
        const state = { failed: false, firstError: undefined as unknown };
        if (!userCleanupRan.value) {
          userCleanupRan.value = true;
          if (userCleanup !== undefined) {
            runCleanupStep(userCleanup, state);
          }
        }
        if (rootRef !== undefined) {
          const mountedRoot = rootRef;
          runCleanupStep(() => {
            mountedRoot.instance.clear();
          }, state);
          runCleanupStep(() => {
            if (attached && !mountedRoot.hostView.destroyed) {
              options.applicationRef.detachView(mountedRoot.hostView);
              attached = false;
              attachedViews -= 1;
            }
          }, state);
          runCleanupStep(() => {
            if (!mountedRoot.hostView.destroyed) {
              mountedRoot.destroy();
            }
          }, state);
        }
        if (mountHost !== undefined && mountHost.isConnected) {
          const node = mountHost;
          runCleanupStep(() => {
            node.remove();
          }, state);
        }
        if (leaseInjector !== undefined) {
          const mountedInjector = leaseInjector;
          runCleanupStep(() => {
            if (!mountedInjector.destroyed) {
              mountedInjector.destroy();
            }
          }, state);
        }
        if (state.failed) {
          throw state.firstError;
        }
      };

      let syncFailed = false;
      let syncError: unknown;
      try {
        leaseInjector = createEnvironmentInjector(
          [{ provide: ErrorHandler, useValue: leaseHandler }],
          options.environmentInjector,
          'lfg-renderer-lease',
        );
        // Core reuses overlay/floating/action hosts. Angular destroy() removes
        // the component host, so mount into a child. Unstyled custom elements
        // are display:inline in Chromium; set contents at creation.
        mountHost = createLayoutNeutralMountHost();
        host.appendChild(mountHost);
        rootRef = createComponent(RendererRoot, {
          environmentInjector: leaseInjector,
          hostElement: mountHost,
        });
        options.applicationRef.attachView(rootRef.hostView);
        attached = true;
        attachedViews += 1;
        rootRef.changeDetectorRef.detectChanges();
        rootRef.instance.render(produced.template, {
          $implicit: produced.context,
        });
        rootRef.changeDetectorRef.detectChanges();
      } catch (error) {
        syncFailed = true;
        syncError = error;
      }
      leaseHandler.capturing = false;

      if (appHandler.handleError !== appHandle) {
        teardown();
        throw new Error(
          'lease mount must not replace the application ErrorHandler.handleError identity',
        );
      }

      if (syncFailed || leaseHandler.failed) {
        const primary = syncFailed
          ? unwrapAngularError(syncError)
          : unwrapAngularError(leaseHandler.error);
        abandonPartialMount(teardown, primary);
      }

      if (!options.isCurrent(generation)) {
        teardown();
        return () => undefined;
      }

      let released = false;
      const release = (): void => {
        if (released) {
          return;
        }
        released = true;
        leases.delete(release);
        teardown();
      };
      leases.add(release);
      return release;
    });
  };

  const drainLeases = (): void => {
    const remaining = [...leases];
    leases.clear();
    const state = { failed: false, firstError: undefined as unknown };
    for (const release of remaining) {
      runCleanupStep(release, state);
    }
    if (state.failed) {
      throw state.firstError;
    }
  };

  return {
    mountRenderer,
    drainLeases,
    getActiveLeaseCount: () => leases.size,
    getAttachedViewCount: () => attachedViews,
  };
}
