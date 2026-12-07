import { expect, test } from '@playwright/test';

test('the landing panorama leads to selected work before loading the 3D room', async ({ page }) => {
  const roomRequests: string[] = [];
  page.on('request', (request) => {
    if (new URL(request.url()).pathname.startsWith('/models/')) {
      roomRequests.push(request.url());
    }
  });

  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Electrician.');
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Developer.');
  const layout = await page.evaluate(() => {
    const actions = document.querySelectorAll('#immersive-hero a[href="#selected-work"], #explore');
    const actionsBottom = Math.max(
      ...Array.from(actions, (node) => node.getBoundingClientRect().bottom)
    );
    const heading = document.querySelector('#switchboard-view')!;
    const trade = document.querySelector('#selected-work article')!;
    return {
      gap: heading.getBoundingClientRect().top - actionsBottom,
      tradeHeight: trade.getBoundingClientRect().height,
      viewportHeight: window.innerHeight,
    };
  });
  expect(
    layout.gap,
    'The switchboard view should follow the hero actions without an empty spacer'
  ).toBeLessThanOrEqual(96);
  expect(layout.tradeHeight, 'The trade summary should fit its content').toBeLessThan(
    layout.viewportHeight / 2
  );
  const location = page.locator('#immersive-hero [aria-live]');
  await expect(location).toHaveText('Switchboard');
  await page.getByRole('button', { name: 'Look right' }).click();
  await expect(location).toHaveText('Kitchen');
  await page.getByRole('button', { name: 'Look left' }).click();
  await expect(location).toHaveText('Switchboard');

  await page.getByRole('link', { name: 'View selected work', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Selected work', exact: true })).toBeInViewport();
  await expect(page.locator('#selected-work h3').first()).toHaveText('My electrical work');
  expect(roomRequests).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(
    true
  );
});

test('project imagery stays visible during its scroll and the final enquiry is reachable', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/');
  await page.evaluate(() => document.fonts.ready);
  const project = page.locator('#selected-work a[href="/projects/zegamame-pokedex"]');
  await expect(page.getByRole('article', { name: 'ZegaMame Pokédex' })).toHaveAttribute(
    'data-pin',
    /true|false/
  );
  const media = project.getByRole('img').first();
  const enquiry = page.locator('section[aria-labelledby="home-contact-title"]');
  const closingLine = enquiry.locator('h2 span').last();

  async function motionThroughSection(
    section: typeof project,
    element: typeof media
  ): Promise<string[]> {
    const position = await section.evaluate((node) => ({
      top: node.getBoundingClientRect().top + window.scrollY,
      height: node.getBoundingClientRect().height,
    }));
    const samples: string[] = [];
    for (const y of [position.top, position.top + position.height * 0.3]) {
      await page.evaluate((top) => window.scrollTo({ top, behavior: 'instant' }), y);
      await element.evaluate(async (node) => {
        if (node instanceof HTMLImageElement) await node.decode();
      });
      // Scroll timelines are sampled on the next presentation frame.
      await page.evaluate(
        () =>
          new Promise<void>((resolve) => {
            requestAnimationFrame(() => requestAnimationFrame(() => resolve()));
          })
      );
      samples.push(
        await element.evaluate((node) => {
          const transforms: string[] = [];
          let current: Element | null = node;
          while (current && current.tagName !== 'ARTICLE' && current.tagName !== 'SECTION') {
            transforms.push(getComputedStyle(current).transform);
            current = current.parentElement;
          }
          return transforms.join('|');
        })
      );
      await expect(element).toBeInViewport();
    }
    return samples;
  }

  const projectMotion = await motionThroughSection(project, media);
  const enquiryMotion = await motionThroughSection(enquiry, closingLine);
  expect(projectMotion[0]).not.toBe(projectMotion[1]);
  expect(enquiryMotion[0]).not.toBe(enquiryMotion[1]);

  await page.locator('footer').scrollIntoViewIfNeeded();
  const footerBoundary = await page.evaluate(() => ({
    visualBottom: document.querySelector('#main-content canvas')!.getBoundingClientRect().bottom,
    footerTop: document.querySelector('footer')!.getBoundingClientRect().top,
  }));
  expect(
    footerBoundary.visualBottom,
    'The visual environment must end before the footer'
  ).toBeLessThanOrEqual(footerBoundary.footerTop + 1);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  expect(await media.evaluate((node) => getComputedStyle(node).transform)).toBe('none');
  expect(await closingLine.evaluate((node) => getComputedStyle(node).transform)).toBe('none');
  const quote = page.getByRole('link', { name: 'Get a quote', exact: true });
  await quote.scrollIntoViewIfNeeded();
  await expect(quote).toBeInViewport();
  await quote.click();
  await expect(page).toHaveURL('/contact');
});

test('the spatial surfaces render and yield to reduced motion', async ({ page, browserName }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/');
  await page.getByRole('link', { name: 'View selected work', exact: true }).click();
  const project = page.getByRole('article', { name: 'Electrician Management App' });
  await project.getByRole('heading').scrollIntoViewIfNeeded();
  if (browserName === 'chromium') {
    await expect(page.locator('[data-field="ready"]')).toHaveCount(1);
    await expect(project.locator('[data-lens="ready"]')).toHaveCount(1);
  }
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(page.locator('[data-field="ready"], [data-lens="ready"]')).toHaveCount(0);
  await expect(project).toHaveAttribute('data-pin', 'false');
  await expect(project.getByRole('img').first()).toBeVisible();
  await project.getByRole('link', { name: 'Electrician Management App', exact: true }).click();
  await expect(page).toHaveURL('/projects/electrician-management-app');
});

test('the board and enquiry remain available when video and WebGL fail', async ({ page }) => {
  // WebKit's native player can fetch media outside Playwright's request interception.
  await page.route('/', async (route) => {
    const response = await route.fetch();
    const headers = response.headers();
    const policy = [headers['content-security-policy'], "media-src 'none'"].filter(Boolean);
    await route.fulfill({
      response,
      headers: { ...headers, 'content-security-policy': policy.join(', ') },
    });
  });
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (
      this: HTMLCanvasElement,
      ...args: Parameters<typeof original>
    ) {
      if (String(args[0]).startsWith('webgl') || args[0] === 'experimental-webgl') return null;
      return original.apply(this, args);
    } as typeof original;
  });
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto('/#switchboard-view');
  await expect(page.locator('[data-house-mode]')).toHaveAttribute('data-house-failed', 'true');
  const board = page.locator('#switchboard-view');
  await expect(board.getByRole('img')).toBeVisible();
  expect(await board.evaluate((node) => node.getBoundingClientRect().height)).toBeLessThanOrEqual(
    await page.evaluate(() => innerHeight)
  );
  const project = page.getByRole('article', { name: 'Perri Electrics' });
  await project.getByRole('heading').scrollIntoViewIfNeeded();
  await expect(project.getByRole('img').first()).toBeVisible();
  await expect(page.locator('[data-field="ready"], [data-lens="ready"]')).toHaveCount(0);
  const quote = page.getByRole('link', { name: 'Get a quote', exact: true });
  await quote.scrollIntoViewIfNeeded();
  await quote.click();
  await expect(page).toHaveURL('/contact');
  expect(errors).toEqual([]);
});

