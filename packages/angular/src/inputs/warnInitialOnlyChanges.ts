import type { AngularLightFastGridInputs } from '../types';

export const INITIAL_ONLY_INPUT_NAMES = [
  'getRowId',
  'rowPinning',
  'initialSortModel',
  'suppressRowVirtualization',
  'suppressColumnVirtualization',
] as const satisfies readonly (keyof AngularLightFastGridInputs)[];

export function warnInitialOnlyChanges(
  previous: Pick<
    AngularLightFastGridInputs,
    (typeof INITIAL_ONLY_INPUT_NAMES)[number]
  >,
  next: AngularLightFastGridInputs,
  warnedKeys: Set<(typeof INITIAL_ONLY_INPUT_NAMES)[number]>,
): void {
  for (const key of INITIAL_ONLY_INPUT_NAMES) {
    if (previous[key] === next[key] || warnedKeys.has(key)) {
      continue;
    }
    warnedKeys.add(key);
    if (!isAngularLibraryDevelopment()) {
      continue;
    }
    console.warn(
      `LightFastGrid Angular: "${key}" is initial-only. Changing it does not update the live grid. Remount with a new key to apply it.`,
    );
  }
}

function isAngularLibraryDevelopment(): boolean {
  return process.env.NODE_ENV !== 'production';
}
