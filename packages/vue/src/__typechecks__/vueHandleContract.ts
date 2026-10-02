import type { GridApi } from '@lightfastgrid/core';

import type { UNREADY_HANDLE_METHODS } from '../createUnreadyHandle';
import type {
  VueGridOverlaysOptions,
  VueLightFastGridHandle,
} from '../types';

type IsExact<A, B> =
  (<T>() => T extends A ? 1 : 2) extends (<T>() => T extends B ? 1 : 2)
    ? (<T>() => T extends B ? 1 : 2) extends (<T>() => T extends A ? 1 : 2)
      ? true
      : false
    : false;

function assertTrue<T extends true>(_value: T): void {}

assertTrue<
  IsExact<
    Exclude<(typeof UNREADY_HANDLE_METHODS)[number], keyof VueLightFastGridHandle>,
    never
  >
>(true);
assertTrue<
  IsExact<
    Exclude<keyof VueLightFastGridHandle, (typeof UNREADY_HANDLE_METHODS)[number]>,
    never
  >
>(true);

declare const handle: VueLightFastGridHandle;
const api: Omit<GridApi, 'setOverlays'> = handle;
const overlays: VueGridOverlaysOptions = { loading: { text: 'Loading' } };

handle.setOverlays(overlays);
handle.setOverlays();

void api;
