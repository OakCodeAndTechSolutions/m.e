import { expect, test, type Page } from '@playwright/test';
import { AxeBuilder } from '@axe-core/playwright';

const layouts = [
  { name: 'small phone', width: 320, height: 700, dpr: 2 },
  { name: 'phone', width: 390, height: 844, dpr: 3 },
  { name: 'landscape phone', width: 844, height: 390, dpr: 2 },
  { name: 'tablet', width: 768, height: 1024, dpr: 2 },
  { name: 'compact desktop', width: 1024, height: 768, dpr: 1 },
  { name: 'desktop', width: 1440, height: 900, dpr: 1 },
  { name: 'compact portrait', width: 622, height: 678, dpr: 1.25 },
];

async function setAppearance(page: Page, theme: 'light' | 'dark') {
  const compact = await page
    .getByRole('button', { name: 'Open navigation', exact: true })
    .isVisible();
  if (compact) {
    await page.getByRole('button', { name: 'Open navigation', exact: true }).click();
    await page
      .getByRole('button', { name: theme === 'light' ? 'Light' : 'Dark', exact: true })
      .click();
    await page.getByRole('button', { name: 'Close navigation', exact: true }).click();
  } else {
    await page.getByRole('button', { name: 'Toggle theme', exact: true }).click();
    await expect(page.locator('body header').first()).toBeInViewport();
    await page
      .getByRole('menuitem', { name: theme === 'light' ? 'Light' : 'Dark', exact: true })
      .click();
    await expect(page.locator('[role="menu"]')).toHaveCount(0);
  }
  await expect
    .poll(() =>
      page.locator('html').evaluate((node, value) => node.classList.contains(value), theme)
    )
    .toBe(true);
}

async function checkLayout(page: Page) {
  const layout = await page.evaluate(() => ({
    overflow: document.documentElement.scrollWidth - innerWidth,
    clipped: Array.from(document.querySelectorAll('main h1,main h2,main h3,main p'))
      .filter(
        (node) =>
          !node.classList.contains('sr-only') &&
          node.getBoundingClientRect().bottom > 0 &&
          node.getBoundingClientRect().top < innerHeight &&
          node.scrollWidth > node.clientWidth + 2
      )
      .map((node) => node.textContent),
  }));
  expect(layout.overflow).toBeLessThanOrEqual(1);
  expect(layout.clipped).toEqual([]);
}

async function checkAccessibility(page: Page) {
  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21aa'])
    .analyze();
  const visibility = await page.evaluate(() => document.visibilityState);
  if (visibility !== 'visible')
    console.log('Page visibility after accessibility scan:', visibility);
  expect(
    results.violations.map((item) => ({
      id: item.id,
      help: item.help,
      nodes: item.nodes.map((node) => node.target),
    }))
  ).toEqual([]);
}

