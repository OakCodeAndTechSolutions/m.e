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

test('movement continues through the last project and the final enquiry', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/');
  const project = page.locator('#selected-work a[href="/projects/zegamame-pokedex"]');
  const media = project.locator('div').first();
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
      // Scroll timelines are sampled on the next presentation frame.
      await page.evaluate(
        () =>
          new Promise<void>((resolve) => {
            requestAnimationFrame(() => requestAnimationFrame(() => resolve()));
          })
      );
      samples.push(await element.evaluate((node) => getComputedStyle(node).transform));
    }
    return samples;
  }

  const projectMotion = await motionThroughSection(project, media);
  const enquiryMotion = await motionThroughSection(enquiry, closingLine);
  expect(projectMotion[0]).not.toBe(projectMotion[1]);
  expect(enquiryMotion[0]).not.toBe(enquiryMotion[1]);

  await page.emulateMedia({ reducedMotion: 'reduce' });
  expect(await media.evaluate((node) => getComputedStyle(node).transform)).toBe('none');
  expect(await closingLine.evaluate((node) => getComputedStyle(node).transform)).toBe('none');
  const quote = page.getByRole('link', { name: 'Get a quote', exact: true });
  await quote.scrollIntoViewIfNeeded();
  await expect(quote).toBeInViewport();
  await quote.click();
  await expect(page).toHaveURL('/contact');
});
