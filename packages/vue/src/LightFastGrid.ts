import type {
  Grid,
  LightFastGridBeforeCellEditCommitEvent,
} from '@lightfastgrid/core';
import {
  defineComponent,
  getCurrentInstance,
  h,
  mergeProps,
  onMounted,
  onUnmounted,
  ref,
  watch,
} from 'vue';

import { buildCoreGridOptions } from './buildCoreGridOptions';
import { cleanupGridLifecycle } from './cleanupGridLifecycle';
import { createGridEventBridge } from './createGridEventBridge';
import { createGridHandle } from './createGridHandle';
import { createMountedGrid } from './createMountedGrid';
import { createRendererLeaseOwner } from './createRendererLeaseOwner';
import { GRID_EMITS, GRID_PROP_NAMES } from './gridRuntimeContract';
import {
  liveInputGetters,
  reconcileGridInputs,
  seedGridInputSnapshot,
} from './reconcileGridInputs';
import type { VueLightFastGridProps } from './types';
import type { INITIAL_ONLY_PROP_NAMES } from './warnInitialOnlyChanges';
import { warnInitialOnlyChanges } from './warnInitialOnlyChanges';

import '@lightfastgrid/core/themes/default.css';

function resolveHostHeight(height: VueLightFastGridProps['height']): string {
  if (height === undefined) {
    return '100%';
  }
  if (typeof height === 'number') {
    return `${height}px`;
  }
  return height;
}

export const LightFastGrid = defineComponent({
  name: 'LightFastGrid',
  inheritAttrs: false,
  props: [...GRID_PROP_NAMES],
  emits: GRID_EMITS,
  setup(props: VueLightFastGridProps, { attrs, emit, expose }) {
    const hostRef = ref<HTMLElement | null>(null);
    const appContext = getCurrentInstance()?.appContext ?? null;
    let sessionActive = false;
    let generation = 0;
    let grid: Grid | null = null;
    let unsubscribe: (() => void) | undefined;
    let ready = false;
    let snapshot = seedGridInputSnapshot(props);
    const warnedInitialOnly = new Set<(typeof INITIAL_ONLY_PROP_NAMES)[number]>();
    const leaseOwner = createRendererLeaseOwner({
      getAppContext: () => appContext,
      getGeneration: () => generation,
      isCurrent: (started) => sessionActive && started === generation,
    });

    const isLive = (): boolean => sessionActive && ready && grid !== null;

    const handle = createGridHandle(
      () => (isLive() ? grid : null),
      leaseOwner.mountRenderer,
    );
    expose(handle);

    const invokeBeforeCellEditCommit = (
      event: LightFastGridBeforeCellEditCommitEvent,
    ): void => {
      props.onBeforeCellEditCommit?.(event);
    };

    const eventBridge = createGridEventBridge(
      emit,
      () => {
        if (!sessionActive || grid === null) {
          return;
        }
        ready = true;
      },
      isLive,
    );

    const stopWatch = watch(
      liveInputGetters(props),
      () => {
        if (!isLive() || grid === null) {
          return;
        }
        warnInitialOnlyChanges(snapshot, props, warnedInitialOnly);
        reconcileGridInputs(
          grid,
          props,
          snapshot,
          isLive,
          invokeBeforeCellEditCommit,
          leaseOwner.mountRenderer,
        );
      },
      { flush: 'pre', deep: false },
    );

    const invalidateGeneration = (): void => {
      generation += 1;
      sessionActive = false;
      ready = false;
      stopWatch();
      grid = null;
      unsubscribe = undefined;
    };

    const dispose = (): void => {
      const mounted = grid;
      const mountedUnsubscribe = unsubscribe;
      invalidateGeneration();
      let failed = false;
      let firstError: unknown;
      try {
        if (mounted !== null) {
          cleanupGridLifecycle(mounted, mountedUnsubscribe);
        }
      } catch (error) {
        failed = true;
        firstError = error;
      }
      try {
        leaseOwner.drainLeases();
      } catch (error) {
        if (!failed) {
          failed = true;
          firstError = error;
        }
      }
      if (failed) {
        throw firstError;
      }
    };

    onMounted(() => {
      const host = hostRef.value;
      if (host === null) {
        return;
      }
      sessionActive = true;
      ready = false;
      snapshot = seedGridInputSnapshot(props);
      warnedInitialOnly.clear();
      const hook =
        props.onBeforeCellEditCommit === undefined
          ? undefined
          : invokeBeforeCellEditCommit;
      try {
        const mounted = createMountedGrid(
          host,
          buildCoreGridOptions(props, hook, leaseOwner.mountRenderer),
          () => eventBridge,
          (instance) => {
            grid = instance;
          },
          invalidateGeneration,
          leaseOwner.drainLeases,
        );
        unsubscribe = mounted.unsubscribe;
      } catch (error) {
        invalidateGeneration();
        throw error;
      }
    });

    onUnmounted(() => {
      dispose();
    });

    return () =>
      h(
        'div',
        mergeProps(
          {
            ref: hostRef,
            style: {
              width: '100%',
              height: resolveHostHeight(props.height),
              minHeight: 0,
              display: 'flex',
              flexDirection: 'column',
            },
          },
          attrs,
        ),
      );
  },
});
