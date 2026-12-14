import { expect, test, type Page } from '@playwright/test';

/** Lazy pictures are requested on approach, and decoding one before that is an error in Firefox. */
const isPainted = (node: Element) =>
  (node as HTMLImageElement).complete && (node as HTMLImageElement).naturalWidth > 0;

/** Bring a chapter to rest the way a visitor reads it: fully arrived, not yet leaving. */
async function readChapter(page: Page, name: string) {
  const chapter = page.getByRole('article', { name, exact: true });
  await expect(chapter).toHaveAttribute('data-pin', 'true');
  const y = await chapter.evaluate((node) => {
    const { top, height } = node.getBoundingClientRect();
    const stage = node.querySelector('[data-film-stage]')!.clientHeight;
    return top + scrollY + (height - stage) / 2;
  });
  await page.evaluate((top) => window.scrollTo({ top, behavior: 'instant' }), y);
  return chapter;
}

const filmTime = (page: Page) =>
  page
    .locator('[data-house-mode] video')
    .evaluate((node) => (node as HTMLVideoElement).currentTime);

test('the opening picture leads to selected work before loading the 3D room', async ({ page }) => {
  const roomRequests: string[] = [];
  page.on('request', (request) => {
    if (new URL(request.url()).pathname.startsWith('/models/')) roomRequests.push(request.url());
  });

  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Electrician.');
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Developer.');
  const layout = await page.evaluate(() => {
    const box = (selector: string) =>
      document.querySelector(selector)!.getBoundingClientRect().toJSON() as DOMRect;
    const picture = document.querySelector('[data-house-mode] picture img') as HTMLImageElement;
    return {
      opening: picture.currentSrc,
      priority: picture.fetchPriority,
      heading: box('#home-heading'),
      actions: [
        '#immersive-hero a[href="/services/electrician-melbourne"]',
        '#immersive-hero a[href="/services/web-developer-melbourne"]',
      ].map(box),
      boardTop: box('#switchboard-view').top,
      height: innerHeight,
    };
  });
  // The film starts on this exact picture, so it must be the first thing painted.
  expect(layout.opening).toContain('-last-light.webp');
  expect(layout.priority).toBe('high');
  expect(layout.heading.top, 'The board stays clear above the headline').toBeGreaterThan(
    layout.height * 0.3
  );
  for (const action of layout.actions) {
    expect(action.bottom).toBeLessThanOrEqual(layout.height);
    expect(action.height).toBeGreaterThanOrEqual(44);
  }
  expect(Math.abs(layout.boardTop - layout.height)).toBeLessThanOrEqual(2);

  await page.getByRole('link', { name: 'View selected work', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Selected work', exact: true })).toBeInViewport();
  await expect(page.locator('#selected-work h3').first()).toHaveText('My electrical work');
  await expect(page.locator('[data-house-journey]')).toHaveAttribute('data-house-stop', 'Kitchen');
  expect(roomRequests).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(
    true
  );
});

test('each project is read over its own place in the house and the enquiry is reachable', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/');
  await page.evaluate(() => document.fonts.ready);
  const opacity = (chapter: ReturnType<Page['getByRole']>) =>
    chapter.locator('[data-film-copy]').evaluate((node) => Number(getComputedStyle(node).opacity));

  for (const [name, stop] of [
    ['Electrician Management App', 'Dining table'],
    ['Perri Electrics', 'Lounge TV'],
    ['ZegaMame Pokédex', 'Coffee table'],
  ]) {
    const chapter = await readChapter(page, name);
    await expect.poll(() => opacity(chapter)).toBe(1);
    await expect(page.locator('[data-house-journey]')).toHaveAttribute('data-house-stop', stop);
    for (const part of [
      chapter.getByRole('heading'),
      chapter.getByRole('img'),
      chapter.getByText('Read the build'),
    ])
      await expect(part).toBeInViewport({ ratio: 0.98 });
    // The text clears the screen while the camera travels, so two chapters never overlap.
    await chapter.evaluate((node) => {
      const { top, height } = node.getBoundingClientRect();
      window.scrollTo({ top: top + scrollY + height - innerHeight * 0.5, behavior: 'instant' });
    });
    await expect.poll(() => opacity(chapter)).toBe(0);
  }

  await page.locator('footer').scrollIntoViewIfNeeded();
  const boundary = await page.evaluate(() => ({
    film: document.querySelector('[data-house-mode]')!.getBoundingClientRect().bottom,
    footer: document.querySelector('footer')!.getBoundingClientRect().top,
  }));
  expect(boundary.film, 'The film must end before the footer').toBeLessThanOrEqual(
    boundary.footer + 1
  );
  const quote = page.getByRole('link', { name: 'Get a quote', exact: true });
  await quote.scrollIntoViewIfNeeded();
  await expect(quote).toBeInViewport();
  await quote.click();
  await expect(page).toHaveURL('/contact');
});

test('switching the board on lights the page with the house', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/');
  const board = page.locator('#switchboard-view');
  const power = () =>
    page
      .locator('[data-house-journey]')
      .evaluate((node) => Number(getComputedStyle(node).getPropertyValue('--power')));
  const shown = (text: string) =>
    board
      .locator('[data-film-beat]')
      .filter({ hasText: text })
      .evaluate((node) => Number(getComputedStyle(node).opacity));
  async function watch(fraction: number) {
    await board.evaluate((node, at) => {
      const { top, height } = node.getBoundingClientRect();
      const stage = node.querySelector('[data-film-stage]')!.clientHeight;
      window.scrollTo({ top: top + scrollY + (height - stage) * at, behavior: 'instant' });
    }, fraction);
  }
  await watch(0.4);
  await expect.poll(() => shown('Seven circuits in use')).toBe(1);
  await expect.poll(power).toBe(0);
  await expect(board.getByRole('link', { name: 'Inspect switchboard' })).toBeInViewport();
  await watch(0.62);
  await expect.poll(() => shown('30 mA RCBO')).toBe(1);
  await expect.poll(() => shown('Seven circuits in use')).toBe(0);
  await watch(0.95);
  await expect.poll(power).toBe(1);
  await expect.poll(() => shown('Main switch on')).toBe(1);
  await watch(0.62);
  await expect.poll(power).toBe(0);
});

