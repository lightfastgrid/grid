import { provideZonelessChangeDetection } from '@angular/core';
import { bootstrapApplication, provideClientHydration } from '@angular/platform-browser';
import {
  provideServerRendering,
  renderApplication,
} from '@angular/platform-server';
import { writeFileSync } from 'node:fs';

import { HydrationParent } from './app';

const document =
  '<!DOCTYPE html><html><head></head><body><hydration-parent></hydration-parent></body></html>';
const html = await renderApplication(
  (context) =>
    bootstrapApplication(
      HydrationParent,
      {
        providers: [
          provideZonelessChangeDetection(),
          provideServerRendering(),
          provideClientHydration(),
        ],
      },
      context,
    ),
  { document, url: '/' },
);

if (!html.includes('packed-hydration-parent')) {
  throw new Error('SSR output is missing the surrounding parent DOM');
}
if (!/ngskiphydration|ng-skip-hydration/i.test(html)) {
  throw new Error('SSR grid host is missing its skip-hydration boundary');
}
if (html.includes('lfg-grid-surface')) {
  throw new Error('SSR constructed a Core Grid surface');
}
if (globalThis.__lfgHydrationGridReady !== undefined) {
  throw new Error('SSR emitted gridReady and therefore constructed a Grid');
}
const output = process.env.LFG_SSR_HTML_OUT;
if (!output) {
  throw new Error('LFG_SSR_HTML_OUT is required');
}
writeFileSync(output, html);
console.log('ok packed-ssr-host-only-no-grid');
