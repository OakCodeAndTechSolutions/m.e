import { expect, test } from '@playwright/test';

test('the idle hero and non-scrolling input leave the video unloaded', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/');
  const video = page.locator('[data-house-mode] video');
  await expect(page.locator('#switchboard-view [data-film-stage]')).toHaveAttribute(
    'data-film-faded'
  );
  // Let the browser run its idle queue while the visitor reads the first screen.
  await page.evaluate(
    () =>
      new Promise<void>((resolve) => {
        if (window.requestIdleCallback)
          window.requestIdleCallback(() => resolve(), { timeout: 1000 });
        else window.setTimeout(resolve, 700);
      })
  );
  await page.evaluate(() => window.scrollTo({ top: 1, behavior: 'instant' }));
  await page.keyboard.press('Shift');
  await page.locator('h1').dispatchEvent('pointerdown');
  await page.evaluate(
    () =>
      new Promise<void>((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(() => resolve()))
      )
  );
  await expect(video).not.toHaveAttribute('src');
  await page.evaluate(() => window.scrollTo({ top: 40, behavior: 'instant' }));
  await expect(video).toHaveAttribute('src', /house-film-/);
});

test('jumping to Work leaves the film unloaded until scrolling continues', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('link', { name: 'View selected work', exact: true }).click();
  await expect(page.locator('[data-film-still][data-show="true"] img')).toHaveAttribute(
    'src',
    /lit-house/
  );
  const video = page.locator('video');
  await expect(video).not.toHaveAttribute('src');
  await page.evaluate(() => window.scrollBy({ top: 120, behavior: 'instant' }));
  await expect(video).toHaveAttribute('src', /house-film-/);
});

test('faded project stages ignore clicks and reveal links on keyboard focus', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/');
  await page.evaluate(() => document.fonts.ready);
  const chapter = page.getByRole('article', { name: 'Electrician Management App', exact: true });
  const link = chapter.getByRole('link', { name: 'Electrician Management App', exact: true });
  await expect(chapter).toHaveAttribute('data-pin', 'true');
  await chapter.evaluate((node) => {
    const rect = node.getBoundingClientRect();
    window.scrollTo({ top: rect.bottom + scrollY - innerHeight * 0.5, behavior: 'instant' });
  });
  await expect(link).toHaveCSS('pointer-events', 'none');
  await expect(link.locator('[data-film-copy]')).toHaveCSS('opacity', '0');
  expect(
    await link.evaluate((node) =>
      node.contains(document.elementFromPoint(innerWidth / 2, innerHeight / 4))
    )
  ).toBe(false);

  await page.keyboard.press('Shift');
  await link.focus();
  await expect(link).toBeFocused();
  await expect(link).toHaveCSS('pointer-events', 'auto');
  await expect(link.locator('[data-film-copy]')).toHaveCSS('opacity', '1');
  await expect(link.getByRole('heading')).toBeInViewport();
});