test('reduced motion presents every chapter as its own picture and text', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const films: string[] = [];
  page.on('request', (request) => {
    if (new URL(request.url()).pathname.startsWith('/videos/')) films.push(request.url());
  });
  await page.goto('/');
  await expect(page.locator('[data-house-mode]')).toBeHidden();
  for (const chapter of await page.locator('[data-film-chapter]').all()) {
    const still = chapter.locator('picture img');
    await still.scrollIntoViewIfNeeded();
    await expect.poll(() => still.evaluate(isPainted)).toBe(true);
    await expect(still).toBeVisible();
    const overlap = await chapter.evaluate((node) => {
      const picture = node.querySelector('picture')!.parentElement!.getBoundingClientRect();
      const text = node.querySelector('[data-film-copy]')!.getBoundingClientRect();
      return picture.bottom - text.top;
    });
    expect(overlap, 'Text follows its picture').toBeLessThanOrEqual(1);
  }
  const project = page.getByRole('article', { name: 'Electrician Management App', exact: true });
  await expect(project).toHaveAttribute('data-pin', 'false');
  const width = await project
    .getByRole('img')
    .evaluate((node) => node.getBoundingClientRect().width / innerWidth);
  expect(width, 'The project screenshot is large enough to read').toBeGreaterThan(0.8);
  await expect(page.locator('#switchboard-view [data-film-beat]').last()).toBeVisible();
  await project.getByRole('link', { name: 'Electrician Management App', exact: true }).click();
  await expect(page).toHaveURL('/projects/electrician-management-app');
  expect(films).toEqual([]);
});

test('the board and enquiry remain available when the film fails', async ({ page }) => {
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
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto('/#switchboard-view');
  const board = page.locator('#switchboard-view');
  // A direct chapter link shows the still. Move into the sequence to exercise decoder failure.
  await board.evaluate((node) =>
    window.scrollTo({ top: node.getBoundingClientRect().top + scrollY + 120, behavior: 'instant' })
  );
  await expect(page.locator('[data-house-mode]')).toHaveAttribute('data-house-failed', 'true');
  await expect(board.getByRole('img')).toBeVisible();
  expect(
    await board.getByRole('img').evaluate((node) => node.getBoundingClientRect().height)
  ).toBeLessThanOrEqual(await page.evaluate(() => innerHeight));
  await expect(board.getByRole('heading', { name: 'Main switch on' })).toBeVisible();
  const project = page.getByRole('article', { name: 'Perri Electrics' });
  await project.getByRole('heading').scrollIntoViewIfNeeded();
  await expect(project.getByRole('img').first()).toBeVisible();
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
    expect(
      await board.getByRole('img').evaluate((node) => node.getBoundingClientRect().height)
    ).toBeLessThanOrEqual(678);
    await page.getByRole('link', { name: 'Perri Electrics', exact: true }).click();
    await expect(page).toHaveURL(/\/projects\/perri-electrics$/);
  } finally {
    await context.close();
  }
});

