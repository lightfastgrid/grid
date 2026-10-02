import { chromium } from '@playwright/test';

const url = process.argv[2];
if (typeof url !== 'string' || url.length === 0) {
  throw new Error('Usage: node browser-check.mjs <url>');
}

const browser = await chromium.launch({ headless: true });
const page = await browser.newPage();

await page.addInitScript(() => {
  const OriginalWorker = window.Worker;
  window.__lfgWorkerUrls = [];
  window.Worker = class extends OriginalWorker {
    constructor(scriptURL, options) {
      window.__lfgWorkerUrls.push(String(scriptURL));
      super(scriptURL, options);
    }
  };
});

try {
  await page.goto(url, { waitUntil: 'networkidle' });
  await page.locator('.lfg-grid-surface').waitFor();

  const theme = await page.evaluate(() => {
    const el = document.querySelector('.lfg-grid');
    if (el === null) {
      return null;
    }
    const styles = getComputedStyle(el);
    return {
      display: styles.display,
      trigger: styles.getPropertyValue('--lfg-header-trigger-size').trim(),
    };
  });
  if (theme === null || theme.display !== 'flex' || theme.trigger !== '20px') {
    throw new Error(`Theme CSS did not apply: ${JSON.stringify(theme)}`);
  }

  await page.waitForFunction(() => window.__lfgHandle != null);
  await page.evaluate(() => {
    const handle = window.__lfgHandle;
    if (handle == null) {
      throw new Error('Grid handle was not ready');
    }
    handle.setSortModel([{ field: 'customer', sort: 'asc' }]);
  });

  await page.waitForFunction(
    () =>
      (window.__lfgWorkerUrls ?? []).some((entry) => entry.includes('sortWorker')),
    null,
    { timeout: 20_000 },
  );

  const workerUrls = await page.evaluate(() => window.__lfgWorkerUrls ?? []);
  const surfaceCount = await page.locator('.lfg-grid-surface').count();
  if (surfaceCount !== 1) {
    throw new Error(`Expected one Grid surface, found ${surfaceCount}`);
  }

  await page.locator('#toggle-grid').click();
  await page.waitForFunction(() => document.querySelector('.lfg-grid-surface') === null);

  await page.locator('#toggle-grid').click();
  await page.locator('.lfg-grid-surface').waitFor();

  console.log(
    JSON.stringify({
      theme,
      workerUrls,
      surfacesAfterRemount: await page.locator('.lfg-grid-surface').count(),
    }),
  );
} finally {
  await browser.close();
}