for (const [index, layout] of layouts.entries()) {
  test(`${layout.name} preserves motion, controls and contrast in both themes`, async ({
    browser,
    browserName,
    baseURL,
  }) => {
    test.setTimeout(90000);
    const context = await browser.newContext({
      viewport: { width: layout.width, height: layout.height },
      deviceScaleFactor: layout.dpr,
      isMobile: browserName !== 'firefox' && layout.width < 900,
      hasTouch: browserName !== 'firefox' && layout.width < 900,
      reducedMotion: 'no-preference',
    });
    try {
      const page = await context.newPage();
      const initial = index % 2 === 0 ? 'dark' : 'light';
      await context.addInitScript((theme) => localStorage.setItem('theme', theme), initial);
      const errors: string[] = [];
      page.on('pageerror', (error) => errors.push(error.message));
      await page.goto(baseURL!);
      await page.evaluate(() => document.fonts.ready);
      for (const action of await page
        .locator('#immersive-hero a[href="#selected-work"], #explore')
        .all()) {
        await expect(action).toBeInViewport({ ratio: 1 });
      }
      await expect(page.locator('[data-house-journey]')).toHaveAttribute(
        'data-house-stop',
        'Switchboard'
      );
      for (const theme of [initial, initial === 'light' ? 'dark' : 'light'] as const) {
        if (theme !== initial) await setAppearance(page, theme);
        await checkLayout(page);
        await checkAccessibility(page);

        const board = page.locator('#switchboard-view');
        const boardY = await board.evaluate(
          (node) => node.getBoundingClientRect().top + scrollY + innerHeight * 0.8
        );
        await page.evaluate((top) => window.scrollTo({ top, behavior: 'instant' }), boardY);
        try {
          await expect(page.locator('[data-house-mode]')).toHaveAttribute(
            'data-house-mode',
            'scrub'
          );
        } catch (error) {
          console.log(
            'Camera media state at switchboard:',
            await page.locator('video').evaluate((node) => {
              const media = node as HTMLVideoElement;
              return {
                src: media.getAttribute('src'),
                currentSrc: media.currentSrc,
                readyState: media.readyState,
                networkState: media.networkState,
                time: media.currentTime,
                seeking: media.seeking,
                visibility: document.visibilityState,
                scrollY,
                error: media.error && { code: media.error.code, message: media.error.message },
              };
            })
          );
          console.log(
            'Open pages:',
            page
              .context()
              .pages()
              .map((item) => item.url())
          );
          throw error;
        }
        await expect(page.locator('[data-house-journey]')).toHaveAttribute(
          'data-board-view',
          'true'
        );
        await expect(board.locator('img')).toBeHidden();
        // The switchboard stays in the shared camera footage rather than becoming a separate still.
        await expect(page.locator('[data-house-mode] video')).toBeInViewport();
        await checkLayout(page);

        const chapter = page.getByRole('article', {
          name: 'Electrician Management App',
          exact: true,
        });
        await expect(chapter).toHaveAttribute('data-pin', /true|false/);
        const pos = await chapter.evaluate((node) => ({
          top: node.getBoundingClientRect().top + scrollY,
          height: node.getBoundingClientRect().height,
          space: parseFloat(getComputedStyle(node).getPropertyValue('--stage-space')),
        }));
        await page.evaluate(
          (top) => window.scrollTo({ top, behavior: 'instant' }),
          pos.top + pos.height * 0.12
        );
        await chapter.getByRole('heading').scrollIntoViewIfNeeded();
        if ((await chapter.getAttribute('data-pin')) === 'true') {
          const height = await chapter
            .locator(':scope > div')
            .evaluate((node) => node.getBoundingClientRect().height);
          expect(height).toBeLessThanOrEqual(pos.space + 2);
        }
        await checkLayout(page);
        await checkAccessibility(page);
      }
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await expect(page.locator('[data-field="ready"],[data-lens="ready"]')).toHaveCount(0);
      await expect(page.locator('[data-house-mode] video')).not.toHaveAttribute('src');
      await expect(
        page.getByRole('article', { name: 'Electrician Management App', exact: true })
      ).toHaveAttribute('data-pin', 'false');
      for (const chapter of await page.locator('#selected-work [data-pin]').all()) {
        const imageFits = await chapter.evaluate((article) => {
          const image = article.querySelector('img')!;
          const artboard = article.querySelector('a > div')!;
          const picture = image.getBoundingClientRect();
          const bounds = artboard.getBoundingClientRect();
          return (
            picture.height > 0 &&
            picture.top >= bounds.top - 1 &&
            picture.bottom <= bounds.bottom + 1
          );
        });
        expect(imageFits, 'The static project image is visible from top to bottom').toBe(true);
      }
      await expect(page.getByRole('link', { name: /Explore the house from the/ })).toHaveCount(0);
      const fallback = page.locator('#switchboard-view img');
      await fallback.evaluate((node) => (node as HTMLImageElement).decode());
      await expect(fallback).toBeVisible();
      expect(await fallback.evaluate((node) => getComputedStyle(node).objectFit)).toBe('contain');
      expect(await fallback.evaluate((node) => (node as HTMLImageElement).currentSrc)).toContain(
        layout.width < 1024 && layout.height > layout.width
          ? 'open-switchboard-portrait'
          : 'open-switchboard.webp'
      );
      const quote = page.getByRole('link', { name: 'Get a quote', exact: true });
      await quote.scrollIntoViewIfNeeded();
      await expect(quote).toBeInViewport();
      await quote.click();
      await expect(page).toHaveURL(/\/contact$/);
      expect(errors).toEqual([]);
    } finally {
      await context.close();
    }
  });
}

