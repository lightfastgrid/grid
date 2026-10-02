import {
  Component,
  provideZoneChangeDetection,
  provideZonelessChangeDetection,
} from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { LightFastGridComponent } from '@lightfastgrid/angular';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [LightFastGridComponent],
  template: `<light-fast-grid [rows]="rows" (gridReady)="onReady()" />`,
})
class PackedApp {
  readonly rows = [{ id: '1' }];
  onReady(): void {
    globalThis.__lfgPackedReady = (globalThis.__lfgPackedReady ?? 0) + 1;
  }
}

export async function bootPackedApp(zoneless: boolean): Promise<void> {
  const appRef = await bootstrapApplication(PackedApp, {
    providers: [
      zoneless
        ? provideZonelessChangeDetection()
        : provideZoneChangeDetection(),
    ],
  });
  const host = document.querySelector('light-fast-grid');
  if (!host) {
    throw new Error('packed app did not render light-fast-grid');
  }
  if (
    host.getAttribute('ngskiphydration') === null &&
    host.getAttribute('ngSkipHydration') === null
  ) {
    const html = host.outerHTML;
    if (
      !html.toLowerCase().includes('ngskiphydration') &&
      !html.includes('ng-skip-hydration')
    ) {
      throw new Error(`packed host missing skip-hydration marker: ${html}`);
    }
  }
  await new Promise<void>((resolve, reject) => {
    const deadline = Date.now() + 5_000;
    const check = (): void => {
      if (globalThis.__lfgPackedReady === 1) {
        resolve();
        return;
      }
      if (Date.now() >= deadline) {
        reject(new Error('packed app did not emit exactly one gridReady'));
        return;
      }
      setTimeout(check, 0);
    };
    check();
  });
  if (document.querySelectorAll('.lfg-grid-surface').length !== 1) {
    throw new Error('packed app did not construct exactly one client Grid');
  }
  await appRef.destroy();
  if (document.querySelector('.lfg-grid-surface') !== null) {
    throw new Error('packed app did not tear down its client Grid');
  }
}

declare global {
  var __lfgPackedReady: number | undefined;
}