test('the board and case studies are visible without JavaScript', async ({ browser, baseURL }) => {
  const context = await browser.newContext({
    javaScriptEnabled: false,
    viewport: { width: 622, height: 678 },
  });
  try {
    const page = await context.newPage();
    await page.goto(baseURL + '/#switchboard-view');
    const board = page.locator('#switchboard-view');
    await expect(board.getByRole('img')).toBeInViewport();
    expect(await board.evaluate((node) => node.getBoundingClientRect().height)).toBeLessThanOrEqual(
      678
    );
    await page.getByRole('link', { name: 'Perri Electrics', exact: true }).click();
    await expect(page).toHaveURL(/\/projects\/perri-electrics$/);
  } finally {
    await context.close();
  }
});

test('scrolling moves through the house and reverses without loading the interactive room', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  const requests: string[] = [];
  page.on('request', (request) => requests.push(new URL(request.url()).pathname));
  await page.goto('/');
  await expect(page.locator('[data-house-journey]')).toHaveAttribute(
    'data-house-stop',
    'Switchboard'
  );
  const video = page.locator('[data-house-mode] video');
  await expect(video).not.toHaveAttribute('src');
  expect(requests.filter((path) => path.startsWith('/videos/'))).toEqual([]);
  await page.evaluate(() => document.fonts.ready);

  async function arrive(name: string) {
    const chapter = page.getByRole('article', { name, exact: true });
    await expect(chapter).toHaveAttribute('data-pin', 'true');
    const y = await chapter.evaluate(
      (node) =>
        node.getBoundingClientRect().top +
        scrollY +
        node.getBoundingClientRect().height * 0.12 -
        document.querySelector('body header')!.getBoundingClientRect().height -
        12
    );
    await page.evaluate((top) => window.scrollTo({ top, behavior: 'instant' }), y);
  }
  await arrive('Electrician Management App');
  await expect(page.locator('[data-house-mode]')).toHaveAttribute('data-house-mode', 'scrub');
  await expect
    .poll(() => video.evaluate((node) => (node as HTMLVideoElement).currentTime))
    .toBeGreaterThan(2.8);
  const diningTime = await video.evaluate((node) => (node as HTMLVideoElement).currentTime);
  await expect(
    page.getByRole('link', { name: 'Explore the house from the dining table', exact: true })
  ).toBeVisible();
  await arrive('Perri Electrics');
  await expect
    .poll(() => video.evaluate((node) => (node as HTMLVideoElement).currentTime))
    .toBeGreaterThan(diningTime + 1);
  await expect(
    page.getByRole('link', { name: 'Explore the house from the lounge tv', exact: true })
  ).toBeVisible();
  await arrive('Electrician Management App');
  await expect
    .poll(() => video.evaluate((node) => (node as HTMLVideoElement).currentTime))
    .toBeLessThan(diningTime + 0.1);
  expect(await video.evaluate((node) => (node as HTMLVideoElement).paused)).toBe(true);
  expect(requests.filter((path) => path.startsWith('/models/'))).toEqual([]);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(video).not.toHaveAttribute('src');
  await expect(page.locator('[data-house-mode]')).toHaveAttribute('data-house-mode', 'poster');
});

