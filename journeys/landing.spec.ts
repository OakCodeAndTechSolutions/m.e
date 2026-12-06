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