test('a visitor saving data keeps the stills instead of downloading the film', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'connection', { value: { saveData: true } });
  });
  const films: string[] = [];
  page.on('request', (request) => {
    if (new URL(request.url()).pathname.startsWith('/videos/')) films.push(request.url());
  });
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/');
  await page.evaluate(() => document.fonts.ready);
  await readChapter(page, 'Perri Electrics');
  await expect(page.locator('[data-film-still][data-show="true"] img')).toHaveAttribute(
    'src',
    /lounge-tv\.webp/
  );
  await expect(page.locator('[data-house-mode]')).toHaveAttribute('data-house-mode', 'poster');
  expect(films).toEqual([]);
});

test('scrolling moves through the house, settles on sharp stills and reverses', async ({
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
  await page.evaluate(() => document.fonts.ready);

  await readChapter(page, 'Electrician Management App');
  await expect(page.locator('[data-house-mode]')).toHaveAttribute('data-house-mode', 'scrub');
  await expect.poll(() => filmTime(page)).toBeGreaterThan(11);
  const still = page.locator('[data-film-still][data-show="true"] img');
  await expect(still).toHaveAttribute('src', /dining\.webp/);
  const diningTime = await filmTime(page);
  await expect(
    page.getByRole('link', { name: 'Explore the house from the dining table', exact: true })
  ).toBeVisible();
  // Any movement returns to the film at once.
  await page.evaluate(() => window.scrollBy({ top: innerHeight, behavior: 'instant' }));
  await expect(page.locator('[data-film-still="6"]')).not.toHaveAttribute('data-show', 'true');

  await readChapter(page, 'Perri Electrics');
  await expect.poll(() => filmTime(page)).toBeGreaterThan(diningTime + 1);
  await expect(
    page.getByRole('link', { name: 'Explore the house from the lounge tv', exact: true })
  ).toBeVisible();
  await readChapter(page, 'Electrician Management App');
  // The same picture again, within half of one film frame.
  await expect
    .poll(async () => Math.abs((await filmTime(page)) - diningTime))
    .toBeLessThan(0.5 / 24);
  expect(await video.evaluate((node) => (node as HTMLVideoElement).paused)).toBe(true);
  expect(requests.filter((path) => path.startsWith('/models/'))).toEqual([]);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(video).not.toHaveAttribute('src');
  await expect(page.locator('[data-house-mode]')).toHaveAttribute('data-house-mode', 'poster');
});

test('a resting chapter shows its still while the film is waiting for a seek', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/');
  await page.evaluate(() => document.fonts.ready);
  await page.evaluate(() => window.scrollTo({ top: 40, behavior: 'instant' }));
  const layer = page.locator('[data-house-mode]');
  await expect(layer).toHaveAttribute('data-house-mode', 'scrub');
  // Simulate the native player remaining busy after the initial picture.
  await layer.locator('video').evaluate((video) => {
    Object.defineProperty(video, 'seeking', { configurable: true, value: true });
  });
  await readChapter(page, 'Electrician Management App');
  await expect(layer.locator('[data-film-still][data-show="true"] img')).toHaveAttribute(
    'src',
    /dining\.webp/
  );
});

test('a flick is followed by one continuous camera move', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/');
  await page.evaluate(() => document.fonts.ready);
  await page.evaluate(() => window.scrollTo({ top: 40, behavior: 'instant' }));
  await expect(page.locator('[data-house-mode]')).toHaveAttribute('data-house-mode', 'scrub');
  const steps = await page.evaluate(async () => {
    const video = document.querySelector<HTMLVideoElement>('[data-house-mode] video')!;
    const times: number[] = [video.currentTime];
    video.addEventListener('seeked', () => times.push(video.currentTime));
    window.scrollBy({ top: innerHeight * 0.75, behavior: 'instant' });
    await new Promise((resolve) => setTimeout(resolve, 1500));
    return times.map((time) => time * 24);
  });
  // One instant scroll step becomes several pictures that only ever move forwards.
  expect(steps.length).toBeGreaterThan(4);
  steps.slice(1).forEach((step, index) => expect(step).toBeGreaterThanOrEqual(steps[index] - 0.01));
});

test('a house location opens its corresponding exhibit without a tour prompt', async ({ page }) => {
  test.setTimeout(120_000);
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/');
  await page.evaluate(() => document.fonts.ready);
  await readChapter(page, 'Electrician Management App');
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
  await room.getByRole('button', { name: 'Exit', exact: true }).click();
  await expect(room).not.toBeVisible();
  await expect(
    page.getByRole('link', { name: 'Explore the house from the dining table', exact: true })
  ).toBeFocused();
});
