import { bootstrapApplication } from '@angular/platform-browser';

import { LegacyShellComponent } from './shell/legacy-shell.component';
import { appConfig } from './app.config';

export function bootstrapLegacyEntry(): Promise<void> {
  return bootstrapApplication(LegacyShellComponent, appConfig).then(() => undefined);
}
