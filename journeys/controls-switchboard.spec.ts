import { sceneFrame } from './scene-frame';
import { expect, test } from '@playwright/test';

test('follow the kitchen lights, inspect the next breaker and step back by keyboard', async ({
  page,
}) => {
  test.setTimeout(process.env.CI ? 360_000 : 180_000);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  const entrance = page.getByRole('link', { name: /Inspect in 3D/ });
  const room = page.getByRole('dialog', { name: 'Explore the wired home' });
  const button = (name: string | RegExp) =>
    room.getByRole('button', { name, exact: typeof name === 'string' });
  const canvas = room.locator('canvas');
  const picker = room.getByLabel('Circuit to trace');
  const supply = room.locator('#room-circuit-trace').getByRole('status');
  const lounge = button(/Trace wiring, .*lounge light/i);
  await entrance.click();
  await expect(button('Open switchboard')).toBeVisible({ timeout: 100_000 });
  await button('Trace wiring').click();

  // Hold one essential model so a fast connection cannot hide a premature light control.
  const island = Promise.withResolvers<void>();
  let islandRequested = false;
  await page.route('**/house/kitchen-island.glb*', async (route) => {
    islandRequested = true;
    await island.promise;
    await route.continue();
  });
  try {
    await button('Follow kitchen lights').click();
    await button('View kitchen lights').click();
    await expect.poll(() => islandRequested, { timeout: 20_000 }).toBe(true);
    await expect(room.getByRole('status').filter({ hasText: 'Preparing kitchen…' })).toBeVisible();
    await expect(button('Turn lights off')).toHaveCount(0);
  } finally {
    island.resolve();
  }
  await button('Turn lights off').click({ timeout: 60_000 });
  await button('Turn lights on').click();
  await button('Back to board').click();
  await button('Open switchboard').click();
  await button(/Trace wiring, .*kitchen light/i).click();
  await button('Inspect this breaker').click();
  await expect(button('Show whole switchboard')).toBeVisible();
  await sceneFrame(canvas);
  await page.keyboard.press('ArrowRight');
  await expect(lounge).toBeVisible();

  // Dispatch the shortcut without opening the browser find dialog.
  await lounge.dispatchEvent('keydown', { key: 'f', code: 'KeyF', ctrlKey: true, bubbles: true });
  await lounge.click();
  await expect(picker).toHaveValue('light-2');
  await expect(supply).toHaveText('Circuit supplied');
  await picker.focus();
  await page.keyboard.press('Escape');
  await expect(lounge).toBeFocused();
  await expect(button('Show whole switchboard')).toBeVisible();

  await page.keyboard.press('t');
  await lounge.click();
  await expect(supply).toHaveText('Circuit off');
  await page.keyboard.press('Escape');
  await expect(lounge).toBeFocused();
  await page.keyboard.press('f');
  await lounge.click();
  await expect(supply).toHaveText('Circuit supplied');
  await page.keyboard.press('Escape');
  await expect(lounge).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(button('Show whole switchboard')).toHaveCount(0);
  await expect(button('Close switchboard')).toBeVisible();
  await sceneFrame(canvas);
  await page.keyboard.press('Escape');
  await expect(button('Open switchboard')).toBeVisible();
  await sceneFrame(canvas);
  await page.keyboard.press('Escape');
  await expect(button('Trace wiring')).toBeVisible();

  // Closing the whole house with a trace panel open should not reopen it on re-entry.
  await button('Trace wiring').click();
  await picker.selectOption('light-1');
  await button('Exit').click();
  await expect(room).toHaveCount(0);
  await entrance.click();
  await expect(button('Trace wiring')).toHaveAttribute('aria-expanded', 'false', {
    timeout: 100_000,
  });
  await button('Trace wiring').click();
  await expect(picker).toHaveValue('');
});
