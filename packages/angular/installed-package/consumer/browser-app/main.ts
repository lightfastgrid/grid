import { bootAcceptanceApp } from './acceptance-app';

const params = new URLSearchParams(location.search);
const zoneless = params.get('zoneless') === '1';

bootAcceptanceApp(zoneless)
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
