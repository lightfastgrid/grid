import { createRequire } from 'node:module';
import { join } from 'node:path';

import {
  createMissingSortWorkerError,
  wrapBrowserAcceptanceError,
} from './lib/worker-mutation-guard.mjs';

const LAYOUT_PROBE_SOURCE = `(() => {
  function almostEqual(a, b, epsilon) {
    return Math.abs(a - b) <= epsilon;
  }
  function box(el) {
    return el.getBoundingClientRect();
  }
  function overlaps(a, b, pad) {
    return (
      a.left < b.right + pad &&
      a.right > b.left - pad &&
      a.top < b.bottom + pad &&
      a.bottom > b.top - pad
    );
  }
  function containsBox(outer, inner, pad) {
    return (
      inner.left >= outer.left - pad &&
      inner.right <= outer.right + pad &&
      inner.top >= outer.top - pad &&
      inner.bottom <= outer.bottom + pad
    );
  }
  globalThis.measurePopupLayout = function measurePopupLayout(
    triggerSelector,
    contentSelector,
  ) {
    const trigger = document.querySelector(triggerSelector);
    const content = document.querySelector(contentSelector);
    const floating = content?.closest('.lfg-floating');
    const mountHost = floating?.querySelector('lfg-renderer-root');
    if (!trigger || !content || !floating || !mountHost) {
      return {
        ok: false,
        error: 'missing trigger, content, floating host, or renderer root',
      };
    }
    const triggerBox = box(trigger);
    const contentBox = box(content);
    const floatingBox = box(floating);
    const display = getComputedStyle(mountHost).display;
    if (display !== 'contents') {
      return {
        ok: false,
        error: 'renderer root is not display:contents',
        display,
      };
    }
    if (contentBox.width < 4 || contentBox.height < 4) {
      return { ok: false, error: 'popup content has no size', contentBox };
    }
    if (!containsBox(floatingBox, contentBox, 2)) {
      return {
        ok: false,
        error: 'popup content is not inside the Core floating host',
        floatingBox,
        contentBox,
      };
    }
    if (!overlaps(triggerBox, floatingBox, 64)) {
      return {
        ok: false,
        error: 'popup is not positioned near its trigger',
        triggerBox,
        floatingBox,
      };
    }
    return { ok: true, display, triggerBox, floatingBox, contentBox };
  };
  globalThis.measureOverlayLayout = function measureOverlayLayout() {
    const probe = document.createElement('lfg-unstyled-probe');
    document.body.appendChild(probe);
    const unstyledDisplay = getComputedStyle(probe).display;
    probe.remove();
    const overlay = document.querySelector('.lfg-overlay');
    const layer = overlay?.closest('.lfg-overlay-layer');
    const mountHost = overlay?.querySelector('lfg-renderer-root');
    const fill = overlay?.querySelector('.overlay-fill');
    const cellA = overlay?.querySelector('.overlay-grid-a');
    const cellB = overlay?.querySelector('.overlay-grid-b');
    if (!overlay || !layer || !mountHost || !fill || !cellA || !cellB) {
      return { ok: false, error: 'missing overlay layout nodes' };
    }
    const display = getComputedStyle(mountHost).display;
    const overlayBox = box(overlay);
    const layerBox = box(layer);
    const fillBox = box(fill);
    const cellABox = box(cellA);
    const cellBBox = box(cellB);
    if (unstyledDisplay !== 'inline') {
      return {
        ok: false,
        error: 'unstyled custom element was not inline; layout probe is invalid',
        unstyledDisplay,
      };
    }
    if (display !== 'contents') {
      return {
        ok: false,
        error: 'renderer root is not display:contents',
        display,
        unstyledDisplay,
      };
    }
    if (!almostEqual(overlayBox.width, 280, 2) || !almostEqual(overlayBox.height, 120, 2)) {
      return {
        ok: false,
        error: 'overlay host is not the intended 280x120 size',
        overlayBox,
      };
    }
    if (!almostEqual(cellABox.width, 140, 2) || !almostEqual(cellBBox.width, 140, 2)) {
      return {
        ok: false,
        error: 'multiple template roots did not share the overlay grid equally',
        cellABox,
        cellBBox,
      };
    }
    if (!almostEqual(cellABox.top, cellBBox.top, 1.5)) {
      return {
        ok: false,
        error: 'overlay template roots are stacked instead of grid-aligned',
        cellABox,
        cellBBox,
      };
    }
    if (
      !almostEqual(fillBox.width, cellABox.width, 1.5) ||
      !almostEqual(fillBox.height, cellABox.height, 1.5)
    ) {
      return {
        ok: false,
        error: 'full-size overlay fill does not match its grid cell',
        fillBox,
        cellABox,
      };
    }
    const overlayCenterX = overlayBox.left + overlayBox.width / 2;
    const overlayCenterY = overlayBox.top + overlayBox.height / 2;
    const layerCenterX = layerBox.left + layerBox.width / 2;
    const layerCenterY = layerBox.top + layerBox.height / 2;
    if (
      !almostEqual(overlayCenterX, layerCenterX, 2) ||
      !almostEqual(overlayCenterY, layerCenterY, 2)
    ) {
      return {
        ok: false,
        error: 'overlay host is not centered in the overlay layer',
        overlayBox,
        layerBox,
      };
    }
    return {
      ok: true,
      display,
      unstyledDisplay,
      overlayBox,
      cellABox,
      cellBBox,
      fillBox,
    };
  };
})();`;

