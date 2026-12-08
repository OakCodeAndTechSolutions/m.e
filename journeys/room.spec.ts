import { expect, test } from '@playwright/test';

test('entering the house renders its materials before offering the wiring controls', async ({
  page,
  hasTouch,
}) => {
  test.setTimeout(180_000);
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (/GL_INVALID|GL_OUT_OF_MEMORY|WebGLProgram: Shader Error/i.test(message.text())) {
      errors.push(message.text());
    }
  });

  await page.goto('/');
  const entrance = page.getByRole('link', { name: 'Explore the house', exact: true });
  if (hasTouch) await entrance.tap();
  else await entrance.click();
  const room = page.getByRole('dialog', { name: 'Explore the wired home' });
  const trace = room.getByRole('button', { name: 'Trace wiring', exact: true });
  await expect(trace).toBeVisible({ timeout: 100_000 });

  // Exclude the fading poster and sample away from the HUD. A missing shadow texture
  // leaves only the floor and sky even though the controls report the room is ready.
  const frame = await page.screenshot({
    style: 'picture { visibility: hidden !important; }',
  });
  const colours = await page.evaluate(async (base64) => {
    const image = new Image();
    image.src = 'data:image/png;base64,' + base64;
    await image.decode();
    const sample = document.createElement('canvas');
    sample.width = 32;
    sample.height = 32;
    const context = sample.getContext('2d')!;
    const { width, height } = image;
    context.drawImage(image, width / 4, height / 4, width / 2, height / 2, 0, 0, 32, 32);
    const { data } = context.getImageData(0, 0, 32, 32);
    const colours = new Set<string>();
    for (let i = 0; i < data.length; i += 4) {
      colours.add([data[i] >> 4, data[i + 1] >> 4, data[i + 2] >> 4].join(','));
    }
    return colours.size;
  }, frame.toString('base64'));
  expect(colours, 'The room geometry should be visible behind the controls').toBeGreaterThan(12);
  expect(errors).toEqual([]);
});

test('board entry and the lounge television work while a remote appliance is loading', async ({
  page,
  hasTouch,
}) => {
  test.skip(!hasTouch, 'Uses the phone entry and a touch on the television.');
  test.setTimeout(process.env.CI ? 240_000 : 120_000);
  await page.emulateMedia({ reducedMotion: 'reduce' });

  let releaseFridge!: () => void;
  const fridgeGate = new Promise<void>((resolve) => {
    releaseFridge = resolve;
  });
  let fridgeRequested = false;
  await page.route('**/reference/fridge.glb*', async (route) => {
    fridgeRequested = true;
    await fridgeGate;
    await route.continue();
  });
  try {
    await page.goto('/#switchboard-view');
    await page.getByRole('link', { name: 'Inspect switchboard' }).tap();
    const room = page.getByRole('dialog', { name: 'Explore the wired home' });
    const open = room.getByRole('button', { name: 'Open switchboard', exact: true });
    await open.tap({ timeout: 100_000 });
    await room.getByRole('button', { name: 'Close switchboard', exact: true }).tap();
    await expect(open).toBeVisible();
    expect(fridgeRequested, 'Appliance downloads should wait for departure from the board').toBe(
      false
    );

    // Begin a real turn, then hold just the kitchen request while visiting the lounge.
    await page.keyboard.down('ArrowRight');
    try {
      await expect.poll(() => fridgeRequested, { timeout: 20_000 }).toBe(true);
    } finally {
      await page.keyboard.up('ArrowRight');
    }

    await room.getByRole('button', { name: 'Trace wiring', exact: true }).tap();
    await room.getByLabel('Circuit to trace').selectOption('power-2');
    await room.getByRole('button', { name: 'Follow route' }).tap();
    await expect(room.getByText('TV on', { exact: true })).toBeVisible({ timeout: 60_000 });
    const canvas = room.locator('canvas');
    const bounds = await canvas.boundingBox();
    if (!bounds) throw new Error('The interactive room canvas has no bounds');
    await page.touchscreen.tap(bounds.x + bounds.width / 2, bounds.y + bounds.height / 2);
    await expect(room.getByText('TV off', { exact: true })).toBeVisible();

    const received = page.waitForResponse('**/reference/fridge.glb*');
    releaseFridge();
    expect((await received).ok()).toBe(true);
  } finally {
    releaseFridge();
  }
});