test('a house location opens its corresponding exhibit without a tour prompt', async ({
  page,
  browserName,
}) => {
  test.setTimeout(120_000);
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/');
  await page.evaluate(() => document.fonts.ready);
  const chapter = page.getByRole('article', { name: 'Electrician Management App', exact: true });
  await expect(chapter).toHaveAttribute('data-pin', 'true');
  const y = await chapter.evaluate(
    (node) =>
      node.getBoundingClientRect().top +
      scrollY +
      node.getBoundingClientRect().height * 0.12 -
      document.querySelector('body header')!.getBoundingClientRect().height -
      12
  );
  await page.evaluate((top) => window.scrollTo({ top, behavior: 'instant' }), y);
  await page
    .getByRole('link', { name: 'Explore the house from the dining table', exact: true })
    .click();
  const room = page.getByRole('dialog', { name: 'Explore the wired home', exact: true });
  await expect(room).toBeVisible();
  await expect(
    page.getByRole('dialog', { name: 'Tour the wired home', exact: true })
  ).not.toBeVisible();
  await room.getByRole('button', { name: 'Open exhibit', exact: true }).click();
  await expect(
    page.getByRole('dialog', { name: 'Electrician Management App', exact: true })
  ).toBeVisible();
  await page.keyboard.press('Escape');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(page.locator('[data-field="ready"]')).toHaveCount(0);
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await expect(page.locator('[data-field="ready"]')).toHaveCount(0);
  await room.getByRole('button', { name: 'Exit', exact: true }).click();
  await expect(room).not.toBeVisible();
  if (browserName === 'chromium') {
    await expect(page.locator('[data-field="ready"]')).toHaveCount(1);
  }
  await expect(
    page.getByRole('link', { name: 'Explore the house from the dining table', exact: true })
  ).toBeFocused();
});