function throwIfLayoutFailed(id, label, result) {
  if (result.ok !== true) {
    throw new Error(
      `${id} ${label}: ${result.error}; measured=${JSON.stringify(result)}`,
    );
  }
}

function failOnBrowserErrors(id, errors) {
  if (errors.length > 0) {
    throw new Error(`${id} unexpected browser errors: ${errors.join(' | ')}`);
  }
}

function assertReleasedExactlyOnce(id, surface, before, after) {
  const acquired = after.acquired[surface] - before.acquired[surface];
  const cleanups = after.cleanups[surface] - before.cleanups[surface];
  const destroyed = after.destroyed[surface] - before.destroyed[surface];
  if (acquired < 1 || cleanups !== acquired || destroyed !== acquired) {
    throw new Error(
      `${id} ${surface} leases were not released exactly once: acquired=${acquired} cleanups=${cleanups} destroyed=${destroyed}`,
    );
  }
}

function assertLiveLeaseReleased(id, surface, before, after) {
  const acquired = after.acquired[surface] - before.acquired[surface];
  const cleanups = after.cleanups[surface] - before.cleanups[surface];
  const destroyed = after.destroyed[surface] - before.destroyed[surface];
  if (acquired !== 0 || cleanups !== 1 || destroyed !== 1) {
    throw new Error(
      `${id} live ${surface} lease was not released exactly once on unmount: acquired=${acquired} cleanups=${cleanups} destroyed=${destroyed}`,
    );
  }
}

/**
 * Stage 4b Chromium acceptance against the packed floor consumer build.
 * @param {{ cwd: string, url: string, id: string }} options
 */