test('the switchboard opens within the camera journey, holds a clear view and reverses', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/');
  await page.evaluate(() => document.fonts.ready);
  const video = page.locator('[data-house-mode] video');
  const board = page.locator('#switchboard-view');
  const range = await board.evaluate((node) => {
    const rect = node.getBoundingClientRect();
    const viewport = document.querySelector('[data-house-mode]')!.clientHeight;
    const top = document.querySelector('body header')!.getBoundingClientRect().height + 12;
    return { start: rect.top + scrollY - top, distance: rect.height - viewport };
  });

  async function scrollBoard(fraction: number) {
    await page.evaluate(
      (top) => window.scrollTo({ top, behavior: 'instant' }),
      range.start + range.distance * fraction
    );
    await expect(page.locator('[data-house-mode]')).toHaveAttribute('data-house-mode', 'scrub');
    await expect(board.locator('img')).toBeHidden();
  }
  async function frame() {
    await expect
      .poll(() => video.evaluate((node) => (node as HTMLVideoElement).seeking))
      .toBe(false);
    await page.evaluate(
      () =>
        new Promise<void>((resolve) => {
          requestAnimationFrame(() => requestAnimationFrame(() => resolve()));
        })
    );
    return video.evaluate(async (node) => {
      const media = node as HTMLVideoElement;
      const canvas = document.createElement('canvas');
      canvas.width = canvas.height = 64;
      const context = canvas.getContext('2d')!;
      const layer = media.closest<HTMLElement>('[data-house-mode]')!;
      const still =
        layer.dataset.closedPose === 'true'
          ? (layer.querySelector('picture img') as HTMLImageElement)
          : null;
      if (still) {
        await still.decode();
        if (
          !(Number(getComputedStyle(still).zIndex) > (Number(getComputedStyle(media).zIndex) || 0))
        )
          throw new Error('The closed-board image must be in front of the video');
      }
      context.drawImage(still ?? media, 0, 0, 64, 64);
      return {
        time: media.currentTime,
        pixels: Array.from(context.getImageData(0, 0, 64, 64).data),
      };
    });
  }
  function difference(a: number[], b: number[]) {
    return a.reduce((sum, value, index) => sum + Math.abs(value - b[index]), 0) / a.length;
  }

  await scrollBoard(0);
  await expect(page.locator('[data-house-mode]')).toHaveAttribute('data-closed-pose', 'true');
  const closed = await frame();
  await scrollBoard(0.3);
  await expect
    .poll(() => video.evaluate((node) => (node as HTMLVideoElement).currentTime))
    .toBeGreaterThan(closed.time + 0.1);
  await expect(page.locator('[data-house-mode]')).toHaveAttribute('data-closed-pose', 'false');
  const open = await frame();
  expect(
    difference(closed.pixels, open.pixels),
    'The rendered door and cover should visibly open'
  ).toBeGreaterThan(1);
  await scrollBoard(0.62);
  await expect
    .poll(() => video.evaluate((node) => (node as HTMLVideoElement).currentTime))
    .toBeGreaterThan(open.time + 0.1);
  const detail = await frame();
  expect(
    difference(open.pixels, detail.pixels),
    'Scroll moves closer to the open RCBO row'
  ).toBeGreaterThan(2);
  await scrollBoard(0.8);
  // The hold reuses one decoded frame, even as native scrolling continues.
  await expect
    .poll(() => video.evaluate((node) => (node as HTMLVideoElement).currentTime))
    .toBeCloseTo(detail.time, 3);
  const held = await frame();
  expect(
    difference(detail.pixels, held.pixels),
    'The open board should remain still for inspection'
  ).toBeLessThan(2);
  await scrollBoard(0);
  await expect
    .poll(() => video.evaluate((node) => (node as HTMLVideoElement).currentTime))
    .toBeLessThan(closed.time + 0.1);
  // A paused WebKit decoder can report seeked before it presents the frame to canvas.
  await expect
    .poll(async () => difference(closed.pixels, (await frame()).pixels), {
      message: 'Scrolling back should present the same closed view',
    })
    .toBeLessThan(2);
  expect(await video.evaluate((node) => (node as HTMLVideoElement).paused)).toBe(true);
});

