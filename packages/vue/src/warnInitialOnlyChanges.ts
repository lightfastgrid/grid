import type { VueLightFastGridProps } from './types';

export const INITIAL_ONLY_PROP_NAMES = [
  'getRowId',
  'rowPinning',
  'initialSortModel',
  'suppressRowVirtualization',
  'suppressColumnVirtualization',
] as const satisfies readonly (keyof VueLightFastGridProps)[];

export function warnInitialOnlyChanges(
  previous: Pick<VueLightFastGridProps, (typeof INITIAL_ONLY_PROP_NAMES)[number]>,
  next: VueLightFastGridProps,
  warnedKeys: Set<(typeof INITIAL_ONLY_PROP_NAMES)[number]>,
): void {
  for (const key of INITIAL_ONLY_PROP_NAMES) {
    if (previous[key] === next[key] || warnedKeys.has(key)) {
      continue;
    }
    warnedKeys.add(key);
    if (!isVueLibraryDevelopment()) {
      continue;
    }
    console.warn(
      `LightFastGrid Vue: "${key}" is initial-only. Changing it does not update the live grid. Remount with a new key to apply it.`,
    );
  }
}

function isVueLibraryDevelopment(): boolean {
  return process.env.NODE_ENV !== 'production';
}