export async function runInstalledBrowserAcceptance(options) {
  const require = createRequire(join(options.cwd, 'package.json'));
  const { chromium } = require('playwright');
  const browser = await chromium.launch({ headless: true });
  const id = options.id;
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', (error) => errors.push(`pageerror:${error}`));
  page.on('console', (msg) => {
    if (msg.type() === 'error') {
      errors.push(`console:${msg.text()}`);
    }
  });

  try {
    await page.addInitScript({ content: LAYOUT_PROBE_SOURCE });
    await page.addInitScript(() => {
      const OriginalWorker = window.Worker;
      window.__lfgWorkerUrls = [];
      window.__lfgWorkerMessages = [];
      window.Worker = class extends OriginalWorker {
        constructor(scriptURL, workerOptions) {
          window.__lfgWorkerUrls.push(String(scriptURL));
          super(scriptURL, workerOptions);
          this.addEventListener('message', (event) => {
            const data = event.data;
            window.__lfgWorkerMessages.push({
              direction: 'response',
              kind: data?.kind ?? null,
              requestId: data?.requestId ?? null,
              indexes:
                data?.indexes instanceof Uint32Array
                  ? Array.from(data.indexes)
                  : null,
              message: data?.message ?? null,
            });
          });
        }

        postMessage(message, transfer) {
          window.__lfgWorkerMessages.push({
            direction: 'request',
            kind: message?.kind ?? null,
            requestId: message?.requestId ?? null,
          });
          if (transfer === undefined) {
            super.postMessage(message);
          } else {
            super.postMessage(message, transfer);
          }
        }
      };
    });
    await page.goto(options.url, { waitUntil: 'domcontentloaded' });

    await page.waitForFunction(() => globalThis.__lfgReady === true, null, {
      timeout: 20000,
    });
    const bootError = await page.evaluate(() => globalThis.__lfgError ?? null);
    if (bootError) {
      throw new Error(`${id} boot error: ${bootError}`);
    }
    failOnBrowserErrors(id, errors);

    await page.waitForFunction(() => globalThis.__lfgGridReady === true, null, {
      timeout: 10000,
    });

    // 6. Theme CSS from the installed Core package.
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
      throw new Error(`${id} theme CSS did not apply: ${JSON.stringify(theme)}`);
    }

    // 1. Compiled output bindings update parent DOM (no forced detectChanges).
    await page.waitForFunction(
      () => document.querySelector('.ready')?.textContent === 'yes',
      null,
      { timeout: 5000 },
    );
    await page.click('[data-testid="select-two"]');
    await page.waitForFunction(
      () => document.querySelector('.count')?.textContent === '2',
      null,
      { timeout: 5000 },
    );

    // 3. Row focus + Escape restoration + host reuse.
    await page.waitForSelector('.lfg-action-trigger', { timeout: 5000 });
    const rowResourcesBefore = await page.evaluate(() =>
      structuredClone(globalThis.__lfgResources),
    );
    const rowFocus = await page.evaluate(() => {
      document.querySelector('.lfg-action-trigger')?.click();
      const button = document.querySelector('.row-cmd');
      return {
        exists: button !== null,
        focused: document.activeElement === button,
        activeClass: document.activeElement?.className ?? null,
      };
    });
    if (!rowFocus.exists) {
      throw new Error(`${id} row command was not mounted synchronously`);
    }
    if (!rowFocus.focused) {
      throw new Error(
        `${id} row popup was not focused immediately (active=${rowFocus.activeClass})`,
      );
    }
    await page.click('.row-cmd');
    await page.waitForFunction(
      () => document.querySelector('.row-cmd')?.textContent?.includes('1'),
      null,
      { timeout: 5000 },
    );
    throwIfLayoutFailed(
      id,
      'row popup layout',
      await page.evaluate(() =>
        measurePopupLayout('.lfg-action-trigger', '.row-cmd'),
      ),
    );
    await page.evaluate(() => {
      globalThis.__lfgRowHost = document.querySelector('.lfg-floating');
    });
    await page.keyboard.press('Escape');
    await page.waitForFunction(
      () =>
        document.querySelector('.row-cmd') === null &&
        document.activeElement?.classList.contains('lfg-action-trigger') ===
          true,
      null,
      { timeout: 5000 },
    );
    const rowResourcesAfter = await page.evaluate(() =>
      structuredClone(globalThis.__lfgResources),
    );
    assertReleasedExactlyOnce(
      id,
      'row',
      rowResourcesBefore,
      rowResourcesAfter,
    );
    await page.click('.lfg-action-trigger');
    await page.waitForSelector('.row-cmd', { timeout: 5000 });
    const rowHostReused = await page.evaluate(
      () => document.querySelector('.lfg-floating') === globalThis.__lfgRowHost,
    );
    if (rowHostReused !== true) {
      throw new Error(`${id} row popup did not reuse the Core floating host`);
    }
    await page.keyboard.press('Escape');
    await page.waitForFunction(
      () => document.querySelector('.row-cmd') === null,
      null,
      { timeout: 5000 },
    );

    // 2. Header surface.
    await page.waitForSelector('.lfg-header-action-trigger', { timeout: 5000 });
    const headerResourcesBefore = await page.evaluate(() =>
      structuredClone(globalThis.__lfgResources),
    );
    await page.locator('.lfg-header-action-trigger').click({ force: true });
    await page.waitForSelector('.header-cmd', { timeout: 5000 });
    await page.click('.header-cmd');
    await page.waitForFunction(
      () => document.querySelector('.header-cmd')?.textContent?.includes('1'),
      null,
      { timeout: 5000 },
    );
    throwIfLayoutFailed(
      id,
      'header popup layout',
      await page.evaluate(() =>
        measurePopupLayout('.lfg-header-action-trigger', '.header-cmd'),
      ),
    );
    await page.evaluate(() => {
      globalThis.__lfgHeaderHost = document.querySelector('.lfg-floating');
    });
    await page.locator('.lfg-header-action-trigger').click({ force: true });
    await page.waitForFunction(
      () => document.querySelector('.header-cmd') === null,
      null,
      { timeout: 5000 },
    );
    const headerResourcesAfter = await page.evaluate(() =>
      structuredClone(globalThis.__lfgResources),
    );
    assertReleasedExactlyOnce(
      id,
      'header',
      headerResourcesBefore,
      headerResourcesAfter,
    );
    await page.locator('.lfg-header-action-trigger').click({ force: true });
    await page.waitForSelector('.header-cmd', { timeout: 5000 });
    const headerHostReused = await page.evaluate(
      () =>
        document.querySelector('.lfg-floating') === globalThis.__lfgHeaderHost,
    );
    if (headerHostReused !== true) {
      throw new Error(`${id} header popup did not reuse the Core floating host`);
    }
    await page.locator('.lfg-header-action-trigger').click({ force: true });
    await page.waitForFunction(
      () => document.querySelector('.header-cmd') === null,
      null,
      { timeout: 5000 },
    );

    // 2+4. Overlay mount, reactive update, display:contents layout, host reuse.
    const overlayResourcesBefore = await page.evaluate(() =>
      structuredClone(globalThis.__lfgResources),
    );
    await page.click('.show-overlay');
    await page.waitForSelector('.overlay-cmd', { timeout: 5000 });
    throwIfLayoutFailed(
      id,
      'overlay child-host layout',
      await page.evaluate(() => measureOverlayLayout()),
    );
    await page.evaluate(() => {
      globalThis.__lfgOverlayHost = document.querySelector('.lfg-overlay');
    });
    await page.click('.overlay-cmd');
    await page.waitForFunction(
      () => document.querySelector('.overlay-cmd')?.textContent?.trim() === '1',
      null,
      { timeout: 5000 },
    );
    await page.click('.hide-overlay');
    await page.waitForFunction(
      () => document.querySelector('.overlay-cmd') === null,
      null,
      { timeout: 5000 },
    );
    const overlayResourcesAfter = await page.evaluate(() =>
      structuredClone(globalThis.__lfgResources),
    );
    assertReleasedExactlyOnce(
      id,
      'overlay',
      overlayResourcesBefore,
      overlayResourcesAfter,
    );
    await page.click('.show-overlay');
    await page.waitForSelector('.overlay-cmd', { timeout: 5000 });
    const overlayHostReused = await page.evaluate(
      () =>
        document.querySelector('.lfg-overlay') === globalThis.__lfgOverlayHost,
    );
    if (overlayHostReused !== true) {
      throw new Error(`${id} overlay did not reuse the Core overlay host`);
    }
    await page.click('.hide-overlay');
    await page.waitForFunction(
      () => document.querySelector('.overlay-cmd') === null,
      null,
      { timeout: 5000 },
    );

    // 2. Cell-shell overlay.
    const shellResourcesBefore = await page.evaluate(() =>
      structuredClone(globalThis.__lfgResources),
    );
    await page.click('.lfg-cell-shell[data-overlay-key="details"]');
    await page.waitForSelector('.shell-cmd', { timeout: 5000 });
    const shellValue = await page.evaluate(
      () => document.querySelector('.shell-value')?.textContent ?? null,
    );
    if (shellValue !== 'Zeta') {
      throw new Error(`${id} cell-shell overlay value was ${shellValue}`);
    }
    throwIfLayoutFailed(
      id,
      'cell-shell popup layout',
      await page.evaluate(() =>
        measurePopupLayout(
          '.lfg-cell-shell[data-overlay-key="details"]',
          '.shell-cmd',
        ),
      ),
    );
    await page.click('.shell-update');
    await page.waitForFunction(
      () => document.querySelector('.shell-update')?.textContent?.includes('1'),
      null,
      { timeout: 5000 },
    );
    await page.evaluate(() => {
      globalThis.__lfgShellHost = document.querySelector('.lfg-floating');
    });
    await page.click('.shell-cmd');
    await page.waitForFunction(
      () => document.querySelector('.shell-cmd') === null,
      null,
      { timeout: 5000 },
    );
    const shellResourcesAfter = await page.evaluate(() =>
      structuredClone(globalThis.__lfgResources),
    );
    assertReleasedExactlyOnce(
      id,
      'shell',
      shellResourcesBefore,
      shellResourcesAfter,
    );
    await page.click('.lfg-cell-shell[data-overlay-key="details"]');
    await page.waitForSelector('.shell-cmd', { timeout: 5000 });
    const shellHostReused = await page.evaluate(
      () =>
        document.querySelector('.lfg-floating') === globalThis.__lfgShellHost,
    );
    if (shellHostReused !== true) {
      throw new Error(
        `${id} cell-shell popup did not reuse the Core floating host`,
      );
    }
    await page.click('.shell-cmd');
    await page.waitForFunction(
      () => document.querySelector('.shell-cmd') === null,
      null,
      { timeout: 5000 },
    );

    // 7. Worker-backed sort with verified DOM result.
    const beforeCustomers = await page.evaluate(() =>
      Array.from(
        document.querySelectorAll(
          '.lfg-cell-shell[data-overlay-key="details"] .lfg-cell-shell-label, .lfg-cell-shell[data-overlay-key="details"]',
        ),
        (el) => el.textContent?.trim() ?? '',
      ).filter(Boolean),
    );
    await page.click('#sort-customer');
    try {
      await page.waitForFunction(
        () =>
          (window.__lfgWorkerUrls ?? []).some((entry) =>
            entry.includes('sortWorker'),
          ),
        null,
        { timeout: 20000 },
      );
    } catch (error) {
      if (error instanceof Error && error.name === 'TimeoutError') {
        throw createMissingSortWorkerError(id, error);
      }
      throw error;
    }
    await page.waitForFunction(
      () => {
        const labels = Array.from(
          document.querySelectorAll(
            '.lfg-row [data-field="customer"], .lfg-cell-shell[data-overlay-key="details"]',
          ),
          (el) => el.textContent?.trim() ?? '',
        ).filter((text) => text === 'Alpha' || text === 'Mu' || text === 'Zeta');
        return labels[0] === 'Alpha' && labels.includes('Zeta');
      },
      null,
      { timeout: 20000 },
    );
    const workerUrls = await page.evaluate(() => window.__lfgWorkerUrls ?? []);
    const workerMessages = await page.evaluate(
      () => window.__lfgWorkerMessages ?? [],
    );
    const afterCustomers = await page.evaluate(() => {
      const rows = Array.from(document.querySelectorAll('.lfg-row'));
      return rows.map((row) => {
        const shell = row.querySelector(
          '.lfg-cell-shell[data-overlay-key="details"]',
        );
        return shell?.textContent?.trim() ?? null;
      });
    });
    if (JSON.stringify(afterCustomers) !== JSON.stringify(['Alpha', 'Mu', 'Zeta'])) {
      throw new Error(
        `${id} sort worker did not produce the complete expected order: before=${JSON.stringify(beforeCustomers)} after=${JSON.stringify(afterCustomers)} workers=${JSON.stringify(workerUrls)}`,
      );
    }
    if (!workerUrls.some((entry) => entry.includes('sortWorker'))) {
      throw new Error(`${id} sortWorker URL was not observed`);
    }
    const sortRequest = workerMessages.find(
      (message) =>
        message.direction === 'request' && message.kind === 'sort',
    );
    const sortResponse = workerMessages.find(
      (message) =>
        message.direction === 'response' &&
        message.kind === 'sort:success' &&
        message.requestId === sortRequest?.requestId,
    );
    if (
      sortRequest === undefined ||
      sortResponse === undefined ||
      JSON.stringify(sortResponse.indexes) !== JSON.stringify([1, 2, 0])
    ) {
      throw new Error(
        `${id} did not observe the complete successful response for its sort request: ${JSON.stringify(workerMessages)}`,
      );
    }

    // 5. Unmount with live custom content releases it and rejects stale delivery.
    await page.evaluate(() => {
      globalThis.__lfgStaleHandle = globalThis.__lfgHandle;
    });
    await page.click('.show-overlay');
    await page.waitForSelector('.overlay-cmd', { timeout: 5000 });
    const liveResourcesBeforeUnmount = await page.evaluate(() =>
      structuredClone(globalThis.__lfgResources),
    );
    for (const surface of ['row', 'header', 'overlay', 'shell']) {
      const counts = liveResourcesBeforeUnmount;
      const expectedLive = surface === 'overlay' ? 1 : 0;
      const liveByCleanup =
        counts.acquired[surface] - counts.cleanups[surface];
      const liveByDestroy =
        counts.acquired[surface] - counts.destroyed[surface];
      if (liveByCleanup !== expectedLive || liveByDestroy !== expectedLive) {
        throw new Error(
          `${id} ${surface} resource accounting was not balanced before unmount: ${JSON.stringify(counts)}`,
        );
      }
    }
    const countBeforeUnmount = await page.evaluate(
      () => document.querySelector('.count')?.textContent ?? null,
    );
    const readyEventsBeforeUnmount = await page.evaluate(
      () => globalThis.__lfgReadyEvents,
    );
    const oldHandle = await page.evaluateHandle(() => globalThis.__lfgHandle);
    await page.click('#dispose-pending');
    await page.waitForFunction(
      () =>
        document.querySelector('.lfg-grid-surface') === null &&
        globalThis.__lfgPostDisposeCheckpoint === true,
      null,
      { timeout: 5000 },
    );
    const liveResourcesAfterUnmount = await page.evaluate(() =>
      structuredClone(globalThis.__lfgResources),
    );
    assertLiveLeaseReleased(
      id,
      'overlay',
      liveResourcesBeforeUnmount,
      liveResourcesAfterUnmount,
    );
    const staleDelivery = await page.evaluate(() => ({
      callbacks: globalThis.__lfgLateTransactionCallbacks ?? 0,
      outputs: globalThis.__lfgAsyncFlushOutputs ?? 0,
    }));
    if (staleDelivery.callbacks !== 0 || staleDelivery.outputs !== 0) {
      throw new Error(
        `${id} pending work delivered after disposal: ${JSON.stringify(staleDelivery)}`,
      );
    }
    const reactiveRunsAfterUnmount = liveResourcesAfterUnmount.reactiveRuns;
    await page.click('#pulse-resources');
    const reactiveRunsAfterPulse = await page.evaluate(
      () => structuredClone(globalThis.__lfgResources.reactiveRuns),
    );
    if (
      JSON.stringify(reactiveRunsAfterPulse) !==
      JSON.stringify(reactiveRunsAfterUnmount)
    ) {
      throw new Error(
        `${id} destroyed custom view still reacted after unmount: before=${JSON.stringify(reactiveRunsAfterUnmount)} after=${JSON.stringify(reactiveRunsAfterPulse)}`,
      );
    }
    const unmountedDelivery = await page.evaluate(() => {
      const api = globalThis.__lfgStaleHandle;
      const before = document.querySelector('.count')?.textContent ?? null;
      let threw = false;
      let code = null;
      try {
        api.setSelectedRowIds(['r3']);
      } catch (error) {
        threw = true;
        code =
          error && typeof error === 'object' && 'code' in error
            ? String(error.code)
            : error instanceof Error
              ? error.message
              : String(error);
      }
      const after = document.querySelector('.count')?.textContent ?? null;
      return { before, after, threw, code };
    });
    if (unmountedDelivery.after !== countBeforeUnmount) {
      throw new Error(
        `${id} parent count changed while unmounted (${countBeforeUnmount} -> ${unmountedDelivery.after})`,
      );
    }
    if (unmountedDelivery.threw !== true) {
      throw new Error(
        `${id} disposed api setSelectedRowIds did not throw after unmount`,
      );
    }
    if (unmountedDelivery.code !== 'LFG_ANGULAR_GRID_NOT_READY') {
      throw new Error(
        `${id} disposed api error code was ${String(unmountedDelivery.code)}`,
      );
    }
    if ((await page.locator('.row-cmd').count()) !== 0) {
      throw new Error(`${id} custom row view remained after unmount`);
    }

    await page.click('#toggle-grid');
    await page.waitForSelector('.lfg-grid-surface', { timeout: 10000 });
    await page.waitForFunction(
      (previousReadyEvents) =>
        globalThis.__lfgGridReady === true &&
        globalThis.__lfgReadyEvents === previousReadyEvents + 1,
      readyEventsBeforeUnmount,
      { timeout: 10000 },
    );
    const surfaces = await page.locator('.lfg-grid-surface').count();
    if (surfaces !== 1) {
      throw new Error(
        `${id} expected one Grid surface after remount, found ${surfaces}`,
      );
    }
    const newHandleIsFresh = await page.evaluate(
      (previousHandle) => globalThis.__lfgHandle !== previousHandle,
      oldHandle,
    );
    await oldHandle.dispose();
    if (!newHandleIsFresh) {
      throw new Error(`${id} remount reused the disposed api handle`);
    }
    await page.click('.select-one');
    await page.waitForFunction(
      () => document.querySelector('.count')?.textContent === '1',
      null,
      { timeout: 5000 },
    );

    failOnBrowserErrors(id, errors);

    return {
      id,
      theme,
      workerUrls,
      workerMessages,
      afterCustomers,
      surfacesAfterRemount: surfaces,
      unmountedDelivery,
    };
  } catch (error) {
    let dump;
    try {
      dump = await page.evaluate(() => ({
        ready: globalThis.__lfgReady ?? null,
        bootError: globalThis.__lfgError ?? null,
        gridReady: globalThis.__lfgGridReady ?? null,
        readyText: document.querySelector('.ready')?.textContent ?? null,
        countText: document.querySelector('.count')?.textContent ?? null,
        workers: globalThis.__lfgWorkerUrls ?? [],
        surfaces: document.querySelectorAll('.lfg-grid-surface').length,
        body: document.body?.innerHTML?.slice(0, 2500) ?? '',
      }));
    } catch (dumpError) {
      dump = {
        unavailable:
          dumpError instanceof Error ? dumpError.message : String(dumpError),
      };
    }
    throw wrapBrowserAcceptanceError(id, error, dump, errors);
  } finally {
    await page.close();
    await browser.close();
  }
}