test('rotation, resizing and preference changes keep the camera and layout usable', async ({
  page,
}) => {
  test.setTimeout(60000);
  await page.goto('/');
  await page.getByRole('link', { name: 'View selected work', exact: true }).click();
  for (const viewport of [
    { width: 390, height: 844 },
    { width: 844, height: 390 },
    { width: 1440, height: 900 },
    { width: 320, height: 700 },
  ]) {
    await page.setViewportSize(viewport);
    await expect(
      page.getByRole('article', { name: 'Electrician Management App', exact: true })
    ).toHaveAttribute('data-pin', /true|false/);
    await checkLayout(page);
    await page
      .getByRole('article', { name: 'Perri Electrics', exact: true })
      .getByRole('heading')
      .scrollIntoViewIfNeeded();
    const aspect = viewport.width / viewport.height;
    const framing = aspect <= 0.75 ? '-mobile' : aspect <= 1.4 ? '-square' : '';
    await expect(page.locator('video')).toHaveAttribute(
      'src',
      new RegExp('/house-route' + framing + '\\.mp4\\?')
    );
    try {
      await expect(page.locator('[data-house-mode]')).toHaveAttribute('data-house-mode', 'scrub', {
        timeout: 12000,
      });
    } catch (error) {
      console.log(
        'Camera media state after rotation:',
        await page.locator('video').evaluate((node) => {
          const media = node as HTMLVideoElement;
          return {
            src: media.getAttribute('src'),
            currentSrc: media.currentSrc,
            readyState: media.readyState,
            networkState: media.networkState,
            time: media.currentTime,
            seeking: media.seeking,
            error: media.error && { code: media.error.code, message: media.error.message },
          };
        })
      );
      throw error;
    }
    expect(
      await page
        .locator('video')
        .evaluate((node) => Number.isFinite((node as HTMLVideoElement).currentTime))
    ).toBe(true);
  }
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(page.locator('video')).not.toHaveAttribute('src');
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await expect(page.locator('[data-house-mode]')).toHaveAttribute('data-house-mode', 'scrub', {
    timeout: 12000,
  });
  await expect(page.getByRole('link', { name: 'Get a quote', exact: true })).toBeVisible();
});

test('a failed native decoder retries once at the current scroll position', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('link', { name: 'View selected work', exact: true }).click();
  const layer = page.locator('[data-house-mode]');
  const video = layer.locator('video');
  await expect(layer).toHaveAttribute('data-house-mode', 'scrub');
  async function reportDecodeError() {
    await video.evaluate((node) => {
      node.dataset.failedPlayer = 'true';
      Object.defineProperty(node, 'error', { value: { code: MediaError.MEDIA_ERR_DECODE } });
      node.dispatchEvent(new Event('error'));
    });
  }
  await reportDecodeError();
  await expect(video).not.toHaveAttribute('data-failed-player');
  await expect(layer).toHaveAttribute('data-house-mode', 'scrub', { timeout: 12000 });
  expect(await video.evaluate((node) => (node as HTMLVideoElement).currentTime)).toBeGreaterThan(1);
  await reportDecodeError();
  await expect(layer).toHaveAttribute('data-house-failed', 'true');
  await expect(page.locator('#switchboard-view img')).toBeVisible();
});

test('system appearance and forced colours retain readable navigation', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('theme', 'system'));
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.goto('/');
  await expect(page.locator('html')).toHaveClass(/\bdark\b/);
  await page.emulateMedia({ colorScheme: 'light' });
  await expect(page.locator('html')).toHaveClass(/\blight\b/);
  await page.emulateMedia({ forcedColors: 'active' });
  await page.getByRole('link', { name: 'View selected work', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Selected work', exact: true })).toBeInViewport();
  await checkLayout(page);
  await checkAccessibility(page);
});

test('enlarged text keeps navigation, project copy and enquiry controls within reach', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await page.addStyleTag({ content: 'html{font-size:200% !important}' });
  await page.evaluate(() => document.fonts.ready);
  const outside = await page.locator('body header a,body header button').evaluateAll((nodes) =>
    nodes
      .filter((node) => {
        const rect = node.getBoundingClientRect();
        return (
          rect.width > 0 && rect.height > 0 && (rect.left < -0.5 || rect.right > innerWidth + 0.5)
        );
      })
      .map((node) => node.getAttribute('aria-label') || node.textContent)
  );
  expect(outside).toEqual([]);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.getByRole('link', { name: 'View selected work', exact: true }).click();
  await checkLayout(page);
  await checkAccessibility(page);
  const quote = page.getByRole('link', { name: 'Get a quote', exact: true });
  await quote.scrollIntoViewIfNeeded();
  await expect(quote).toBeInViewport();
});
