import { expect, test } from '@playwright/test';

test('room history respects the previous page, a shared link and refresh', async ({ page }) => {
  const room = page.getByRole('dialog', { name: 'Explore the wired home' });
  await page.goto('/projects/interactive-house');
  await page.getByRole('link', { name: 'Inspect the switchboard in 3D' }).click();
  await expect(room).toBeVisible();
  await room.getByRole('button', { name: 'Exit', exact: true }).click();
  await expect(page).toHaveURL('/');
  await page.reload();
  await expect(page.locator('#switchboard-view [data-film-stage]')).toHaveAttribute(
    'data-film-faded'
  );
  await expect(room).toHaveCount(0);
  await page.getByRole('link', { name: /Inspect in 3D/ }).click();
  await expect(room).toBeVisible();
  await page.goBack();
  await expect(room).toHaveCount(0);
  await expect(page).toHaveURL('/');
  await page.goForward();
  await expect(room).toBeVisible();
  await room.getByRole('button', { name: 'Exit', exact: true }).click();
  await expect(page).toHaveURL('/');
  await page.goBack();
  await expect(page).toHaveURL('/projects/interactive-house');
});

test('the scene and exit survive a failed menu download', async ({ page }) => {
  test.setTimeout(180_000);
  await page.goto('/#explore');
  const room = page.getByRole('dialog', { name: 'Explore the wired home' });
  const open = room.getByRole('button', { name: 'Open switchboard' });
  await expect(open).toBeVisible({ timeout: 100_000 });
  await page.route('**/_next/static/chunks/*.js*', async (route) => {
    const response = await route.fetch();
    if ((await response.text()).includes('room-panel-title')) await route.abort();
    else await route.fulfill({ response });
  });
  await room.getByRole('button', { name: 'Room menu' }).click();
  const fallback = page.getByRole('dialog', { name: 'Room menu unavailable' });
  await expect(fallback.getByRole('link', { name: 'View projects' })).toHaveAttribute(
    'href',
    '/projects'
  );
  await fallback.getByRole('button', { name: 'Return to room' }).click();
  await expect(open).toBeVisible();
  await room.getByRole('button', { name: 'Exit', exact: true }).click();
  await expect(room).toHaveCount(0);
});

test('touching wiring actions during the tour does not advance the stop or change the cover', async ({
  page,
  hasTouch,
}) => {
  test.skip(!hasTouch, 'Touch compatibility click regression');
  test.setTimeout(process.env.CI ? 360_000 : 180_000);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/#explore');
  const room = page.getByRole('dialog', { name: 'Explore the wired home' });
  const button = (name: string | RegExp) =>
    room.getByRole('button', { name, exact: typeof name === 'string' });
  await expect(button('Open switchboard')).toBeVisible({ timeout: 100_000 });
  await button('Room menu').tap();
  await button('Tour the wired home').tap();
  await button(/Try the wiring/).tap();
  await button('Open switchboard').tap();
  const tour = room.getByRole('group', { name: 'Tour', exact: true });
  for (const [width, height] of [
    [390, 844],
    [320, 568],
  ]) {
    await page.setViewportSize({ width, height });
    await button('Trace wiring').tap();
    await room.getByLabel('Circuit to trace').selectOption('power-1');
    await expect(button('Remove inner cover')).toHaveCount(0);
    await button('Trace wiring').tap();
    await button('Hide route').tap();
    await expect(tour).toContainText('2/6');
    await expect(button('Remove inner cover')).toBeVisible();
  }
  await button('Trace wiring').tap();
  await room.getByLabel('Circuit to trace').selectOption('power-1');
  await button('View appliance').tap();
  await expect(room.locator('#room-circuit-trace')).toBeHidden();
  // The first kitchen visit also loads the models and compiles their shaders.
  await expect(button('Back to board')).toBeVisible({ timeout: process.env.CI ? 120_000 : 60_000 });
  await button('Back to board').tap();
  await button('Open switchboard').tap();
  await expect(button('Remove inner cover')).toBeVisible();
  await expect(tour).toContainText('2/6');
});