/** Genuine SSR-to-client hydration against the packed APF consumer. */
export async function runInstalledHydrationAcceptance(options) {
  const require = createRequire(join(options.cwd, 'package.json'));
  const { chromium } = require('playwright');
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', (error) => errors.push(`pageerror:${error}`));
  page.on('console', (message) => {
    if (message.type() === 'error') {
      errors.push(`console:${message.text()}`);
    }
  });
  try {
    await page.goto(options.url, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(
      () =>
        globalThis.__lfgHydrationBooted === true &&
        globalThis.__lfgHydrationGridReady === 1,
      null,
      { timeout: 20_000 },
    );
    const hydrated = await page.evaluate(() => ({
      parentRetained:
        document.getElementById('hydration-title') ===
        globalThis.__lfgServerTitle,
      surfaces: document.querySelectorAll('.lfg-grid-surface').length,
      readyEvents: globalThis.__lfgHydrationGridReady,
      parentText: document.getElementById('hydration-title')?.textContent,
    }));
    if (
      hydrated.parentRetained !== true ||
      hydrated.surfaces !== 1 ||
      hydrated.readyEvents !== 1 ||
      hydrated.parentText !== 'packed-hydration-parent'
    ) {
      throw new Error(
        `packed hydration state was invalid: ${JSON.stringify(hydrated)}`,
      );
    }
    await page.click('#parent-increment');
    await page.waitForFunction(
      () => document.querySelector('#parent-increment')?.textContent?.trim() === '1',
      null,
      { timeout: 5_000 },
    );
    await page.evaluate(() => globalThis.__lfgDestroyHydrationApp?.());
    await page.waitForFunction(
      () =>
        globalThis.__lfgHydrationDestroyed === true &&
        document.querySelector('.lfg-grid-surface') === null,
      null,
      { timeout: 5_000 },
    );
    failOnBrowserErrors('packed-hydration', errors);
    return hydrated;
  } finally {
    await page.close();
    await browser.close();
  }
}
