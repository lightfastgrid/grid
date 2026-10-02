import { expect, test } from '@playwright/test';

test('row-action popup DOM is synchronously focused through the core path', async ({
  page,
}) => {
  await page.goto('/');
  const rowTrigger = page.locator('.lfg-action-trigger').first();
  await rowTrigger.waitFor();
  await rowTrigger.click();
  const focusedAfterOpen = await page.evaluate(
    () => document.activeElement?.className ?? '',
  );
  expect(focusedAfterOpen).toContain('row-popup-cmd');

  await page.keyboard.press('Escape');
  await expect(page.locator('.row-popup-cmd')).toHaveCount(0);
  const focusedAfterEscape = await page.evaluate(
    () => document.activeElement?.className ?? '',
  );
  expect(focusedAfterEscape).toContain('lfg-action-trigger');

  const headerTrigger = page.locator('.lfg-header-action-trigger').first();
  await headerTrigger.click({ force: true });
  const headerCommand = page.locator('.header-popup-cmd');
  await expect(headerCommand).toBeVisible();
  await expect(headerCommand).toBeEnabled();
  const headerFocused = await page.evaluate(
    () => document.activeElement?.classList.contains('header-popup-cmd') === true,
  );
  expect(headerFocused).toBe(false);

  await page.keyboard.press('Escape');
  await expect(headerCommand).toHaveCount(0);
});
