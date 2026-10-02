import { bootstrapApplication } from '@angular/platform-browser';

import { DefaultShellComponent } from './shell/default-shell.component';
import { appConfig } from './app.config';

export function bootstrapDefaultEntry(): Promise<void> {
  return bootstrapApplication(DefaultShellComponent, appConfig).then(() => undefined);
}
