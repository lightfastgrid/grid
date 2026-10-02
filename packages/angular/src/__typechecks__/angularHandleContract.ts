import type { GridApi } from '@lightfastgrid/core';

import type { UNREADY_HANDLE_METHODS } from '../handle/createUnreadyHandle';
import type {
  AngularGridOverlaysOptions,
  AngularLightFastGridHandle,
} from '../types';

type IsExact<A, B> =
  (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2
    ? (<T>() => T extends B ? 1 : 2) extends <T>() => T extends A ? 1 : 2
      ? true
      : false
    : false;

function assertTrue<T extends true>(_value: T): void {}

assertTrue<
  IsExact<
    Exclude<(typeof UNREADY_HANDLE_METHODS)[number], keyof AngularLightFastGridHandle>,
    never
  >
>(true);
assertTrue<
  IsExact<
    Exclude<keyof AngularLightFastGridHandle, (typeof UNREADY_HANDLE_METHODS)[number]>,
    never
  >
>(true);

declare const handle: AngularLightFastGridHandle;
const api: Omit<GridApi, 'setOverlays'> = handle;
const overlays: AngularGridOverlaysOptions = { loading: { text: 'Loading' } };

handle.setOverlays(overlays);
handle.setOverlays();

void api;
