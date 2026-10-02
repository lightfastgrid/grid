import { bootOutputApp } from './output-app';
import { bootRendererApp } from './renderer-app';

const params = new URLSearchParams(location.search);
const zoneless = params.get('zoneless') === '1';
const kind = params.get('kind') ?? 'output';

const boot = kind === 'renderer' ? bootRendererApp : bootOutputApp;

boot(zoneless)
  .then(() => {
    Object.assign(globalThis, { __lfgReady: true });
  })
  .catch((error: unknown) => {
    Object.assign(globalThis, {
      __lfgReady: false,
      __lfgError: error instanceof Error ? error.message : String(error),
    });
    throw error;
  });
