import { expect, test } from '@playwright/test';
import { AxeBuilder } from '@axe-core/playwright';

for (const theme of ['light', 'dark'] as const) {
  test(`public pages retain accessible text and controls in ${theme} mode`, async ({
    browser,
    browserName,
    baseURL,
    request,
  }) => {
    test.setTimeout(180000);
    const sitemap = await request.get('/sitemap.xml');
    expect(sitemap.ok()).toBe(true);
    const urls = Array.from(
      (await sitemap.text()).matchAll(/<loc>([^<]+)<\/loc>/g),
      (match) => new URL(match[1]).pathname
    );
    const paths = [
      ...new Set([
        ...urls,
        '/projects/filter/software',
        '/projects/filter/web',
        '/projects/filter/iot',
      ]),
    ];
    expect(paths.length).toBeGreaterThanOrEqual(25);
    const context = await browser.newContext({
      viewport: { width: 390, height: 844 },
      isMobile: browserName !== 'firefox',
      hasTouch: browserName !== 'firefox',
      reducedMotion: 'reduce',
    });
    try {
      await context.addInitScript((value) => localStorage.setItem('theme', value), theme);
      // Preview checks do not need third-party telemetry or form integrations.
      await context.route('**/*', (route) => {
        const url = new URL(route.request().url());
        return url.protocol.startsWith('http') && url.hostname !== new URL(baseURL!).hostname
          ? route.abort()
          : route.continue();
      });
      const page = await context.newPage();
      for (const path of paths) {
        await test.step(path, async () => {
          const response = await page.goto(new URL(path, baseURL).href);
          expect(response?.ok()).toBe(true);
          await page.evaluate(() => document.fonts.ready);
          expect(
            await page
              .locator('html')
              .evaluate((node, value) => node.classList.contains(value), theme)
          ).toBe(true);
          expect(
            await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)
          ).toBeLessThanOrEqual(1);
          const results = await new AxeBuilder({ page })
            .withTags(['wcag2a', 'wcag2aa', 'wcag21aa'])
            .analyze();
          expect(
            results.violations.map((item) => ({
              id: item.id,
              nodes: item.nodes.map((node) => node.target),
            })),
            `${path} in ${theme}`
          ).toEqual([]);
        });
      }
    } finally {
      await context.close();
    }
  });
}

test('enlarged navigation keeps every destination and appearance control readable', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await page.addStyleTag({ content: 'html{font-size:200% !important}' });
  await page.evaluate(() => document.fonts.ready);
  for (const width of [390, 1024]) {
    await page.setViewportSize({ width, height: 844 });
    const toggle = page.getByRole('button', { name: 'Open navigation', exact: true });
    await expect(toggle).toBeInViewport();
    await toggle.click();
    const menu = page.locator('#mobile-navigation');
    const clipped = await page.locator('body header a,body header button').evaluateAll((nodes) =>
      nodes
        .filter((node) => {
          const rect = node.getBoundingClientRect();
          return (
            rect.width > 0 &&
            rect.height > 0 &&
            (node.scrollWidth > node.clientWidth + 1 || rect.left < 0 || rect.right > innerWidth)
          );
        })
        .map((node) => node.textContent?.trim())
    );
    expect(clipped, `${width}px with doubled text`).toEqual([]);
    for (const name of ['Services', 'Pricing', 'Publications', 'Blog', 'About']) {
      const link = menu.getByRole('link', { name, exact: true });
      await link.scrollIntoViewIfNeeded();
      await expect(link).toBeInViewport();
    }
    for (const theme of ['Light', 'Dark']) {
      const button = menu.getByRole('button', { name: theme, exact: true });
      await button.click();
      await expect(button).toHaveAttribute('aria-pressed', 'true');
    }
    await page.keyboard.press('Escape');
    await expect(toggle).toBeFocused();
    await expect(menu).toBeHidden();
  }
});
