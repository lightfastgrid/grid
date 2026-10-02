import { provideZonelessChangeDetection } from '@angular/core';
import {
  bootstrapApplication,
  provideClientHydration,
} from '@angular/platform-browser';

import { HydrationParent } from './app';

const appRef = await bootstrapApplication(HydrationParent, {
  providers: [provideZonelessChangeDetection(), provideClientHydration()],
});

Object.assign(globalThis, {
  __lfgHydrationBooted: true,
  __lfgDestroyHydrationApp: async () => {
    await appRef.destroy();
    globalThis.__lfgHydrationDestroyed = true;
  },
});

declare global {
  var __lfgHydrationBooted: boolean | undefined;
  var __lfgHydrationDestroyed: boolean | undefined;
  var __lfgDestroyHydrationApp: (() => Promise<void>) | undefined;
}
